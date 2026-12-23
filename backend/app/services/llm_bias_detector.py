import json
import os
from ollama import Client
from app.core.config import get_settings

settings = get_settings()
OLLAMA_URL = (
    getattr(settings, "ollama_host", None)
    or os.getenv("OLLAMA_HOST")
    or ("http://" + "host.docker.internal" + ":11434")
)
if "docker.internal" in OLLAMA_URL and "host.docker.internal" not in OLLAMA_URL:
    OLLAMA_URL = OLLAMA_URL.replace("docker.internal", "host.docker.internal")

ollama_client = Client(host=OLLAMA_URL)


class LLMBiasDetector:
    def __init__(self):
        self.model = getattr(settings, "ollama_model", None) or "llama3.1"

    def analyze_with_llm(self, text: str) -> dict:
        prompt = f"""Analyze the following news text for editorial bias, sensational action verbs, and subjective framing.
Return ONLY a valid JSON object with these exact keys:
- "bias_type": string (e.g. "Sensational Framing", "Political Slant", "Balanced Reporting")
- "loaded_phrases": list of strings
- "objective_rewrite": a neutral, wire-style rewrite of the core claim
- "confidence": float between 0.0 and 1.0

Text to analyze:
{text[:2500]}"""

        try:
            response = ollama_client.chat(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                format="json",
                options={"temperature": 0.1},
            )
            raw = response["message"]["content"]
            parsed = json.loads(raw)
            return {
                "parsed": parsed,
                "llm_analysis": raw,
                "model_used": self.model,
                "status": "success",
            }
        except Exception as e:
            return {
                "error": f"LLM analysis failed: {str(e)}",
                "status": "error",
            }


llm_bias_detector = LLMBiasDetector()
