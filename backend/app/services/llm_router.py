import os
import httpx
from ollama import Client
from app.core.config import get_settings

# Fixed: Must point to the actual API endpoint, not the homepage
OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions"

def chat_primary_llm(
    messages: list[dict],
    temperature: float = 0.2,
    json_mode: bool = False,
    ollama_schema=None,
) -> tuple[str, str]:
    """
    OpenAI-first LLM router for TranslucentNow.
    1) Uses OpenAI (OPENAI_API_KEY + LLM_MODEL, default gpt-4o-mini) as primary driver.
    2) Falls back to local Ollama only if OPENAI_API_KEY is unset or unavailable.
    Returns (content, model_used).
    """
    settings = get_settings()
    api_key = (os.getenv("OPENAI_API_KEY") or getattr(settings, "OPENAI_API_KEY", "") or "").strip()
    openai_model = (os.getenv("LLM_MODEL") or getattr(settings, "LLM_MODEL", "gpt-4o-mini") or "gpt-4o-mini").strip()

    if api_key.startswith("sk-"):
        try:
            payload: dict = {
                "model": openai_model,
                "messages": messages,
                "temperature": temperature,
            }
            if json_mode:
                payload["response_format"] = {"type": "json_object"}
            with httpx.Client(timeout=6.0) as client:
                resp = client.post(
                    OPENAI_CHAT_URL,
                    headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                    json=payload,
                )
                resp.raise_for_status()
                content = resp.json()["choices"][0]["message"]["content"].strip()
                if content:
                    return content, openai_model
        except Exception as e:
            print(f"⚠️ OpenAI primary call failed ({e}), falling back to Ollama...")

    if os.getenv("RAILWAY_ENVIRONMENT") or os.getenv("ENVIRONMENT", "").lower() == "production":
        raise RuntimeError("No local Ollama daemon in cloud production")

    ollama_url = (
        getattr(settings, "ollama_host", None)
        or os.getenv("OLLAMA_BASE_URL")
        or os.getenv("OLLAMA_HOST")
        or "http://docker.internal"
    )
    if "docker.internal" in ollama_url and "host.docker.internal" not in ollama_url:
        ollama_url = ollama_url.replace("docker.internal", "host.docker.internal")
    ollama_model = getattr(settings, "ollama_model", None) or os.getenv("OLLAMA_MODEL", "llama3.1")

    client_llm = Client(host=ollama_url)
    kwargs: dict = {"model": ollama_model, "messages": messages, "options": {"temperature": temperature}}
    if ollama_schema is not None:
        kwargs["format"] = ollama_schema
    elif json_mode:
        kwargs["format"] = "json"
    res = client_llm.chat(**kwargs)
    return res["message"]["content"].strip(), f"ollama:{ollama_model}"
