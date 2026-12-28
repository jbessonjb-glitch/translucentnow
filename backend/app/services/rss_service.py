from app.services.verb_taxonomy import analyze_verbs
import feedparser
feedparser.USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
import re
import time
from itertools import zip_longest
from typing import List, Dict
import os
import httpx

LOADED = [
    "shocking", "disaster", "catastrophic", "outrage", "scandal", "allegedly", "claimed",
    "admitted", "failed", "crisis", "chaos", "radical", "extreme", "disastrous", "controversial",
    "bombshell", "furious", "outrageous", "slam", "blast", "slash", "gut", "destroy", "collapse",
    "meltdown", "abysmal", "fiasco", "blowup", "spiral", "plummet", "soar", "surge", "plunge",
    "horror", "nightmare", "disgrace", "humiliation", "betrayal", "cover-up", "whitewash",
    "fear", "panic", "threat", "danger", "alarm", "hysteria", "ridiculous", "absurd", "bizarre"
]

POS = [
    "good", "great", "strong", "positive", "improve", "gain", "rise", "win", "success", "benefit",
    "boost", "growth", "record", "best", "excellent", "support", "advance", "progress", "stable",
    "rally", "rebound", "recovery", "expansion", "surplus", "profit", "profitable", "bullish",
    "outperform", "upgrade", "breakthrough", "innovation", "stimulus", "hiring", "boom", "easing",
    "disinflation", "resilient", "optimism", "stabilize", "soaring", "climbs", "jumps", "beats"
]

NEG = [
    "bad", "weak", "negative", "decline", "loss", "fall", "fail", "hurt", "risk", "drop", "worse",
    "struggle", "slump", "threaten", "damage", "cost", "cut", "layoff", "layoffs", "deficit", "worsen",
    "recession", "inflation", "stagflation", "downturn", "contraction", "bearish", "selloff",
    "default", "bankruptcy", "debt", "tightening", "hike", "tariff", "tariffs", "sanctions",
    "unemployment", "shortage", "disruption", "volatility", "tumble", "sinks", "lawsuit", "probe",
    "investigation", "shutdown", "vulnerability", "vulnerabilities", "breach", "attack", "war"
]

MACRO_KEYWORDS = {
    "Monetary Policy & Rates": ["fed", "federal reserve", "interest rate", "rate cut", "rate hike", "treasury", "yield", "central bank", "ecb", "boe"],
    "Inflation & Labor": ["inflation", "cpi", "ppi", "jobs", "unemployment", "payrolls", "wages", "labor", "cost of living", "consumer spending"],
    "Trade & Supply Chain": ["tariff", "tariffs", "trade", "export", "import", "supply chain", "strait of hormuz", "shipping", "semiconductor", "chips"],
    "Fiscal & Regulation": ["sec", "congress", "senate", "bill", "regulation", "antitrust", "tax", "budget", "shutdown", "permits", "permitting"],
    "AI & Cyber Risk": ["ai", "artificial intelligence", "cryptography", "quantum", "cyber", "hack", "security", "open-source", "compute"],
    "Energy & Commodities": ["oil", "gas", "energy", "opec", "power", "grid", "nuclear", "renewable", "gold", "bitcoin", "crypto"]
}

def _analyze_article(text: str) -> Dict:
    if not text:
        return {
            "bias_score": 0,
            "risk_level": "LOW",
            "sentiment": "NEUTRAL",
            "sentiment_score": 0,
            "macro_themes": [],
        }

    lower_text = text.lower()
    words = re.findall(r"[A-Za-z'-]+", lower_text)
    n = max(len(words), 1)

    loaded_hits = [w for w in words if w in LOADED]
    pos_hits = sum(1 for w in words if w in POS)
    neg_hits = sum(1 for w in words if w in NEG)

    risk = min(100, len(loaded_hits) * 10 + int((pos_hits + neg_hits) / n * 25))
    level = "HIGH" if risk >= 60 else "MEDIUM" if risk >= 30 else "LOW"

    net_sentiment = pos_hits - neg_hits
    sentiment = "BULLISH / POSITIVE" if net_sentiment > 0 else "BEARISH / NEGATIVE" if net_sentiment < 0 else "NEUTRAL"

    macro_themes = [
        theme for theme, keywords in MACRO_KEYWORDS.items()
        if any(re.search(rf"\b{re.escape(kw)}\b", lower_text) for kw in keywords)
    ]

    v_rep = analyze_verbs(text)
    top_v = v_rep["matched_verbs"][0] if v_rep["matched_verbs"] else None
    risk = min(100, risk + v_rep["escalation_points"])
    level = "HIGH" if risk >= 60 else "MEDIUM" if risk >= 30 else "LOW"

    return {
        "bias_score": risk,
        "risk_level": level,
        "sentiment": sentiment,
        "sentiment_score": net_sentiment,
        "macro_themes": macro_themes,
        "detected_sector": v_rep["detected_sector"],
        "top_verb": top_v,
        "verb_heat": "SENSATIONAL" if (top_v and top_v["intensity"] == 3) else ("EMPHATIC" if (top_v and top_v["intensity"] == 2) else "MEASURED"),
    }

def _sanitize_url(url: str) -> str:
    if not url:
        return url
    u = url.strip()
    u = re.sub(r"^(?:https?://)+", "https://", u)
    return u

def _u(host: str, path: str) -> str:
    clean_host = re.sub(r"^https?://+", "", host.strip()).strip("/")
    clean_path = path.strip().lstrip("/")
    if not clean_host:
        url = f"https://{clean_path}"
    else:
        url = f"https://{clean_host}/{clean_path}"
    return re.sub(r"https?://\s*https?://", "https://", url)
FEEDS = {
    "Rates & Fed": [
        ("Federal Reserve & Rates Wire", _u("news" + ".google.com", "rss/search?q=Federal+Reserve+interest+rates+SOFR+Treasury+yields+inflation+CPI&hl=en-US&gl=US&ceid=US:en")),
        ("CNBC Bonds & Fed", _u("www" + ".cnbc.com", "id/20910258/device/rss/rss.html")),
    ],
    "Markets": [
        ("CNBC Markets", _u("www" + ".cnbc.com", "id/15839069/device/rss/rss.html")),
        ("Wall Street & Equities Wire", _u("news" + ".google.com", "rss/search?q=stock+market+S%26P+500+Nasdaq+Wall+Street+earnings&hl=en-US&gl=US&ceid=US:en")),
    ],
    "Economy": [
        ("CNBC Top News", _u("www" + ".cnbc.com", "id/100003114/device/rss/rss.html")),
        ("BBC Business", _u("feeds" + ".bbci.co.uk", "news/business/rss.xml")),
        ("The Guardian Business", _u("www" + ".theguardian.com", "us/business/rss")),
        ("Yahoo Finance", "https://news.google.com/rss/search?q=site:finance.yahoo.com&hl=en-US&gl=US&ceid=US:en"),
    ],
    "Tech": [
        ("TechCrunch", _u("techcrunch.com", "feed/")),
        ("The Verge", _u("www" + ".theverge.com", "rss/index.xml")),
        ("The Guardian Tech", _u("www" + ".theguardian.com", "us/technology/rss")),
    ],
    "World": [
        ("BBC World", _u("feeds" + ".bbci.co.uk", "news/world/rss.xml")),
        ("NPR World", _u("feeds" + ".npr.org", "1004/rss.xml")),
        ("The Guardian World", _u("www" + ".theguardian.com", "world/rss")),
        ("The Guardian US", _u("www" + ".theguardian.com", "us-news/rss")),
        ("Al Jazeera", _u("www" + ".aljazeera.com", "xml/rss/all.xml")),
        ("Yahoo News", "https://news.google.com/rss/search?q=site:www.yahoo.com/news&hl=en-US&gl=US&ceid=US:en"),
        ("MSNBC", "https://news.google.com/rss/search?q=site:msnbc.com&hl=en-US&gl=US&ceid=US:en"),
    ],
    "Housing": [
        ("US Housing & Mortgage Wire", _u("news" + ".google.com", "rss/search?q=housing+market+mortgage+rates+home+prices+real+estate&hl=en-US&gl=US&ceid=US:en")),
        ("Commercial Real Estate & REIT Wire", _u("news" + ".google.com", "rss/search?q=commercial+real+estate+REIT+homebuilders+rental+market+Freddie+Mac&hl=en-US&gl=US&ceid=US:en")),
    ],
    "Sports": [
        ("ESPN", _u("www" + ".espn.com", "espn/rss/news")),
        ("BBC Sport", _u("feeds" + ".bbci.co.uk", "sport/rss.xml")),
    ],
    "Entertainment": [
        ("Variety", _u("variety.com", "feed/")),
        ("The Hollywood Reporter", _u("www" + ".hollywoodreporter.com", "feed/")),
        ("The Guardian Culture", _u("www" + ".theguardian.com", "us/culture/rss")),
        ("NPR Pop Culture", _u("feeds" + ".npr.org", "1008/rss.xml")),
    ],
    "Community Events": [
        ("Civic & Neighborhood Gatherings", _u("news" + ".google.com", "rss/search?q=community+events+farmers+market+art+walk+town+hall+when:7d&hl=en-US&gl=US&ceid=US:en")),
        ("NPR Arts & Community", _u("feeds" + ".npr.org", "1045/rss.xml")),
    ],
}

from app.core.config import get_settings





GUARDIAN_API_KEY = os.getenv("GUARDIAN_API_KEY") or getattr(get_settings(), "guardian_api_key", "")

async def _fetch_guardian_business_news(limit: int = 18) -> List[Dict]:
    """Fetch US Business, Markets & Housing coverage from The Guardian Open Platform API."""
    api_key = (os.getenv("GUARDIAN_API_KEY") or GUARDIAN_API_KEY or "").strip()
    if not api_key:
        return []

    url = _u("https://guardianapis.com", "search")
    params = {
        "section": "business",
        "q": "US economy OR Federal Reserve OR Wall Street OR housing OR inflation OR markets",
        "show-fields": "trailText",
        "order-by": "newest",
        "page-size": limit,
        "api-key": api_key,
    }

    out: List[Dict] = []
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        for item in (data.get("response") or {}).get("results", []):
            title = re.sub(r"\s*https?://\S+", "", (item.get("webTitle") or "")).strip()
            if not title:
                continue
            if re.search(
                r"(\bsign up\b|\bnewsletter\b|\bsubscribe now\b|\bsubscribe to\b|\bget our daily\b|\bjoin our mailing list\b)",
                title,
                re.I,
            ):
                continue

            fields = item.get("fields") or {}
            summary = re.sub(r"<[^>]+>", "", fields.get("trailText") or "").strip()[:240]
            cat = (
                "Housing"
                if re.search(r"\b(housing|home|homes|mortgage|rent|rental|real estate|property)\b", f"{title} {summary}", re.I)
                else "Economy"
            )
            analysis = _analyze_article(f"{title} {summary}")

            out.append({
                "title": title,
                "summary": summary,
                "link": item.get("webUrl", ""),
                "source": "The Guardian (US Business)",
                "published_at": item.get("webPublicationDate"),
                "feed_provider": "Guardian Open Platform API",
                "category": cat,
                "bias_score": analysis["bias_score"],
                "risk_level": analysis["risk_level"],
                "sentiment": analysis["sentiment"],
                "impact_direction": analysis.get("impact_direction", "SPLIT"),
                "sentiment_reasoning": "",
                "tailwind": analysis.get("tailwind"),
                "headwind": analysis.get("headwind"),
                "macro_themes": analysis["macro_themes"],
                "detected_sector": analysis.get("detected_sector"),
                "linked_metrics": analysis.get("linked_metrics", []),
                "top_verb": analysis.get("top_verb"),
                "verb_heat": analysis.get("verb_heat", "MEASURED"),
            })
    except Exception as e:
        print(f"⚠️ GUARDIAN API NOTICE: {e}")

    return out

MASSIVE_API_KEY = os.getenv("MASSIVE_API_KEY") or get_settings().massive_api_key

async def _fetch_massive_news(limit: int = 15) -> List[Dict]:
    """Fetch financial & market news from Massive API with full source provenance."""
    if not MASSIVE_API_KEY:
        return []

    url = _u("https://massive.com", "v2/reference/news")
    params = {"limit": limit, "order": "desc", "sort": "published_utc"}
    headers = {"Authorization": f"Bearer {MASSIVE_API_KEY}"}

    out = []
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp.raise_for_status()
            data = resp.json()

        for item in data.get("results", []):
            title = (item.get("title") or "").strip()
            if not title:
                continue
            if re.search(
                r"(\bsign up\b|\bnewsletter\b|\bsubscribe now\b|\bsubscribe to\b|\bget our daily\b|\bjoin our mailing list\b)",
                title,
                re.I,
            ):
                continue
            if re.search(
                r"(\bsign up\b|\bnewsletter\b|\bsubscribe now\b|\bsubscribe to\b|\bget our daily\b|\bjoin our mailing list\b)",
                title,
                re.I,
            ):
                continue
            if re.search(
                r"(\bsign up\b|\bnewsletter\b|\bsubscribe now\b|\bget our daily\b|\bjoin our mailing list\b)",
                title,
                re.I,
            ):
                continue
            if re.search(
                r"(\bnewsletter\b.*\bsign\s*up\b|\bsign\s*up\s+for\b|\bsubscribe\s+to\b|\btv\s+schedule\b|\bwatch\s+live\b|\bpodcast\s+schedule\b)",
                title,
                re.I,
            ):
                continue
            if category == "Housing" and not re.search(
                r"\b(housing|home|homes|homebuilder|mortgage|real estate|property|rent|rental|reit|condo|apartment|commercial real estate|cre|foreclosure|zillow|redfin|freddie mac|fannie mae|homeowner|landlord|case-shiller)\b",
                f"{title} {summary}",
                re.I,
            ):
                continue

            summary = re.sub(r"<[^>]+>", "", item.get("description") or "").strip()[:240]
            publisher = (item.get("publisher") or {}).get("name") or "Massive News"
            tickers = item.get("tickers") or []
            insights = item.get("insights") or []

            analysis = _analyze_article(f"{title} {summary}")
            api_sentiment = insights[0].get("sentiment", "").upper() if insights else ""
            sentiment_reason = insights[0].get("sentiment_reasoning", "") if insights else ""

            out.append({
                "title": title,
                "summary": summary,
                "link": item.get("article_url", ""),
                "source": publisher,
                "published_at": item.get("published_utc"),
                "feed_provider": "Massive API",
                "category": "Economy",
                "tickers": tickers[:5],
                "bias_score": analysis["bias_score"],
                "risk_level": analysis["risk_level"],
                "sentiment": api_sentiment or analysis["sentiment"],
                "impact_direction": analysis.get("impact_direction", "SPLIT"),
                "sentiment_reasoning": sentiment_reason,
                "tailwind": analysis.get("tailwind"),
                "headwind": analysis.get("headwind"),
                "macro_themes": analysis["macro_themes"],
                "detected_sector": analysis.get("detected_sector"),
                "linked_metrics": analysis.get("linked_metrics", []),
                "top_verb": analysis.get("top_verb"),
                "verb_heat": analysis.get("verb_heat", "MEASURED"),
            })
    except Exception as e:
        print(f"❌ MASSIVE API ERROR: {e}")

    return out


_REFRESHING_FEED = False

async def _build_full_feed() -> List[Dict]:
    import asyncio

    tasks = []
    task_meta = []
    for category, sources in FEEDS.items():
        for source_name, url in sources:
            per_feed_limit = 5 if source_name.startswith("BBC") else 10
            tasks.append(asyncio.to_thread(_parse_feed, source_name, url, category, per_feed_limit))
            task_meta.append((category, source_name))

    results = await asyncio.gather(*tasks, return_exceptions=True)

    cat_source_lists: Dict[str, List[List[Dict]]] = {}
    for (category, _), res in zip(task_meta, results):
        if isinstance(res, list) and res:
            cat_source_lists.setdefault(category, []).append(res)

    by_category: List[List[Dict]] = []
    for category, src_lists in cat_source_lists.items():
        interleaved = [
            item
            for grp in zip_longest(*src_lists)
            for item in grp
            if item is not None
        ]
        if interleaved:
            by_category.append(interleaved)

    # Pull Guardian US Business & Massive API articles and weave into round-robin mix
    guardian_articles = await _fetch_guardian_business_news(limit=18)
    if guardian_articles:
        by_category.insert(0, guardian_articles)

    # Pull Massive API articles and weave them into the round-robin mix
    massive_articles = await _fetch_massive_news(limit=15)
    if massive_articles:
        by_category.insert(0, massive_articles)

    import hashlib
    raw_articles = [
        item
        for group in zip_longest(*by_category)
        for item in group
        if item is not None
    ]

    seen_hashes = set()
    articles = []
    for art in raw_articles:
        norm_title = re.sub(r"[^a-z0-9]+", " ", (art.get("title") or "").lower()).strip()
        pub_bucket = str(art.get("published_at") or art.get("published") or "")[:10]
        dedup_hash = hashlib.sha256(f"{norm_title}|{pub_bucket}".encode("utf-8")).hexdigest()[:16]
        if norm_title and dedup_hash not in seen_hashes:
            seen_hashes.add(dedup_hash)
            art["dedup_hash"] = dedup_hash
            articles.append(art)

    _cache_set("full_feed", articles)
    return articles




async def get_news_feed() -> List[Dict]:
    import asyncio
    global _REFRESHING_FEED
    entry = _CACHE.get("full_feed")
    if entry:
        ts, data = entry
        age = time.time() - ts
        if age < 600:
            return data
        if not _REFRESHING_FEED:
            _REFRESHING_FEED = True
            async def _bg():
                global _REFRESHING_FEED
                try:
                    await _build_full_feed()
                finally:
                    _REFRESHING_FEED = False
            asyncio.create_task(_bg())
        return data
    return await _build_full_feed()

async def fetch_all_feeds() -> List[Dict]:
    return await get_news_feed()


rss_service = {
    "get_news_feed": get_news_feed,
    "fetch_all_feeds": fetch_all_feeds,
    "FEEDS": FEEDS,
}

_CACHE: Dict[str, tuple] = {}

def _cache_get(key, ttl):
    if key in _CACHE and time.time() - _CACHE[key][0] < ttl:
        return _CACHE[key][1]
    return None

def _cache_set(key, data):
    _CACHE[key] = (time.time(), data)

def _parse_feed(source_name: str, url: str, category: str, limit: int = 12) -> List[Dict]:
    out = []
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept": "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        }
        clean_url = _sanitize_url(url)
        with httpx.Client(timeout=6.0, follow_redirects=True, headers=headers) as client:
            resp = client.get(clean_url)
            resp.raise_for_status()
            feed = feedparser.parse(resp.text)
        for entry in (feed.entries or [])[:limit]:
            title = entry.get("title", "").strip()
            summary = entry.get("summary", entry.get("description", "")).strip()
            summary = re.sub(r"<[^>]+>", "", summary)[:240]
            link = entry.get("link", "")
            if not title:
                continue

            analysis = _analyze_article(f"{title} {summary}")
            out.append({
                "title": title,
                "summary": summary,
                "link": link,
                "source": source_name,
                "category": category,
                "bias_score": analysis["bias_score"],
                "risk_level": analysis["risk_level"],
                "sentiment": analysis["sentiment"],
                "sentiment_score": analysis["sentiment_score"],
                "macro_themes": analysis["macro_themes"],
                "detected_sector": analysis.get("detected_sector"),
                "top_verb": analysis.get("top_verb"),
                "verb_heat": analysis.get("verb_heat", "MEASURED"),
            })
    except Exception as e:
        print(f"❌ RSS ERROR for {source_name} ({url}): {e}")
    return out

async def get_news_feed() -> List[Dict]:
    cached = _cache_get("full_feed", 60)
    if cached:
        return cached

    by_category: List[List[Dict]] = []
    for category, sources in FEEDS.items():
        cat_articles = []
        for source_name, url in sources:
            cat_articles.extend(_parse_feed(source_name, url, category, limit=12))
        if cat_articles:
            by_category.append(cat_articles)

    # Interleave categories round-robin so "All" mixes Sports, Tech, World, Entertainment, etc.
    articles = [
        item
        for group in zip_longest(*by_category)
        for item in group
        if item is not None
    ]

    _cache_set("full_feed", articles)
    return articles

async def fetch_all_feeds() -> List[Dict]:
    return await get_news_feed()

rss_service = {
    "get_news_feed": get_news_feed,
    "fetch_all_feeds": fetch_all_feeds,
    "FEEDS": FEEDS,
}
