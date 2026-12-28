import os, time
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
try:
    from ollama import Client
except ImportError:
    Client = None  # type: ignore
from app.core.config import get_settings

class ConceptNode(BaseModel):
    id: str
    name: str
    node_type: str
    metric_name: Optional[str] = None
    metric_unit: Optional[str] = None
    live_value: Optional[str] = None
    lag_months: Optional[int] = None
    pass_through_rate: Optional[float] = None
    summary: Optional[str] = None
    children: List["ConceptNode"] = Field(default_factory=list)

ConceptNode.model_rebuild()

_TREE_CACHE: Dict[str, Any] = {}

def _pull_live_baselines() -> Dict[str, float]:
    from datetime import datetime as _dt, timezone as _tz
    ck = f"baselines_{_dt.now(_tz.utc).strftime('%Y-%m-%d')}"
    if ck in _TREE_CACHE and time.time() - _TREE_CACHE[ck][0] < 14400:
        return _TREE_CACHE[ck][1]

    vals = {
        "SOFR": 4.35,
        "DGS10": 4.25,
        "BAA10Y": 1.65,
        "MORTGAGE30US": 6.65,
        "CORE_GOODS_CPI": 0.4,
        "CS_INDEX": 325.0,
        "SP500": 5950.0,
        "ES_FUT": 5995.0,
        "VNQ_YIELD": 4.1,
        "XRT_PRICE": 79.5,
    }
    from concurrent.futures import ThreadPoolExecutor as _TPE, TimeoutError as _TE
    api_key = os.getenv("FRED_API_KEY", "")

    def _fetch_fred_all():
        out = {}
        if not api_key or api_key == "your_fred_key_here":
            return out
        from fredapi import Fred
        fred = Fred(api_key=api_key)
        for k, sid in [
            ("SOFR", "SOFR"),
            ("DGS10", "DGS10"),
            ("BAA10Y", "BAA10Y"),
            ("MORTGAGE30US", "MORTGAGE30US"),
            ("CS_INDEX", "CSUSHPINSA"),
        ]:
            try:
                s = fred.get_series(sid, observation_start="2024-01-01").dropna()
                if len(s) > 0:
                    out[k] = round(float(s.iloc[-1]), 2)
            except Exception:
                pass
        try:
            cg = fred.get_series("CUSR0000SACL1E", observation_start="2023-01-01").dropna()
            if len(cg) >= 13:
                out["CORE_GOODS_CPI"] = round(((float(cg.iloc[-1]) / float(cg.iloc[-13])) - 1.0) * 100, 2)
        except Exception:
            pass
        return out

    def _fetch_yahoo_batch():
        out = {}
        try:
            from yahooquery import Ticker
            df = Ticker(["^GSPC", "ES=F", "XRT"], asynchronous=False).history(period="5d")
            if hasattr(df, "empty") and not df.empty and "close" in df.columns:
                lvl0 = df.index.get_level_values(0)
                for k, sym in [("SP500", "^GSPC"), ("ES_FUT", "ES=F"), ("XRT_PRICE", "XRT")]:
                    if sym in lvl0:
                        sub = df.loc[sym]["close"].dropna()
                        if len(sub) > 0:
                            out[k] = round(float(sub.iloc[-1]), 2)
        except Exception:
            pass
        return out

    pool = _TPE(max_workers=2)
    f_fred = pool.submit(_fetch_fred_all)
    f_yq = pool.submit(_fetch_yahoo_batch)
    try:
        vals.update(f_fred.result(timeout=4.0))
    except Exception:
        pass
    try:
        vals.update(f_yq.result(timeout=3.5))
    except Exception:
        pass
    pool.shutdown(wait=False)

    _TREE_CACHE[ck] = (time.time(), vals)
    return vals

_CONCEPT_TREES_CACHE: dict = {}

def build_concept_trees(rate_shock_bps: int = 25, retailer_passthrough: float = 0.60) -> Dict[str, Any]:
    import time as _t
    _ck = (round(float(rate_shock_bps), 2), round(float(retailer_passthrough), 3))
    _hit = _CONCEPT_TREES_CACHE.get(_ck)
    if _hit and (_t.time() - _hit[0]) < 300:
        return _hit[1]
    b = _pull_live_baselines()
    shock_pct = rate_shock_bps / 100.0
    basis = round(b["SP500"] * ((b["SOFR"] - 1.35) / 100.0) * (90.0 / 365.0), 2)
    new_sofr = round(b["SOFR"] + shock_pct, 2)
    cre_spread_bps = round(b["BAA10Y"] * 100 + rate_shock_bps * 0.6)
    rent_lift_pct = round(shock_pct * 0.85 * 4.2, 2)
    occ_pressure_bps = round(rent_lift_pct * 0.70 * 100)
    shelf_cpi_lift = round(rent_lift_pct * 0.70 * retailer_passthrough, 2)
    proj_core_goods_cpi = round(b["CORE_GOODS_CPI"] + shelf_cpi_lift, 2)

    index_tree = ConceptNode(
        id="index-ecosystem",
        name="Index Ecosystem (Spot Benchmark ↔ Derivative Contract)",
        node_type="ecosystem",
        summary="Maps how spot market indices and index futures connect across Core Components, Tradability, Pricing Basis, Trading Hours, and Expiration.",
        children=[
            ConceptNode(
                id="market-index",
                name="1. Market Index (Spot Benchmark)",
                node_type="branch",
                lag_months=0,
                children=[
                    ConceptNode(
                        id="idx-core",
                        name="Core Components",
                        node_type="dimension",
                        children=[
                            ConceptNode(
                                id="idx-assets",
                                name="Underlying Assets",
                                node_type="parent",
                                children=[
                                    ConceptNode(id="idx-eq", name="Equities (Stocks)", node_type="child", metric_name="Market Cap ($) & Float Weight (%)", live_value=f"S&P 500: {b['SP500']:,.0f} pts"),
                                    ConceptNode(id="idx-fi", name="Fixed Income (Bonds)", node_type="child", metric_name="Yield to Maturity (%) & Duration (Yrs)", live_value=f"10Y Treasury: {b['DGS10']}%"),
                                    ConceptNode(id="idx-re", name="Real Estate & Housing", node_type="child", metric_name="Repeat-Sales Index Points & Cap Rate (%)", live_value=f"Case-Shiller: {b['CS_INDEX']} | 30Y Mtg: {b['MORTGAGE30US']}%"),
                                    ConceptNode(id="idx-fx", name="Commodities & FX", node_type="child", metric_name="Spot Price ($) & FX Pair Rate", live_value="Tracked via S&P GSCI & DXY"),
                                ],
                            ),
                            ConceptNode(
                                id="idx-weight",
                                name="Weighting Math",
                                node_type="parent",
                                children=[
                                    ConceptNode(id="idx-meth", name="Methodology Rules", node_type="child", metric_name="Cap / Price / Equal Weighting (%)", live_value="Float-Adjusted Cap Weight"),
                                ],
                            ),
                        ],
                    ),
                    ConceptNode(
                        id="idx-trad",
                        name="Tradability (Proxy Vehicles — Indirect)",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="idx-etf", name="ETFs & Mutual Funds", node_type="child", metric_name="Expense Ratio (%) & AUM ($)", live_value=f"Retail ETF (XRT): ${b['XRT_PRICE']}"),
                            ConceptNode(id="idx-rep", name="Benchmark Replication", node_type="child", metric_name="Tracking Error (bps)", live_value="1–5 bps"),
                        ],
                    ),
                    ConceptNode(
                        id="idx-basis",
                        name="Pricing Basis & Hours & Expiration",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="idx-spot", name="Spot Valuation (Cash Session)", node_type="child", metric_name="Live Index Level (Points) • 6.5 hrs/day", live_value=f"{b['SP500']:,.2f} pts (9:30 AM–4:00 PM ET)"),
                            ConceptNode(id="idx-life", name="Perpetual Lifecycle", node_type="child", metric_name="Rebalance Frequency & Turnover (%)", live_value="Quarterly Rebalance"),
                        ],
                    ),
                ],
            ),
            ConceptNode(
                id="index-futures",
                name="2. Index Futures (Derivative Contract)",
                node_type="branch",
                lag_months=0,
                children=[
                    ConceptNode(
                        id="fut-spec",
                        name="Core Components (Contract Specifications)",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="fut-mult", name="Sizing (Contract Multiplier)", node_type="child", metric_name="$ per Index Point", live_value="$50 × E-mini S&P 500"),
                            ConceptNode(id="fut-tick", name="Minimum Increment", node_type="child", metric_name="Tick Size (Points) & Tick Value ($)", live_value="0.25 pts = $12.50/tick"),
                        ],
                    ),
                    ConceptNode(
                        id="fut-trad",
                        name="Tradability (Direct Exchange Access)",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="fut-depth", name="Market Depth & Margin", node_type="child", metric_name="Daily Volume, Open Interest & Initial Margin ($)", live_value="CME Globex Direct"),
                        ],
                    ),
                    ConceptNode(
                        id="fut-carry",
                        name="Pricing Basis (Cost of Carry / Fair Value)",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="fut-spread", name="Spot-Futures Divergence", node_type="child", metric_name="Basis Spread (Futures − Spot Points)", live_value=f"{basis:+.2f} pts (ES {b['ES_FUT']:,.0f} vs Spot {b['SP500']:,.0f})"),
                            ConceptNode(id="fut-sofr", name="Financing Inputs (SOFR Carry)", node_type="child", metric_name="Risk-Free Rate (SOFR %) − Dividend Yield (%)", live_value=f"Live SOFR: {b['SOFR']}% → Post-Shock: {new_sofr}%"),
                        ],
                    ),
                    ConceptNode(
                        id="fut-exp",
                        name="Trading Hours & Fixed Quarterly Cycle",
                        node_type="dimension",
                        children=[
                            ConceptNode(id="fut-globex", name="Electronic Window & Rollover", node_type="child", metric_name="23 hrs/day Sun–Fri • DTE & Calendar Spread", live_value="Mar / Jun / Sep / Dec Cycle"),
                        ],
                    ),
                ],
            ),
        ],
    )

    cre_tree = ConceptNode(
        id="cre-consumer-transmission",
        name="Commercial Real Estate to Consumer Price Transmission",
        node_type="ecosystem",
        summary="Tracks how Fed rate hikes flow from CRE debt refinancing into landlord NNN leases, retailer margins, and 3-month checkout inflation.",
        children=[
            ConceptNode(
                id="cre-b1",
                name="1. Commercial Debt & Landlord Squeeze (Upstream Trigger)",
                node_type="branch",
                lag_months=0,
                pass_through_rate=0.85,
                summary="Month 0: Floating-rate CRE debt resets immediately with SOFR; lenders widen spreads on older retail/office while favoring industrial & data centers.",
                children=[
                    ConceptNode(id="cre-sofr", name="Refinancing Cost Shock (Benchmark & Spreads)", node_type="child", metric_name="SOFR (%) + CRE Credit Spread (bps)", live_value=f"SOFR {new_sofr}% + {cre_spread_bps} bps spread", lag_months=0, pass_through_rate=0.85),
                    ConceptNode(id="cre-dscr", name="Debt Service Coverage & Cap Rates", node_type="child", metric_name="DSCR Ratio (x), LTV (%) & Retail/Industrial Cap Rate (%)", live_value=f"REIT Yield: {b['VNQ_YIELD']}% | Tighter DSCR", lag_months=0, pass_through_rate=0.85),
                ],
            ),
            ConceptNode(
                id="cre-b2",
                name="2. Landlord Rent & Lease Pass-Through (Midstream Squeeze)",
                node_type="branch",
                lag_months=1,
                pass_through_rate=0.70,
                summary="Month 1: Landlords pass higher debt service & insurance/tax escalations into A-class retail renewals and warehouse logistics leases.",
                children=[
                    ConceptNode(id="cre-nnn", name="Prime Retail & Triple-Net (NNN) Pass-Through", node_type="child", metric_name="Asking Rent ($/sq ft), Renewal Spread (%) & CAM/Tax ($/sq ft)", live_value=f"Est. +{rent_lift_pct}% lease escalation", lag_months=1, pass_through_rate=0.70),
                    ConceptNode(id="cre-ind", name="Fulfillment & Warehousing (Logistics)", node_type="child", metric_name="Industrial Rent Growth (%) & Vacancy Rate (%)", live_value=f"Est. +{round(rent_lift_pct * 1.25, 2)}% Industrial Rent | ~6.2% Vacancy", lag_months=1, pass_through_rate=0.70),
                ],
            ),
            ConceptNode(
                id="cre-b3",
                name="3. Retailer Margin Compression (Absorption vs. Pass-Through)",
                node_type="branch",
                lag_months=2,
                pass_through_rate=retailer_passthrough,
                summary="Month 2: Retailers weigh higher occupancy cost ratios against price elasticity—absorbing part in margins and passing the rest to shelf prices.",
                children=[
                    ConceptNode(id="cre-occ", name="Occupancy Cost Ratio & Profit Buffer", node_type="child", metric_name="Total Rent ÷ Gross Revenue (%) & Operating Margin (bps)", live_value=f"+{occ_pressure_bps} bps occupancy cost pressure", lag_months=2, pass_through_rate=retailer_passthrough),
                    ConceptNode(id="cre-elast", name="Pricing Strategy & Inventory Turnover", node_type="child", metric_name="Price Elasticity Score & Inventory Turnover (x)", live_value=f"Elasticity: {round(-0.75 - (1.0 - retailer_passthrough) * 0.9, 2)} | Turnover: 4.8x", lag_months=2, pass_through_rate=retailer_passthrough),
                ],
            ),
            ConceptNode(
                id="cre-b4",
                name="4. Consumer Price Hikes & Index Feedback (Downstream Outcome)",
                node_type="branch",
                lag_months=3,
                pass_through_rate=1.0,
                summary="Month 3: Shelf prices, shrinkflation, and delivery fees lift Core Goods CPI, feeding back into retail equity weights and futures carry.",
                children=[
                    ConceptNode(id="cre-cpi", name="Shelf Inflation & Stealth Shrinkflation", node_type="child", metric_name="Core Goods CPI (%), Unit Size (%) & Delivery Fees ($)", live_value=f"Core Goods CPI: {b['CORE_GOODS_CPI']}% → {proj_core_goods_cpi}% (+{shelf_cpi_lift}%)", lag_months=3, pass_through_rate=1.0),
                    ConceptNode(id="cre-fb", name="Consumer Trade-Down & Index/Futures Feedback", node_type="child", metric_name="Same-Store Sales (%), Retail Weight (%) & Futures Basis", live_value=f"XRT ${b['XRT_PRICE']} | Basis {basis:+.2f} pts", lag_months=3, pass_through_rate=1.0),
                ],
            ),
        ],
    )

    forecast_3m = [
        {"month": "Month 0 (Immediate)", "stage": "SOFR & CRE Debt Reset", "lag_months": 0, "pass_through_pct": 85, "metric_delta": f"SOFR +{rate_shock_bps} bps ({new_sofr}%)", "index_impact": round(shock_pct * 100, 1)},
        {"month": "Month 1 (30 Days)", "stage": "NNN Lease & Warehouse Escalation", "lag_months": 1, "pass_through_pct": 70, "metric_delta": f"Commercial Rent +{rent_lift_pct}%", "index_impact": round(rent_lift_pct * 25, 1)},
        {"month": "Month 2 (60 Days)", "stage": "Retailer Occupancy & Margin Squeeze", "lag_months": 2, "pass_through_pct": int(retailer_passthrough * 100), "metric_delta": f"Margin Pressure +{occ_pressure_bps} bps", "index_impact": round(occ_pressure_bps * 0.5, 1)},
        {"month": "Month 3 (90 Days)", "stage": "Checkout Prices & Core Goods CPI", "lag_months": 3, "pass_through_pct": round(85 * 0.70 * retailer_passthrough, 1), "metric_delta": f"Core Goods CPI +{shelf_cpi_lift}% ({proj_core_goods_cpi}%)", "index_impact": round(shelf_cpi_lift * 100, 1)},
    ]

    brief = (
        f"A +{rate_shock_bps} bps Fed rate shock lifts SOFR to {new_sofr}% immediately (Month 0), increasing commercial real estate refinancing spreads and driving an estimated +{rent_lift_pct}% NNN retail and warehouse rent escalation by Month 1. "
        f"At a {int(retailer_passthrough * 100)}% retailer pass-through rate, occupancy cost pressure of +{occ_pressure_bps} bps translates into a +{shelf_cpi_lift}% lift in Core Goods CPI (to {proj_core_goods_cpi}%) within 3 months, tightening consumer discretionary spending and widening the S&P 500 futures carry basis ({basis:+.2f} pts)."
    )

    settings = get_settings()
    ollama_url = getattr(settings, "ollama_host", None) or os.getenv("OLLAMA_HOST") or ("http://" + "host.docker.internal" + ":11434")
    if "docker.internal" in ollama_url and "host.docker.internal" not in ollama_url:
        ollama_url = ollama_url.replace("docker.internal", "host.docker.internal")

    try:
        from app.services.llm_router import chat_primary_llm
        prompt = (
            "Write strictly as a senior macro research analyst in 3 concise sentences. Do NOT start with 'Here is' or mention prompt instructions. "
            f"Give a sharp 3-sentence causal macro brief on a +{rate_shock_bps} bps Fed rate hike flowing from CRE debt (SOFR {new_sofr}%) "
            f"to NNN retail leases (+{rent_lift_pct}%), retailer margins ({int(retailer_passthrough * 100)}% pass-through), and 3-month Core Goods CPI ({proj_core_goods_cpi}%)."
        )
        raw_b, _ = chat_primary_llm(messages=[{"role": "user", "content": prompt}], temperature=0.2)
        brief = raw_b.split(":\n", 1)[-1].strip() if raw_b.lower().startswith("here is") else raw_b
    except Exception:
        pass

    voiceover = {
        "hook": f"A +{rate_shock_bps} bps Fed rate shock turns commercial real estate debt refinancing into a 90-day shelf-price squeeze for everyday consumers.",
        "upstream_catalyst": f"SOFR resets immediately to {new_sofr}% (+{rate_shock_bps} bps), widening CRE credit spreads to {cre_spread_bps} bps and shifting the S&P 500 futures carry basis to {basis:+.2f} pts.",
        "transmission_mechanism": f"Landlords push +{rent_lift_pct}% into triple-net retail and warehouse leases within 30 days, forcing retailers absorbing {int((1 - retailer_passthrough) * 100)}% of the +{occ_pressure_bps} bps occupancy hit to pass {int(retailer_passthrough * 100)}% onto checkout prices.",
        "downstream_trade_risk": f"Watch Core Goods CPI climb +{shelf_cpi_lift}% to {proj_core_goods_cpi}% over the next 3 months, pressuring discretionary retail equities (XRT ${b['XRT_PRICE']}) while keeping front-end rate expectations elevated.",
        "plain_english_summary": (
            f"For everyday households, a +{rate_shock_bps} bps rate hike means borrowing gets more expensive right away—from credit cards and auto loans to 30-year mortgages (currently {b['MORTGAGE30US']}%)—while savings and money market accounts begin paying slightly higher yields. "
            f"Over the next 60 to 90 days, as commercial landlords pass higher financing costs onto store and warehouse leases, retailers are projected to pass roughly {int(retailer_passthrough * 100)}% of that squeeze onto checkout prices, lifting goods inflation by +{shelf_cpi_lift}% (to {proj_core_goods_cpi}%). "
            f"In the markets right now, investors are rotating away from rate-sensitive retail and older commercial real estate toward cash-rich companies and industrial logistics, keeping index futures pricing cautious until inflation cools."
        ),
    }
    # Voiceover numbers locked to deterministic Python baselines

    from app.services.telemetry_archive import log_macro_snapshot
    log_macro_snapshot(b, rate_shock_bps, retailer_passthrough, proj_core_goods_cpi, basis)
    from datetime import datetime as _dt2, timezone as _tz2
    _now = _dt2.now(_tz2.utc)
    _res_ct = {
        "as_of_date": _now.strftime("%b %d, %Y"),
        "last_updated": _now.strftime("%Y-%m-%d"),
        "baselines": b,
        "rate_shock_bps": rate_shock_bps,
        "retailer_passthrough": retailer_passthrough,
        "forecast_3m": forecast_3m,
        "causal_brief": brief,
        "voiceover_outline": voiceover,
        "trees": {
            "index_ecosystem": index_tree.model_dump(),
            "cre_transmission": cre_tree.model_dump(),
        },
    }
    _CONCEPT_TREES_CACHE[_ck] = (_t.time(), _res_ct)
    return _res_ct
