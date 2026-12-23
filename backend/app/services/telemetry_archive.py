import sqlite3, json
from datetime import datetime, timezone
from pathlib import Path

ARCHIVE_DB = Path("/app/data/telemetry_archive.db")

def _init_db():
    ARCHIVE_DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(ARCHIVE_DB)
    cur = conn.cursor()
    cur.execute("""
        CREATE TABLE IF NOT EXISTS macro_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            snap_date TEXT NOT NULL,
            recorded_at TEXT NOT NULL,
            sofr REAL,
            dgs10 REAL,
            baa10y REAL,
            mortgage30us REAL,
            core_goods_cpi REAL,
            sp500 REAL,
            carry_basis REAL,
            rate_shock_bps INTEGER,
            retailer_passthrough REAL,
            proj_3m_cpi REAL,
            UNIQUE(snap_date, rate_shock_bps, retailer_passthrough)
        )
    """)
    cur.execute("""
        CREATE TABLE IF NOT EXISTS hypothesis_snapshots (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            snap_date TEXT NOT NULL,
            recorded_at TEXT NOT NULL,
            topic_slug TEXT NOT NULL,
            probability_positive INTEGER,
            article_count INTEGER,
            lifting_driver TEXT,
            weighing_driver TEXT,
            tickers_json TEXT,
            UNIQUE(snap_date, topic_slug)
        )
    """)
    conn.commit()
    conn.close()

def log_macro_snapshot(baselines: dict, shock_bps: int, passthrough: float, proj_cpi: float, basis: float):
    try:
        _init_db()
        now = datetime.now(timezone.utc)
        snap_date = now.strftime("%Y-%m-%d")
        conn = sqlite3.connect(ARCHIVE_DB)
        conn.execute(
            """INSERT OR REPLACE INTO macro_snapshots
               (snap_date, recorded_at, sofr, dgs10, baa10y, mortgage30us, core_goods_cpi, sp500, carry_basis, rate_shock_bps, retailer_passthrough, proj_3m_cpi)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                snap_date, now.isoformat(),
                baselines.get("SOFR"), baselines.get("DGS10"), baselines.get("BAA10Y"),
                baselines.get("MORTGAGE30US"), baselines.get("CORE_GOODS_CPI"), baselines.get("SP500"),
                basis, shock_bps, passthrough, proj_cpi,
            ),
        )
        conn.commit()
        conn.close()
    except Exception:
        pass

def log_hypothesis_snapshot(slug: str, prob: int, count: int, lifting: str, weighing: str, movers: dict):
    try:
        _init_db()
        now = datetime.now(timezone.utc)
        snap_date = now.strftime("%Y-%m-%d")
        conn = sqlite3.connect(ARCHIVE_DB)
        conn.execute(
            """INSERT OR REPLACE INTO hypothesis_snapshots
               (snap_date, recorded_at, topic_slug, probability_positive, article_count, lifting_driver, weighing_driver, tickers_json)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (snap_date, now.isoformat(), slug, prob, count, lifting, weighing, json.dumps(movers or {})),
        )
        conn.commit()
        conn.close()
    except Exception:
        pass
