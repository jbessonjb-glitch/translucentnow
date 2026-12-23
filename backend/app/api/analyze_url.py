import re
import httpx
from fastapi import APIRouter, Depends, HTTPException
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/analyze", tags=["analyze"])

LOADED = ["shocking","disaster","catastrophic","outrage","scandal","allegedly","claimed",
          "admitted","failed","crisis","chaos","radical","extreme","disastrous","controversial",
          "bombshell","furious","outrageous","slam","blast","slash","gut","destroy","collapse",
          "meltdown","abysmal","fiasco","blowup","spiral","plummet","soar","surge","plunge",
          "horror","nightmare","disgrace","humiliation","betrayal","cover-up","whitewash",
          "fear","panic","threat","danger","alarm","hysteria","ridiculous","absurd","bizarre"]
POS = ["good","great","strong","positive","improve","gain","rise","win","success","benefit",
       "boost","growth","record","best","excellent","support","advance","progress","stable"]
NEG = ["bad","weak","negative","decline","loss","fall","fail","hurt","risk","drop","worse",
       "struggle","slump","threaten","damage","cost","cut","layoff","deficit","worsen"]

def _score(text):
    words = re.findall(r"[A-Za-z']+", text.lower())
    n = max(len(words), 1)
    loaded_hits = [w for w in words if w in LOADED]
    pos = sum(1 for w in words if w in POS)
    neg = sum(1 for w in words if w in NEG)
    subjectivity = round(min(1.0, len(loaded_hits) / n * 6 + 0.05), 2)
    polarity = round((pos - neg) / max(pos + neg, 1), 2)
    risk = min(100, len(loaded_hits) * 8 + int(subjectivity * 40))
    level = "HIGH" if risk >= 60 else "MEDIUM" if risk >= 30 else "LOW"
    flagged = list(dict.fromkeys(loaded_hits))[:12]
    return {"bias_risk_score": risk, "risk_level": level,
            "subjectivity_score": subjectivity, "polarity_score": polarity,
            "flagged_subjective_phrases": flagged}

@router.post("/url")
async def analyze_url(payload: dict, current_user: dict = Depends(get_current_user)):
    url = (payload.get("url") or "").strip()
    if not url.startswith("http"):
        raise HTTPException(status_code=400, detail="Invalid URL.")
    try:
        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
            r = await client.get(url, headers={"User-Agent": "Mozilla/5.0"})
            r.raise_for_status()
            html = r.text
        paras = re.findall(r"<p[^>]*>(.*?)</p>", html, re.DOTALL | re.IGNORECASE)
        clean = [re.sub(r"<[^>]+>", " ", p).strip() for p in paras]
        article = " ".join(p for p in clean if len(p) > 50)
        if len(article) < 100:
            raise HTTPException(status_code=400, detail="Could not extract article text (paywall or JS-heavy site).")
        return {"bias_analysis": _score(article), "source_url": url, "word_count": len(article.split())}
    except httpx.HTTPStatusError:
        raise HTTPException(status_code=400, detail="Site blocked the request.")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
