import json
import os
from typing import Any, Dict

class LLMBiasDetector:
    def __init__(self):
        self.model = os.getenv("AGENT_MODEL", "gpt-4o-mini")

    def _deterministic_fallback(self, text: str) -> Dict[str, Any]:
        from app.services.verb_taxonomy import analyze_verbs
        v_res = analyze_verbs(text)
        verbs = v_res.get("action_verbs") or []
        phrases = [v.get("verb", "") for v in verbs[:5] if v.get("verb")]
        max_int = max((v.get("intensity", 1) for v in verbs), default=1)
        bias_type = (
            "Sensational Framing" if max_int >= 3
            else ("Elevated Action Framing" if max_int == 2 else "Measured / Fact-Led")
        )
        rewrite = text.strip()
        for v in verbs:
            vb = v.get("verb")
            neu = (v.get("neutral_framing") or "").split("/")[0].strip()
            if vb and neu:
                rewrite = rewrite.replace(vb, neu).replace(vb.capitalize(), neu.capitalize())
        return {
            "parsed": {
                "bias_type": bias_type,
                "loaded_phrases": phrases,
                "objective_rewrite": rewrite[:500],
                "confidence": 0.82,
            },
            "llm_analysis": "",
            "model_used": "deterministic-verb-engine",
            "status": "success",
        }

    def analyze_with_llm(self, text: str) -> Dict[str, Any]:
        api_key = os.getenv("OPENAI_API_KEY") or os.getenv("OPENAI_ADMIN_KEY")
        if not api_key:
            return self._deterministic_fallback(text)

        prompt = (
            "Analyze the following news text for editorial bias, sensational action verbs, and subjective framing.\n"
            "Return ONLY a valid JSON object with these exact keys:\n"
            '- "bias_type": string (e.g. "Sensational Framing", "Elevated Framing", "Balanced Reporting")\n'
            '- "loaded_phrases": list of strings\n'
            '- "objective_rewrite": a neutral, wire-style rewrite of the core claim\n'
            '- "confidence": float between 0.0 and 1.0\n\n'
            f"Text to analyze:\n{text[:2500]}"
        )
        try:
            from openai import OpenAI
            client = OpenAI(api_key=api_key, timeout=6.0)
            resp = client.chat.completions.create(
                model=self.model,
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
                temperature=0.1,
                max_tokens=300,
            )
            raw = resp.choices[0].message.content or "{}"
            parsed = json.loads(raw)
            if not isinstance(parsed, dict):
                return self._deterministic_fallback(text)
            return {
                "parsed": parsed,
                "llm_analysis": raw,
                "model_used": self.model,
                "status": "success",
            }
        except Exception:
            return self._deterministic_fallback(text)

llm_bias_detector = LLMBiasDetector()
