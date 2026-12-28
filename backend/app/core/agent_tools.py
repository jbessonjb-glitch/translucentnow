import asyncio
import inspect
import json
import logging
import re
from typing import Any, Dict, List

logger = logging.getLogger("translucent.agent_tools")

TOOL_SCHEMAS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_live_news",
            "description": "Search the live aggregated news feed for specific topics, cities, or events with framing scores.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "The search query, e.g., 'Denver housing market' or 'Fed rates'"}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_market_data",
            "description": "Get live stock, index, or sector telemetry. Use for tickers like AAPL, NVDA, SPY or sectors like tech, economy, housing.",
            "parameters": {
                "type": "object",
                "properties": {
                    "ticker": {"type": "string", "description": "The ticker symbol or sector slug, e.g., 'NVDA', 'SPY', 'tech', 'economy'"}
                },
                "required": ["ticker"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_metro_housing",
            "description": "Compare local metro housing, mortgage affordability, and economic metrics against US National or a peer city.",
            "parameters": {
                "type": "object",
                "properties": {
                    "primary": {"type": "string", "description": "Primary metro city, e.g., 'denver'"},
                    "benchmark": {"type": "string", "description": "Benchmark comparison, e.g., 'national' or 'new york'"}
                },
                "required": ["primary"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_sports_intelligence",
            "description": "Get live sports standings, injury news, and team trajectory projections across major leagues (nfl, nba, mlb, nhl).",
            "parameters": {
                "type": "object",
                "properties": {
                    "league": {"type": "string", "description": "League slug such as 'nfl', 'nba', 'mlb', 'nhl', or 'trending'"}
                },
                "required": ["league"]
            }
        }
    }
]

TOOL_DOMAIN_MAP: Dict[str, str] = {
    "search_live_news": "news",
    "get_market_data": "finance",
    "get_metro_housing": "housing",
    "get_sports_intelligence": "sports",
}

def _safe_dict(raw: Any) -> Dict[str, Any]:
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except json.JSONDecodeError:
            return {}
    return raw if isinstance(raw, dict) else {}

async def execute_search_live_news(query: str) -> Dict[str, Any]:
    from app.services.rss_service import get_news_feed
    articles = await get_news_feed()
    terms = [t for t in re.split(r"\W+", query.lower()) if len(t) > 2]
    matches = []
    for art in articles:
        if not isinstance(art, dict):
            continue
        blob = f"{art.get('title', '')} {art.get('summary', '')} {art.get('category', '')} {art.get('local_city', '')}".lower()
        if not terms or any(term in blob for term in terms):
            matches.append({
                "title": art.get("title"),
                "summary": (art.get("summary") or "")[:200],
                "source": art.get("source"),
                "category": art.get("category"),
                "bias_score": art.get("bias_score", 0),
                "verb_heat": art.get("verb_heat", "MEASURED"),
            })
        if len(matches) >= 5:
            break
    return {"status": "success", "query": query, "count": len(matches), "results": matches}

async def execute_get_market_data(ticker: str) -> Dict[str, Any]:
    from app.services.market_data_service import market_data_service
    clean = ticker.strip().upper().lstrip("$")
    sector_slugs = ("tech", "nasdaq", "economy", "housing", "world")

    def _lookup():
        # Check across sectors for exact ticker match first
        for slug in sector_slugs:
            raw = _safe_dict(market_data_service.get_individual_stocks(slug))
            stocks = raw.get("stocks") if isinstance(raw.get("stocks"), dict) else raw
            if isinstance(stocks, dict) and clean in stocks and isinstance(stocks[clean], dict):
                info = stocks[clean]
                daily = info.get("daily_change_percent") if info.get("daily_change_percent") is not None else info.get("change_pct")
                ytd = info.get("ytd_return_percent") if info.get("ytd_return_percent") is not None else info.get("ytd_return")
                val = daily if daily is not None else (ytd if ytd is not None else 0.0)
                lbl = "Daily Change" if daily is not None else ("YTD Return" if ytd is not None else "Unavailable")
                return {
                    "status": "success",
                    "ticker": clean,
                    "name": info.get("name", clean),
                    "sector": slug,
                    "price": info.get("price"),
                    "change_value": round(float(val), 2),
                    "change_label": lbl,
                }
        # Fallback to sector historical summary
        hist = _safe_dict(market_data_service.get_historical_data(clean.lower()))
        if hist:
            return {"status": "success", "sector": clean.lower(), "summary": hist}
        return {"status": "not_found", "ticker": clean, "message": f"No live quote found for {clean}"}

    return await asyncio.to_thread(_lookup)

async def execute_get_metro_housing(primary: str = "denver", benchmark: str = "national") -> Dict[str, Any]:
    from app.services.metro_service import compare_metros
    data = await asyncio.to_thread(compare_metros, primary.strip().lower(), benchmark.strip().lower())
    return {"status": "success", "comparison": data}

async def execute_get_sports_intelligence(league: str = "nfl") -> Dict[str, Any]:
    from app.services.sports_service import get_deep_dive, get_trending
    slug = league.strip().lower()
    if slug in ("trending", "all", ""):
        data = await get_trending()
    else:
        data = await get_deep_dive(slug)
    return {"status": "success", "league": slug, "data": data}

TOOL_REGISTRY = {
    "search_live_news": execute_search_live_news,
    "get_market_data": execute_get_market_data,
    "get_metro_housing": execute_get_metro_housing,
    "get_sports_intelligence": execute_get_sports_intelligence,
}

async def run_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    if tool_name not in TOOL_REGISTRY:
        return {"error": f"Tool {tool_name} not found."}
    try:
        func = TOOL_REGISTRY[tool_name]
        sig = inspect.signature(func)
        valid_kwargs = {k: v for k, v in (arguments or {}).items() if k in sig.parameters}
        return await func(**valid_kwargs)
    except Exception as e:
        logger.error(f"Tool execution error for {tool_name}: {e}")
        return {"error": str(e)}
