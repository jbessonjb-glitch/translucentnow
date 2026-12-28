import hashlib
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from app.core.agent_loop import run_agent_loop

router = APIRouter(prefix="/api/assistant", tags=["assistant"])
ARCHIVE_DB = Path("/app/data/telemetry_archive.db")
DAILY_LIMIT = 15

class AskRequest(BaseModel):
    question: Optional[str] = None
    query: Optional[str] = None
    chat_history: Optional[List[Dict[str, Any]]] = None

def _client_hash(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    raw_ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else "local")
    return hashlib.sha256(raw_ip.encode("utf-8")).hexdigest()[:24]

def _check_and_increment_quota(client_key: str) -> int:
    ARCHIVE_DB.parent.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    conn = sqlite3.connect(ARCHIVE_DB)
    cur = conn.cursor()
    cur.execute("""
    CREATE TABLE IF NOT EXISTS assistant_quota (
        quota_date TEXT NOT NULL,
        client_hash TEXT NOT NULL,
        used_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (quota_date, client_hash)
    )
    """)
    cur.execute("SELECT used_count FROM assistant_quota WHERE quota_date = ? AND client_hash = ?", (today, client_key))
    row = cur.fetchone()
    used = row[0] if row else 0
    if used >= DAILY_LIMIT:
        conn.close()
        raise HTTPException(
            status_code=429,
            detail=f"Daily limit of {DAILY_LIMIT} questions reached. Your quota resets at 00:00 UTC."
        )
    new_used = used + 1
    cur.execute(
        "INSERT OR REPLACE INTO assistant_quota (quota_date, client_hash, used_count) VALUES (?, ?, ?)",
        (today, client_key, new_used),
    )
    conn.commit()
    conn.close()
    return DAILY_LIMIT - new_used

@router.get("/status")
async def get_assistant_status(request: Request):
    ch = _client_hash(request)
    ARCHIVE_DB.parent.mkdir(parents=True, exist_ok=True)
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    conn = sqlite3.connect(ARCHIVE_DB)
    cur = conn.cursor()
    cur.execute("""
    CREATE TABLE IF NOT EXISTS assistant_quota (
        quota_date TEXT NOT NULL,
        client_hash TEXT NOT NULL,
        used_count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (quota_date, client_hash)
    )
    """)
    cur.execute("SELECT used_count FROM assistant_quota WHERE quota_date = ? AND client_hash = ?", (today, ch))
    row = cur.fetchone()
    conn.close()
    used = row[0] if row else 0
    return {"remaining_today": max(0, DAILY_LIMIT - used), "daily_limit": DAILY_LIMIT}

async def _handle_agent_query(req: AskRequest, request: Request) -> Dict[str, Any]:
    q = (req.question or req.query or "").strip()
    if len(q) < 3:
        raise HTTPException(status_code=400, detail="Please enter a complete question.")
    if len(q) > 500:
        raise HTTPException(status_code=400, detail="Please keep questions under 500 characters.")
    remaining = _check_and_increment_quota(_client_hash(request))
    result = await run_agent_loop(q, chat_history=req.chat_history)
    text = result.get("text") or "Unable to generate response."
    return {
        "answer": text,
        "text": text,
        "thoughts": result.get("thoughts", []),
        "ui_components": result.get("ui_components", []),
        "route": result.get("route", "general"),
        "remaining_today": remaining,
        "daily_limit": DAILY_LIMIT,
    }

@router.post("/ask")
async def ask_translucent_data(req: AskRequest, request: Request):
    return await _handle_agent_query(req, request)

@router.post("/agent")
async def ask_translucent_agent(req: AskRequest, request: Request):
    return await _handle_agent_query(req, request)
