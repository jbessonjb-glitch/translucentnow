import asyncio
import json
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict

_TICKER_CACHE: dict = {"ts": 0.0, "ttl": 300, "data": None}
_TICKER_LOCK = asyncio.Lock()

VALID_SECTORS = {
    "TECH", "TECHNOLOGY", "ECONOMY", "HOUSING", "NASDAQ",
    "WORLD", "RATES & FED", "MARKETS", "HEALTHCARE", "FINANCIALS", "ENERGY"
}


def _safe_parse_dict(raw: Any) -> Dict[str, Any]:
    """Safely decodes JSON strings and rejects non-dict values."""
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except json.JSONDecodeError:
            return {}
    return raw if isinstance(raw, dict) else {}


def _format_ticker_stock(sym: str, raw_stock: Any, slug: str) -> Dict[str, Any]:
    """Formats individual stock payload with Daily Change -> YTD Return fallback."""
    stock_data = _safe_parse_dict(raw_stock)
    if not stock_data:
        return {}

    daily_change = stock_data.get("daily_change_percent")
    if daily_change is None:
        daily_change = stock_data.get("change_pct")

    ytd_return = stock_data.get("ytd_return_percent")
    if ytd_return is None:
        ytd_return = stock_data.get("ytd_return")

    if daily_change is not None:
        display_change = round(float(daily_change), 2)
        change_label = "Daily Change"
        badge = f"{display_change:+.1f}%"
    elif ytd_return is not None:
        display_change = round(float(ytd_return), 2)
        change_label = "YTD Return"
        badge = f"{display_change:+.1f}% YTD"
    else:
        display_change = 0.0
        change_label = "Unavailable"
        badge = "0.0%"

    prob = max(22, min(84, int(52 + display_change * (4.0 if change_label == "Daily Change" else 0.4))))
    name = stock_data.get("name") or stock_data.get("symbol") or sym

    return {
        "symbol": f"${sym}",
        "slug": slug,
        "metric_badge": badge,
        "label": f"{name} ({badge})",
        "change_value": display_change,
        "change_label": change_label,
        "is_positive": display_change > 0,
        "prob": prob,
        "stance": (
            "Upward Lean"
            if prob >= 55
            else ("Downward Lean" if prob <= 45 else "Split")
        ),
    }


def _build_ticker_items_sync() -> tuple[dict, bool]:
    badges = _topic_metric_badges()
    items = []
    for t in _HYPOTHESIS_TOPICS:
        mb = badges.get(t["slug"], "")
        items.append({
            "symbol": t["name"].upper(),
            "slug": t["slug"],
            "metric_badge": mb,
            "label": f"{mb} — {t['description']}" if mb else t["description"],
            "prob": 58 if t["slug"] in {"sp-500", "nasdaq", "tech", "economy", "index-futures"} else 52,
            "stance": t["cat"],
        })

    slugs = ("tech", "nasdaq", "economy", "housing", "world")

    def _fetch_slug(slug: str):
        try:
            raw = market_data_service.get_individual_stocks(slug)
            return slug, _safe_parse_dict(raw) if isinstance(raw, (dict, str)) else (raw if isinstance(raw, list) else {})
        except Exception:
            return slug, {}

    with ThreadPoolExecutor(max_workers=5) as pool:
        results = list(pool.map(_fetch_slug, slugs))

    seen_syms: set[str] = set()
    for slug, payload in results:
        pairs = []
        if isinstance(payload, dict):
            inner = payload.get("stocks")
            if isinstance(inner, list):
                pairs = [(str(x.get("symbol") or x.get("ticker") or ""), x) for x in inner if isinstance(x, dict)]
            elif isinstance(inner, dict):
                pairs = list(inner.items())
            else:
                pairs = list(payload.items())
        elif isinstance(payload, list):
            pairs = [(str(x.get("symbol") or x.get("ticker") or ""), x) for x in payload if isinstance(x, dict)]

        for sym, info in pairs:
            clean_sym = str(sym).strip().upper()
            if not clean_sym or clean_sym in VALID_SECTORS or clean_sym in seen_syms:
                continue
            formatted = _format_ticker_stock(clean_sym, info, slug)
            if not formatted:
                continue
            seen_syms.add(clean_sym)
            items.append(formatted)

    return {"items": items}, (len(seen_syms) > 0)



_TICKER_WARMING = False

async def _warm_ticker_cache_bg():
    global _TICKER_WARMING
    if _TICKER_WARMING:
        return
    _TICKER_WARMING = True
    try:
        data, has_stocks = await asyncio.to_thread(_build_ticker_items_sync)
        _TICKER_CACHE["data"] = data
        _TICKER_CACHE["ttl"] = 300 if has_stocks else 30
        _TICKER_CACHE["ts"] = time.time()
    finally:
        _TICKER_WARMING = False

@router.get("/ticker-stream")
async def get_hypothesis_ticker_stream():
    try:
        now = time.time()
        if _TICKER_CACHE["data"] and (now - _TICKER_CACHE["ts"]) < _TICKER_CACHE["ttl"]:
            return _TICKER_CACHE["data"]

        asyncio.create_task(_warm_ticker_cache_bg())
        if _TICKER_CACHE["data"]:
            return _TICKER_CACHE["data"]

        badges = _topic_metric_badges() if "_topic_metric_badges" in globals() else {}
        topics = globals().get("_HYPOTHESIS_TOPICS") or []
        if topics:
            fast_items = [
                {
                    "symbol": t["name"].upper(),
                    "slug": t["slug"],
                    "metric_badge": badges.get(t["slug"], ""),
                    "label": f"{badges.get(t['slug'], '')} — {t['description']}" if badges.get(t["slug"]) else t["description"],
                    "prob": 58 if t["slug"] in {"sp-500", "nasdaq", "tech", "economy", "index-futures"} else 52,
                    "stance": t["cat"],
                }
                for t in topics
            ]
            return {"items": fast_items}
    except Exception as e:
        print(f"[Ticker Stream Safe Fallback]: {e}")

    return {
        "items": [
            {"symbol": "S&P 500", "slug": "sp-500", "metric_badge": "LIVE", "label": "Large-Cap Equity Trajectory & Earnings Breadth", "prob": 58, "stance": "Equities"},
            {"symbol": "RATES & FED", "slug": "rates-fed", "metric_badge": "SOFR", "label": "FOMC Policy Path, Front-End Yields & Liquidity", "prob": 54, "stance": "Macro"},
            {"symbol": "HOUSING", "slug": "housing", "metric_badge": "30Y MTG", "label": "Mortgage Spreads, Inventory & Metro Price Velocity", "prob": 51, "stance": "Real Estate"},
            {"symbol": "INFLATION & CPI", "slug": "inflation-cpi", "metric_badge": "CORE CPI", "label": "Goods vs. Shelter Disinflation & Retailer Pass-Through", "prob": 53, "stance": "Macro"},
            {"symbol": "NASDAQ", "slug": "nasdaq", "metric_badge": "TECH", "label": "AI Capex Momentum, Mega-Cap Multiples & Cloud Growth", "prob": 60, "stance": "Equities"},
        ]
    }



@router.get("/fallacy-feed/{domain}")
async def get_hypothesis_fallacy_feed(domain: str = "housing", limit: int = 3):
    dom = "housing" if domain.lower() == "housing" else "spending"
    cache_file = f"/app/data/audited_feed_{dom}.json"

    if os.path.exists(cache_file):
        try:
            with open(cache_file, "r") as f:
                cached = json.load(f)
                if cached:
                    return {"domain": dom, "items": cached}
        except Exception:
            pass

    articles = []
    # Pull directly from rss_service instead of making a self-deadlocking HTTP call to localhost:8000
    try:
        fetch_fn = rss_service["fetch_all_feeds"] if isinstance(rss_service, dict) else rss_service.fetch_all_feeds
        items = await fetch_fn()
        kw = (
            ["housing", "home", "mortgage", "rent", "2008"]
            if dom == "housing"
            else ["retail", "spending", "inflation", "debt", "credit", "economy", "gdp"]
        )
        import re as _re
        excluded_cats = {"sports", "entertainment & books"}
        for it in items:
            cat = (it.get("category") or "").strip().lower()
            if cat in excluded_cats:
                continue
            title = (it.get("title") or it.get("headline") or "").strip()
            if title and any(_re.search(rf"\b{_re.escape(k)}\b", title.lower()) for k in kw):
                articles.append({"title": title, "link": it.get("url") or it.get("link") or ""})
    except Exception as e:
        print(f"[Internal Feed Notice]: {e}")

    articles.extend(BENCHMARK_HEADLINES[dom])

    df = await asyncio.to_thread(get_macro_dataframe)
    audited_items = []
    for art in articles[:limit]:
        try:
            res = await asyncio.to_thread(audit_single_headline, art["title"], art["link"], df)
            audited_items.append(res)
        except Exception as err:
            print(f"[Translucent Now Audit Error]: {err}")

    if audited_items:
        os.makedirs("/app/data", exist_ok=True)
        with open(cache_file, "w") as f:
            json.dump(audited_items, f, indent=2)

    return {"domain": dom, "items": audited_items}
