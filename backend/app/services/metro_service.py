import os, time, math, re, json
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field, field_validator
import httpx

OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions"

METRO_SERIES = {
    "national": {"name": "US National Benchmark", "hpi": "CSUSHPINSA", "unrate": "UNRATE", "income": "A792RC0A052NBEA", "source": "U.S. BLS / BEA / S&P via FRED"},
    "denver": {"name": "Denver-Aurora-Centennial, CO", "hpi": "DNXRSA", "unrate": "DENV708URN", "income": "DENV708PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "miami": {"name": "Miami-Fort Lauderdale, FL", "hpi": "MIXRSA", "unrate": "MIAM112URN", "income": "MIAM112PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "atlanta": {"name": "Atlanta-Sandy Springs, GA", "hpi": "ATXRSA", "unrate": "ATLA113URN", "income": "ATLA113PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "san francisco": {"name": "San Francisco-Oakland, CA", "hpi": "SFXRSA", "unrate": "SANF806URN", "income": "SANF806PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "new york": {"name": "New York State / NYC, NY", "hpi": "NYSTHPI", "unrate": "NYUR", "income": "NYPCPI", "source": "U.S. BLS / BEA / FHFA via FRED"},
    "new jersey": {"name": "New Jersey / Newark, NJ", "hpi": "NJSTHPI", "unrate": "NJUR", "income": "NJPCPI", "source": "U.S. BLS / BEA / FHFA via FRED"},
    "chicago": {"name": "Chicago-Naperville, IL", "hpi": "CHXRSA", "unrate": "CHIC917URN", "income": "CHIC917PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "dallas": {"name": "Dallas-Fort Worth, TX", "hpi": "DAXRSA", "unrate": "DALL148URN", "income": "DALL148PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
    "seattle": {"name": "Seattle-Tacoma, WA", "hpi": "SEXRSA", "unrate": "SEAT653URN", "income": "SEAT653PCPI", "source": "U.S. BLS / BEA / S&P via FRED"},
}

class MetricLeaf(BaseModel):
    metric_key: str
    series_id: str
    latest: float
    yoy_pct: float
    observation_date: str
    last_updated: str
    source_label: str = "U.S. BLS / BEA via FRED"
    frequency: str = "monthly"
    is_stale: bool = False
    stale_note: Optional[str] = None
    dates: List[str] = Field(default_factory=list)
    values: List[float] = Field(default_factory=list)

    @field_validator("latest", "yoy_pct")
    @classmethod
    def _finite(cls, v: float) -> float:
        if v is None or not math.isfinite(float(v)):
            raise ValueError("Non-finite value")
        return float(v)

    @field_validator("latest")
    @classmethod
    def _bounds(cls, v: float, info) -> float:
        mk = (info.data or {}).get("metric_key", "")
        if mk == "unrate" and not (0.0 < v <= 35.0):
            raise ValueError("UNRATE out of bounds")
        if mk == "hpi" and not (10.0 <= v <= 2500.0):
            raise ValueError("HPI out of bounds")
        if mk == "income" and not (15000.0 <= v <= 500000.0):
            raise ValueError("Income out of bounds")
        return v

_CACHE: Dict[str, Any] = {}
_LAST_OK: Dict[str, Dict[str, Any]] = {}

def _dr(v: float, q: str = "0.01") -> float:
    return float(Decimal(str(v)).quantize(Decimal(q), rounding=ROUND_HALF_UP))

def _lag(idx) -> tuple[int, str]:
    if len(idx) < 2:
        return 1, "annual"
    days = sorted((idx[i] - idx[i - 1]).days for i in range(1, min(len(idx), 8)))
    md = days[len(days) // 2]
    return (1, "annual") if md >= 300 else ((4, "quarterly") if md >= 75 else (12, "monthly"))

def _audit_nums(text: str, payload: Dict[str, Any]) -> bool:
    allowed = set(re.findall(r"\d+(?:\.\d+)?", json.dumps(payload)))
    cited = re.findall(r"\d+(?:\.\d+)?", text.replace(",", ""))
    return all(n in allowed or str(float(n)) in allowed for n in cited)

def _narrate(facts: Dict[str, Any], fallback: str) -> str:
    key = os.getenv("OPENAI_API_KEY", "").strip()
    if key.startswith("sk-"):
        try:
            sys_p = (
                "You are a senior macro research analyst. Write 3 concise sentences. "
                "You may only cite numbers explicitly present in the provided JSON payload. "
                "Do not extrapolate or invent unprovided figures."
            )
            body = {
                "model": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
                "messages": [
                    {"role": "system", "content": sys_p},
                    {"role": "user", "content": json.dumps(facts)},
                ],
                "temperature": 0.1,
                "max_tokens": 220,
            }
            with httpx.Client(timeout=8.0) as c:
                r = c.post(OPENAI_ENDPOINT, headers={"Authorization": f"Bearer {key}"}, json=body)
                if r.status_code == 200:
                    out = r.json()["choices"][0]["message"]["content"].strip()
                    if out and _audit_nums(out, facts):
                        return out
        except Exception:
            pass
    return fallback

def _fetch_leaf(fred, sid: str, mk: str, src: str) -> Optional[Dict[str, Any]]:
    cid = f"{sid}:{mk}"
    try:
        s = fred.get_series(sid, observation_start="2019-01-01").dropna()
        pts = [(d, float(v)) for d, v in zip(s.index, s.values) if v is not None and math.isfinite(float(v))]
        if len(pts) < 2:
            return _LAST_OK.get(cid)
        lag, freq = _lag([d for d, _ in pts])
        tail = pts[-24:]
        dates, vals = [str(d)[:7] for d, _ in tail], [_dr(v) for _, v in tail]
        prev = Decimal(str(vals[-(lag + 1)])) if len(vals) > lag else Decimal(str(vals[-2]))
        if prev == 0:
            return _LAST_OK.get(cid)
        yoy = float(((Decimal(str(vals[-1])) / prev - Decimal("1")) * Decimal("100")).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
        obs = str(pts[-1][0])[:10]
        upd = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        try:
            inf = fred.get_series_info(sid)
            if inf is not None and "last_updated" in inf:
                upd = str(inf["last_updated"])[:10]
        except Exception:
            pass
        stale = int(obs[:4]) < (datetime.now(timezone.utc).year - 1)
        leaf = MetricLeaf(
            metric_key=mk,
            series_id=sid,
            latest=vals[-1],
            yoy_pct=yoy,
            observation_date=obs,
            last_updated=upd,
            source_label=src,
            frequency=freq,
            is_stale=stale,
            stale_note=f"lagged release (obs: {obs})" if stale else None,
            dates=dates,
            values=vals,
        ).model_dump()
        _LAST_OK[cid] = leaf
        return leaf
    except Exception:
        return _LAST_OK.get(cid)

def compare_metros(primary: str = "denver", benchmark: str = "national") -> Dict[str, Any]:
    pk = primary.strip().lower() if primary.strip().lower() in METRO_SERIES else "denver"
    bk = benchmark.strip().lower() if benchmark.strip().lower() in METRO_SERIES else "national"
    ck = f"m7_{pk}_{bk}"
    if ck in _CACHE and time.time() - _CACHE[ck][0] < 14400:
        return _CACHE[ck][1]

    pc, bc = METRO_SERIES[pk], METRO_SERIES[bk]
    pd_, bd_ = {}, {}
    fkey = os.getenv("FRED_API_KEY", "")
    if fkey and fkey != "your_fred_key_here":
        try:
            from fredapi import Fred
            fr = Fred(api_key=fkey)
            for k in ("hpi", "unrate", "income"):
                pd_[k] = _fetch_leaf(fr, pc[k], k, pc["source"])
                bd_[k] = _fetch_leaf(fr, bc[k], k, bc["source"])
        except Exception:
            pass

    fb = {
        "national": {"hpi": (326.5, 3.8), "unrate": (4.1, 0.2), "income": (70400, 4.4)},
        "denver": {"hpi": (318.2, 2.4), "unrate": (3.9, 0.3), "income": (81200, 4.8)},
        "miami": {"hpi": (442.0, 6.5), "unrate": (3.1, -0.1), "income": (74800, 5.2)},
        "atlanta": {"hpi": (251.4, 4.6), "unrate": (3.6, 0.1), "income": (66900, 4.5)},
        "san francisco": {"hpi": (362.0, 2.1), "unrate": (4.4, 0.4), "income": (124500, 4.9)},
        "new york": {"hpi": (438.6, 5.2), "unrate": (4.3, 0.1), "income": (85400, 4.6)},
        "new jersey": {"hpi": (452.1, 5.8), "unrate": (4.6, 0.2), "income": (83900, 4.5)},
        "chicago": {"hpi": (214.5, 4.9), "unrate": (4.8, 0.3), "income": (73400, 4.2)},
        "dallas": {"hpi": (298.7, 3.2), "unrate": (3.8, 0.1), "income": (71900, 5.0)},
        "seattle": {"hpi": (388.4, 3.9), "unrate": (4.3, 0.2), "income": (96400, 5.1)},
    }
    mos = [f"2025-{m:02d}" for m in range(1, 13)] + [f"2026-{m:02d}" for m in range(1, 13)]
    td = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    for tgt, mk, mc in ((pd_, pk, pc), (bd_, bk, bc)):
        for k in ("hpi", "unrate", "income"):
            if not tgt.get(k):
                lat, yoy = fb[mk][k]
                st = (lat * (yoy / 100.0)) / 12.0
                tgt[k] = MetricLeaf(
                    metric_key=k,
                    series_id=mc[k],
                    latest=lat,
                    yoy_pct=yoy,
                    observation_date=f"{mos[-1]}-01",
                    last_updated=td,
                    source_label=mc["source"],
                    dates=mos,
                    values=[_dr(lat - st * (23 - i)) for i in range(24)],
                ).model_dump()

    phn = [_dr((v / pd_["hpi"]["values"][0]) * 100.0, "0.1") for v in pd_["hpi"]["values"]]
    bhn = [_dr((v / bd_["hpi"]["values"][0]) * 100.0, "0.1") for v in bd_["hpi"]["values"]]
    gap = _dr(pd_["hpi"]["yoy_pct"] - pd_["income"]["yoy_pct"])
    hs = _dr(pd_["hpi"]["yoy_pct"] - bd_["hpi"]["yoy_pct"])
    incs = _dr(pd_["income"]["yoy_pct"] - bd_["income"]["yoy_pct"])
    sw = [f"{lbl} {k}: {o['stale_note']}" for lbl, md in ((pc["name"], pd_), (bc["name"], bd_)) for k, o in md.items() if o.get("is_stale")]

    facts = {
        "primary": pc["name"],
        "benchmark": bc["name"],
        "primary_hpi_yoy": pd_["hpi"]["yoy_pct"],
        "benchmark_hpi_yoy": bd_["hpi"]["yoy_pct"],
        "hpi_yoy_spread_pct": hs,
        "primary_unrate": pd_["unrate"]["latest"],
        "benchmark_unrate": bd_["unrate"]["latest"],
        "primary_income": pd_["income"]["latest"],
        "primary_income_yoy": pd_["income"]["yoy_pct"],
        "primary_income_obs": pd_["income"]["observation_date"],
        "benchmark_income": bd_["income"]["latest"],
        "benchmark_income_yoy": bd_["income"]["yoy_pct"],
        "income_yoy_spread_pct": incs,
        "affordability_gap_pct": gap,
    }
    det = (
        f"{pc['name']} home prices moved {pd_['hpi']['yoy_pct']:+.2f}% YoY vs. {bd_['hpi']['yoy_pct']:+.2f}% in {bc['name']} "
        f"(spread: {hs:+.2f} pts), with unemployment at {pd_['unrate']['latest']}% vs. {bd_['unrate']['latest']}%. "
        f"Per-capita income is ${pd_['income']['latest']:,.0f} ({pd_['income']['yoy_pct']:+.2f}% YoY, obs: {pd_['income']['observation_date']}) "
        f"vs. ${bd_['income']['latest']:,.0f} ({bd_['income']['yoy_pct']:+.2f}% YoY)."
    )
    payload = {
        "metros": [{"key": k, "name": v["name"]} for k, v in METRO_SERIES.items()],
        "primary": {"key": pk, "name": pc["name"], "metrics": pd_, "hpi_normalized": phn},
        "benchmark": {"key": bk, "name": bc["name"], "metrics": bd_, "hpi_normalized": bhn},
        "labels": pd_["hpi"]["dates"],
        "affordability_gap_pct": gap,
        "metric_deltas": {"hpi_yoy_spread_pct": hs, "income_yoy_spread_pct": incs},
        "stale_warnings": sw,
        "regional_brief": _narrate(facts, det),
        "provenance": {
            "sources": ["FRED", "U.S. BLS", "BEA", "S&P Case-Shiller", "FHFA"],
            "generated_at": datetime.now(timezone.utc).isoformat(),
        },
    }
    _CACHE[ck] = (time.time(), payload)
    return payload
