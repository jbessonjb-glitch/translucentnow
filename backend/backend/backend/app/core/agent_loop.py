import asyncio
import json
import logging
import os
import re
from typing import Any, Dict, List, Optional

from openai import AsyncOpenAI
from app.core.agent_tools import TOOL_SCHEMAS, run_tool

logger = logging.getLogger("translucent.agent_loop")

AGENT_TIMEOUT = float(os.getenv("AGENT_TIMEOUT", "4.5"))
MAX_TOOL_CALLS = int(os.getenv("MAX_TOOL_CALLS", "2"))
AGENT_MODEL = os.getenv("AGENT_MODEL", "gpt-4o-mini")

client = AsyncOpenAI()

async def run_agent_loop(user_query: str, chat_history: Optional[List[Dict]] = None) -> Dict[str, Any]:
    if chat_history is None:
        chat_history = []

    system_prompt = (
        "You are TranslucentNow AI, an elite intelligence analyst. "
        "RULES: 1) Never give financial advice (no 'buy', 'sell', 'hold'). "
        "2) Only use the provided tools to get real-time data. "
        "3) If you use a tool, synthesize the data clearly and cite the source. "
        "4) If you cannot find verified data, state that clearly. "
        "5) If the data includes a ticker (like AAPL, SPY) or a specific metric, append a JSON block at the very end of your response like this: \n```json\n{\"type\": \"ticker_card\", \"ticker\": \"AAPL\"}\n```"
    )

    messages = [
        {"role": "system", "content": system_prompt},
        *chat_history,
        {"role": "user", "content": user_query}
    ]

    thoughts = [] # Pillar 4: Streaming Thoughts

    try:
        thoughts.append("🧠 Analyzing query intent...")
        
        response = await asyncio.wait_for(
            client.chat.completions.create(
                model=AGENT_MODEL,
                messages=messages,
                tools=TOOL_SCHEMAS,
                tool_choice="auto",
                temperature=0.2
            ),
            timeout=AGENT_TIMEOUT
        )

        message = response.choices[0].message
        tool_calls = message.tool_calls or []

        if not tool_calls:
            thoughts.append("✅ Synthesizing final response...")
            return {"text": message.content, "thoughts": thoughts, "ui_components": []}

        messages.append(message)
        
        for i, tool_call in enumerate(tool_calls):
            if i >= MAX_TOOL_CALLS:
                thoughts.append("⚠️ Reached maximum tool limit.")
                break

            func_name = tool_call.function.name
            func_args = json.loads(tool_call.function.arguments)
            thoughts.append(f"🔍 Executing tool: {func_name}...")
            logger.info(f"Agent calling tool {i+1}: {func_name} with args {func_args}")
            
            tool_result = await run_tool(func_name, func_args)
            thoughts.append(f"📊 Received data from {func_name}.")
            
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": json.dumps(tool_result)
            })

        thoughts.append("✍️ Generating final intelligence report...")
        
        final_response = await asyncio.wait_for(
            client.chat.completions.create(
                model=AGENT_MODEL,
                messages=messages,
                temperature=0.2
            ),
            timeout=AGENT_TIMEOUT
        )

        final_text = final_response.choices[0].message.content
        
        # Pillar 3: Extract Generative UI components from the text
        ui_components = []
        json_match = re.search(r'```json\s*(\{.*?\})\s*```', final_text, re.DOTALL)
        if json_match:
            try:
                ui_components.append(json.loads(json_match.group(1)))
                final_text = final_text[:json_match.start()].strip()
            except json.JSONDecodeError:
                pass

        return {"text": final_text, "thoughts": thoughts, "ui_components": ui_components}

    except asyncio.TimeoutError:
        logger.error("Agent loop timed out. Falling back to standard RAG.")
        return {"text": "I'm analyzing complex data that is taking too long. Here is a quick summary based on our standard feed...", "thoughts": thoughts, "ui_components": [], "fallback": True}
    except Exception as e:
        logger.error(f"Agent loop crashed: {e}")
        return {"text": "I encountered a temporary error processing your request. Please try again.", "thoughts": thoughts, "ui_components": [], "error": True}
