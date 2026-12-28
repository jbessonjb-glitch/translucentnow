import json
import logging
from typing import Any, Dict, List

logger = logging.getLogger("translucent.agent_tools")

TOOL_SCHEMAS: List[Dict[str, Any]] = [
    {
        "type": "function",
        "function": {
            "name": "search_live_news",
            "description": "Search the live aggregated news feed for specific topics, cities, or events.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "The search query, e.g., 'Denver housing market'"}
                },
                "required": ["query"]
            }
        }
    },
    {
        "type": "function",
        "function": {
            "name": "get_market_data",
            "description": "Get live stock, bond, or economic data. Use for tickers like AAPL, SPY, or metrics like CPI.",
            "parameters": {
                "type": "object",
                "properties": {
                    "ticker": {"type": "string", "description": "The ticker symbol or metric name, e.g., 'AAPL', 'CPI'"}
                },
                "required": ["ticker"]
            }
        }
    }
]

async def execute_search_live_news(query: str) -> Dict[str, Any]:
    logger.info(f"Agent executing search_live_news for: {query}")
    return {"status": "success", "query": query, "results": [{"title": f"News on {query}", "summary": "Stub data.", "source": "translucentnow.com"}]}

async def execute_get_market_data(ticker: str) -> Dict[str, Any]:
    logger.info(f"Agent executing get_market_data for: {ticker}")
    return {"status": "success", "ticker": ticker.upper(), "price": 0.00, "change_percent": 0.00}

TOOL_REGISTRY = {
    "search_live_news": execute_search_live_news,
    "get_market_data": execute_get_market_data,
}

async def run_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    if tool_name not in TOOL_REGISTRY:
        return {"error": f"Tool {tool_name} not found."}
    try:
        func = TOOL_REGISTRY[tool_name]
        result = await func(**arguments)
        return result
    except Exception as e:
        logger.error(f"Tool execution error for {tool_name}: {e}")
        return {"error": str(e)}
