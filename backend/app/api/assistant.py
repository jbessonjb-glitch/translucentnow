import os, sqlite3, hashlib
from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from ollama import Client

router = APIRouter(prefix="/api/assistant", tags=["assistant"])
ARCHIVE_DB = Path("/app/data/telemetry_archive.db")
DAILY_LIMIT = 15

class AskRequest(BaseModel):
    question: str

def _check_and_increment_quota(client_key: str) -> int:
    ARCHIVE_DB.parent.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    conn = sqlite3.connect(ARCHIVE_DB)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS assistant_quota (
            quota_date TEXT NOT NULL,
            client_hash TEXT NOT NULL,
            used_count INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (quota_date, client_hash)
        )
    """)
    cur.execute("SELECT used_count FROM assistant_quota WHERE quota_date = ? AND client_hash = ?", (today, client_key))
    row = cur.fetchone()
    used = row[0] if row else 0
    if used >= DAILY_LIMIT:
        conn.close()
        raise HTTPException(
            status_code=429,
            detail=f"Daily limit of {DAILY_LIMIT} questions reached. Your quota resets at 00:00 UTC."
        )
    new_used = used + 1
    cur.execute(
        "INSERT OR REPLACE INTO assistant_quota (quota_date, client_hash, used_count) VALUES (?, ?, ?)",
        (today, client_key, new_used),
    )
    conn.commit()
    conn.close()
    return DAILY_LIMIT - new_used


@router.get("/status")
async def get_assistant_status(request: Request):
    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "local")
    client_hash = hashlib.sha256(raw_ip.encode("utf-8")).hexdigest()[:24]
    ARCHIVE_DB.parent.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    conn = sqlite3.connect(ARCHIVE_DB)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS assistant_quota (
            quota_date TEXT NOT NULL,
            client_hash TEXT NOT NULL,
            used_count INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (quota_date, client_hash)
        )
    """)
    cur.execute("SELECT used_count FROM assistant_quota WHERE quota_date = ? AND client_hash = ?", (today, client_hash))
    row = cur.fetchone()
    conn.close()
    used = row[0] if row else 0
    return {"remaining_today": max(0, DAILY_LIMIT - used), "daily_limit": DAILY_LIMIT}

@router.post("/ask")
async def ask_translucent_data(req: AskRequest, request: Request):
    q = (req.question or "").strip()
    if len(q) < 4:
        raise HTTPException(status_code=400, detail="Please enter a complete question.")
    if len(q) > 400:
        raise HTTPException(status_code=400, detail="Please keep questions under 400 characters.")

    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "local")
    client_hash = hashlib.sha256(raw_ip.encode("utf-8")).hexdigest()[:24]
    remaining = _check_and_increment_quota(client_hash)

    from app.services.concept_trees import _pull_live_baselines
    b = _pull_live_baselines()
    basis = round(b.get("SP500", 5950.0) * ((b.get("SOFR", 4.35) - 1.35) / 100.0) * (90.0 / 365.0), 2)

    context_block = (
        f"Live TranslucentNow Metrics: S&P 500={b.get('SP500', 5950)}, ES Futures={b.get('ES_FUT', 5995)}, "
        f"Carry Basis={basis:+.2f} pts, SOFR={b.get('SOFR', 4.35)}%, 10Y Treasury={b.get('DGS10', 4.25)}%, "
        f"Moody's Baa Credit Spread={round(b.get('BAA10Y', 1.65)*100)} bps, 30Y Mortgage={b.get('MORTGAGE30US', 6.65)}%, "
        f"Core Goods CPI={b.get('CORE_GOODS_CPI', 0.4)}%, XRT Retail ETF=${b.get('XRT_PRICE', 79.5)}."
    )

    ollama_url = os.getenv("OLLAMA_URL", "http://docker.internal")
    sports_snips = []
    try:
        from app.api.sports import get_trending_sports
        tr = await get_trending_sports()
        for item in (tr.get("items") or [])[:5]:
            sports_snips.append(f"[{item.get('league', 'Sports')}] {item.get('title', '')}")
    except Exception:
        pass

    platform_guide = (
        "Platform Architecture & Methodology: "
        "1) Bias Analyzer: Scores text/URLs 0-100 (0-30 Low/Fact-Led, 31-65 Moderate Framing, 66-100 High Emotional Load) and flags Action Verb Heat (MEASURED, EMPHATIC, SENSATIONAL) with neutral phrasing alternatives. "
        "2) TranslucentNow Hypothesis: Tracks 16 market/macro domains (S&P 500, Nasdaq, Index Futures, Tech, Economy, Rates & Fed, Inflation & CPI, Bonds, Credit & Lending, Housing, CRE, Construction, Retail, Commodities, FX, World) using 10,000-run Monte Carlo simulations, live FRED/BEA releases, and Lifting/Weighing drivers. "
        "3) Metric Explorer: Compares historical macro cycles (e.g., 2007-2010 vs. today) and models 90-day CRE debt -> NNN lease -> retailer margin -> CPI transmission. "
        "4) Sports Intelligence: Tracks 10 leagues (NFL, NBA, MLB, NHL, WNBA, MLS, EPL, NCAAF, NCAAB, PGA), team trajectories, player/injury reports, Media Buzz (-5 to +5), and Glass-Box ML next-game projections. "
        f"5) Live Sports & Injury Wire: {'; '.join(sports_snips) if sports_snips else 'Live ESPN league & injury feeds active across 10 leagues.'}"
    )

    system_prompt = (
        "You are 'Ask TranslucentNow', the platform's grounded intelligence assistant ('Know and see the raw data.'). "
        "Answer user questions about TranslucentNow's tools (Bias Analyzer, Hypothesis, Metric Explorer, Sports Intelligence), live macro metrics, market hypotheses, or live sports/injury headlines in 3 concise, objective sentences. "
        "Never give personalized investment, legal, or sports betting recommendations. "
        "If a question is completely unrelated to markets, economics, news framing, sports, or TranslucentNow features, politely explain what you cover.\n"
        + context_block + "\n" + platform_guide
    )

    try:
        client = Client(host=ollama_url)
        res = client.chat(
            model="llama3.1",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": q},
            ],
            options={"temperature": 0.2},
        )
        answer = res["message"]["content"].strip()
    except Exception:
        answer = (
            f"Based on TranslucentNow's live feed: S&P 500 is at {b.get('SP500', 5950)} (carry basis {basis:+.2f} pts), "
            f"SOFR is {b.get('SOFR', 4.35)}%, 30-year mortgage rates average {b.get('MORTGAGE30US', 6.65)}%, and Core Goods CPI is {b.get('CORE_GOODS_CPI', 0.4)}%. "
            f"Explore the Metric Explorer or Hypothesis tabs for full 10,000-run Monte Carlo and rate-transmission breakdowns."
        )

    return {
        "answer": answer,
        "remaining_today": remaining,
        "daily_limit": DAILY_LIMIT,
    }
