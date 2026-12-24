"use client";
import { useState, useEffect, useMemo } from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { CheckCircle2, AlertTriangle, TrendingUp, Sparkles, ChevronLeft, ChevronRight, Layers } from "lucide-react";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export function SportsMacroPanel({ league }: { league: string }) {
  const [teams, setTeams] = useState<Array<any>>([]);
  const [selectedConf, setSelectedConf] = useState<string>("ALL");
  const [selectedDiv, setSelectedDiv] = useState<string>("ALL");
  const [teamId, setTeamId] = useState<string>("");
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    setTeams([]);
    setSelectedConf("ALL");
    setSelectedDiv("ALL");
    setProfile(null);
    setActiveSlide(0);
    fetch(`${API}/api/sports/teams/${league}`)
      .then((r) => (r.ok ? r.json() : { teams: [] }))
      .then((d) => {
        const list = Array.isArray(d.teams) ? d.teams : [];
        setTeams(list);
        const first = list.at(0);
        const initialId = d.default_team_id || (first ? first.id : "");
        if (initialId) setTeamId(initialId);
      })
      .catch(() => {});
  }, [league]);

  const conferences = useMemo(() => {
    const s = new Set<string>();
    for (const t of teams) {
      if (t.conference && t.conference !== "League") s.add(t.conference);
    }
    return Array.from(s).sort();
  }, [teams]);

  const divisions = useMemo(() => {
    const s = new Set<string>();
    for (const t of teams) {
      if (selectedConf !== "ALL" && t.conference !== selectedConf) continue;
      if (t.division && t.division !== "General") s.add(t.division);
    }
    return Array.from(s).sort();
  }, [teams, selectedConf]);

  const filteredTeams = useMemo(() => {
    return teams.filter((t) => {
      if (selectedConf !== "ALL" && t.conference !== selectedConf) return false;
      if (selectedDiv !== "ALL" && t.division !== selectedDiv) return false;
      return true;
    });
  }, [teams, selectedConf, selectedDiv]);

  const standingsSorted = useMemo(() => {
    return [...filteredTeams].sort((a, b) => (b.win_pct ?? 0) - (a.win_pct ?? 0) || (b.diff ?? 0) - (a.diff ?? 0));
  }, [filteredTeams]);

  useEffect(() => {
    const firstFiltered = filteredTeams.at(0);
    if (firstFiltered && !filteredTeams.some((t) => t.id === teamId)) {
      setTeamId(firstFiltered.id);
    }
  }, [filteredTeams, teamId]);

  useEffect(() => {
    if (!teamId) return;
    setLoading(true);
    fetch(`${API}/api/sports/team-profile/${league}/${teamId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProfile(d))
      .finally(() => setLoading(false));
  }, [league, teamId]);

  const games = Array.isArray(profile?.recent_games) ? profile.recent_games : [];
  const nextGame = profile?.next_game;
  const pLabel = profile?.metric_meta?.primary_label || "Points Scored";
  const sLabel = profile?.metric_meta?.secondary_label || "Touchdowns";
  const topTeam = teams.at(0);

  const slides = [
    { id: 0, title: `1. ${pLabel} vs. ${sLabel} Trajectory` },
    { id: 1, title: `2. Box Score Table (${pLabel} vs. ${sLabel})` },
    { id: 2, title: `3. Standings & Divisions (${standingsSorted.length})` },
  ];

  const chartData: any = {
    labels: games.map((g: any) => g.label),
    datasets: [
      {
        label: pLabel,
        data: games.map((g: any) => g.primary_val ?? 0),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.08)",
        borderWidth: 2.5,
        tension: 0.3,
        yAxisID: "y",
        pointRadius: games.map((g: any) => (g.is_projection ? 6 : 3.5)),
        pointBackgroundColor: games.map((g: any) => (g.is_projection ? "#7c3aed" : "#2563eb")),
        segment: {
          borderDash: (ctx: any) => (games.at(ctx.p1DataIndex)?.is_projection ? [6, 4] : undefined),
          borderColor: (ctx: any) => (games.at(ctx.p1DataIndex)?.is_projection ? "#7c3aed" : "#2563eb"),
        },
      },
      {
        label: sLabel,
        data: games.map((g: any) => g.secondary_val ?? 0),
        borderColor: "#f59e0b",
        borderDash: [5, 5],
        borderWidth: 2,
        tension: 0.3,
        yAxisID: "y1",
        pointRadius: games.map((g: any) => (g.is_projection ? 5.5 : 3)),
      },
      {
        label: "Rolling Win %",
        data: games.map((g: any) => g.rolling_win_pct ?? 50),
        borderColor: "#10b981",
        borderWidth: 2,
        tension: 0.3,
        yAxisID: "y2",
      },
      {
        label: "Glass-Box ML Edge (+5 Win / -5 Loss)",
        data: games.map((g: any) => g.momentum ?? 0),
        borderColor: "#ef4444",
        borderWidth: 2.5,
        tension: 0.3,
        yAxisID: "y3",
        pointRadius: games.map((g: any) => (g.is_projection ? 6.5 : 3)),
        pointBackgroundColor: games.map((g: any) => (g.is_projection ? "#7c3aed" : "#ef4444")),
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { position: "top" },
      tooltip: {
        callbacks: {
          title: (items: Array<any>) => {
            const idx = items?.at(0)?.dataIndex ?? 0;
            const g = games.at(idx);
            if (!g) return "";
            return g.is_projection
              ? `${g.label} — Glass-Box ML Forecast (${nextGame?.win_probability ?? 50}% Win)`
              : `${g.label} — ${g.result === "W" ? "Win" : g.result === "L" ? "Loss" : "Tie"}`;
          },
          label: (ctx: any) => {
            const idx = ctx.dataIndex ?? 0;
            const g = games.at(idx) || {};
            const val = Number(ctx.parsed.y ?? 0);
            if (ctx.dataset.yAxisID === "y3") {
              const signed = val > 0 ? `+${val}` : `${val}`;
              return `Glass-Box ML Edge: ${signed} (-5 Loss to +5 Win)`;
            }
            if (ctx.dataset.yAxisID === "y2") return `Rolling Win %: ${val.toFixed(1)}%`;
            if (ctx.dataset.yAxisID === "y1") return `${g.my_abbr || "Team"} ${sLabel}: ${val} (Opp Avg: ${g.opp_avg_s ?? "—"})`;
            return `${g.my_abbr || "Team"} ${pLabel}: ${val} (${g.is_projection ? `Opp Avg: ${g.opp_val ?? "—"}` : `Allowed: ${g.opp_val ?? "—"}`})`;
          },
        },
      },
    },
    scales: {
      y: { type: "linear", position: "left" },
      y1: { type: "linear", position: "right", grid: { drawOnChartArea: false } },
      y2: { type: "linear", display: false, min: 0, max: 100 },
      y3: { type: "linear", display: false, min: -5, max: 5 },
    },
  };

  const reversedGames = [...games].reverse();

  return (
    <div className="border border-slate-200 rounded-xl p-4 bg-white shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition"
          >
            {showGuide ? "Hide Walkthrough ▲" : "💡 Example Walkthrough ▼"}
          </button>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              {profile?.team?.name ? `${profile.team.name} — ` : ""}{pLabel} vs. {sLabel}
            </h3>
            {profile?.team?.conference && profile.team.conference !== "League" && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                {profile.team.conference}
              </span>
            )}
            {profile?.team?.division && profile.team.division !== "General" && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                {profile.team.division}
              </span>
            )}
            {topTeam && topTeam.id === teamId && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Most Recently Played
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Filter by Conference/Division or switch slides for Box Score &amp; Full Standings</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {divisions.length > 0 && (
            <select
              value={selectedDiv}
              onChange={(e) => setSelectedDiv(e.target.value)}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-slate-50 text-slate-800"
            >
              <option value="ALL">All Divisions</option>
              {divisions.map((divName) => (
                <option key={divName} value={divName}>{divName}</option>
              ))}
            </select>
          )}
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-bold bg-white text-slate-800"
          >
            {filteredTeams.map((t, idx) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.abbr}){idx === 0 ? " • Latest" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {conferences.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setSelectedConf("ALL"); setSelectedDiv("ALL"); }}
            className={`px-3 py-1 rounded-full text-xs font-bold transition ${ selectedConf === "ALL" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200" }`}
          >
            All Conferences ({teams.length})
          </button>
          {conferences.map((confName) => (
            <button
              key={confName}
              type="button"
              onClick={() => { setSelectedConf(confName); setSelectedDiv("ALL"); }}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${ selectedConf === confName ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200" }`}
            >
              {confName}
            </button>
          ))}
        </div>
      )}

      {showGuide && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-900">💡 Example Walkthrough: How to Read Sports Intelligence &amp; ML Edge</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveSlide(1)}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                View Slide 2: Box Score Table
              </button>
              <button
                type="button"
                onClick={() => setActiveSlide(2)}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                View Slide 3: Division Standings
              </button>
            </div>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li><strong>1. Hard Stats vs. Media Buzz Audit:</strong> Compares actual point/run differential against headline sentiment (-5 to +5) to spot <em>Overhyped</em> teams vs. <em>Undervalued Contenders</em>.</li>
            <li><strong>2. Sport-Specific Box Score Efficiency:</strong> Tracks <strong>Runs Scored vs. Est. Hits</strong> in MLB, <strong>Points vs. Est. FG%</strong> in NBA/WNBA, and <strong>Points vs. Touchdowns</strong> in NFL.</li>
            <li><strong>3. Glass-Box ML Edge (+5 Win / -5 Loss):</strong> Blends win %, point differential, home/away split, recent 5-game form, and active injuries to forecast the next matchup.</li>
          </ul>
        </div>
      )}

      {loading ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">
          Pulling both teams&apos; stats &amp; running machine learning &amp; NLP matchup model...
        </div>
      ) : profile?.team ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 mb-1">Hard Stats ({profile.team.overall_record})</h4>
              <p className="text-xs text-slate-600">
                {profile.team.standing || "Active"} • Div: {profile.team.division_record} • Diff:{" "}
                {profile.team.point_diff >= 0 ? `+${profile.team.point_diff}` : profile.team.point_diff}
              </p>
              <p className="text-xs text-slate-600 mt-1">
                {nextGame ? `Next: ${nextGame.matchup} (${nextGame.when})` : "Next Matchup Forecast"}
              </p>
              {nextGame ? (
                <p className="text-xs text-blue-700 mt-1">
                  Win Odds: {nextGame.win_probability}% • Edge:{" "}
                  {nextGame.edge_score > 0 ? `+${nextGame.edge_score}` : nextGame.edge_score} / 5
                </p>
              ) : (
                <p className="text-xs text-slate-500 mt-1">Offseason / No scheduled game yet</p>
              )}
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 mb-1">
                Media Buzz ({profile.media_verb_score >= 0 ? `+${profile.media_verb_score}` : profile.media_verb_score} / 5)
              </h4>
              <p className="text-xs text-slate-600">{profile.hype_audit}</p>
            </div>
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
              <h4 className="text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-purple-600" />
                TranslucentNow ML & NLP Scouting & Predictability
              </h4>
              <p className="text-xs text-slate-600">{profile.scouting_brief}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <div className="flex gap-1">
              {slides.map((sl) => (
                <button
                  key={sl.id}
                  type="button"
                  onClick={() => setActiveSlide(sl.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    activeSlide === sl.id ? "bg-slate-900 text-white shadow-sm" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {sl.title}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-slate-600 px-2">
                {activeSlide + 1} / {slides.length}
              </span>
              <button
                type="button"
                onClick={() => setActiveSlide((prev) => (prev + 1) % slides.length)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="min-h-[320px] border border-slate-100 rounded-lg bg-slate-50/50 p-4">
            {activeSlide === 0 && games.length > 0 && (
              <div className="h-72">
                <Line data={chartData} options={chartOptions} />
              </div>
            )}
            {activeSlide === 1 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[10px] uppercase text-slate-500 bg-slate-100">
                    <tr>
                      <th className="px-2 py-2">Matchup</th>
                      <th className="px-2 py-2">Result</th>
                      <th className="px-2 py-2">{pLabel}</th>
                      <th className="px-2 py-2">{sLabel}</th>
                      <th className="px-2 py-2">Opp Allowed</th>
                      <th className="px-2 py-2">Margin</th>
                      <th className="px-2 py-2">ML Edge</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {reversedGames.map((g: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-2 py-2 font-medium">
                          {g.label}
                          {!g.is_projection && idx === 0 && (
                            <span className="ml-1 text-[9px] bg-blue-100 text-blue-800 px-1 rounded">Latest</span>
                          )}
                        </td>
                        <td className="px-2 py-2">{g.result || "—"}</td>
                        <td className="px-2 py-2">{g.primary_val}</td>
                        <td className="px-2 py-2">{g.secondary_val}</td>
                        <td className="px-2 py-2">{g.opp_val ?? "—"}</td>
                        <td className={`px-2 py-2 font-bold ${g.margin > 0 ? "text-emerald-700" : g.margin < 0 ? "text-red-600" : "text-slate-600"}`}>
                          {g.margin > 0 ? `+${g.margin}` : g.margin}
                        </td>
                        <td className={`px-2 py-2 font-bold ${g.momentum > 0 ? "text-emerald-700" : g.momentum < 0 ? "text-red-600" : "text-slate-600"}`}>
                          {g.momentum > 0 ? `+${g.momentum}` : g.momentum}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {activeSlide === 2 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="text-[10px] uppercase text-slate-500 bg-slate-100">
                    <tr>
                      <th className="px-2 py-2">Rank</th>
                      <th className="px-2 py-2">Team</th>
                      <th className="px-2 py-2">Division</th>
                      <th className="px-2 py-2">W</th>
                      <th className="px-2 py-2">L</th>
                      <th className="px-2 py-2">T</th>
                      <th className="px-2 py-2">PCT</th>
                      <th className="px-2 py-2">PF</th>
                      <th className="px-2 py-2">PA</th>
                      <th className="px-2 py-2">DIFF</th>
                      <th className="px-2 py-2">Home</th>
                      <th className="px-2 py-2">Away</th>
                      <th className="px-2 py-2">Div</th>
                      <th className="px-2 py-2">Conf</th>
                      <th className="px-2 py-2">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {standingsSorted.map((t: any, idx: number) => (
                      <tr
                        key={t.id}
                        onClick={() => setTeamId(t.id)}
                        className={`cursor-pointer ${t.id === teamId ? "bg-blue-50 font-bold" : "hover:bg-slate-50"}`}
                      >
                        <td className="px-2 py-2">{idx + 1}</td>
                        <td className="px-2 py-2">{t.name} ({t.abbr})</td>
                        <td className="px-2 py-2">{t.division || "—"}</td>
                        <td className="px-2 py-2">{t.wins ?? 0}</td>
                        <td className="px-2 py-2">{t.losses ?? 0}</td>
                        <td className="px-2 py-2">{t.ties ?? 0}</td>
                        <td className="px-2 py-2">{t.pct || ".500"}</td>
                        <td className="px-2 py-2">{t.pf ?? 0}</td>
                        <td className="px-2 py-2">{t.pa ?? 0}</td>
                        <td className={`px-2 py-2 font-bold ${(t.diff ?? 0) > 0 ? "text-emerald-700" : (t.diff ?? 0) < 0 ? "text-red-600" : "text-slate-600"}`}>
                          {(t.diff ?? 0) > 0 ? `+${t.diff}` : (t.diff ?? 0)}
                        </td>
                        <td className="px-2 py-2">{t.home_rec || "—"}</td>
                        <td className="px-2 py-2">{t.away_rec || "—"}</td>
                        <td className="px-2 py-2">{t.div_rec || "—"}</td>
                        <td className="px-2 py-2">{t.conf_rec || "—"}</td>
                        <td className="px-2 py-2">{t.streak || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {profile.players?.length > 0 && (
            <div className="border-t pt-3">
              <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                <Layers className="w-3 h-3 text-slate-500" /> Key Roster & Injury Availability
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {profile.players.slice(0, 8).map((pl: any, idx: number) => (
                  <div key={idx} className="bg-slate-50 rounded-lg p-2 border border-slate-100 flex items-center gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{pl.name}</p>
                      <p className="text-[10px] text-slate-500">
                        {pl.position} {pl.jersey ? `#${pl.jersey}` : ""}
                      </p>
                    </div>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${pl.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                      {pl.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {profile.headlines?.length > 0 && (
            <div className="border-t pt-3">
              <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3 text-amber-500" /> Recent Team Headlines & Signal Impact
              </h4>
              <div className="space-y-1.5">
                {profile.headlines.slice(0, 6).map((h: any, idx: number) => (
                  <a key={idx} href={h.link || "#"} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 p-2 rounded border border-slate-100 hover:bg-slate-50 text-xs">
                    <span className="flex-1 truncate text-slate-700">{h.title}</span>
                    <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${h.verb_score > 0 ? "bg-emerald-100 text-emerald-800" : h.verb_score < 0 ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"}`}>
                      {h.verb_score > 0 ? `+${h.verb_score}` : h.verb_score}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}
