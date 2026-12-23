from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional, List
import uuid

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.services.bias_detector import bias_detector

router = APIRouter(prefix="/api/journalists", tags=["journalists"])

class ArticleUpdate(BaseModel):
    headline: Optional[str] = None
    content: Optional[str] = None
    status: Optional[str] = None

@router.get("/articles")
async def list_articles(
    current_user: dict = Depends(require_role("journalist", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """List all articles for the current journalist."""
    result = await db.execute(
        text("""
            SELECT id, headline, status, bias_report, created_at 
            FROM journalists.articles 
            WHERE author_id = :author_id 
            ORDER BY created_at DESC
        """),
        {"author_id": current_user["id"]}
    )
    articles = result.fetchall()
    
    return [
        {
            "id": str(row[0]),
            "headline": row[1],
            "status": row[2],
            "bias_report": row[3],
            "created_at": row[4].isoformat() if row[4] else None
        }
        for row in articles
    ]

@router.get("/articles/{article_id}")
async def get_article(
    article_id: str,
    current_user: dict = Depends(require_role("journalist", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific article by ID."""
    result = await db.execute(
        text("""
            SELECT id, headline, content, status, bias_report, created_at 
            FROM journalists.articles 
            WHERE id = :id AND author_id = :author_id
        """),
        {"id": article_id, "author_id": current_user["id"]}
    )
    article = result.fetchone()
    
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")
    
    return {
        "id": str(article[0]),
        "headline": article[1],
        "content": article[2],
        "status": article[3],
        "bias_report": article[4],
        "created_at": article[5].isoformat() if article[5] else None
    }

@router.patch("/articles/{article_id}")
async def update_article(
    article_id: str,
    update_data: ArticleUpdate,
    current_user: dict = Depends(require_role("journalist", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """Update an article and re-run bias detection if content changed."""
    # Verify ownership
    result = await db.execute(
        text("SELECT id FROM journalists.articles WHERE id = :id AND author_id = :author_id"),
        {"id": article_id, "author_id": current_user["id"]}
    )
    if not result.fetchone():
        raise HTTPException(status_code=404, detail="Article not found")
    
    # Build dynamic update
    updates = []
    params = {"id": article_id}
    
    if update_data.headline is not None:
        updates.append("headline = :headline")
        params["headline"] = update_data.headline
    
    if update_data.content is not None:
        updates.append("content = :content")
        params["content"] = update_data.content
        # Re-run bias detection
        bias_report = bias_detector.analyze_text(update_data.content)
        updates.append("bias_report = :bias_report::jsonb")
        params["bias_report"] = bias_report
                       