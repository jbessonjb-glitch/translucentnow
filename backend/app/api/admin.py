from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
import uuid

from app.core.database import get_db
from app.core.deps import require_role

router = APIRouter(prefix="/api/admin", tags=["admin"])

class BiasWordCreate(BaseModel):
    category: str
    word_pattern: str
    severity: str = "medium"

class FlaggedContentReview(BaseModel):
    status: str
    review_notes: Optional[str] = None

@router.get("/flagged-content")
async def list_flagged_content(
    current_user: dict = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db)
):
    """List all flagged content for review."""
    result = await db.execute(
        text("""
            SELECT fc.id, fc.bias_report, fc.status, fc.created_at, j.headline
            FROM admin.flagged_content fc
            LEFT JOIN journalists.articles j ON fc.article_id = j.id
            ORDER BY fc.created_at DESC
        """)
    )
    items = result.fetchall()
    
    return [
        {
            "id": str(row[0]),
            "headline": row[4],
            "bias_report": row[1],
            "status": row[2],
            "created_at": row[3].isoformat() if row[3] else None
        }
        for row in items
    ]

@router.patch("/flagged-content/{content_id}")
async def review_flagged_content(
    content_id: str,
    review: FlaggedContentReview,
    current_user: dict = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db)
):
    """Review and resolve flagged content."""
    await db.execute(
        text("""
            UPDATE admin.flagged_content 
            SET status = :status, review_notes = :notes, reviewed_by = :reviewer, reviewed_at = NOW()
            WHERE id = :id
        """),
        {
            "id": content_id,
            "status": review.status,
            "notes": review.review_notes,
            "reviewer": current_user["id"]
        }
    )
    
    return {"message": "Flagged content reviewed successfully"}

@router.post("/bias-words")
async def add_bias_word(
    word: BiasWordCreate,
    current_user: dict = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db)
):
    """Add a new bias word pattern to the database."""
    word_id = str(uuid.uuid4())
    
    await db.execute(
        text("""
            INSERT INTO admin.bias_word_lists (id, category, word_pattern, severity, created_by)
            VALUES (:id, :category, :pattern, :severity, :created_by)
        """),
        {
            "id": word_id,
            "category": word.category,
            "pattern": word.word_pattern,
            "severity": word.severity,
            "created_by": current_user["id"]
        }
    )
    
    return {"message": "Bias word added successfully", "id": word_id}

@router.get("/bias-words")
async def list_bias_words(
    current_user: dict = Depends(require_role("admin")),
    db: AsyncSession = Depends(get_db)
):
    """List all bias word patterns."""
    result = await db.execute(
        text("""
            SELECT id, category, word_pattern, severity, is_active
            FROM admin.bias_word_lists
            WHERE is_active = true
            ORDER BY category, severity
        """)
    )
    words = result.fetchall()
    
    return [
        {
            "id": str(row[0]),
            "category": row[1],
            "word_pattern": row[2],
            "severity": row[3],
            "is_active": row[4]
        }
        for row in words
    ]