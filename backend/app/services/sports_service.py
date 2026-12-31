import httpx
import asyncio
import time
import re
from typing import Dict, List

UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36", "Accept": "application/json"}
SEM = asyncio.Semaphore(4)

LEAGUES = {
    "nfl": {"sport": "football", "league": "nfl", "name": "NFL"},
    "nba": {"sport": "basketball", "league": "nba", "name": "NBA"},
    "mlb": {"sport": "baseball", "league": "mlb", "name": "MLB"},
    "nhl": {"sport": "hockey", "league": "nhl", "name": "NHL"},
    "soccer": {"sport": "soccer", "league": "eng.1", "name": "Soccer"},
    "tennis": {"sport": "tennis", "league": "atp", "name": "Tennis"},
    "golf": {"sport": "golf", "league": "pga", "name": "Golf"},
    "ufc": {"sport": "mma", "league": "ufc", "name": "UFC/MMA"},
    "wnba": {"sport": "basketball", "league": "wnba", "name": "WNBA"},
    "f1": {"sport": "racing", "league": "f1", "name": "F1"},
}

INDIVIDUAL_SPORTS = ["tennis", "golf", "ufc"]

_CACHE = {}
def _cache_get(key, ttl):
    if key in _CACHE and time.time() - _CACHE[key][0] < ttl: return _CACHE[key][1]
    return None
def _cache_set(key, data):
    _CACHE[key] = (time.time(), data)

def _news_url(cfg):  return f"https://site.api.espn.com/apis/site/v2/sports/{cfg['sport']}/{cfg['league']}/news"
def _standings_url(cfg): return f"https://site.api.espn.com/apis/v2/sports/{cfg['sport']}/{cfg['league']}/standings"
def _rankings_url(cfg): return f"https://site.api.espn.com/apis/site/v2/sports/{cfg['sport']}/{cfg['league']}/rankings"

async def _get_json(client, url):
    async with SEM:
        try:
            r = await client.get(url, headers=UA, follow_redirects=True)
            r.raise_for_status()
            return r.json()
        except Exception:
            return None

def _parse_records(data):
    out = []
    if not isinstance(data, dict): return out
    for child in (data.get("children") or []):
        for e in (child.get("standings", {}) or {}).get("entries", []) or []:
            name = (e.get("team") or {}).get("displayName", "")
            if not name: continue
            stats = e.get("stats", []) or []
            rec = ""
            w = next((s for s in stats if s.get("name") in ("wins", "WINS")), None)
            l = next((s for s in stats if s.get("name") in ("losses", "LOSSES")), None)
            if w and l: rec = f"{w.get('displayValue', '')}-{l.get('displayValue', '')}"
            elif stats: rec = stats[0].get("displayValue", "")
            out.append({"team": name, "record": rec})
    return out

# FIXED: Matches the exact top-level ESPN rankings structure
def _parse_rankings(data):
    out = []
    if not isinstance(data, dict): return out
    try:
        rankings_list = data.get("rankings") or []
        if not rankings_list: return out
        
        # The actual players are in the 'ranks' array of the first item
        ranks = rankings_list[0].get("ranks") or []
        
        for r in ranks[:10]:
            ath = r.get("athlete") or {}
            # Try displayName, then fullName, then shortName
            name = ath.get("displayName") or ath.get("fullName") or ath.get("shortName") or "Unknown"
            rank = r.get("current", "?")
            points = r.get("points", "")
            
            stat = f"#{rank}"
            if points:
                stat += f" ({points} pts)"
                
            out.append({"team": name, "record": stat})
    except Exception:
        pass
    return out

async def _get_ollama_summary(headlines, league_name):
    if not headlines:
        return f"Quiet news cycle across {league_name}; live standings and schedules remain active."
    top_titles = [h.get("title", "").strip() for h in headlines[:3] if h.get("title")]
    try:
        from app.core.agent_loop import _get_client
        client = _get_client()
        if client is not None and top_titles:
            resp = await asyncio.wait_for(
                client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=[
                        {"role": "system", "content": "Write a crisp 2-sentence sports briefing based strictly on the provided headlines."},
                        {"role": "user", "content": f"League: {league_name}\nHeadlines:\n" + "\n".join(f"- {t}" for t in top_titles)},
                    ],
                    temperature=0.2,
                    max_tokens=120,
                ),
                timeout=4.0,
            )
            txt = (resp.choices[0].message.content or "").strip()
            if txt:
                return txt
    except Exception:
        pass
    return f"Top {league_name} developments: " + "; ".join(top_titles[:2]) + "."

def _parse_headlines(data, limit=10):
    out = []
    if not isinstance(data, dict):
        return out
    for a in (data.get("articles") or [])[:limit]:
        title = (a.get("headline") or a.get("title") or "").strip()
        if not title:
            continue
        link = ((a.get("links") or {}).get("web") or {}).get("href") or ""
        source = a.get("source") or "ESPN"
        out.append({"title": title, "link": link, "source": source})
    return out

def _extract_team_drivers(records, headlines):
    drivers = []
    for r in (records or [])[:4]:
        drivers.append({"label": r.get("team", "Team"), "detail": f"Record / Rank: {r.get('record', 'Active')}"})
    for h in (headlines or [])[:3]:
        drivers.append({"label": "Wire Catalyst", "detail": h.get("title", "")})
    return drivers

async def get_trending():
    cached = _cache_get("trending", 1800)
    if cached: return cached
    items = []
    async with httpx.AsyncClient(timeout=8.0) as client:
        for slug, cfg in LEAGUES.items():
            data = await _get_json(client, _news_url(cfg))
            for h in _parse_headlines(data, 2): items.append({**h, "league": cfg.get("name", slug)})
    seen, out = set(), []
    for it in items:
        if it["title"] and it["title"] not in seen:
            seen.add(it["title"]); out.append(it)
        if len(out) >= 14: break
    if not out:
        try:
            import re as _re
            from app.services.rss_service import rss_service
            fetch_fn = rss_service["fetch_all_feeds"] if isinstance(rss_service, dict) else rss_service.fetch_all_feeds
            all_arts = await fetch_fn()
            sports_re = _re.compile(
                r"\b(nfl|nba|mlb|nhl|wnba|ufc|mma|pga|atp|wta|f1|formula 1|premier league|champions league|la liga|real madrid|barcelona|arsenal|liverpool|manchester|broncos|nuggets|avalanche|rockies|chiefs|bills|ravens|lions|eagles|49ers|cowboys|celtics|lakers|knicks|dodgers|yankees|quarterback|touchdown|home run|hat trick|playoffs|super bowl|world series|stanley cup)\b",
                _re.I,
            )
            for a in all_arts:
                cat = (a.get("category") or "").strip().lower()
                title = (a.get("title") or "").strip()
                if title and (cat == "sports" or sports_re.search(title)):
                    out.append({"title": title, "link": a.get("link") or "", "source": a.get("source") or "Sports Wire", "league": "Sports"})
                if len(out) >= 12:
                    break
        except Exception:
            pass
    _cache_set("trending", out)
    return out

async def get_deep_dive(slug):
    cfg = LEAGUES.get(slug)
    if not cfg: return {"league": slug, "records": [], "headlines": [], "drivers": [], "summary": ""}
    ck = f"dive_{slug}"
    cached = _cache_get(ck, 600)
    if cached: return cached
    
    async with httpx.AsyncClient(timeout=8.0) as client:
        nw = await _get_json(client, _news_url(cfg))
        
        if slug in INDIVIDUAL_SPORTS:
            raw_data = await _get_json(client, _rankings_url(cfg))
            records = _parse_rankings(raw_data)
        else:
            raw_data = await _get_json(client, _standings_url(cfg))
            records = _parse_records(raw_data)

    headlines = _parse_headlines(nw, 10)
    if not headlines:
        try:
            import re as _re
            from app.services.rss_service import rss_service
            fetch_fn = rss_service["fetch_all_feeds"] if isinstance(rss_service, dict) else rss_service.fetch_all_feeds
            all_arts = await fetch_fn()
            league_kw = {
                "nfl": r"\b(nfl|quarterback|touchdown|broncos|chiefs|bills|ravens|lions|eagles|49ers|cowboys|super bowl)\b",
                "nba": r"\b(nba|basketball|nuggets|celtics|lakers|knicks|thunder|cavaliers|three-pointer)\b",
                "mlb": r"\b(mlb|baseball|home run|pitcher|rockies|dodgers|yankees|braves|world series)\b",
                "nhl": r"\b(nhl|hockey|hat trick|avalanche|panthers|oilers|rangers|stanley cup)\b",
                "soccer": r"\b(soccer|premier league|champions league|la liga|real madrid|barcelona|arsenal|liverpool|manchester|fifa)\b",
                "tennis": r"\b(tennis|atp|wta|wimbledon|us open|french open|australian open|grand slam)\b",
                "golf": r"\b(golf|pga|masters|ryder cup|lpga|birdie)\b",
                "ufc": r"\b(ufc|mma|heavyweight|lightweight|knockout|octagon)\b",
                "wnba": r"\b(wnba|caitlin clark|a'ja wilson|liberty|aces|fever)\b",
                "f1": r"\b(f1|formula 1|grand prix|verstappen|hamilton|ferrari|mclaren)\b",
            }.get(slug.lower(), r"\b(nfl|nba|mlb|nhl|soccer|ufc|pga|tennis|f1)\b")
            pat = _re.compile(league_kw, _re.I)
            for a in all_arts:
                title = (a.get("title") or "").strip()
                if title and pat.search(title):
                    headlines.append({"title": title, "link": a.get("link") or "", "source": a.get("source") or "Sports Wire"})
                if len(headlines) >= 8:
                    break
        except Exception:
            pass
    summary = await _get_ollama_summary(headlines, cfg["name"])
    
    res = {
        "league": cfg["name"],
        "records": records[:10],
        "headlines": headlines,
        "drivers": _extract_team_drivers(records, headlines),
        "summary": summary 
    }
    _cache_set(ck, res)
    return res

sports_service = {"get_trending": get_trending, "get_deep_dive": get_deep_dive, "LEAGUES": LEAGUES}
