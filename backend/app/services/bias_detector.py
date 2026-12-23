from textblob import TextBlob
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import re
from app.services.verb_taxonomy import analyze_verbs


class BiasDetector:
    def __init__(self):
        self.vader = SentimentIntensityAnalyzer()
        self.subjective_markers = [
            r'\b(obviously|clearly|undoubtedly|everyone knows|naturally)\b',
            r'\b(should|must|ought to|have to)\b',
            r'\b(terrible|amazing|disastrous|perfect|worst|best)\b',
        ]

    def analyze_text(self, text: str) -> dict:
        if not text or len(text.strip()) < 10:
            return {"error": "Text too short for meaningful analysis"}

        sentiment_scores = self.vader.polarity_scores(text)
        blob = TextBlob(text)
        subjectivity = blob.sentiment.subjectivity
        polarity = blob.sentiment.polarity

        flagged_phrases = []
        for pattern in self.subjective_markers:
            matches = re.findall(pattern, text, re.IGNORECASE)
            flagged_phrases.extend(matches)

        verb_report = analyze_verbs(text)

        risk_score = min(
            100,
            int((subjectivity * 45) + (abs(polarity) * 25) + (len(flagged_phrases) * 5) + verb_report["escalation_points"]),
        )

        return {
            "sentiment": {
                "compound": sentiment_scores["compound"],
                "positive": sentiment_scores["pos"],
                "neutral": sentiment_scores["neu"],
                "negative": sentiment_scores["neg"],
            },
            "subjectivity_score": round(subjectivity, 3),
            "polarity_score": round(polarity, 3),
            "flagged_subjective_phrases": list(set(flagged_phrases)),
            "detected_sector": verb_report["detected_sector"],
            "action_verbs": verb_report["matched_verbs"],
            "high_intensity_verb_count": verb_report["high_intensity_count"],
            "bias_risk_score": risk_score,
            "risk_level": "HIGH" if risk_score > 60 else "MEDIUM" if risk_score > 30 else "LOW",
        }


bias_detector = BiasDetector()
