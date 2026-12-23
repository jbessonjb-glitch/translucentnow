import re
from typing import Dict, List

# 10-Sector Journalism Action-Verb Taxonomy
# Each entry maps verb -> (sector, branch, intensity 1-3, neutral_alternative)
VERB_ENTRIES = [
    # 1. Business & Corporate
    ("gobble up", "Business & Corporate", "Growth & Expansion", 3, "acquire / purchase"),
    ("snap up", "Business & Corporate", "Growth & Expansion", 2, "acquire / purchase"),
    ("acquire", "Business & Corporate", "Growth & Expansion", 1, "acquire"),
    ("merge", "Business & Corporate", "Growth & Expansion", 1, "combine"),
    ("consolidate", "Business & Corporate", "Growth & Expansion", 1, "combine"),
    ("outpace", "Business & Corporate", "Growth & Expansion", 2, "exceed"),
    ("outperform", "Business & Corporate", "Growth & Expansion", 2, "exceed"),
    ("unveil", "Business & Corporate", "Operations & Launches", 2, "announce / introduce"),
    ("spearhead", "Business & Corporate", "Operations & Launches", 2, "lead"),
    ("bolster", "Business & Corporate", "Operations & Launches", 2, "strengthen"),
    ("shore up", "Business & Corporate", "Operations & Launches", 2, "stabilize"),
    ("axe", "Business & Corporate", "Contraction & Restructuring", 3, "eliminate / reduce"),
    ("slash", "Business & Corporate", "Contraction & Restructuring", 3, "reduce / cut"),
    ("gut", "Business & Corporate", "Contraction & Restructuring", 3, "significantly reduce"),
    ("trim", "Business & Corporate", "Contraction & Restructuring", 1, "reduce"),
    ("overhaul", "Business & Corporate", "Contraction & Restructuring", 2, "reorganize"),
    ("freeze", "Business & Corporate", "Contraction & Restructuring", 2, "pause / suspend"),

    # 2. Financial Markets
    ("skyrocket", "Financial Markets", "Sharp Gains", 3, "rise sharply"),
    ("soar", "Financial Markets", "Sharp Gains", 3, "increase significantly"),
    ("surge", "Financial Markets", "Sharp Gains", 2, "rise"),
    ("spike", "Financial Markets", "Sharp Gains", 2, "increase briefly"),
    ("rally", "Financial Markets", "Gradual Gains & Recovery", 2, "rebound / recover"),
    ("rebound", "Financial Markets", "Gradual Gains & Recovery", 1, "recover"),
    ("dip", "Financial Markets", "Modest Drops & Stagnation", 1, "decline slightly"),
    ("slip", "Financial Markets", "Modest Drops & Stagnation", 1, "decline slightly"),
    ("stall", "Financial Markets", "Modest Drops & Stagnation", 1, "pause"),
    ("flatline", "Financial Markets", "Modest Drops & Stagnation", 2, "remain unchanged"),
    ("plunge", "Financial Markets", "Sharp Losses", 3, "decline sharply"),
    ("plummet", "Financial Markets", "Sharp Losses", 3, "fall significantly"),
    ("tank", "Financial Markets", "Sharp Losses", 3, "decline sharply"),
    ("tumble", "Financial Markets", "Sharp Losses", 3, "fall"),
    ("wipe out", "Financial Markets", "Sharp Losses", 3, "erase / eliminate"),
    ("spark", "Financial Markets", "Market Catalysts", 2, "prompt / cause"),
    ("weigh on", "Financial Markets", "Market Catalysts", 1, "pressure"),

    # 3. Tech & Innovation
    ("disrupt", "Tech & Innovation", "Disruption & Competition", 2, "challenge / alter"),
    ("upend", "Tech & Innovation", "Disruption & Competition", 3, "significantly alter"),
    ("go dark", "Tech & Innovation", "Setbacks & Regulation", 3, "experience an outage"),
    ("crash", "Tech & Innovation", "Setbacks & Regulation", 2, "fail / go offline"),
    ("breach", "Tech & Innovation", "Setbacks & Regulation", 2, "compromise"),
    ("crack down", "Tech & Innovation", "Setbacks & Regulation", 2, "increase enforcement"),
    ("curb", "Tech & Innovation", "Setbacks & Regulation", 1, "limit / restrict"),
    ("probe", "Tech & Innovation", "Setbacks & Regulation", 2, "investigate"),

    # 4. Housing & Real Estate
    ("flood", "Housing & Real Estate", "Supply, Construction & Sales", 3, "enter in large numbers"),
    ("dry up", "Housing & Real Estate", "Supply, Construction & Sales", 2, "decline"),
    ("cool", "Housing & Real Estate", "Prices & Mortgage Rates", 1, "moderate"),
    ("plateau", "Housing & Real Estate", "Prices & Mortgage Rates", 1, "stabilize"),
    ("foreclose", "Housing & Real Estate", "Financing & Distress", 2, "repossess"),

    # 5. Sports (Beat-aware: high energy verbs are standard sports reporting)
    ("crush", "Sports", "Decisive Wins & Dominance", 2, "defeat decisively"),
    ("rout", "Sports", "Decisive Wins & Dominance", 2, "defeat by a wide margin"),
    ("trounce", "Sports", "Decisive Wins & Dominance", 2, "defeat decisively"),
    ("demolish", "Sports", "Decisive Wins & Dominance", 2, "defeat decisively"),
    ("dethrone", "Sports", "Decisive Wins & Dominance", 2, "defeat the champion"),
    ("upset", "Sports", "Close Wins & Comebacks", 1, "defeat a favored opponent"),
    ("stun", "Sports", "Close Wins & Comebacks", 2, "unexpectedly defeat"),
    ("clinch", "Sports", "Table Movement & Milestones", 1, "secure"),
    ("choke", "Sports", "Losses, Transfers & Officiating", 3, "lose a late lead"),
    ("falter", "Sports", "Losses, Transfers & Officiating", 1, "lose momentum"),

    # 6. Politics & Policy
    ("slam", "Politics & Policy", "Conflict & Oversight", 3, "criticize"),
    ("blast", "Politics & Policy", "Conflict & Oversight", 3, "strongly criticize"),
    ("condemn", "Politics & Policy", "Conflict & Oversight", 2, "criticize"),
    ("rebuke", "Politics & Policy", "Conflict & Oversight", 2, "reprimand"),
    ("filibuster", "Politics & Policy", "Legislation & Executive Action", 1, "delay"),
    ("strike down", "Politics & Policy", "Legislation & Executive Action", 2, "invalidate / overturn"),
    ("water down", "Politics & Policy", "Legislation & Executive Action", 2, "weaken / modify"),
    ("sanction", "Politics & Policy", "Conflict & Oversight", 2, "impose penalties on"),

    # 7. Healthcare & Medicine
    ("greenlight", "Healthcare & Medicine", "Approvals & Breakthroughs", 2, "approve"),
    ("pioneer", "Healthcare & Medicine", "Approvals & Breakthroughs", 2, "develop"),
    ("overwhelm", "Healthcare & Medicine", "Public Health & Outbreaks", 3, "strain capacity"),
    ("yank", "Healthcare & Medicine", "Safety, Recalls & Policy", 3, "recall / withdraw"),
    ("recall", "Healthcare & Medicine", "Safety, Recalls & Policy", 1, "withdraw"),

    # 8. Energy & Climate
    ("batter", "Energy & Climate", "Extreme Weather & Impacts", 3, "affect severely"),
    ("pummel", "Energy & Climate", "Extreme Weather & Impacts", 3, "impact heavily"),
    ("scorch", "Energy & Climate", "Extreme Weather & Impacts", 2, "bring extreme heat to"),
    ("spew", "Energy & Climate", "Emissions & Transition", 3, "emit / release"),
    ("decarbonize", "Energy & Climate", "Emissions & Transition", 1, "reduce emissions"),
    ("black out", "Energy & Climate", "Grids, Supply & Commodities", 2, "lose power"),

    # 9. AI & Large Language Models
    ("hallucinate", "AI & LLMs", "Failures, Risks & Safety", 2, "generate inaccurate output"),
    ("jailbreak", "AI & LLMs", "Failures, Risks & Safety", 2, "bypass safeguards"),
    ("outscore", "AI & LLMs", "Training & Releases", 1, "perform higher than"),
    ("orchestrate", "AI & LLMs", "Capabilities & Agentic Action", 1, "coordinate"),

    # 10. Crime, Justice & Investigations
    ("crack down", "Crime & Justice", "Enforcement & Arrests", 2, "increase enforcement"),
    ("indict", "Crime & Justice", "Courts & Prosecution", 1, "formally charge"),
    ("exonerate", "Crime & Justice", "Courts & Prosecution", 1, "clear of charges"),
    ("cover up", "Crime & Justice", "Investigations & Misconduct", 3, "conceal"),
    ("whistleblow", "Crime & Justice", "Investigations & Misconduct", 2, "report misconduct"),
]

INTENSITY_LABELS = {
    1: "Measured / Standard",
    2: "Emphatic / Elevated",
    3: "High-Intensity / Sensational",
}


def analyze_verbs(text: str) -> Dict:
    lower = text.lower()
    matches: List[Dict] = []
    sector_counts: Dict[str, int] = {}

    for verb, sector, branch, intensity, neutral in VERB_ENTRIES:
        # Match inflected forms (e.g., slash/slashes/slashed/slashing)
        base = re.escape(verb)
        pattern = rf"\b{base}(?:s|es|ed|d|ing)?\b"
        found = re.findall(pattern, lower)
        if found:
            sector_counts[sector] = sector_counts.get(sector, 0) + len(found)
            matches.append({
                "verb": found[0],
                "canonical": verb,
                "sector": sector,
                "branch": branch,
                "intensity": intensity,
                "intensity_label": INTENSITY_LABELS[intensity],
                "neutral_framing": neutral,
            })

    detected_sector = (
        max(sector_counts.items(), key=lambda x: x[1])[0]
        if sector_counts
        else "General News"
    )

    # Beat-aware escalation penalty: Sports reporting naturally uses high-action verbs
    escalation_points = 0
    for m in matches:
        if detected_sector == "Sports" and m["sector"] == "Sports":
            escalation_points += 2 if m["intensity"] == 3 else 0
        else:
            escalation_points += (m["intensity"] - 1) * 7

    matches.sort(key=lambda x: x["intensity"], reverse=True)
    return {
        "detected_sector": detected_sector,
        "matched_verbs": matches[:10],
        "escalation_points": min(35, escalation_points),
        "high_intensity_count": sum(1 for m in matches if m["intensity"] == 3),
    }
