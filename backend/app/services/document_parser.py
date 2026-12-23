import os
import PyPDF2
import docx
from fastapi import UploadFile, HTTPException

class DocumentParser:
    ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}
    MAX_SIZE = 10 * 1024 * 1024  # 10MB

    @staticmethod
    def validate_file(file: UploadFile) -> None:
        _, ext = os.path.splitext(file.filename)
        if ext.lower() not in DocumentParser.ALLOWED_EXTENSIONS:
            raise HTTPException(status_code=400, detail=f"Unsupported file type: {ext}. Allowed: {DocumentParser.ALLOWED_EXTENSIONS}")
        
        # Note: file.size might not be populated yet, so we check contents or rely on FastAPI limit
        if file.size and file.size > DocumentParser.MAX_SIZE:
            raise HTTPException(status_code=413, detail="File too large (max 10MB)")

    @staticmethod
    async def extract_text(file: UploadFile) -> str:
        DocumentParser.validate_file(file)
        _, ext = os.path.splitext(file.filename)
        ext = ext.lower()

        contents = await file.read()
        
        if ext == ".pdf":
            return DocumentParser._extract_pdf(contents)
        elif ext == ".docx":
            return DocumentParser._extract_docx(contents)
        elif ext == ".txt":
            return contents.decode("utf-8")
        
        raise HTTPException(status_code=400, detail="Unsupported file type")

    @staticmethod
    def _extract_pdf(contents: bytes) -> str:
        import io
        try:
            reader = PyPDF2.PdfReader(io.BytesIO(contents))
            text = []
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text.append(page_text)
            return "\n".join(text)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse PDF: {str(e)}")

    @staticmethod
    def _extract_docx(contents: bytes) -> str:
        import io
        try:
            doc = docx.Document(io.BytesIO(contents))
            return "\n".join([para.text for para in doc.paragraphs])
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to parse DOCX: {str(e)}")

document_parser = DocumentParser()