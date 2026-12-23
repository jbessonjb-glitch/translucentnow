from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
import uuid
import os

from app.core.database import get_db
from app.core.deps import get_current_user, require_role
from app.services.document_parser import document_parser
from app.services.bias_detector import bias_detector

router = APIRouter(prefix="/api/content", tags=["content"])

class ArticleCreate(BaseModel):
    headline: str
    content: str
    status: str = "draft"

class ArticleResponse(BaseModel):
    id: str
    headline: str
    status: str
    bias_report: Optional[dict]

@router.post("/articles", response_model=ArticleResponse)
async def create_article(
    article: ArticleCreate,
    current_user: dict = Depends(require_role("journalist", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """Create a new article and run a quick bias check."""
    article_id = str(uuid.uuid4())
    
    # Run local bias detection
    bias_report = bias_detector.analyze_text(article.content)
    
    await db.execute(
        text("""
            INSERT INTO journalists.articles (id, author_id, headline, content, status, bias_report)
            VALUES (:id, :author_id, :headline, :content, :status, :bias_report::jsonb)
        """),
        {
            "id": article_id,
            "author_id": current_user["id"],
            "headline": article.headline,
            "content": article.content,
            "status": article.status,
            "bias_report": bias_report
        }
    )
    
    return ArticleResponse(id=article_id, headline=article.headline, status=article.status, bias_report=bias_report)

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Upload a document, extract text, and return it for review."""
    # Extract text
    extracted_text = await document_parser.extract_text(file)
    
    # Save file metadata to DB
    media_id = str(uuid.uuid4())
    file_path = f"uploads/{media_id}_{file.filename}"
    
    # In a real app, save to disk or S3 here. For now, we just log the metadata.
    await db.execute(
        text("""
            INSERT INTO content.media (id, uploaded_by, file_url, mime_type, file_name, file_size)
            VALUES (:id, :uploaded_by, :file_url, :mime_type, :file_name, :file_size)
        """),
        {
            "id": media_id,
            "uploaded_by": current_user["id"],
            "file_url": file_path,
            "mime_type": file.content_type,
            "file_name": file.filename,
            "file_size": len(extracted_text.encode('utf-8'))
        }
    )
    
    return {
        "media_id": media_id,
        "filename": file.filename,
        "extracted_text_length": len(extracted_text),
        "message": "Document parsed successfully. Text is ready for bias analysis."
    }