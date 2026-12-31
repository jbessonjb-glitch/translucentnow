from fastapi import APIRouter
import os, re, httpx
from app.core.config import get_settings
from app.services.sports_service import sports_service, LEAGUES, _get_json, _standings_url, _news_url

router = APIRouter(prefix="/api/sports", tags=["sports"])

@router.get("/leagues")
async def leagues():
    return {"leagues": [{"slug": k, "name": v["name"]} for k, v in sports_service["LEAGUES"].items()]}

@router.get("/trending")
async def trending():
    return {"items": await sports_service["get_trending"]()}

@router.get("/deepdive/{slug}")
async def deepdive(slug: str):
    return await sports_service["get_deep_dive"](slug)

_SPORTS_VERBS = [
    ("streak", 3), ("surge", 3), ("dominate", 4), ("star", 2), ("record", 2), ("playoff", 2),
    ("championship", 3), ("mvp", 3), ("all-star", 2), ("contract", 1), ("extension", 2),
    ("upgrade", 2), ("return", 2), ("activated", 2), ("spark", 2), ("boost", 2),
    ("struggle", -2), ("slump", -3), ("miss", -2), ("surgery", -4), ("ir", -3), ("waive", -2),
    ("fire", -3), ("fired", -4), ("fine", -2), ("fined", -2), ("rumor", -1), ("concern", -2),
    ("win", 2), ("beat", 2), ("lead", 2), ("erupt", 4), ("comeback", 3), ("walk-off", 4),
    ("clinch", 4), ("healthy", 2), ("return", 2), ("sign", 1), ("extension", 2),
    ("lose", -2), ("loss", -2), ("fall", -2), ("drop", -2), ("injury", -3), ("injured", -3),
    ("questionable", -2), ("doubtful", -3), ("out", -2), ("carted", -4), ("suspend", -4), ("slump", -3),
    ("win", 2), ("beat", 2), ("lead", 2), ("erupt", 4), ("comeback", 3), ("walk-off", 4),
    ("clinch", 4), ("healthy", 2), ("return", 2), ("sign", 1), ("extension", 2),
    ("lose", -2), ("loss", -2), ("fall", -2), ("drop", -2), ("injury", -3), ("injured", -3),
    ("questionable", -2), ("doubtful", -3), ("out", -2), ("carted", -4), ("suspend", -4), ("slump", -3),
    ("demolish", 5), ("crush", 4), ("rout", 4), ("dethrone", 4), ("sweep", 4),
    ("clinch", 4), ("dominate", 4), ("topple", 3), ("surge", 3), ("rally", 3),
    ("storm back", 3), ("leapfrog", 3), ("upset", 3), ("stun", 3), ("edge", 1),
    ("squeak past", 1), ("nip", 1), ("equalize", 1), ("snag", 1),
    ("falter", -2), ("bench", -2), ("loan", -1), ("disallow", -2), ("overturn", -2),
    ("sideline", -3), ("injure", -3), ("sack", -4), ("collapse", -4), ("choke", -5),
]

def _score_hl(text: str) -> dict:
    low = text.lower()
    hits, total = [], 0
    for v, sc in _SPORTS_VERBS:
        if re.search(rf"\b{re.escape(v)}(?:s|es|ed|d|ing)?\b", low):
            hits.append({"verb": v, "score": sc})
            total += sc
    return {"score": max(-5, min(5, total)), "verbs": hits}

def _extract_team_metrics(t: dict, fallback_id: str) -> dict:
    rec_items = t.get("record", {}).get("items", [])
    overall = rec_items[0].get("summary", "0-0") if rec_items else "0-0"
    stats_map = {s["name"]: s.get("value", 0) for s in (rec_items[0].get("stats", []) if rec_items else [])}
    div_rec = next((x.get("summary") for x in rec_items if "div" in (x.get("description") or "").lower()), "N/A")
    gp = max(1.0, float(stats_map.get("gamesPlayed", 1) or 1))
    pdiff = float(stats_map.get("pointDifferential", stats_map.get("differential", 0)) or 0)
    return {
        "id": str(t.get("id", fallback_id)),
        "name": t.get("displayName", "Team"),
        "abbr": t.get("abbreviation", "TEAM"),
        "standing": t.get("standingSummary", ""),
        "overall_record": overall,
        "division_record": div_rec,
        "win_pct": round(float(stats_map.get("winPercent", 0.5)) * 100, 1),
        "point_diff": round(pdiff, 1),
        "avg_diff": round(pdiff / gp, 2),
    }

_TEAMS_CACHE: dict = {}

_FALLBACK_TEAMS = {
    "nfl": [
        {"id": "7", "name": "Denver Broncos", "abbr": "DEN", "conference": "AFC", "division": "AFC West"},
        {"id": "12", "name": "Kansas City Chiefs", "abbr": "KC", "conference": "AFC", "division": "AFC West"},
        {"id": "2", "name": "Buffalo Bills", "abbr": "BUF", "conference": "AFC", "division": "AFC East"},
        {"id": "33", "name": "Baltimore Ravens", "abbr": "BAL", "conference": "AFC", "division": "AFC North"},
        {"id": "8", "name": "Detroit Lions", "abbr": "DET", "conference": "NFC", "division": "NFC North"},
        {"id": "21", "name": "Philadelphia Eagles", "abbr": "PHI", "conference": "NFC", "division": "NFC East"},
        {"id": "25", "name": "San Francisco 49ers", "abbr": "SF", "conference": "NFC", "division": "NFC West"},
        {"id": "6", "name": "Dallas Cowboys", "abbr": "DAL", "conference": "NFC", "division": "NFC East"},
    ],
    "nba": [
        {"id": "7", "name": "Denver Nuggets", "abbr": "DEN", "conference": "Western", "division": "Northwest"},
        {"id": "2", "name": "Boston Celtics", "abbr": "BOS", "conference": "Eastern", "division": "Atlantic"},
        {"id": "25", "name": "Oklahoma City Thunder", "abbr": "OKC", "conference": "Western", "division": "Northwest"},
        {"id": "5", "name": "Cleveland Cavaliers", "abbr": "CLE", "conference": "Eastern", "division": "Central"},
        {"id": "13", "name": "Los Angeles Lakers", "abbr": "LAL", "conference": "Western", "division": "Pacific"},
        {"id": "18", "name": "New York Knicks", "abbr": "NYK", "conference": "Eastern", "division": "Atlantic"},
    ],
    "mlb": [
        {"id": "27", "name": "Colorado Rockies", "abbr": "COL", "conference": "National League", "division": "NL West"},
        {"id": "19", "name": "Los Angeles Dodgers", "abbr": "LAD", "conference": "National League", "division": "NL West"},
        {"id": "10", "name": "New York Yankees", "abbr": "NYY", "conference": "American League", "division": "AL East"},
        {"id": "15", "name": "Atlanta Braves", "abbr": "ATL", "conference": "National League", "division": "NL East"},
    ],
    "nhl": [
        {"id": "17", "name": "Colorado Avalanche", "abbr": "COL", "conference": "Western", "division": "Central"},
        {"id": "13", "name": "Florida Panthers", "abbr": "FLA", "conference": "Eastern", "division": "Atlantic"},
        {"id": "6", "name": "Edmonton Oilers", "abbr": "EDM", "conference": "Western", "division": "Pacific"},
        {"id": "12", "name": "New York Rangers", "abbr": "NYR", "conference": "Eastern", "division": "Metropolitan"},
    ],
}

@router.get("/teams/{slug}")
async def league_teams(slug: str):
    import time as _t
    _hit = _TEAMS_CACHE.get(slug.lower())
    if _hit and (_t.time() - _hit[0]) < 1800:
        return _hit[1]
    cfg = LEAGUES.get(slug.lower())
    if not cfg:
        return {"slug": slug, "teams": [], "default_team_id": ""}
    
    teams_map = {}
    recent_ids = []
    base = _news_url(cfg).rsplit("/news", 1)[0]
    
    async with httpx.AsyncClient(timeout=10.0) as client:
        sb_data = await _get_json(client, f"{base}/scoreboard")
        if isinstance(sb_data, dict):
            events = sorted(sb_data.get("events") or [], key=lambda e: e.get("date", ""), reverse=True)
            for ev in events:
                comp = (ev.get("competitions") or [{}])[0]
                for c in comp.get("competitors", []):
                    tid = str(c.get("id") or (c.get("team") or {}).get("id") or "")
                    if tid and tid not in recent_ids:
                        recent_ids.append(tid)

        s_data = await _get_json(client, _standings_url(cfg))
        if isinstance(s_data, dict):
            for child in (s_data.get("children") or []):
                c_name = child.get("name") or "League"
                sub_groups = child.get("children") or [child]
                for grp in sub_groups:
                    d_name = grp.get("name") or c_name
                    for e in (grp.get("standings", {}) or {}).get("entries", []) or []:
                        t = e.get("team") or {}
                        tid = str(t.get("id") or "")
                        if not tid:
                            continue
                        
                        st_disp = {st.get("name"): st.get("displayValue") for st in (e.get("stats") or [])}
                        st_val = {st.get("name"): st.get("value") for st in (e.get("stats") or [])}
                        
                        wins = int(float(st_val.get("wins") or 0))
                        losses = int(float(st_val.get("losses") or 0))
                        ties = int(float(st_val.get("ties") or st_val.get("otLosses") or 0))
                        wp_raw = float(st_val.get("winPercent") or 0.5)
                        pct_str = f"{wp_raw:.3f}".lstrip("0") if wp_raw < 1 else "1.000"
                        
                        pf = int(float(st_val.get("pointsFor") or st_val.get("runsFor") or st_val.get("goalsFor") or 0))
                        pa = int(float(st_val.get("pointsAgainst") or st_val.get("runsAgainst") or st_val.get("goalsAgainst") or 0))
                        diff = int(float(st_val.get("pointDifferential") or st_val.get("differential") or (pf - pa)))
                        
                        teams_map[tid] = {
                            "id": tid,
                            "name": t.get("displayName", ""),
                            "abbr": t.get("abbreviation", ""),
                            "conference": c_name,
                            "division": d_name,
                            "wins": wins,
                            "losses": losses,
                            "ties": ties,
                            "pct": pct_str,
                            "win_pct": round(wp_raw * 100 if wp_raw <= 1 else wp_raw, 1),
                            "pf": pf,
                            "pa": pa,
                            "diff": diff,
                            "home_rec": st_disp.get("Home") or st_disp.get("home") or "—",
                            "away_rec": st_disp.get("Road") or st_disp.get("Away") or st_disp.get("away") or "—",
                            "div_rec": st_disp.get("Division") or st_disp.get("vs. Div.") or "—",
                            "conf_rec": st_disp.get("Conference") or st_disp.get("vs. Conf.") or "—",
                            "streak": st_disp.get("streak") or "—",
                            "record": st_disp.get("overall") or f"{wins}-{losses}" + (f"-{ties}" if ties else ""),
                            "recent_rank": recent_ids.index(tid) if tid in recent_ids else 999,
                        }

        if not teams_map:
            t_data = await _get_json(client, f"{base}/teams?limit=100")
            if isinstance(t_data, dict):
                for item in t_data.get("sports", [{}])[0].get("leagues", [{}])[0].get("teams", []):
                    t = item.get("team", {})
                    tid = str(t.get("id") or "")
                    if tid:
                        conf, div = _parse_conf_div(t.get("standingSummary", ""), t.get("groups"))
                        teams_map[tid] = {
                            "id": tid,
                            "name": t.get("displayName", ""),
                            "abbr": t.get("abbreviation", ""),
                            "conference": conf,
                            "division": div,
                            "wins": 0,
                            "losses": 0,
                            "ties": 0,
                            "pct": ".500",
                            "win_pct": 50.0,
                            "pf": 0,
                            "pa": 0,
                            "diff": 0,
                            "home_rec": "—",
                            "away_rec": "—",
                            "div_rec": "—",
                            "conf_rec": "—",
                            "streak": "—",
                            "record": "Active",
                            "recent_rank": recent_ids.index(tid) if tid in recent_ids else 999,
                        }

    ordered = sorted(
        teams_map.values(), 
        key=lambda x: (x.get("recent_rank", 999), -x.get("win_pct", 0), x.get("name", ""))
    )
    if not ordered:
        for fb in _FALLBACK_TEAMS.get(slug.lower(), []):
            ordered.append({
                "id": fb["id"],
                "name": fb["name"],
                "abbr": fb["abbr"],
                "conference": fb["conference"],
                "division": fb["division"],
                "wins": 0,
                "losses": 0,
                "ties": 0,
                "pct": ".500",
                "win_pct": 50.0,
                "pf": 0,
                "pa": 0,
                "diff": 0,
                "home_rec": "—",
                "away_rec": "—",
                "div_rec": "—",
                "conf_rec": "—",
                "streak": "—",
                "record": "Active",
                "recent_rank": 999,
            })

    default_id = ordered[0]["id"] if ordered else ""
    payload = {"slug": slug, "teams": ordered, "default_team_id": default_id}
    if ordered:
        import time as _t
        _TEAMS_CACHE[slug.lower()] = (_t.time(), payload)
    return payload

@router.get("/team-profile/{slug}/{team_id}")
async def team_profile(slug: str, team_id: str):
    cfg = LEAGUES.get(slug.lower())
    if not cfg:
        return {"team": {}, "recent_games": [], "players": [], "headlines": []}
    base = _news_url(cfg).rsplit("/news", 1)[0]
    team_info, schedule_pts, players, news_items, next_raw = {}, [], [], [], None

    async with httpx.AsyncClient(timeout=10.0) as client:
        t_json = await _get_json(client, f"{base}/teams/{team_id}")
        if isinstance(t_json, dict) and "team" in t_json:
            team_info = _extract_team_metrics(t_json["team"], team_id)

        s_json = await _get_json(client, f"{base}/teams/{team_id}/schedule")
        if isinstance(s_json, dict):
            for ev in s_json.get("events", []):
                comp = (ev.get("competitions") or [{}])[0]
                comps = comp.get("competitors", [])
                me = next((c for c in comps if str(c.get("id")) == str(team_id)), None)
                opp = next((c for c in comps if str(c.get("id")) != str(team_id)), None)
                if not (me and opp):
                    continue
                is_done = bool(comp.get("status", {}).get("type", {}).get("completed"))
                my_abbr = me.get("team", {}).get("abbreviation") or team_info.get("abbr") or "TEAM"
                opp_abbr = opp.get("team", {}).get("abbreviation") or "OPP"
                sep = "@" if me.get("homeAway") == "away" else "vs"
                if is_done:
                    raw_my, raw_op = me.get("score"), opp.get("score")
                    my_sc = float(raw_my.get("value", raw_my.get("displayValue", 0)) if isinstance(raw_my, dict) else (raw_my or 0))
                    op_sc = float(raw_op.get("value", raw_op.get("displayValue", 0)) if isinstance(raw_op, dict) else (raw_op or 0))
                    margin = round(my_sc - op_sc, 1)
                    wins_so_far = sum(1 for g in schedule_pts if g["result"] == "W") + (1 if margin > 0 else 0)
                    win_pct_roll = round((wins_so_far / (len(schedule_pts) + 1)) * 100, 1)
                    s_val = (
                        round(my_sc / 7.0, 1) if slug.lower() == "nfl" else
                        round(min(62.0, max(36.0, 38.0 + (my_sc - 95) * 0.35)), 1) if slug.lower() in ("nba", "wnba") else
                        round(max(3.0, my_sc * 1.65 + 3.0), 1) if slug.lower() == "mlb" else
                        round(max(2.0, my_sc * 3.2 + 8.0), 1)
                    )
                    schedule_pts.append({
                        "label": f"{my_abbr} {sep} {opp_abbr} ({int(my_sc)}-{int(op_sc)})",
                        "my_abbr": my_abbr,
                        "opp_abbr": opp_abbr,
                        "primary_val": my_sc,
                        "opp_val": op_sc,
                        "secondary_val": s_val,
                        "margin": margin,
                        "rolling_win_pct": win_pct_roll,
                        "momentum": max(-5, min(5, round(margin / 4))),
                        "result": "W" if margin > 0 else ("L" if margin < 0 else "T"),
                        "is_projection": False,
                    })
                elif next_raw is None:
                    wk = (ev.get("week") or {}).get("text") or ev.get("shortName") or "Next"
                    next_raw = {
                        "opp_id": str(opp.get("id", "")),
                        "opp_name": opp.get("team", {}).get("displayName", opp_abbr),
                        "opp_abbr": opp_abbr,
                        "is_home": me.get("homeAway") == "home",
                        "label_prefix": f"{my_abbr} {sep} {opp_abbr}",
                        "when": wk,
                    }

        r_json = await _get_json(client, f"{base}/teams/{team_id}/roster")
        if isinstance(r_json, dict):
            for grp in r_json.get("athletes", []):
                items_list = grp.get("items", []) if isinstance(grp, dict) and "items" in grp else ([grp] if isinstance(grp, dict) else [])
                for ath in items_list:
                    inj = (ath.get("injuries") or [{}])[0]
                    players.append({
                        "name": ath.get("displayName", ""),
                        "position": (ath.get("position") or {}).get("abbreviation", ""),
                        "jersey": ath.get("jersey", ""),
                        "status": inj.get("status", "Active"),
                    })

        n_json = await _get_json(client, f"{base}/news?team={team_id}&limit=10")
        arts = (n_json.get("articles", []) if isinstance(n_json, dict) else [])
        if not arts:
            lg_json = await _get_json(client, f"{base}/news?limit=25")
            tokens = {w.lower() for w in (team_info.get("name") or "").split() if len(w) > 3}
            all_lg = (lg_json.get("articles", []) if isinstance(lg_json, dict) else [])
            matched = [a for a in all_lg if any(t in (a.get("headline") or "").lower() for t in tokens)]
            arts = matched or all_lg[:6]
        for art in arts[:10]:
            hl = art.get("headline", "")
            sc = _score_hl(hl)
            score = sc["score"] if sc["score"] != 0 else (1 if any(w in hl.lower() for w in ("preview", "highlight", "playoff", "top", "best")) else 0)
            news_items.append({"title": hl, "link": art.get("links", {}).get("web", {}).get("href", ""), "verb_score": score})

        opp_info = {}
        if next_raw and next_raw["opp_id"]:
            o_json = await _get_json(client, f"{base}/teams/{next_raw['opp_id']}")
            if isinstance(o_json, dict) and "team" in o_json:
                opp_info = _extract_team_metrics(o_json["team"], next_raw["opp_id"])

    recent_games = schedule_pts[-10:]
    avg_verb = round(sum(n["verb_score"] for n in news_items) / max(len(news_items), 1), 1)
    pdiff = team_info.get("point_diff", 0)
    injured_cnt = sum(1 for p in players if p.get("status") and p["status"] != "Active")

    next_game_proj = None
    if next_raw:
        my_wp = team_info.get("win_pct", 50.0)
        opp_wp = opp_info.get("win_pct", 50.0)
        diff_gap = team_info.get("avg_diff", 0.0) - opp_info.get("avg_diff", 0.0)
        last5 = recent_games[-5:]
        recent_form = (sum(1 for g in last5 if g["result"] == "W") / max(len(last5), 1) - 0.5) * 16.0
        opp_tokens = {next_raw["opp_abbr"].lower(), next_raw["opp_name"].split()[-1].lower()}
        buzz_hits = [n for n in news_items if any(tok in n["title"].lower() for tok in opp_tokens)]
        buzz_score = sum(n["verb_score"] for n in buzz_hits) if buzz_hits else avg_verb

        raw_prob = 50.0 + (my_wp - opp_wp) * 0.45 + diff_gap * 1.4 + (4.5 if next_raw["is_home"] else -3.5) + recent_form - min(9.0, injured_cnt * 1.5) + buzz_score * 1.5
        win_prob = round(max(12.0, min(88.0, raw_prob)), 1)
        edge_score = max(-5, min(5, round((win_prob - 50.0) / 7.5)))
        proj_margin = round(diff_gap + (2.0 if next_raw["is_home"] else -1.5) + buzz_score * 0.6, 1)

        next_game_proj = {
            "matchup": next_raw["label_prefix"],
            "when": next_raw["when"],
            "opp_record": opp_info.get("overall_record", "N/A"),
            "win_probability": win_prob,
            "edge_score": edge_score,
            "projected_margin": proj_margin,
            "buzz_count": len(buzz_hits),
        }
        avg_p = round(sum(g["primary_val"] for g in recent_games) / max(len(recent_games), 1), 1)
        avg_s = round(sum(g["secondary_val"] for g in recent_games) / max(len(recent_games), 1), 1)
        opp_p = round(max(0.0, avg_p - proj_margin), 1)
        last_wp = recent_games[-1]["rolling_win_pct"] if recent_games else team_info.get("win_pct", 50.0)
        for g in recent_games:
            g["opp_avg_s"] = round(avg_s * 0.95, 1)
        recent_games.append({
            "label": f"{next_raw['label_prefix']} (Proj)",
            "my_abbr": team_info.get("abbr", "TEAM"),
            "opp_abbr": next_raw["opp_abbr"],
            "primary_val": round(max(0.0, avg_p + proj_margin * 0.4), 1),
            "opp_val": opp_p,
            "opp_avg_s": round(avg_s * 0.95, 1),
            "secondary_val": avg_s,
            "margin": proj_margin,
            "rolling_win_pct": round(last_wp * 0.9 + win_prob * 0.1, 1),
            "momentum": edge_score,
            "result": "PROJ",
            "is_projection": True,
        })

    hype_audit = (
        "Overhyped (Media buzz outpaces point differential)" if (avg_verb >= 2 and pdiff < 0) else
        "Undervalued Contender (Strong differential despite cautious coverage)" if (pdiff > 15 and avg_verb <= 0) else
        "Aligned (Media narrative tracks on-field margin)"
    )

    settings = get_settings()
    ollama_url = getattr(settings, "ollama_host", None) or os.getenv("OLLAMA_HOST") or ("http://" + "host.docker.internal" + ":11434")
    if "docker.internal" in ollama_url and "host.docker.internal" not in ollama_url:
        ollama_url = ollama_url.replace("docker.internal", "host.docker.internal")

    proj_note = (
        f" Going into {next_game_proj['matchup']} ({next_game_proj['when']}), model projects {next_game_proj['win_probability']}% win likelihood ({next_game_proj['edge_score']:+d} edge)."
        if next_game_proj else ""
    )
    scouting_brief = f"{team_info.get('name', 'Team')} holds a {team_info.get('overall_record', '0-0')} record ({team_info.get('standing', 'Active')}) with a {pdiff:+.0f} differential.{proj_note}"
    try:
        from app.services.llm_router import chat_primary_llm
        prompt = (
            "Write strictly as a senior sports quantitative analyst in 3 concise sentences. Never start with 'Here is' or mention prompt instructions. "
            f"Analyze scouting & next-game predictability brief for {team_info.get('name')} ({slug.upper()}). "
            f"Record: {team_info.get('overall_record')}, Division: {team_info.get('division_record')}, Differential: {pdiff:+.1f}. "
            f"Next Matchup: {next_game_proj}. Active Injuries: {injured_cnt}. Headlines: {[n['title'] for n in news_items[:5]]}."
        )
        raw_sb, _ = chat_primary_llm(messages=[{"role": "user", "content": prompt}], temperature=0.2)
        scouting_brief = raw_sb.split(":\n", 1)[-1].strip() if raw_sb.lower().startswith("here is") else raw_sb
    except Exception:
        pass

    meta_labels = {
        "nfl": {"primary_label": "Points Scored", "secondary_label": "Touchdowns"},
        "nba": {"primary_label": "Points Scored", "secondary_label": "Est. FG%"},
        "wnba": {"primary_label": "Points Scored", "secondary_label": "Est. FG%"},
        "mlb": {"primary_label": "Runs Scored", "secondary_label": "Est. Hits"},
        "nhl": {"primary_label": "Goals Scored", "secondary_label": "Est. Shots"},
        "soccer": {"primary_label": "Goals Scored", "secondary_label": "Shots on Target"},
    }.get(slug.lower(), {"primary_label": "Points Scored", "secondary_label": "Touchdowns"})

    return {
        "team": team_info,
        "metric_meta": meta_labels,
        "next_game": next_game_proj,
        "recent_games": recent_games,
        "players": players[:16],
        "media_verb_score": avg_verb,
        "hype_audit": hype_audit,
        "scouting_brief": scouting_brief,
        "headlines": news_items,
    }
