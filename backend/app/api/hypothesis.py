import time
import asyncio
import json
import os
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user
from app.services.fallacy_engine import audit_single_headline, get_macro_dataframe
from app.services.hypothesis_engine import hypothesis_engine
from app.services.market_data_service import market_data_service
from app.services.rss_service import rss_service

router = APIRouter(prefix="/api/hypothesis", tags=["hypothesis"])

BENCHMARK_HEADLINES = {
    "housing": [
        {
            "title": "Housing Crash Could Trigger Banking Crisis Worse Than 2008: Prices Will Fall Through the Floor",
            "link": "https://yahoo.com",
        },
        {
            "title": "Home Prices Hit Record Highs Despite 6.5% Mortgage Rates as Buyers Return",
            "link": "https://freddiemac.com",
        },
        {
            "title": "2008 Archive: Subprime Mortgage Losses Will Remain Contained to Housing Sector",
            "link": "https://federalreserve.gov",
        },
    ],
    "spending": [
        {
            "title": "Retail Sales Surge as American Shoppers Shrug Off Inflation and High Rates",
            "link": "https://census.gov",
        },
        {
            "title": "Record Consumer Spending Signals Strong Household Balance Sheets Entering Holiday Season",
            "link": "https://bea.gov",
        },
        {
            "title": "2008 Archive: Consumer Spending Holds Steady Despite Rising Credit Card Delinquencies",
            "link": "https://federalreserve.gov",
        },
    ],
}


_HYPOTHESIS_TOPICS = [
    {"name": "S&P 500", "slug": "sp-500", "cat": "Economy", "base": "economy", "tickers": ["SPY", "RSP", "IVV", "VOO", "DIA"], "q": "S&P 500 stocks earnings equities wall street", "kw": ("s&p", "sp500", "equities", "stocks", "wall street", "earnings", "index"), "description": "Broad U.S. large-cap stocks tracking overall corporate health."},
    {"name": "Nasdaq", "slug": "nasdaq", "cat": "Tech", "base": "nasdaq", "tickers": ["QQQ", "NVDA", "MSFT", "AAPL", "AVGO"], "q": "Nasdaq tech stocks AI semiconductor software", "kw": ("nasdaq", "tech", "ai", "semiconductor", "software", "cloud"), "description": "Growth and innovation stocks sensitive to interest rate shifts."},
    {"name": "Index Futures", "slug": "index-futures", "cat": "Economy", "base": "economy", "tickers": ["ES=F", "NQ=F", "YM=F", "RTY=F", "^VIX"], "q": "S&P 500 futures E-mini CME Treasury futures", "kw": ("futures", "e-mini", "basis", "sofr", "volatility", "vix", "cme"), "description": "24-hour derivative contracts pricing where markets head next."},
    {"name": "Tech", "slug": "tech", "cat": "Tech", "base": "tech", "tickers": ["XLK", "NVDA", "ORCL", "AMD", "META"], "q": "artificial intelligence semiconductors cloud data center tech", "kw": ("tech", "ai", "chip", "cloud", "nvidia", "apple", "google", "oracle"), "description": "Software, semiconductors, and AI infrastructure driving market cap."},
    {"name": "Economy", "slug": "economy", "cat": "Economy", "base": "economy", "tickers": ["SPY", "IWM", "XLI", "TLT", "UUP"], "q": "US economy GDP jobs report labor market BEA", "kw": ("economy", "gdp", "jobs", "payroll", "growth", "recession", "labor"), "description": "GDP growth, jobs, and broad macroeconomic momentum."},
    {"name": "Rates & Fed", "slug": "rates-fed", "cat": "Economy", "base": "economy", "tickers": ["SHY", "IEF", "TLT", "ZQ=F", "KRE"], "q": "Federal Reserve interest rates FOMC SOFR Powell", "kw": ("fed", "rate", "powell", "fomc", "sofr", "yield", "interest"), "description": "Federal Reserve policy, SOFR, and the cost of borrowing money."},
    {"name": "Inflation & CPI", "slug": "inflation-cpi", "cat": "Economy", "base": "economy", "tickers": ["TIP", "VTIP", "GLD", "XLP", "RINF"], "q": "inflation CPI PCE consumer prices cost of living", "kw": ("inflation", "cpi", "pce", "prices", "cost", "tariff"), "description": "Consumer price trends, shelter costs, and purchasing power."},
    {"name": "Bonds & Fixed Income", "slug": "bonds", "cat": "Economy", "base": "economy", "tickers": ["TLT", "AGG", "LQD", "HYG", "IEF"], "q": "Treasury yields corporate bonds fixed income duration", "kw": ("bond", "treasury", "yield", "duration", "fixed income", "corporate debt"), "description": "Treasury yields and debt markets signaling recession or growth."},
    {"name": "Credit & Lending", "slug": "credit-lending", "cat": "Economy", "base": "economy", "tickers": ["KRE", "XLF", "BKLN", "HYG", "JPM"], "q": "bank lending commercial credit loan default private credit spreads", "kw": ("credit", "lending", "loan", "bank", "spread", "default", "private credit", "debt"), "description": "Bank deposits, commercial loans, and credit spread stress."},
    {"name": "Housing", "slug": "housing", "cat": "Housing", "base": "housing", "tickers": ["XHB", "ITB", "VNQ", "DHI", "LEN"], "q": "housing market mortgage rates home prices Case-Shiller", "kw": ("housing", "home", "mortgage", "buyer", "case-shiller", "realty"), "description": "Mortgage rates, home prices, and residential supply."},
    {"name": "Commercial Real Estate", "slug": "commercial-real-estate", "cat": "Housing", "base": "housing", "tickers": ["VNQ", "XLRE", "PLD", "O", "SPG"], "q": "commercial real estate office refinancing retail lease cap rates REIT", "kw": ("commercial real estate", "office", "landlord", "lease", "reit", "cap rate", "data center", "property"), "description": "Retail rents, office refinancing, cap rates, and data centers."},
    {"name": "Construction & Industrials", "slug": "construction-industrials", "cat": "Economy", "base": "economy", "tickers": ["XLI", "CAT", "URI", "PWR", "VMC"], "q": "construction starts industrial manufacturing warehouse infrastructure", "kw": ("construction", "industrial", "warehouse", "manufacturing", "plant", "infrastructure", "factory"), "description": "Housing starts, warehousing, manufacturing, and physical builds."},
    {"name": "Retail & Consumer", "slug": "retail-consumer", "cat": "Economy", "base": "economy", "tickers": ["XRT", "XLY", "WMT", "AMZN", "COST"], "q": "retail sales consumer spending BEA personal consumption", "kw": ("retail", "consumer", "spending", "shopper", "inventory", "store", "sales"), "description": "Store margins, rent pass-throughs, and household spending."},
    {"name": "Commodities & Energy", "slug": "commodities-energy", "cat": "World", "base": "world", "tickers": ["BZ=F", "CL=F", "GC=F", "XLE", "COPX"], "q": "crude oil gold copper energy commodities supply", "kw": ("oil", "gold", "copper", "energy", "commodity", "gas", "metal", "mining"), "description": "Oil, metals, and raw materials driving supply-chain costs."},
    {"name": "Currencies & FX", "slug": "currencies-fx", "cat": "World", "base": "world", "tickers": ["UUP", "FXE", "FXY", "CYB", "UDN"], "q": "US dollar index DXY currency exchange rate yen euro", "kw": ("dollar", "dxy", "currency", "fx", "yen", "euro", "yuan"), "description": "U.S. dollar strength and cross-border capital flows."},
    {"name": "World", "slug": "world", "cat": "World", "base": "world", "tickers": ["EFA", "EEM", "FXI", "VGK", "ACWI"], "q": "global economy central banks G20 trade tariffs", "kw": ("world", "china", "europe", "g20", "trade", "tariff", "global"), "description": "Global central banks, trade shifts, and international markets."},
]

_TOPIC_MAP = {t["slug"]: t for t in _HYPOTHESIS_TOPICS}

def _fetch_topic_rss_supplement(query_str: str, max_items: int = 16) -> list:
    import urllib.parse, feedparser, requests
    q = urllib.parse.quote_plus(query_str)
    url = "https://google.com" + q + "&hl=en-US&gl=US&ceid=US:en"
    out = list()
    try:
        resp = requests.get(
            url,
            timeout=6,
            headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36"},
        )
        feed = feedparser.parse(resp.text if resp.ok else url)
        for e in (feed.entries or list())[:max_items]:
            raw_t = (e.get("title") or "").strip()
            parts = raw_t.rsplit(" - ", 1)
            title = parts[0].strip()
            src = parts[1].strip() if len(parts) > 1 else "Market Wire"
            if title:
                out.append({
                    "title": title,
                    "summary": (e.get("summary") or title)[:240],
                    "link": e.get("link") or "",
                    "source": src,
                    "category": "Economy",
                })
    except Exception:
        pass
    return out

def _build_fred_bea_signals(slug: str) -> list:
    from app.services.concept_trees import _pull_live_baselines
    b = _pull_live_baselines()
    signals = {
        "rates-fed": [
            {"title": f"FRED Policy Benchmark: SOFR holds at {b.get('SOFR', 4.35)}% keeping short-term funding tight", "link": "https://stlouisfed.org", "source": "FRED (Federal Reserve)"},
            {"title": f"Treasury Curve Check: 10-Year Yield trades at {b.get('DGS10', 4.25)}% amid rate path repricing", "link": "https://stlouisfed.org", "source": "FRED / U.S. Treasury"},
        ],
        "inflation-cpi": [
            {"title": f"BLS / FRED Inflation Tracker: Core Goods CPI year-over-year stands at {b.get('CORE_GOODS_CPI', 0.4)}%", "link": "https://stlouisfed.org", "source": "FRED / BLS"},
            {"title": f"Shelter & Financing Pressure: 30-Year Mortgage at {b.get('MORTGAGE30US', 6.65)}% sustains housing cost stickiness", "link": "https://stlouisfed.org", "source": "FRED / Freddie Mac"},
        ],
        "credit-lending": [
            {"title": f"FRED Credit Spread Monitor: Moody's Baa Corporate Spread at {round(b.get('BAA10Y', 1.65)*100)} bps over 10Y Treasury", "link": "https://stlouisfed.org", "source": "FRED (Federal Reserve)"},
            {"title": f"Commercial Borrowing Cost: SOFR at {b.get('SOFR', 4.35)}% tightens floating-rate loan underwriting", "link": "https://stlouisfed.org", "source": "FRED (Federal Reserve)"},
        ],
        "housing": [
            {"title": f"S&P CoreLogic Case-Shiller National Home Price Index prints {b.get('CS_INDEX', 325.0)}", "link": "https://stlouisfed.org", "source": "FRED / S&P Case-Shiller"},
            {"title": f"Freddie Mac Primary Mortgage Survey: 30-Year Fixed Rate averages {b.get('MORTGAGE30US', 6.65)}%", "link": "https://stlouisfed.org", "source": "FRED / Freddie Mac"},
        ],
        "commercial-real-estate": [
            {"title": f"CRE Refinancing Benchmark: SOFR at {b.get('SOFR', 4.35)}% plus {round(b.get('BAA10Y', 1.65)*100)} bps credit spread pressures retail & office cap rates", "link": "https://stlouisfed.org", "source": "FRED / CRE Monitor"},
        ],
        "retail-consumer": [
            {"title": f"BEA Personal Consumption & Retail Pulse: Goods inflation at {b.get('CORE_GOODS_CPI', 0.4)}% shapes real household purchasing power", "link": "https://bea.gov", "source": "BEA / FRED"},
            {"title": f"Retail Equity Benchmark (XRT) trades at ${b.get('XRT_PRICE', 79.5)} as stores balance lease pass-throughs", "link": "https://bea.gov", "source": "BEA / Market Data"},
        ],
        "construction-industrials": [
            {"title": f"Financing & Input Benchmark: 10Y Yield at {b.get('DGS10', 4.25)}% and 30Y Mortgage at {b.get('MORTGAGE30US', 6.65)}% govern construction financing", "link": "https://stlouisfed.org", "source": "FRED / U.S. Census"},
        ],
        "bonds": [
            {"title": f"U.S. Treasury 10-Year Constant Maturity Yield stands at {b.get('DGS10', 4.25)}% vs. SOFR {b.get('SOFR', 4.35)}%", "link": "https://stlouisfed.org", "source": "FRED / U.S. Treasury"},
        ],
    }
    return signals.get(slug, list())

def _fetch_topic_tickers(tickers: list) -> dict:
    from yahooquery import Ticker
    out = {}
    try:
        df = Ticker(tickers).history(period="1mo")
        if hasattr(df, "empty") and not df.empty and "close" in df.columns:
            for sym in tickers:
                try:
                    sub = df.loc[sym]["close"].dropna() if sym in df.index.get_level_values(0) else None
                    if sub is not None and len(sub) >= 2:
                        p0, p1 = float(sub.iloc[0]), float(sub.iloc[-1])
                        chg = round(((p1 - p0) / p0) * 100, 1) if p0 else 0.0
                        out[sym] = {"name": sym, "price": round(p1, 2), "change_pct": chg}
                except Exception:
                    pass
    except Exception:
        pass
    return out

_ANALYZE_TOPIC_CACHE: dict = {}

_COMPANY_CATALYSTS = {
    "META": ("Meta", "AI ad monetization & Llama infrastructure capex"),
    "AMD": ("AMD", "Data-center MI300X GPU & EPYC server share"),
    "ORCL": ("Oracle", "OCI cloud backlog & enterprise AI database demand"),
    "NVDA": ("NVIDIA", "Blackwell data-center GPU backlog & hyperscaler spend"),
    "AAPL": ("Apple", "Services margin expansion & device upgrade cycle"),
    "MSFT": ("Microsoft", "Azure AI cloud consumption & enterprise Copilot seats"),
    "AMZN": ("Amazon", "AWS cloud re-acceleration & fulfillment margin gains"),
    "GOOGL": ("Alphabet", "Search AI monetization & Google Cloud operating leverage"),
    "TSLA": ("Tesla", "EV delivery volume, FSD autonomy & energy storage"),
    "JPM": ("JPMorgan", "Net interest income resilience & investment banking fees"),
    "XOM": ("Exxon", "Permian Basin production growth & refining cash flow"),
    "DHI": ("D.R. Horton", "Mortgage rate buydowns & entry-level homebuyer demand"),
    "LEN": ("Lennar", "Asset-light land strategy & community absorption pace"),
}

def _build_ticker_catalyst(sym: str, info: dict, sector_name: str, articles: list) -> tuple[str, str]:
    chg = float(info.get("change_pct", 0) or 0)
    is_ytd = str(info.get("change_label") or "").lower().startswith("ytd") or abs(chg) >= 7.5
    pct_label = f"{chg:+.1f}% YTD" if is_ytd else f"{chg:+.1f}%"
    price_prefix = f"${info['price']} • " if info.get("price") else ""

    comp_name, default_driver = _COMPANY_CATALYSTS.get(sym, (sym, f"{sector_name} earnings & macro sensitivity"))
    sym_low = sym.lower()
    comp_low = comp_name.lower()

    for art in articles:
        title = (art.get("title") or "").strip()
        tl = title.lower()
        if title and (f" {sym_low} " in f" {tl} " or comp_low in tl):
            clean_t = title[:72] + ("…" if len(title) > 72 else "")
            return pct_label, f"{price_prefix}{clean_t}"

    return pct_label, f"{price_prefix}{default_driver}"

@router.get("/analyze/{topic}")
async def analyze_topic(topic: str, city: str = "US National", db: AsyncSession = Depends(get_db)):
    slug_key = f"{topic.strip().lower()}_{(city or 'US National').strip().lower()}"
    cached_entry = _ANALYZE_TOPIC_CACHE.get(slug_key)
    if cached_entry and (time.time() - cached_entry[0]) < 180:
        return cached_entry[1]

    try:
        fetch_fn = rss_service["fetch_all_feeds"] if isinstance(rss_service, dict) else rss_service.fetch_all_feeds
        all_articles = await fetch_fn()
    except Exception:
        all_articles = list()

    slug = topic.strip().lower()
    cfg = _TOPIC_MAP.get(slug, {"name": topic.capitalize(), "slug": slug, "cat": "Economy", "base": "economy", "tickers": ["SPY", "QQQ", "TLT", "GLD"], "q": slug, "kw": (slug,), "description": ""})
    excluded = {"sports", "entertainment & books", "arts, indie & live"}
    non_sports = [a for a in all_articles if (a.get("category") or "").lower() not in excluded]

    kw_hits = [
        a for a in non_sports
        if any(k in ((a.get("title") or "") + " " + (a.get("summary") or "")).lower() for k in cfg["kw"])
    ]
    supp = await asyncio.to_thread(_fetch_topic_rss_supplement, cfg.get("q", cfg["name"]), 14)
    macro_official = _build_fred_bea_signals(slug)

    seen = set()
    filtered = list()
    for item in (macro_official + kw_hits + supp):
        t = (item.get("title") or "").strip()
        if t and t.lower() not in seen:
            seen.add(t.lower())
            filtered.append(item)
    filtered = filtered[:20]

    base_key = cfg["base"]
    try:
        market_data = market_data_service.get_historical_data(base_key)
    except Exception:
        market_data = {}

    if len(filtered) < 10:
        for item in non_sports:
            t = (item.get("title") or "").strip()
            if t and t.lower() not in seen:
                seen.add(t.lower())
                filtered.append(item)
            if len(filtered) >= 14:
                break
    filtered = filtered[:20]

    individual_stocks = await asyncio.to_thread(_fetch_topic_tickers, cfg.get("tickers", ["SPY", "QQQ", "TLT", "GLD"]))

    try:
        res = await asyncio.to_thread(
            hypothesis_engine.analyze_topic,
            filtered,
            slug,
            market_data,
            individual_stocks,
        )
        if isinstance(res, dict):
            if individual_stocks:
                sorted_syms = sorted(individual_stocks.items(), key=lambda kv: kv[1].get("change_pct", 0), reverse=True)
                g_list = list()
                d_list = list()
                for sym, info in sorted_syms:
                    chg = float(info.get("change_pct", 0) or 0)
                    fmt_pct, cat_text = _build_ticker_catalyst(sym, info, cfg["name"], non_sports)
                    entry = {
                        "ticker": sym,
                        "formatted_pct": fmt_pct,
                        "change_pct": chg,
                        "catalyst": cat_text,
                    }
                    if chg >= 0 and len(g_list) < 3:
                        g_list.append(entry)
                    elif chg < 0 and len(d_list) < 3:
                        d_list.append(entry)
                if not d_list and len(sorted_syms) >= 2:
                    lag_sym, lag_info = sorted_syms[-1]
                    lchg = float(lag_info.get("change_pct", 0) or 0)
                    d_list.append({
                        "ticker": lag_sym,
                        "formatted_pct": f"{lchg:+.1f}%",
                        "change_pct": lchg,
                        "catalyst": f"Relative {cfg['name']} laggard & rate sensitivity",
                    })
                if not g_list and sorted_syms:
                    top_sym, top_info = sorted_syms[0]
                    tchg = float(top_info.get("change_pct", 0) or 0)
                    g_list.append({
                        "ticker": top_sym,
                        "formatted_pct": f"{tchg:+.1f}%",
                        "change_pct": tchg,
                        "catalyst": f"Relative {cfg['name']} sector resilience",
                    })
                res["movers"] = {"gainers": g_list, "decliners": d_list}
            prob = int(res.get("probability_positive") or res.get("bull_probability") or 50)
            stance = "Bullish" if prob >= 62 else ("Upward Lean" if prob >= 54 else ("Downward Lean" if prob <= 46 else "Sideways"))
            bull_arts = res.get("bullish_articles") or list()
            bear_arts = res.get("bearish_articles") or list()
            top_up = (bull_arts[0].get("title") if bull_arts else None) or f"Resilient {cfg['name']} sector earnings & inflows"
            top_dn = (bear_arts[0].get("title") if bear_arts else None) or f"Rate & macro headwinds weighing on {cfg['name']}"
            res["topic_display_name"] = cfg["name"]
            res["topic_description"] = cfg.get("description", "")
            res["compact_verdict"] = f"{cfg['name']} • {stance} ({prob}% Upward Lean) · {len(filtered)} signals"
            res["lifting_driver"] = top_up[:95]
            res["weighing_driver"] = top_dn[:95]
            res["headline_verdict"] = res["compact_verdict"]
            from app.services.telemetry_archive import log_hypothesis_snapshot
            log_hypothesis_snapshot(slug, prob, len(filtered), res["lifting_driver"], res["weighing_driver"], res.get("movers"))
        _ANALYZE_TOPIC_CACHE[slug_key] = (time.time(), res)
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Hypothesis analysis failed: {str(e)}")

def _topic_metric_badges() -> dict:
    from app.services.concept_trees import _pull_live_baselines
    b = _pull_live_baselines()
    basis = round(b.get("SP500", 5950.0) * ((b.get("SOFR", 4.35) - 1.35) / 100.0) * (90.0 / 365.0), 2)
    return {
        "sp-500": f"{b.get('SP500', 5950):,.0f} pts",
        "nasdaq": "Growth / Tech Index",
        "index-futures": f"Basis {basis:+.2f} pts",
        "tech": "AI & Semis Cap",
        "economy": "GDP & Payrolls",
        "rates-fed": f"SOFR {b.get('SOFR', 4.35)}%",
        "inflation-cpi": f"Core Goods {b.get('CORE_GOODS_CPI', 0.4)}%",
        "bonds": f"10Y UST {b.get('DGS10', 4.25)}%",
        "credit-lending": f"Spread +{round(b.get('BAA10Y', 1.65)*100)} bps",
        "housing": f"30Y Mtg {b.get('MORTGAGE30US', 6.65)}%",
        "commercial-real-estate": f"REIT Yield {b.get('VNQ_YIELD', 4.1)}%",
        "construction-industrials": "Industrial & Starts",
        "retail-consumer": f"XRT ${b.get('XRT_PRICE', 79.5)}",
        "commodities-energy": "Oil, Gold & Copper",
        "currencies-fx": "USD / Global FX",
        "world": "Global Macro & Trade",
    }

@router.get("/topics")
async def get_available_topics():
    badges = _topic_metric_badges()
    return {
        "topics": [
            {
                "name": t["name"],
                "slug": t["slug"],
                "description": t["description"],
                "metric_badge": badges.get(t["slug"], ""),
            }
            for t in _HYPOTHESIS_TOPICS
        ]
    }


import json as _json
import time as _time
from concurrent.futures import ThreadPoolExecutor as _TPE
from typing import Any as _Any, Dict as _Dict

_TICKER_CACHE: dict = {"ts": 0.0, "ttl": 300, "data": None}
_TICKER_LOCK = asyncio.Lock()

_VALID_SECTORS = {
    "TECH", "TECHNOLOGY", "ECONOMY", "HOUSING", "NASDAQ",
    "WORLD", "RATES & FED", "MARKETS", "HEALTHCARE", "FINANCIALS", "ENERGY"
}

def _safe_parse_dict(raw: _Any) -> _Dict[str, _Any]:
    if isinstance(raw, str):
        try:
            raw = _json.loads(raw)
        except _json.JSONDecodeError:
            return {}
    return raw if isinstance(raw, dict) else {}

def _to_float_or_none(v: _Any):
    if v is None or isinstance(v, bool):
        return None
    if isinstance(v, (int, float)):
        return float(v)
    if isinstance(v, str):
        cleaned = v.strip().replace("%", "").replace("+", "").replace(",", "")
        try:
            return float(cleaned)
        except ValueError:
            return None
    return None

def _format_ticker_stock(sym: str, raw_stock: _Any, slug: str) -> _Dict[str, _Any]:
    stock_data = _safe_parse_dict(raw_stock)
    if not stock_data:
        return {}
    daily = stock_data.get("daily_change_percent")
    if daily is None:
        daily = stock_data.get("change_pct")
    ytd = stock_data.get("ytd_return_percent")
    if ytd is None:
        ytd = stock_data.get("ytd_return")

    if daily is not None:
        d_num = _to_float_or_none(daily)
        val = round(d_num, 2) if d_num is not None else 0.0
        lbl = "Daily Change"
        badge = f"{val:+.1f}%"
    elif ytd is not None:
        y_num = _to_float_or_none(ytd)
        val = round(y_num, 2) if y_num is not None else 0.0
        lbl = "YTD Return"
        badge = f"{val:+.1f}% YTD"
    else:
        val = 0.0
        lbl = "Unavailable"
        badge = "0.0%"

    prob = max(22, min(84, int(52 + val * (4.0 if lbl == "Daily Change" else 0.4))))
    name = stock_data.get("name") or stock_data.get("symbol") or sym
    return {
        "symbol": f"${sym}",
        "slug": slug,
        "metric_badge": badge,
        "label": f"{name} ({badge})",
        "change_value": val,
        "change_label": lbl,
        "is_positive": val > 0,
        "prob": prob,
        "stance": "Upward Lean" if prob >= 55 else ("Downward Lean" if prob <= 45 else "Split"),
    }

def _build_ticker_items_sync() -> tuple[dict, bool]:
    badges = _topic_metric_badges() if "_topic_metric_badges" in globals() else {}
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
            if isinstance(raw, list):
                return slug, raw
            parsed = _safe_parse_dict(raw)
            inner = parsed.get("stocks")
            return slug, inner if isinstance(inner, (dict, list)) else parsed
        except Exception:
            return slug, {}

    results = [_fetch_slug(s) for s in slugs]

    seen_syms: set[str] = set()
    for slug, payload in results:
        pairs = []
        if isinstance(payload, list):
            pairs = [(str(x.get("symbol") or x.get("ticker") or ""), x) for x in payload if isinstance(x, dict)]
        elif isinstance(payload, dict):
            pairs = list(payload.items())

        for sym, info in pairs:
            clean_sym = str(sym).strip().upper()
            if not clean_sym or clean_sym in _VALID_SECTORS or clean_sym in seen_syms:
                continue
            formatted = _format_ticker_stock(clean_sym, info, slug)
            if not formatted:
                continue
            seen_syms.add(clean_sym)
            items.append(formatted)

    return {"items": items}, (len(seen_syms) > 0)


_AGE_GEO_CACHE: dict = {}

def _build_age_geo_impacts(
    topic_or_sym: str,
    metric_badge: str,
    prob: int,
    label: str,
    city: str = "US National",
) -> dict:
    city_clean = (city or "US National").strip()[:50] or "US National"
    ck = (topic_or_sym.upper(), metric_badge.upper(), city_clean.lower(), prob // 5)
    hit = _AGE_GEO_CACHE.get(ck)
    if hit and (time.time() - hit[0]) < 900:
        return hit[1]

    try:
        from app.services.concept_trees import _pull_live_baselines
        b = _pull_live_baselines()
    except Exception:
        b = {}
    sofr = b.get("SOFR", 4.35)
    mtg = b.get("MORTGAGE30US", 6.65)
    cpi = b.get("CORE_GOODS_CPI", 0.4)
    sp = b.get("SP500", 5950)
    xrt = b.get("XRT_PRICE", 85.07)

    local_note = ""
    if city_clean.lower() not in ("us national", "national", "unknown"):
        try:
            from app.services.metro_service import compare_metros
            mc = compare_metros(city_clean, "national")
            facts = mc.get("facts") or {}
            if facts.get("primary_hpi_yoy") is not None:
                local_note = (
                    f" In {city_clean}, local home prices are moving {facts['primary_hpi_yoy']:+.1f}% YoY "
                    f"with unemployment at {facts.get('primary_unrate', 4.0)}% and per-capita income around ${int(facts.get('primary_income', 70400)):,}."
                )
        except Exception:
            pass

    plain = (
        f"{topic_or_sym} ({prob}% upward signal): {label or 'Price pressures and borrowing costs are shifting across sectors.'} "
        f"Live check: SOFR is {sofr}%, 30Y fixed mortgages sit at {mtg}%, and Core Goods CPI is {cpi}%.{local_note}"
    )

    impacts = {
        "18_24": (
            f"Ages 18–24 in {city_clean}: With overnight borrowing (SOFR) at {sofr}% and Core Goods CPI at {cpi}%, entry-level hiring velocity, "
            f"shared apartment rents, and starter credit card APRs feel {topic_or_sym} shifts first.{local_note}"
        ),
        "25_34": (
            f"Ages 25–34 in {city_clean}: A {mtg}% 30-year mortgage rate directly governs first-home down-payment math vs. renting in {city_clean}, "
            f"while {topic_or_sym} ({prob}% bullish) shapes early-career wage growth and 401(k) equity compounding.{local_note}"
        ),
        "35_49": (
            f"Ages 35–49 in {city_clean}: Peak family household budgets feel {cpi}% Core Goods CPI and retail margin pass-throughs (XRT ${xrt}), "
            f"while {sofr}% SOFR and {mtg}% mortgage rates dictate home-upgrade financing and business credit.{local_note}"
        ),
        "50_plus": (
            f"Ages 50+ in {city_clean}: Higher front-end yields tied to {sofr}% SOFR boost cash and Treasury income, while S&P 500 ({sp}) "
            f"and existing home equity insulate homeowners from {mtg}% mortgage rates—though healthcare and services inflation still matter.{local_note}"
        ),
    }

    api_key = (os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI_ADMIN_KEY") or "").strip()
    if api_key:
        try:
            import httpx as _hx
            prompt = (
                f"You are TranslucentNow's plain-English economic translator. Signal: '{topic_or_sym}' ({metric_badge or 'Live'}, {prob}% upward conviction, context='{label}'). "
                f"User City: '{city_clean}'. Live Metrics: S&P 500={sp}, SOFR={sofr}%, 30Y Mortgage={mtg}%, Core Goods CPI={cpi}%, Retail ETF XRT=${xrt}.{local_note} "
                "Return ONLY valid JSON with: "
                "'plain_english' (2 clear everyday sentences explaining what is happening right now) and "
                "'age_geo_impacts' containing 4 concise, metric-grounded 2-sentence explanations tailored to someone living in that city for keys: "
                "'18_24', '25_34', '35_49', '50_plus'."
            )
            r = _hx.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": "gpt-4o-mini",
                    "messages": [{"role": "user", "content": prompt}],
                    "response_format": {"type": "json_object"},
                    "temperature": 0.25,
                },
                timeout=5.0,
            )
            if r.status_code == 200:
                parsed = json.loads(r.json()["choices"][0]["message"]["content"])
                if parsed.get("plain_english"):
                    plain = str(parsed["plain_english"]).strip()
                ag = parsed.get("age_geo_impacts")
                if isinstance(ag, dict):
                    for k in ("18_24", "25_34", "35_49", "50_plus"):
                        if ag.get(k):
                            impacts[k] = str(ag[k]).strip()
        except Exception:
            pass

    out = {"plain_english": plain, "age_geo_impacts": impacts, "city": city_clean}
    _AGE_GEO_CACHE[ck] = (time.time(), out)
    return out


@router.get("/explain-signal")
async def explain_ticker_signal(
    symbol: str = "S&P 500",
    metric_badge: str = "",
    prob: int = 55,
    label: str = "",
    city: str = "US National",
):
    res = await asyncio.to_thread(
        _build_age_geo_impacts,
        (symbol or "S&P 500").strip()[:40],
        (metric_badge or "").strip()[:40],
        prob,
        label,
        city,
    )
    return {
        "explanation": res["plain_english"],
        "age_geo_impacts": res["age_geo_impacts"],
        "city": res["city"],
    }

@router.get("/ticker-stream")
async def get_hypothesis_ticker_stream():
    now = _time.time()
    if _TICKER_CACHE["data"] and (now - _TICKER_CACHE["ts"]) < _TICKER_CACHE["ttl"]:
        return _TICKER_CACHE["data"]

    async with _TICKER_LOCK:
        now = _time.time()
        if _TICKER_CACHE["data"] and (now - _TICKER_CACHE["ts"]) < _TICKER_CACHE["ttl"]:
            return _TICKER_CACHE["data"]

        try:
            data, has_stocks = await asyncio.wait_for(asyncio.to_thread(_build_ticker_items_sync), timeout=8.0)
        except Exception as _err:
            print(f"[Ticker Stream Fallback]: {_err}")
            data = {
                "items": [
                    {
                        "symbol": t["name"].upper(),
                        "slug": t["slug"],
                        "metric_badge": "",
                        "label": t["description"],
                        "prob": 58 if t["slug"] in {"sp-500", "nasdaq", "tech", "economy", "index-futures"} else 52,
                        "stance": t["cat"],
                    }
                    for t in _HYPOTHESIS_TOPICS
                ]
            }
            has_stocks = False
        _TICKER_CACHE["data"] = data
        _TICKER_CACHE["ttl"] = 300 if has_stocks else 30
        _TICKER_CACHE["ts"] = _time.time()
        return data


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

_SIGNAL_BRIEF_CACHE: dict = {}

from pydantic import BaseModel as _BaseModel

class _SignalBriefReq(_BaseModel):
    symbol: str
    slug: str = ""
    metric_badge: str = ""
    label: str = ""
    prob: int = 52
    city: str = "US National"

def _deterministic_age_geo_brief(req: _SignalBriefReq, b: dict) -> dict:
    sym = req.symbol.strip()
    badge = req.metric_badge or "Live Telemetry"
    city = (req.city or "US National").strip() or "US National"
    sofr = b.get("SOFR", 4.35)
    mtg = b.get("MORTGAGE30US", 6.65)
    cpi = b.get("CORE_GOODS_CPI", 0.4)
    return {
        "summary": (
            f"{sym} ({badge}) measures how live price and borrowing pressures are spreading across retail (XRT), housing, energy, and credit—showing whether a shift is isolated or broad-based. "
            f"Anchored to SOFR ({sofr}%), 30Y mortgages ({mtg}%), and Core Goods CPI ({cpi}%), it translates raw macro telemetry into local purchasing power in {city}."
        ),
        "age_geo_impacts": {
            "18_24": f"In {city}, SOFR at {sofr}% and Core CPI at {cpi}% keep starter apartment rent renewals, entry-level hiring budgets, and auto/student loan rates elevated.",
            "25_34": f"In {city}, {mtg}% 30-year mortgage rates widen the rent-vs-buy gap for first-time homebuyers while career mobility and cash savings yields stay sensitive to Fed policy.",
            "35_49": f"In {city}, {mtg}% borrowing costs and {cpi}% goods inflation shape home equity lock-in, household childcare/retail budgets, and mid-career equity compensation.",
            "50_plus": f"In {city}, {sofr}% short-term rates boost fixed-income and money-market yields while existing low-rate homeowners stay insulated from {mtg}% mortgage resets.",
        },
        "city": city,
        "source": "deterministic",
    }

@router.post("/signal-brief")
async def get_hypothesis_signal_brief(req: _SignalBriefReq):
    city = (req.city or "US National").strip() or "US National"
    ck = f"{req.symbol.upper()}:{req.metric_badge}:{req.prob}:{city.lower()}"
    now = _time.time()
    cached = _SIGNAL_BRIEF_CACHE.get(ck)
    if cached and (now - cached[0]) < 900:
        return cached[1]

    try:
        from app.services.concept_trees import _pull_live_baselines
        b = await asyncio.to_thread(_pull_live_baselines)
    except Exception:
        b = {"SOFR": 4.35, "MORTGAGE30US": 6.65, "CORE_GOODS_CPI": 0.4, "SP500": 5950.0}

    fallback = _deterministic_age_geo_brief(req, b)
    try:
        from app.core.agent_loop import _get_client
        client = _get_client()
        if client is None:
            _SIGNAL_BRIEF_CACHE[ck] = (now, fallback)
            return fallback

        prompt = (
            f"Translate this live TranslucentNow market signal into plain, everyday English for residents in {city}:\n"
            f"Signal: {req.symbol} | Metric: {req.metric_badge} | Context: {req.label} | Model Lean: {req.prob}%\n"
            f"Live Macro Baselines: S&P 500={b.get('SP500')}, SOFR={b.get('SOFR')}%, 30Y Mortgage={b.get('MORTGAGE30US')}%, Core Goods CPI={b.get('CORE_GOODS_CPI')}%\n\n"
            "Return strict JSON with keys:\n"
            '- "summary": 2 crisp sentences explaining what this signal shows and whether pressure is isolated or broad-based across retail (XRT), housing, energy, and credit.\n'
            '- "age_geo_impacts": object with 4 keys ("18_24", "25_34", "35_49", "50_plus"), each 1–2 concise sentences explaining how these exact metrics impact that age group in ' + city + '.\n'
            "Rules: Zero jargon without plain meaning, zero investment or betting advice (no buy/sell/hold)."
        )
        resp = await asyncio.wait_for(
            client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[
                    {"role": "system", "content": "You are TranslucentNow AI ('Puts the math and truth first.'). Output valid JSON only."},
                    {"role": "user", "content": prompt},
                ],
                response_format={"type": "json_object"},
                temperature=0.25,
                max_tokens=320,
            ),
            timeout=5.5,
        )
        parsed = json.loads(resp.choices[0].message.content or "{}")
        if isinstance(parsed.get("summary"), str) and isinstance(parsed.get("age_geo_impacts"), dict):
            impacts = parsed["age_geo_impacts"]
            result = {
                "summary": parsed["summary"].strip(),
                "age_geo_impacts": {
                    k: str(impacts.get(k) or fallback["age_geo_impacts"][k]).strip()
                    for k in ("18_24", "25_34", "35_49", "50_plus")
                },
                "city": city,
                "source": "openai",
            }
            _SIGNAL_BRIEF_CACHE[ck] = (now, result)
            return result
    except Exception:
        pass

    _SIGNAL_BRIEF_CACHE[ck] = (now, fallback)
    return fallback
