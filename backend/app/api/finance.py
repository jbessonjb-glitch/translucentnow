import time as _time
_CONCEPT_TREES_CACHE = {}

"""
Finance API endpoints for macro data pipeline.
"""
from fastapi import APIRouter, BackgroundTasks, HTTPException
import subprocess
import sys
import sqlite3
from pathlib import Path
import pandas as pd

router = APIRouter(prefix="/api/finance", tags=["finance"])

DB_PATH = Path("data/macro_warehouse.db")

@router.post("/ingest")
async def trigger_ingestion(background_tasks: BackgroundTasks):
    """
    Triggers the data ingestion pipeline in the background.
    Runs: python scripts/pipeline/fetch_fred.py (and other fetch scripts)
    """
    script_path = Path("scripts/pipeline/fetch_fred.py")
    if not script_path.exists():
        raise HTTPException(status_code=500, detail="Ingestion script not found.")
    
    # Run in background so the API responds immediately
    background_tasks.add_task(
        subprocess.run,
        [sys.executable, str(script_path)],
        cwd=Path(__file__).parent.parent.parent
    )
    
    return {
        "status": "success",
        "message": "Data ingestion started in background."
    }

@router.get("/status")
async def get_ingestion_status():
    """
    Returns a list of tables currently in the macro warehouse.
    """
    if not DB_PATH.exists():
        return {
            "tables": [],
            "count": 0,
            "message": "Database not yet created. Run ingestion first."
        }
    
    try:
        conn = sqlite3.connect(DB_PATH)
        cursor = conn.cursor()
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
        tables = [row[0] for row in cursor.fetchall()]
        conn.close()
        
        return {
            "tables": tables,
            "count": len(tables),
            "message": f"Database contains {len(tables)} tables."
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")

@router.get("/metro/anomalies")
async def get_metro_anomalies():
    """
    Returns anomaly detection results for metro-level data.
    Shows which metros have statistically unusual values (|Z| > 2.0).
    """
    report_path = Path("data/metro_anomaly_report.csv")
    
    if not report_path.exists():
        return {
            "count": 0,
            "anomalies": [],
            "message": "Metro anomaly report not yet generated. Run metro_anomaly.py first."
        }
    
    try:
        df = pd.read_csv(report_path)
        return {
            "count": len(df),
            "anomalies": df.to_dict(orient="records")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading report: {str(e)}")

from app.services.fallacy_engine import get_dashboard_payload

@router.get("/fallacy-dashboard")
async def get_fallacy_dashboard(domain: str = "housing", year: str = "All"):
    return get_dashboard_payload(domain=domain, year=year)

from app.services.concept_trees import build_concept_trees
@router.get("/concept-trees")
async def get_concept_trees(rate_shock_bps: int = 25, retailer_passthrough: float = 0.60):
    from datetime import datetime as _dt, timezone as _tz
    _ck = f"{_dt.now(_tz.utc).strftime('%Y-%m-%d')}:{rate_shock_bps}:{retailer_passthrough}"
    _ce = _CONCEPT_TREES_CACHE.get(_ck)
    if _ce and (_time.time() - _ce[0] < 600):
        return _ce[1]
    import asyncio as _asyncio
    _res = await _asyncio.to_thread(build_concept_trees, rate_shock_bps=rate_shock_bps, retailer_passthrough=retailer_passthrough)
    _CONCEPT_TREES_CACHE[_ck] = (_time.time(), _res)
    return _res


from app.services.metro_service import compare_metros

@router.get("/metro-compare")
async def get_metro_compare(primary: str = "denver", benchmark: str = "national"):
    import asyncio as _asyncio
    from fastapi import HTTPException as _HTTPException
    try:
        return await _asyncio.to_thread(compare_metros, primary=primary, benchmark=benchmark)
    except Exception as exc:
        raise _HTTPException(status_code=500, detail=f"Metro compare error: {str(exc)}")


from fastapi.responses import PlainTextResponse
import sqlite3 as _sq, io as _io, csv as _csv

@router.get("/archive-export", response_class=PlainTextResponse)
async def export_telemetry_archive(dataset: str = "macro"):
    table = "hypothesis_snapshots" if dataset.lower() == "hypothesis" else "macro_snapshots"
    db_file = Path("/app/data/telemetry_archive.db")
    if not db_file.exists():
        return "No historical snapshots recorded yet."
    conn = _sq.connect(db_file)
    cur = conn.cursor()
    cur.execute(f"SELECT * FROM {table} ORDER BY id DESC")
    rows = cur.fetchall()
    cols = [d[0] for d in cur.description]
    conn.close()
    buf = _io.StringIO()
    w = _csv.writer(buf)
    w.writerow(cols)
    w.writerows(rows)
    return buf.getvalue()
