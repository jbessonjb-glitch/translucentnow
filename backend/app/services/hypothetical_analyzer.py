import ollama
from app.core.config import get_settings

settings = get_settings()

class HypotheticalAnalyzer:
    def __init__(self):
        self.model = settings.LLM_MODEL if settings.LLM_MODEL else "llama3.1:8b"
    
    def analyze_hypothetical(self, text: str, scenario: str = None) -> dict:
        """
        Analyze text for hypothetical scenarios, counterfactuals, and speculative claims.
        Useful for journalists to identify unverified claims or speculative framing.
        """
        if not scenario:
            scenario = "general"
        
        prompt = f"""Analyze the following text for hypothetical scenarios, counterfactual reasoning, and speculative claims.

Scenario type: {scenario}

Return a JSON response with:
- "hypothetical_claims": list of statements that are hypothetical or speculative
- "counterfactuals": list of "what if" or alternative history statements
- "unverified_predictions": list of future predictions without evidence
- "speculation_score": 0.0 to 1.0 (how speculative the text is)
- "analysis": brief explanation of the hypothetical nature

Text to analyze:
{text}

Return ONLY valid JSON, no other text."""

        try:
            response = ollama.chat(
                model=self.model,
                messages=[{"role": "user", "content": prompt}]
            )
            
            content = response["message"]["content"]
            return {
                "analysis": content,
                "model_used": self.model,
                "status": "success"
            }
        except Exception as e:
            return {
                "error": f"Hypothetical analysis failed: {str(e)}",
                "status": "error"
            }

hypothetical_analyzer = HypotheticalAnalyzer()