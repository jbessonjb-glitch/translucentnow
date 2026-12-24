import asyncio
from fastapi import APIRouter
from app.services.rss_service import rss_service

router = APIRouter(prefix="/api/news", tags=["news"])

import urllib.parse
from app.services.rss_service import _parse_feed, _cache_get, _cache_set

_CITY_FEEDS = {
    "denver": [
        ("Denverite", "https://denverite.com", "Community Events"),
        ("Westword Denver", "https://westword.com", "Community Events"),
        ("303 Magazine", "https://303magazine.com", "Community Events"),
    ],
    "san francisco": [
        ("KQED Arts & Culture", "https://kqed.org", "Community Events"),
        ("Broke-Ass Stuart", "https://brokeassstuart.com", "Community Events"),
    ],
    "new york": [
        ("Gothamist", "https://gothamist.com", "Community Events"),
        ("BrooklynVegan", "https://brooklynvegan.com", "Community Events"),
    ],
}

def _fetch_city_articles(city: str) -> list:
    clean_city = (city or "Denver").strip()
    ck = f"city_local_v2_{clean_city.lower()}"
    cached = _cache_get(ck, 300)
    if cached:
        return cached

    out = []
    for src, url, cat in _CITY_FEEDS.get(clean_city.lower(), []):
        items = _parse_feed(src, url, cat, limit=4)
        for it in items:
            it["local_city"] = clean_city
            out.append(it)

    for query_suffix, cat in [("community events festivals concerts this week when:7d", "Community Events"), ("farmers market art walk local shows when:7d", "Community Events")]:
        q = urllib.parse.quote(f"{clean_city} {query_suffix}")
        g_url = f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"
        items = _parse_feed(f"{clean_city} Local", g_url, cat, limit=3)
        for it in items:
            if " - " in it["title"]:
                parts = it["title"].rsplit(" - ", 1)
                it["title"] = parts[0].strip()
                it["source"] = parts[1].strip()
            it["local_city"] = clean_city
            out.append(it)

    if out:
        _cache_set(ck, out)
    return out

@router.get("/feed")
async def get_news_feed(city: str = "Denver"):
    """Fetch aggregated news feed enriched with dynamic geo-local arts & community stories."""
    base_articles = await rss_service["fetch_all_feeds"]()
    local_articles = await asyncio.to_thread(_fetch_city_articles, city)
    # Interleave local articles near the top so Entertainment & Books and Independent & Community feel alive
    merged = list(base_articles)
    for idx, loc in enumerate(local_articles):
        insert_pos = min(len(merged), 2 + idx * 3)
        merged.insert(insert_pos, loc)
    return {"articles": merged, "city": city}

from pydantic import BaseModel
from fastapi import BackgroundTasks
from app.services.fallacy_engine import audit_single_headline, get_cached_audits, refresh_rss_audits

class HeadlineInput(BaseModel):
    headline: str
    url: str = ""

@router.get("/audited-feed")
async def read_audited_feed(background_tasks: BackgroundTasks):
    audits = get_cached_audits()
    if not audits:
        background_tasks.add_task(refresh_rss_audits, 5)
    return {"items": audits}

@router.post("/audit-headline")
async def manual_audit_headline(payload: HeadlineInput):
    return audit_single_headline(payload.headline, payload.url)
