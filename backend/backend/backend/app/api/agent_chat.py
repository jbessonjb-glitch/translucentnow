from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.core.agent_loop import run_agent_loop
import logging

logger = logging.getLogger("translucent.api.agent")
router = APIRouter(prefix="/api/assistant", tags=["agent"])

class AgentQuery(BaseModel):
    query: str

@router.post("/agent")
async def chat_with_agent(payload: AgentQuery):
    try:
        result = await run_agent_loop(payload.query)
        return result
    except Exception as e:
        logger.error(f"Agent API error: {e}")
        raise HTTPException(status_code=500, detail="Agent failed")
