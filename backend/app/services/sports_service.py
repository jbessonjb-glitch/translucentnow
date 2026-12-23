import httpx
import asyncio
import time
import re
from typing import Dict, List

UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}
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
            r = await client.get(url, headers=UA)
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
    if not headlines: return f"It's a quiet news day for the {league_name}."
    prompt = f"Here are the latest headlines for the {league_name}:\n"
    for h in headlines[:5]:
        prompt += f"- {h['title']}\n"
    prompt += """
Write a 2-sentence conversational summary for a casual fan based ONLY on these headlines. 
Be specific. Mention actual teams, players, or events if they appear in the text. 
CRITICAL: Do not use generic sports cliches like 'injury bug', 'postseason push', or 'hot stove' unless the headlines explicitly mention injuries, playoffs, or trades. If the news is boring, just say it's a quiet day.
"""
    payload = {"model": "llama3", "prompt": prompt, "stream": False}
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post("http://localhost:11434/api/generate", json=payload)
            if resp.status_code == 200:
                return resp.json().get("response", "").strip()
    except Exception:
        pass
    return f"Latest buzz: {headlines[0]['title']}"

def _extract_team_drivers(standings_list, headlines):
    drivers = []
    if not headlines: return drivers
    team_map = {}
    for t in standings_list:
        name = t.get("team", "").lower()
        team_map[name] = t.get("record", "")
        parts = name.split()
        if len(parts) > 1: team_map[parts[-1]] = t.get("record", "")
            
    for h in headlines[:6]:
        title = h.get("title", "")
        if not title: continue
        name_match = re.search(r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b', title)
        if name_match:
            player_name = name_match.group(1)
            matched_team = "League Focus"
            matched_record = ""
            title_lower = title.lower()
            for team_key, record in team_map.items():
                if team_key in title_lower:
                    for t in standings_list:
                        if team_key in t.get("team", "").lower() or t.get("team", "").lower().endswith(team_key):
                            matched_team = t.get("team", "")
                            matched_record = record
                            break
                    if matched_team != "League Focus": break
            drivers.append({"team": matched_team, "record": matched_record, "player": player_name, "context": title})
            
    seen = set()
    unique_drivers = []
    for d in drivers:
        if d["player"] not in seen and len(d["player"]) > 3:
            seen.add(d["player"])
            unique_drivers.append(d)
    return unique_drivers[:4]

def _parse_headlines(data, limit):
    out = []
    if not isinstance(data, dict): return out
    for a in (data.get("articles") or [])[:limit]:
        out.append({"title": a.get("headline", ""), "link": (a.get("links", {}).get("web", {}) or {}).get("href", ""), "source": "ESPN"})
    return out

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
