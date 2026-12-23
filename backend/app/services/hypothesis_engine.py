from typing import List, Dict
from app.services.probability_engine import probability_engine
from app.services.verb_taxonomy import analyze_verbs


class HypothesisEngine:
    POS = ["growth", "surge", "record", "boost", "improve", "gain", "rise", "expand", "rally", "strong", "win", "victory", "dominate", "sweep", "comeback", "championship", "title", "breakthrough", "innovation", "profit", "beat", "beats", "upgrade", "recovery", "rebound", "hire", "hiring", "soar", "climb", "outpace"]
    NEG = ["decline", "crisis", "drop", "fall", "risk", "loss", "crash", "warning", "injury", "defeat", "slump", "blowout", "retire", "trade", "out", "probe", "lawsuit", "cut", "layoff", "layoffs", "delay", "weakness", "vulnerabilities", "threat", "scandal", "tumble", "sink", "sinks", "shutdown", "inflation", "debt", "slash", "gut"]

    TICKERS = {
        "AAPL": ["apple", "iphone", "ipad", "mac", "tim cook", "ios"],
        "NVDA": ["nvidia", "jensen huang", "gpu", "cuda", "blackwell"],
        "MSFT": ["microsoft", "azure", "copilot", "satya nadella", "windows"],
        "GOOGL": ["google", "alphabet", "gemini", "youtube", "waymo", "sundar pichai"],
        "META": ["meta", "facebook", "instagram", "threads", "zuckerberg", "llama"],
        "AMZN": ["amazon", "aws", "prime", "goodreads", "andy jassy"],
        "TSLA": ["tesla", "elon musk", "cybertruck", "fsd", "robotaxi"],
        "BZ=F": ["oil", "crude", "brent", "opec", "hormuz", "tanker", "blockade", "iran", "energy"],
        "GC=F": ["gold", "safe haven", "bullion", "central bank", "reserve"],
        "EFA": ["europe", "eu", "uk", "britain", "japan", "asia", "global", "international"],
        "FXE": ["euro", "ecb", "currency", "fx", "dollar", "brussels"],
        "ITA": ["defense", "military", "nato", "missile", "fighter", "pentagon", "security"],
    }

    DRIVERS = {
        "tech": ("AI infrastructure & product rollouts", "regulatory probes & cybersecurity risks"),
        "nasdaq": ("megacap earnings & AI capital spending", "valuation pressure & rate sensitivity"),
        "economy": ("labor resilience & corporate investment", "inflation stickiness & consumer credit strain"),
        "housing": ("home equity & constrained supply", "elevated mortgage rates & buyer affordability"),
        "sports": ("active league momentum & marquee matchups", "injuries & late-season volatility"),
        "world": ("diplomatic breakthroughs, EU trade & global liquidity", "energy chokepoints, sanctions & geopolitical escalation"),
    }

    SPORTS = {
        "NFL": ["nfl", "football", "chiefs", "eagles", "cowboys", "touchdown", "quarterback", "super bowl", "packers", "49ers", "ravens", "bills"],
        "NBA": ["nba", "basketball", "lakers", "celtics", "warriors", "nuggets", "dunk", "playoffs", "lebron", "curry", "jokic"],
        "MLB": ["mlb", "baseball", "yankees", "dodgers", "home run", "pitcher", "innings", "world series", "batting"],
        "NHL": ["nhl", "hockey", "penguins", "oilers", "lightning", "stanley cup", "puck", "goalie"],
        "Soccer": ["soccer", "premier league", "mls", "goal", "epl", "arsenal", "liverpool", "real madrid", "messi", "ronaldo", "world cup", "champions league"],
        "Tennis": ["tennis", "atp", "wta", "grand slam", "wimbledon", "us open", "djokovic", "alcaraz", "sabalenka", "ace"],
        "Golf": ["golf", "pga", "lpga", "masters", "open championship", "birdie", "eagle", "mcilroy", "woods", "liv"],
        "F1/Motorsport": ["formula 1", "f1", "grand prix", "verstappen", "hamilton", "leclerc", "monaco"],
    }

    @staticmethod
    def _sentiment(text: str) -> Dict[str, int]:
        t = text.lower()
        return {
            "positive": sum(1 for w in HypothesisEngine.POS if w in t),
            "negative": sum(1 for w in HypothesisEngine.NEG if w in t),
            "uncertain": sum(1 for w in ["uncertain", "mixed", "close", "tie", "upset", "rivalry"] if w in t),
        }

    @staticmethod
    def _classify(articles: List[Dict], topic: str):
        bullish, bearish = [], []
        pos_cnt = neg_cnt = 0
        for a in articles:
            title, summary = (a.get("title") or "").strip(), (a.get("summary") or "").strip()
            if not title:
                continue
            s = HypothesisEngine._sentiment(f"{title} {summary}")
            vinfo = analyze_verbs(title)
            top_v = vinfo["matched_verbs"][0] if vinfo["matched_verbs"] else None
            weight = 2 if (top_v and top_v["intensity"] == 3) else 1
            net = (s["positive"] - s["negative"]) * weight
            vtag = f" • Verb: '{top_v['verb']}' ({top_v['branch']})" if top_v else ""
            item = {
                "title": title, "source": a.get("source") or "News Feed", "link": a.get("link") or "",
                "net_score": net,
                "why_it_matters": (summary[:130] + "..." if len(summary) > 130 else summary) or f"Key {topic} catalyst.",
            }
            if net > 0:
                pos_cnt += 1
                item["signal_label"] = f"+{max(1, s['positive'])} Bullish{vtag}"
                bullish.append(item)
            elif net < 0:
                neg_cnt += 1
                item["signal_label"] = f"-{max(1, s['negative'])} Caution{vtag}"
                bearish.append(item)
            else:
                item["signal_label"] = f"Context{vtag}"
                (bullish if len(bullish) <= len(bearish) else bearish).append(item)
        bullish.sort(key=lambda x: x["net_score"], reverse=True)
        bearish.sort(key=lambda x: x["net_score"])
        return bullish[:5], bearish[:5], pos_cnt, neg_cnt

    @staticmethod
    def _movers(individual_stocks: Dict, articles: List[Dict]) -> Dict[str, List[Dict]]:
        stocks = (individual_stocks or {}).get("stocks") or {}
        if not stocks:
            return {"gainers": [], "decliners": []}
        def cat(ticker: str, gain: bool) -> str:
            kws = HypothesisEngine.TICKERS.get(ticker.upper(), [ticker.lower()])
            for a in articles:
                t = a.get("title") or ""
                if any(k in t.lower() for k in kws):
                    return " ".join(t.split()[:6])
            return "Sector momentum & inflows" if gain else "Valuation & macro headwind pressure"
        g = sorted([(t, i) for t, i in stocks.items() if (i.get("ytd_return") or 0) > 0], key=lambda x: x[1]["ytd_return"], reverse=True)[:4]
        d = sorted([(t, i) for t, i in stocks.items() if (i.get("ytd_return") or 0) < 0], key=lambda x: x[1]["ytd_return"])[:4]
        return {
            "gainers": [{"ticker": t, "formatted_pct": f"{float(i['ytd_return']):+.0f}%", "catalyst": cat(t, True)} for t, i in g],
            "decliners": [{"ticker": t, "formatted_pct": f"{float(i['ytd_return']):+.0f}%", "catalyst": cat(t, False)} for t, i in d],
        }

    @staticmethod
    def _stance(prob: float) -> str:
        return "Strongly Bullish" if prob >= 70 else ("Cautiously Bullish" if prob >= 55 else ("Mixed / Balanced" if prob >= 45 else "Caution Advised"))

    SEVERITY_LEGEND = {
        1: "Severity 1 — Mild Jitters / Routine Consolidation (0.5%–2% move)",
        2: "Severity 2 — Nervousness & Sentiment Shift (2%–5% move)",
        3: "Severity 3 — Directional Breakout / Policy Squeeze (10%–19% move)",
        4: "Severity 4 — Extreme Velocity / Supply Shock (20%+ move)",
        5: "Severity 5 — Systemic Contagion / Structural Extremes",
    }

    WORLD_THEMES = {
        "Energy & Chokepoints": (["oil", "hormuz", "tanker", "blockade", "opec", "pipeline", "gas", "iran"], "Brent Crude (BZ=F) & Energy (XLE) spike; Global Equities (EFA) face margin pressure"),
        "Trade, Tariffs & Sanctions": (["tariff", "sanction", "trade", "export", "import", "customs", "embargo", "wto"], "FX & Export-heavy EU/Asian equities (EFA) reprice supply-chain costs"),
        "Defense & Geopolitical Conflict": (["war", "military", "missile", "nato", "strike", "troops", "israel", "ukraine", "russia", "china"], "Defense (ITA) & Gold (GC=F) attract safe-haven inflows"),
        "EU Policy & Sovereign Macro": (["eu", "europe", "ecb", "brussels", "parliament", "election", "government", "treaty"], "Euro (FXE) & European sovereign yields adjust to fiscal/rate path"),
    }

    @staticmethod
    def _build_world_correlations(articles: List[Dict], market_data: Dict) -> List[Dict]:
        series = (market_data or {}).get("series") or {}
        efa = series.get("EFA", {}).get("values", [])
        oil = series.get("BZ=F", {}).get("values", [])
        gold = series.get("GC=F", {}).get("values", [])

        def corr_str(a, b):
            n = min(len(a), len(b))
            if n < 20:
                return "n/a"
            import numpy as _np
            r = float(_np.corrcoef(a[-n:], b[-n:])[0, 1])
            return f"{r:+.2f}"

        oil_corr = corr_str(efa, oil)
        gold_corr = corr_str(efa, gold)

        rows = []
        for theme, (kws, impact) in HypothesisEngine.WORLD_THEMES.items():
            hits = [a for a in articles if any(k in (a.get("title", "") + " " + a.get("summary", "")).lower() for k in kws)]
            if not hits:
                continue
            v_scores = [analyze_verbs(h.get("title", "")).get("high_intensity_count", 0) for h in hits]
            sev = min(5, max(1, 1 + len(hits) // 2 + (1 if sum(v_scores) > 0 else 0)))
            corr_tag = f"5Y EFA/Oil r={oil_corr}" if "Energy" in theme else f"5Y EFA/Gold r={gold_corr}"
            rows.append({
                "sport": f"{theme} (Sev {sev}/5)",
                "articles": len(hits),
                "momentum": f"{corr_tag}",
                "probability": min(95, 45 + sev * 10),
                "impact": impact,
            })
        return rows

    @staticmethod
    def analyze_topic(articles: List[Dict], topic: str, market_data=None, individual_stocks=None) -> Dict:
        is_sports = topic.lower() == "sports"
        arts = [a for a in articles if a.get("category", "").lower() == "sports"] if is_sports else articles
        breakdown = []
        if is_sports:
            for sp, kws in HypothesisEngine.SPORTS.items():
                hits = [a for a in arts if any(k in (a.get("title", "") + a.get("summary", "")).lower() for k in kws)]
                s = HypothesisEngine._sentiment(" ".join(a.get("title", "") + " " + a.get("summary", "") for a in hits))
                tot = s["positive"] + s["negative"]
                net = (s["positive"] - s["negative"]) / tot if tot else 0
                lbl = "Surging" if net > 0.2 else ("Fading" if net < -0.2 else ("Steady" if tot else "Neutral"))
                breakdown.append({"sport": sp, "articles": len(hits), "signals": s, "momentum": lbl, "probability": round(50 + net * 50, 0)})

        combined = " ".join(f"{a.get('title', '')} {a.get('summary', '')}" for a in arts).lower()
        sent = HypothesisEngine._sentiment(combined) if arts else {"positive": 0, "negative": 0, "uncertain": 0}

        if not is_sports and market_data and market_data.get("series"):
            mc = probability_engine.run_monte_carlo(market_data, sent, topic, time_horizon_days=90, num_simulations=10000)
            prob, dp, er, vol, pct = mc["probability_positive"], mc["data_points"], mc["expected_return_pct"], mc["volatility"], mc["percentile_returns"]
        else:
            tot = sent["positive"] + sent["negative"]
            prob = 50.0 if tot == 0 else (sent["positive"] / tot) * 100
            dp, er, vol, pct = len(arts), 0.0, 0.0, {}

        p_rnd = round(prob, 0)
        stance = HypothesisEngine._stance(p_rnd)
        bull_d, bear_d = HypothesisEngine.DRIVERS.get(topic.lower(), ("positive sector catalysts", "macro uncertainty & downside risk"))
        bull_a, bear_a, pos_c, neg_c = HypothesisEngine._classify(arts, topic)
        if topic.lower() == "world":
            breakdown = HypothesisEngine._build_world_correlations(arts, market_data)
        p10 = pct.get("p10")
        p90 = pct.get("p90")
        mc_tag = f" • 90d Predictability: {er:+.1f}% exp (P10 {p10:+.1f}% / P90 {p90:+.1f}%)" if (p10 is not None and p90 is not None) else ""
        verdict = f"{topic.upper()}: {stance} ({p_rnd:.0f}% Bullish / Upward Catalyst) — Driven by {bull_d}, offset by {bear_d}{mc_tag}"

        return {
            "topic": topic, "article_count": len(arts), "data_points": dp, "probability_positive": p_rnd,
            "stance_label": stance, "headline_verdict": verdict,
            "evidence_note": f"Based on {len(arts)} articles scanned ({pos_c} Positive vs. {neg_c} Negative)",
            "bull_driver": bull_d, "bear_driver": bear_d,
            "outcome": "positive" if p_rnd >= 55 else ("negative" if p_rnd <= 45 else "uncertain"),
            "expected_return": round(er, 2), "volatility": round(vol, 2), "percentile_returns": pct,
            "summary": verdict, "sports_breakdown": breakdown, "sentiment_breakdown": sent,
            "positive_article_count": pos_c, "negative_article_count": neg_c,
            "individual_stocks": (individual_stocks or {}).get("stocks", {}),
            "movers": HypothesisEngine._movers(individual_stocks, arts),
            "bullish_articles": bull_a, "bearish_articles": bear_a,
            "supporting_headlines": [{"title": a.get("title", ""), "source": a.get("source", ""), "link": a.get("link", "")} for a in arts[:12]],
        }


hypothesis_engine = HypothesisEngine()

# SPORTS_CLEAN_V1: Ensure Sports never uses Wall Street Bullish/Bearish jargon
def _clean_sports_payload(topic: str, res: dict) -> dict:
    if isinstance(res, dict) and (topic or "").strip().lower() == "sports":
        prob = int(res.get("bull_probability", 50))
        res["stance_label"] = (
            "Strong Momentum" if prob >= 65 else
            "Favorable Edge" if prob >= 55 else
            "Balanced Matchup" if prob >= 45 else
            "Injury / Slump Pressure"
        )
        for k in ("headline_verdict", "summary"):
            if isinstance(res.get(k), str):
                res[k] = (
                    res[k]
                    .replace("Strongly Bullish", "Strong Momentum")
                    .replace("Moderately Bullish", "Favorable Edge")
                    .replace("Moderately Bearish", "Injury / Slump Pressure")
                    .replace("Strongly Bearish", "Heavy Slump Pressure")
                    .replace("Bullish / Upward Catalyst", "Positive Momentum")
                    .replace("Bullish", "Positive Momentum")
                    .replace("Bearish", "Headwind Pressure")
                )
    return res

if isinstance(hypothesis_engine, dict):
    for _fn_key in list(hypothesis_engine.keys()):
        if callable(hypothesis_engine[_fn_key]):
            _orig_fn = hypothesis_engine[_fn_key]
            def _make_wrapped(fn):
                def _wrapped(*args, **kwargs):
                    out = fn(*args, **kwargs)
                    t_arg = kwargs.get("topic") or (args[0] if args and isinstance(args[0], str) else "")
                    return _clean_sports_payload(t_arg, out)
                return _wrapped
            hypothesis_engine[_fn_key] = _make_wrapped(_orig_fn)
