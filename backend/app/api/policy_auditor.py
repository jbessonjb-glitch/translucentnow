import os
import json
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from datetime import datetime

router = APIRouter(prefix="/api/analysis", tags=["policy"])

EXTRACTION_PROMPT = """
You are an elite policy analyst. Read the article below and extract the core variables of the proposal. 
Do NOT calculate the final cost. ONLY extract the raw numbers and text.

Return ONLY a valid JSON object with this exact structure:
{
  "proposal_name": "Short name of the bill/plan",
  "target_population": "Number of people affected (integer)",
  "benefit_per_person": "Dollar amount per person (integer)",
  "funding_source": "How it is paid for (text)",
  "labor_impact_risk": "High/Medium/Low (text)",
  "votes_needed": "Number of Senate votes needed to pass (integer, usually 60)",
  "current_senate makeup": "Current split (text)"
}
"""

class PolicyRequest(BaseModel):
    article_text: str

@router.post("/policy-impact")
async def audit_policy(req: PolicyRequest):
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM API Key missing")

    LIVE_DATA = {
        "total_federal_revenue_2026": 4900000000000,
        "current_labor_force_participation": 62.7,
        "current_deficit": 1800000000000
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": "gpt-4o",
                    "messages": [
                        {"role": "system", "content": EXTRACTION_PROMPT},
                        {"role": "user", "content": req.article_text[:4000]}
                    ],
                    "temperature": 0.1,
                    "response_format": {"type": "json_object"}
                },
                timeout=30.0
            )
            variables = json.loads(response.json()["choices"][0]["message"]["content"])

            pop = int(variables.get("target_population", 0))
            benefit = int(variables.get("benefit_per_person", 0))
            annual_cost = pop * benefit
            
            pct_of_revenue = (annual_cost / LIVE_DATA["total_federal_revenue_2026"]) * 100
            pct_of_deficit = (annual_cost / LIVE_DATA["current_deficit"]) * 100

            return {
                "audit": {
                    "fiscal_cost_annual": f"${annual_cost:,.0f}",
                    "impact_on_federal_revenue": f"{pct_of_revenue:.1f}% of total US tax revenue",
                    "impact_on_deficit": f"Would increase current deficit by {pct_of_deficit:.1f}%",
                    "labor_supply_risk": variables.get("labor_impact_risk", "Unknown"),
                    "legislative_math": f"Requires {variables.get('votes_needed', 60)} votes. Current makeup: {variables.get('current_senate makeup', 'Unknown')}.",
                    "raw_variables_used": variables
                },
                "timestamp": datetime.utcnow().isoformat()
            }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Audit Failed: {str(e)}")
