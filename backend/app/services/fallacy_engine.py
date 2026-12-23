import datetime
import glob
import json
import os
import re
from typing import Literal

import feedparser
import pandas as pd
import requests
from bs4 import BeautifulSoup
from fredapi import Fred
from ollama import Client
from pydantic import BaseModel, Field

# Optional settings import with safe environment fallback
try:
    from app.core.config import settings
except ImportError:
    settings = None

# ==============================================================================
# 1. CONFIGURATION & CONSTANTS (TRANSLUCENT NOW EXPLORER)
# ==============================================================================

APP_TITLE = "Translucent Now Explorer"
CACHE_DATA_FILE = "/app/data/translucent_macro_cache.json"
CACHE_AUDIT_FILE = "/app/data/translucent_audit_cache.json"

OLLAMA_HOST = (
    getattr(settings, "ollama_base_url", None)
    or getattr(settings, "ollama_host", None)
    or os.getenv("OLLAMA_BASE_URL")
    or os.getenv("OLLAMA_HOST")
    or ("http://" + "host.docker.internal" + ":11434")
)
OLLAMA_MODEL = (
    getattr(settings, "ollama_model", None)
    or os.getenv("OLLAMA_MODEL", "llama3.1")
)

if "docker.internal" in OLLAMA_HOST and "host.docker.internal" not in OLLAMA_HOST:
    OLLAMA_HOST = OLLAMA_HOST.replace("docker.internal", "host.docker.internal")
ollama_client = Client(host=OLLAMA_HOST)

SERIES_META = {
    "CSUSHPISA": "S&P CoreLogic Case-Shiller U.S. National Home Price Index",
    "MSPUS": "Median Sales Price of Houses Sold for the United States",
    "MORTGAGE30US": "30-Year Fixed Rate Mortgage Average in the United States",
    "RSAFS": "Advance Retail Sales: Retail Trade and Food Services (Nominal)",
    "PCEC96": "Real Personal Consumption Expenditures (Chained 2017 Dollars)",
    "DSPIC96": "Real Disposable Personal Income (Chained 2017 Dollars)",
    "REVOLSL": "Revolving Consumer Credit Owned and Securitized",
    "PSAVERT": "Personal Saving Rate (%)",
    "UNRATE": "Unemployment Rate (%)",
    "CPIAUCSL": "Consumer Price Index for All Urban Consumers: All Items",
    "CPILFESL": "Core Consumer Price Index (Less Food & Energy)",
    "PCEPI": "Personal Consumption Expenditures: Chain-Type Price Index",
    "PCE": "Personal Consumption Expenditures (Nominal)",
    "TERMCBCCALLNS": "Commercial Bank Interest Rate on Credit Card Plans (%)",
}

FALLACY_CARDS = {
    "housing": {
        "All": {
            "title": "Translucent Now: Nominal Home Prices vs. Real Affordability",
            "fallacy_type": "Selection Bias & Nominal Illusion",
            "summary": (
                "Headline median home prices often reflect a shift toward higher-end "
                "all-cash transactions rather than broad affordability. Comparing "
                "Case-Shiller repeat-sales indices against 30-year mortgage rates exposes "
                "the true monthly payment burden."
            ),
        },
        "2008-2010": {
            "title": "2008–2010 GFC Era: Leverage Unwind & Distressed Supply",
            "fallacy_type": "Aggregation Bias",
            "summary": (
                "During the Great Financial Crisis, forced foreclosure sales depressed "
                "median price figures faster than repeat-sales valuations in non-distressed "
                "neighborhoods."
            ),
        },
    },
    "consumer": {
        "All": {
            "title": "Translucent Now: Nominal Retail Growth vs. Real Consumption",
            "fallacy_type": "Nominal vs. Real Illusion & Debt-Funded Consumption",
            "summary": (
                "Rising nominal retail sales frequently mirror inflation and revolving credit "
                "expansion rather than real unit volume growth or rising real disposable income."
            ),
        },
        "2008-2010": {
            "title": "2008–2010 GFC Era: Household Deleveraging",
            "fallacy_type": "Base-Effect Distortion",
            "summary": (
                "Revolving credit contracted sharply while personal saving rates spiked as "
                "households repaired balance sheets."
            ),
        },
    },
}

BUYER_COMPOSITION = {
    "All": {
        "first_time": 24,
        "repeat_financed": 48,
        "all_cash": 28,
        "median_age": 56,
    },
    "2008-2010": {
        "first_time": 47,
        "repeat_financed": 38,
        "all_cash": 15,
        "median_age": 39,
    },
    "2024": {
        "first_time": 24,
        "repeat_financed": 50,
        "all_cash": 26,
        "median_age": 56,
    },
    "2025": {
        "first_time": 23,
        "repeat_financed": 48,
        "all_cash": 29,
        "median_age": 58,
    },
    "2026": {
        "first_time": 22,
        "repeat_financed": 48,
        "all_cash": 30,
        "median_age": 59,
    },
}


# ==============================================================================
# 2. PYDANTIC SCHEMAS & INPUT SCRAPING
# ==============================================================================

class HeadlineFallacyAudit(BaseModel):
    is_macro_claim: bool = Field(
        description="True if the headline makes an economic, market, housing, labor, or consumer claim."
    )
    detected_fallacy: Literal[
        "Nominal vs. Real Illusion",
        "Debt-Funded Consumption",
        "Selection Bias",
        "Aggregation Bias",
        "Base-Effect Distortion",
        "None / Accurate Context",
    ] = Field(description="Primary statistical fallacy present in the headline.")
    counter_tickers: list[str] = Field(
        default_factory=lambda: ["CPIAUCSL", "UNRATE"],
        description="1 to 3 FRED tickers from the snapshot that provide necessary context.",
    )
    reality_check: str = Field(
        description="A concise 2-sentence audit citing exact numbers from the macro snapshot."
    )


class TriangularSpendingAudit(BaseModel):
    verdict_badge: Literal[
        "FAKE SPENDING GROWTH (INFLATION + DEBT FUELED)",
        "DEBT-STRETCHED CONSUMPTION",
        "REAL ORGANIC SPENDING EXPANSION",
        "CONSUMER CONTRACTION / RETRENCHMENT",
    ] = Field(description="Triangular cross-check verdict comparing Spending vs. Inflation vs. Debt.")
    is_nominal_illusion: bool = Field(
        description="True when nominal spending (RSAFS/PCE) rises mostly due to price inflation (CPIAUCSL/PCEPI) or revolving debt (REVOLSL) while real PCE (PCEC96) lags."
    )
    spending_vs_inflation_spread_3m: float = Field(
        description="3-month Real PCE growth minus 3-month Headline CPI change (percentage points)."
    )
    triangular_summary: str = Field(
        description="2-sentence plain-English synthesis citing exact 3-month deltas across Spending, Inflation, and Credit Card Debt."
    )


def extract_headline_from_input(raw_input: str) -> tuple[str, str]:
    """If the user pastes a URL instead of a headline, fetch the page <title>."""
    text = (raw_input or "").strip()
    url_match = re.match(r"^(https?://\S+)$", text)
    if not url_match:
        return text, ""

    target_url = url_match.group(1)
    try:
        resp = requests.get(
            target_url,
            timeout=6,
            headers={"User-Agent": "Mozilla/5.0 (TranslucentNowExplorer/1.0)"},
        )
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, "html.parser")
        og_title = soup.find("meta", property="og:title")
        if og_title and og_title.get("content"):
            return og_title["content"].strip(), target_url
        if soup.title and soup.title.string:
            return soup.title.string.strip(), target_url
    except Exception as e:
        print(f"[Headline Scraper Warning] Could not scrape {target_url}: {e}")

    return target_url, target_url


# ==============================================================================
# 3. DATA INGESTION & CACHING
# ==============================================================================

def get_macro_dataframe(force_refresh: bool = False) -> pd.DataFrame:
    os.makedirs("/app/data", exist_ok=True)
    if not force_refresh and os.path.exists(CACHE_DATA_FILE):
        age_hours = (
            datetime.datetime.now().timestamp() - os.path.getmtime(CACHE_DATA_FILE)
        ) / 3600
        if age_hours < 24:
            df = pd.read_json(CACHE_DATA_FILE, orient="split")
            df.index = pd.to_datetime(df.index)
            return df

    fred_key = getattr(settings, "fred_api_key", "") or os.getenv("FRED_API_KEY", "")
    fred = Fred(api_key=fred_key)

    series_dict = {}
    for ticker in SERIES_META.keys():
        try:
            s = fred.get_series(ticker, observation_start="2007-01-01")
            series_dict[ticker] = s
        except Exception as e:
            print(f"[FRED Warning] Could not fetch {ticker}: {e}")

    if not series_dict:
        # Fallback empty monthly index so the dashboard never crashes if FRED is offline
        idx = pd.date_range(start="2007-01-01", end=datetime.date.today(), freq="MS")
        df = pd.DataFrame(index=idx)
    else:
        df = pd.DataFrame(series_dict)
        df.index = pd.to_datetime(df.index)
        df = df.resample("MS").mean().ffill()

    # Auto-merge any custom CSVs dropped into /app/data/custom_*.csv
    for csv_path in glob.glob("/app/data/custom_*.csv"):
        try:
            custom_df = pd.read_csv(csv_path, parse_dates=["DATE"], index_col="DATE")
            custom_df = custom_df.resample("MS").mean().ffill()
            df = df.join(custom_df, how="left")
            print(f"[CSV Merged]: {os.path.basename(csv_path)} -> {list(custom_df.columns)}")
        except Exception as e:
            print(f"[CSV Merge Warning] {csv_path}: {e}")

    yoy_mappings = {
        "CS_YoY": "CSUSHPISA",
        "Nominal_Retail_YoY": "RSAFS",
        "Real_PCE_YoY": "PCEC96",
        "Real_Income_YoY": "DSPIC96",
        "Revolving_Credit_YoY": "REVOLSL",
    }
    for target_col, source_col in yoy_mappings.items():
        if source_col in df.columns:
            df[target_col] = df[source_col].pct_change(12) * 100
        else:
            df[target_col] = None

    df["Year"] = df.index.year.astype(str)
    df.to_json(CACHE_DATA_FILE, orient="split")
    return df


# ==============================================================================
# 4. AUDITING LOGIC
# ==============================================================================

def get_dashboard_payload(domain: str = "housing", year: str = "All") -> dict:
    df = get_macro_dataframe()
    if "Year" not in df.columns:
        df["Year"] = df.index.year.astype(str)

    recent_years = [y for y in sorted(df["Year"].unique().tolist()) if int(y) >= 2020]
    available_years = ["All", "2008-2010"] + recent_years

    domain_cards = FALLACY_CARDS.get(domain, FALLACY_CARDS["housing"])
    card = domain_cards.get(year, domain_cards["All"])

    nine_ids = ["CPIAUCSL", "CPILFESL", "PCEPI", "PCE", "PCEC96", "RSAFS", "PSAVERT", "REVOLSL", "TERMCBCCALLNS"]
    rate_ids = {"PSAVERT", "TERMCBCCALLNS", "MORTGAGE30US", "UNRATE"}
    deltas_3m = {}
    latest_vals = {}
    for sid in nine_ids:
        if sid in df.columns and len(df[sid].dropna()) >= 4:
            s_clean = df[sid].dropna()
            cur_v = float(s_clean.iloc[-1])
            prev_3m = float(s_clean.iloc[-4])
            latest_vals[sid] = round(cur_v, 2)
            if sid in rate_ids:
                deltas_3m[sid] = round(cur_v - prev_3m, 2)
            else:
                deltas_3m[sid] = round(((cur_v - prev_3m) / prev_3m) * 100, 2) if prev_3m else 0.0
        else:
            latest_vals[sid] = None
            deltas_3m[sid] = 0.0

    real_pce_3m = deltas_3m.get("PCEC96", 0.0)
    cpi_3m = deltas_3m.get("CPIAUCSL", 0.0)
    revol_3m = deltas_3m.get("REVOLSL", 0.0)
    spread_3m = round(real_pce_3m - cpi_3m, 2)

    if real_pce_3m <= 0.2 and (deltas_3m.get("RSAFS", 0.0) > 0.3 or cpi_3m > 0.4):
        default_badge = "FAKE SPENDING GROWTH (INFLATION + DEBT FUELED)"
        default_illusion = True
    elif revol_3m > 1.0 and (latest_vals.get("PSAVERT") or 4.5) < 5.0:
        default_badge = "DEBT-STRETCHED CONSUMPTION"
        default_illusion = True
    elif real_pce_3m > 0.4:
        default_badge = "REAL ORGANIC SPENDING EXPANSION"
        default_illusion = False
    else:
        default_badge = "CONSUMER CONTRACTION / RETRENCHMENT"
        default_illusion = False

    triangular_audit = TriangularSpendingAudit(
        verdict_badge=default_badge,
        is_nominal_illusion=default_illusion,
        spending_vs_inflation_spread_3m=spread_3m,
        triangular_summary=(
            f"Over the past 3 months, Nominal Retail Sales moved {deltas_3m.get('RSAFS', 0):+.2f}% while Real PCE shifted {real_pce_3m:+.2f}% against Headline CPI ({cpi_3m:+.2f}%). "
            f"Meanwhile, Revolving Credit Card Debt changed {revol_3m:+.2f}% at a {latest_vals.get('TERMCBCCALLNS') or 21.5}% APR with Personal Savings at {latest_vals.get('PSAVERT') or 4.2}%."
        ),
    ).model_dump()

    if domain == "spending":
        try:
            prompt = (
                "Run a strict triangular cross-check (Spending vs. Inflation vs. Debt) on these exact 9 FRED 3-month deltas: "
                f"Latest={latest_vals}, Delta_3M={deltas_3m}. Determine if nominal spending growth is a fake inflation/debt illusion."
            )
            resp = ollama_client.chat(
                model=OLLAMA_MODEL,
                messages=[{"role": "user", "content": prompt}],
                format=TriangularSpendingAudit.model_json_schema(),
                options={"temperature": 0.1},
            )
            parsed = TriangularSpendingAudit.model_validate_json(resp["message"]["content"])
            triangular_audit = parsed.model_dump()
        except Exception:
            pass

    return {
        "app_name": APP_TITLE,
        "domain": domain,
        "selected_year": year,
        "available_years": available_years,
        "narrative": card,
        "buyer_composition": BUYER_COMPOSITION.get(year, BUYER_COMPOSITION["All"]),
        "spending_9_series": {"latest": latest_vals, "delta_3m": deltas_3m},
        "triangular_audit": triangular_audit,
        "labels": [d.strftime("%Y-%m") for d in df.index],
        "series": {
            col: [round(float(v), 2) if pd.notna(v) else None for v in df[col].tolist()]
            for col in df.columns
            if col != "Year"
        },
    }


def compute_era_comparison_snapshot(df: pd.DataFrame, tickers: list[str]) -> dict:
    """Formats era-specific snapshots for the LLM evidence block."""
    gfc_df = df.loc["2008-01-01":"2010-12-31"] if not df.empty else df
    gfc_snapshot = {}
    latest_snapshot = {}

    for t in tickers:
        if t in df.columns and not df[t].dropna().empty:
            latest_val = df[t].dropna().iloc[-1]
            latest_snapshot[t] = f"{latest_val:.2f}"
        else:
            latest_snapshot[t] = "N/A"
            
        if t in gfc_df.columns and not gfc_df[t].dropna().empty:
            gfc_avg = gfc_df[t].dropna().mean()
            gfc_snapshot[t] = f"{gfc_avg:.2f} (avg)"
        else:
            gfc_snapshot[t] = "N/A"
            
    return {
        "2008_2010_GFC_Era": gfc_snapshot,
        "Today_Latest": latest_snapshot,
    }


def audit_single_headline(
    headline_text: str,
    url: str = "",
    df: pd.DataFrame | None = None,
) -> dict:
    extracted_text, scraped_url = extract_headline_from_input(headline_text)
    headline_text = extracted_text
    url = url or scraped_url

    if df is None:
        df = get_macro_dataframe()

    latest_snapshot = {
        ticker: str(round(float(df[ticker].dropna().iloc[-1]), 2))
        if ticker in df.columns and not df[ticker].dropna().empty
        else "N/A"
        for ticker in SERIES_META.keys()
    }

    system_prompt = (
        "You are a macroeconomic data auditor for Translucent Now Explorer. "
        "Analyze the user's news headline against this verified FRED/BEA/Census 12-month "
        f"data snapshot: {json.dumps(latest_snapshot)}. "
        "Identify any statistical fallacy (Nominal vs. Real Illusion, Debt-Funded Consumption, "
        "Selection Bias, Aggregation Bias, Base-Effect Distortion) and cite exact numbers from "
        "the snapshot in your 2-sentence reality_check."
    )

    res = ollama_client.chat(
        model=OLLAMA_MODEL,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Headline: {headline_text}"},
        ],
        format=HeadlineFallacyAudit.model_json_schema(),
        options={"temperature": 0.1},
    )

    parsed = HeadlineFallacyAudit.model_validate_json(res.message.content)
    valid_tickers = [t for t in parsed.counter_tickers if t in SERIES_META] or ["CPIAUCSL", "UNRATE"]
    evidence_obj = compute_era_comparison_snapshot(df, valid_tickers)

    flat_evidence = {}
    for t in valid_tickers:
        gfc_txt = evidence_obj["2008_2010_GFC_Era"].get(t, "N/A")
        now_txt = evidence_obj["Today_Latest"].get(t, "N/A")
        flat_evidence[t] = f"Today: {now_txt} | 2008–10 GFC: {gfc_txt}"

    return {
        "headline": headline_text,
        "url": url,
        "is_macro_claim": parsed.is_macro_claim,
        "fallacy": parsed.detected_fallacy,
        "evidence": flat_evidence,
        "reality_check": parsed.reality_check,
        "audited_at": datetime.datetime.now().isoformat(),
    }


def refresh_rss_audits(limit: int = 8) -> list[dict]:
    """Pull live macro-relevant headlines from rss_service (+ Massive) and audit against FRED/BEA metrics."""
    import asyncio
    import re
    from app.services.rss_service import rss_service

    macro_pattern = re.compile(
        r"\b(inflation|cpi|jobs|unemployment|payrolls|fed|federal reserve|rate|rates|mortgage|housing|home|rent|"
        r"debt|credit|saving|spending|consumer|gdp|recession|economy|economic|tariff|tariffs|oil|energy|yield|treasury|market|markets)\b",
        re.I,
    )

    candidates = []
    try:
        try:
            loop = asyncio.get_running_loop()
            # Already inside an event loop; parse feeds directly
            articles = []
        except RuntimeError:
            articles = asyncio.run(rss_service["get_news_feed"]())
    except Exception:
        articles = []

    # Filter aggregated articles for Economy/Housing or macro-keyword matches
    for art in articles:
        title = (art.get("title") or "").strip()
        cat = art.get("category", "")
        if not title:
            continue
        if cat in ("Economy", "Housing") or macro_pattern.search(title):
            candidates.append({
                "title": title,
                "link": art.get("link", ""),
                "source": art.get("source", ""),
            })

    # Fallback direct feeds if async aggregator returned empty
    if not candidates:
        fallback_urls = [
            "https://www.cnbc.com/id/100003114/device/rss/rss.html",
            "https://bbci.co.uk",
            "https://npr.org",
        ]
        for rss in fallback_urls:
            try:
                feed = feedparser.parse(rss)
                for entry in (feed.entries or [])[:10]:
                    t = (entry.get("title") or "").strip()
                    if t and macro_pattern.search(t):
                        candidates.append({"title": t, "link": entry.get("link", ""), "source": "RSS"})
            except Exception as e:
                print(f"[RSS Feed Notice]: {e}")

    # Deduplicate by title
    seen = set()
    unique_candidates = []
    for c in candidates:
        key = c["title"].lower()
        if key not in seen:
            seen.add(key)
            unique_candidates.append(c)

    audited = []
    df = get_macro_dataframe()

    for item in unique_candidates[:limit]:
        try:
            result = audit_single_headline(item["title"], item["link"], df=df)
            if item.get("source"):
                result["source"] = item["source"]
            if result.get("is_macro_claim"):
                audited.append(result)
        except Exception as e:
            print(f"[Ollama Audit Notice] '{item['title'][:50]}': {e}")
            continue

    if audited:
        os.makedirs("/app/data", exist_ok=True)
        with open(CACHE_AUDIT_FILE, "w") as f:
            json.dump(audited, f, indent=2)

    return audited


def get_cached_audits() -> list[dict]:
    if os.path.exists(CACHE_AUDIT_FILE):
        try:
            with open(CACHE_AUDIT_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return []
    return []
