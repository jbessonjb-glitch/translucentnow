from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
import uuid
import os

from app.core.database import get_db
from app.core.deps import get_current_user
from app.services.document_parser import document_parser

router = APIRouter(prefix="/api/upload", tags=["upload"])

@router.post("/document")
async def upload_document(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    """
    Upload a document (PDF, DOCX, TXT) and extract text.
    Returns the extracted text for further analysis.
    """
    # Extract text from document
    extracted_text = await document_parser.extract_text(file)
    
    # Generate unique filename
    file_id = str(uuid.uuid4())
    _, ext = os.path.splitext(file.filename)
    saved_filename = f"{file_id}{ext}"
    
    # In production, save to S3 or persistent storage
    # For now, just return the extracted text
    return {
        "file_id": file_id,
        "original_filename": file.filename,
        "saved_filename": saved_filename,
        "extracted_text": extracted_text,
        "text_length": len(extracted_text),
        "message": "Document uploaded and parsed successfully"
    }