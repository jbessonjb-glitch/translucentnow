from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import re
import httpx

from app.core.deps import get_current_user
from app.services.bias_detector import bias_detector
from app.services.llm_bias_detector import llm_bias_detector
from app.services.hypothetical_analyzer import hypothetical_analyzer

router = APIRouter(prefix="/api/analyze", tags=["analyze"])


class AnalyzeRequest(BaseModel):
    text: str
    use_llm: bool = True
    scenario_type: Optional[str] = "general"


class AnalyzeUrlRequest(BaseModel):
    url: str
    use_llm: bool = True
    scenario_type: Optional[str] = "general"


class AnalyzeResponse(BaseModel):
    bias_analysis: dict
    llm_analysis: Optional[dict] = None
    hypothetical_analysis: Optional[dict] = None
    extracted_title: Optional[str] = None


def _run_full_pipeline(content: str, use_llm: bool, scenario_type: str, title: str | None = None) -> AnalyzeResponse:
    bias_analysis = bias_detector.analyze_text(content)
    llm_analysis = llm_bias_detector.analyze_with_llm(content) if use_llm else None
    hypothetical_analysis = hypothetical_analyzer.analyze_hypothetical(content, scenario_type or "general")
    return AnalyzeResponse(
        bias_analysis=bias_analysis,
        llm_analysis=llm_analysis,
        hypothetical_analysis=hypothetical_analysis,
        extracted_title=title,
    )


@router.post("/text", response_model=AnalyzeResponse)
async def analyze_text(
    request: AnalyzeRequest,
):
    if not request.text or len(request.text.strip()) < 10:
        raise HTTPException(status_code=400, detail="Text too short for analysis")
    return _run_full_pipeline(request.text, request.use_llm, request.scenario_type or "general")


@router.post("/url", response_model=AnalyzeResponse)
async def analyze_url(
    request: AnalyzeUrlRequest,
):
    url = (request.url or "").strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="Invalid URL")

    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        }
        async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
            resp = await client.get(url, headers=headers)
            if resp.status_code in (401, 403, 429):
                raise HTTPException(
                    status_code=422,
                    detail=f"Publisher blocked automated scraping (HTTP {resp.status_code}). Paste the headline or article text directly instead."
                )
            resp.raise_for_status()
            html = resp.text

        title_match = re.search(r"<title[^>]*>(.*?)</title>", html, re.I | re.S)
        title = re.sub(r"\s+", " ", title_match.group(1)).strip() if title_match else ""
        paragraphs = re.findall(r"<p[^>]*>(.*?)</p>", html, re.I | re.S)
        clean_paras = [re.sub(r"<[^>]+>", "", p).strip() for p in paragraphs]
        body_text = " ".join(p for p in clean_paras if len(p) > 30)[:3500]
        combined = f"{title}. {body_text}".strip()

        if len(combined) < 20:
            raise HTTPException(status_code=422, detail="Could not extract enough readable article text from URL")

        return _run_full_pipeline(combined, request.use_llm, request.scenario_type or "general", title=title)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch URL: {str(e)}")
