"use client";
import { useState, useEffect } from "react";
import { TrendingUp } from "lucide-react";

export function GlassBoxHypothesis({ token }: { token: string | null }) {
  const [selectedTopic, setSelectedTopic] = useState("tech");
  const [ageRange, setAgeRange] = useState<"18_24" | "25_34" | "35_49" | "50_plus">("25_34");
  const [geoCity, setGeoCity] = useState<string>("US National");
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [topics, setTopics] = useState<Array<any>>([]);

  useEffect(() => {
    const syncCity = () => {
      try {
        const raw = localStorage.getItem("nexus_geo_cache");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.city) setGeoCity(String(parsed.city));
        }
      } catch {}
    };
    syncCity();
    window.addEventListener("nexus_geo_updated", syncCity);
    return () => window.removeEventListener("nexus_geo_updated", syncCity);
  }, []);

  useEffect(() => {
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
    fetch(`${API_URL}/api/hypothesis/topics`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.topics && setTopics(d.topics))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedTopic) return;
    setIsLoading(true);
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
    const t = (typeof window !== "undefined" ? localStorage.getItem("token") : null) || token;
    fetch(`${API_URL}/api/hypothesis/analyze/${selectedTopic}?city=${encodeURIComponent(geoCity)}`, {
      headers: t ? { Authorization: `Bearer ${t}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setAnalysis(d))
      .finally(() => setIsLoading(false));
  }, [selectedTopic, token, geoCity]);

  const prob = analysis?.probability_positive ?? 50;
  const barColor = prob >= 70 ? "bg-emerald-500" : prob >= 55 ? "bg-blue-600" : prob >= 45 ? "bg-amber-500" : "bg-red-500";
  const badgeStyle = prob >= 55 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : prob >= 45 ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-red-50 text-red-800 border-red-200";
  const posCount = analysis?.positive_article_count ?? 0;
  const negCount = analysis?.negative_article_count ?? 0;
  const totalScanned = analysis?.article_count ?? posCount + negCount;
  const gainers = analysis?.movers?.gainers || [];
  const decliners = analysis?.movers?.decliners || [];
  const bullishArticles = analysis?.bullish_articles || [];
  const bearishArticles = analysis?.bearish_articles || [];

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            TranslucentNow Glass-Box Hypothesis
          </h2>
          <p className="text-xs text-slate-500"></p>
        </div>
        <div className="flex flex-wrap gap-2">
          {topics.map((topic) => (
            <button key={topic.slug} onClick={() => setSelectedTopic(topic.slug)}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-all ${selectedTopic === topic.slug ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              {topic.name}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-sm text-slate-500 animate-pulse">Scanning live feeds & weighing journalism verb signals...</div>
      ) : analysis ? (
        <>
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 lg:col-span-8 border border-slate-200 rounded-lg p-5 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Verdict & Drivers</span>
                <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${badgeStyle}`}>{analysis.stance_label || "Mixed"} • {prob}% Positive</span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug mt-1">
                {analysis.compact_verdict || analysis.headline_verdict || analysis.summary}
              </h3>
              {(analysis.plain_english_summary || analysis.topic_description) && (
                <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed mt-1.5 bg-blue-50/50 border border-blue-100 rounded-lg p-2.5">
                  {analysis.plain_english_summary || analysis.topic_description}
                </p>
              )}
              {analysis.age_geo_impacts && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                      📍 {analysis.resolved_city || geoCity}
                    </span>
                    <div className="flex flex-wrap gap-1 items-center">
                      <span className="text-[10px] font-bold text-slate-500 mr-1">Age Range:</span>
                      {[
                        { key: "18_24", label: "18–24" },
                        { key: "25_34", label: "25–34" },
                        { key: "35_49", label: "35–49" },
                        { key: "50_plus", label: "50+" },
                      ].map((age) => (
                        <button
                          key={age.key}
                          type="button"
                          onClick={() => setAgeRange(age.key as "18_24" | "25_34" | "35_49" | "50_plus")}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${ageRange === age.key ? "bg-indigo-600 text-white shadow-xs" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                        >
                          {age.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-800 bg-indigo-50/60 border border-indigo-100 rounded-lg p-2.5 leading-relaxed">
                    {analysis.age_geo_impacts[ageRange] || analysis.age_geo_impacts["25_34"]}
                  </p>
                </div>
              )}
              <div className="mt-2.5 space-y-1 text-xs bg-slate-50 border border-slate-200/80 rounded-lg p-2.5">
                <p className="text-emerald-800 font-medium truncate">
                  <span className="font-extrabold">↑ Lifting it:</span> {analysis.lifting_driver || "Sector momentum & positive earnings catalysts"}
                </p>
                <p className="text-red-800 font-medium truncate">
                  <span className="font-extrabold">↓ Weighing on it:</span> {analysis.weighing_driver || "Rate sensitivity & macro headwind pressure"}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className="bg-emerald-50/60 border border-emerald-100 rounded p-2.5">
                  <span className="font-bold text-emerald-800 block uppercase text-[10px]">Upside Driver</span>
                  <span className="text-slate-700 capitalize">{analysis.bull_driver}</span>
                </div>
                <div className="bg-amber-50/60 border border-amber-100 rounded p-2.5">
                  <span className="font-bold text-amber-800 block uppercase text-[10px]">Caution / Offset</span>
                  <span className="text-slate-700 capitalize">{analysis.bear_driver}</span>
                </div>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-4 border border-slate-200 rounded-lg p-5 bg-white shadow-sm flex flex-col justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-1">Evidence Conviction</p>
                <div className="text-3xl font-extrabold text-slate-900">{prob}%</div>
                <div className="w-full bg-slate-200 rounded-full h-2.5 mt-2 overflow-hidden">
                  <div className={`h-2.5 rounded-full ${barColor}`} style={{ width: `${prob}%` }} />
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 text-center gap-2">
                <div className="bg-slate-50 rounded p-2"><div className="text-sm font-bold">{totalScanned}</div><div className="text-[10px] text-slate-500 uppercase">Scanned</div></div>
                <div className="bg-emerald-50 rounded p-2"><div className="text-sm font-bold text-emerald-700">{posCount}</div><div className="text-[10px] text-emerald-700 uppercase">Bullish</div></div>
                <div className="bg-red-50 rounded p-2"><div className="text-sm font-bold text-red-700">{negCount}</div><div className="text-[10px] text-red-700 uppercase">Bearish</div></div>
              </div>
            </div>
          </div>

          {(gainers.length > 0 || decliners.length > 0) && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-lg p-4 bg-white">
                <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">Key Gainers & Catalysts</h4>
                <ul className="space-y-1.5 text-xs">
                  {gainers.map((g: any) => (
                    <li key={g.ticker} className="flex justify-between gap-2 bg-emerald-50/50 px-2.5 py-1.5 rounded">
                      <span className="font-bold shrink-0">{g.ticker} <span className="text-emerald-700">({g.formatted_pct})</span></span>
                      <span className="text-slate-600 truncate">— {g.catalyst}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="border border-slate-200 rounded-lg p-4 bg-white">
                <h4 className="text-xs font-bold uppercase tracking-wider text-red-700 mb-2">Key Decliners & Headwinds</h4>
                <ul className="space-y-1.5 text-xs">
                  {decliners.map((d: any) => (
                    <li key={d.ticker} className="flex justify-between gap-2 bg-red-50/50 px-2.5 py-1.5 rounded">
                      <span className="font-bold shrink-0">{d.ticker} <span className="text-red-700">({d.formatted_pct})</span></span>
                      <span className="text-slate-600 truncate">— {d.catalyst}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          

          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700">Bull Case: Supporting Articles ({bullishArticles.length})</h4>
              {bullishArticles.map((art: any, idx: number) => (
                <a key={idx} href={art.link || "#"} target="_blank" rel="noopener noreferrer" className="block p-2.5 rounded border border-slate-100 hover:border-emerald-300 hover:bg-emerald-50/30">
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500 mb-1">
                    <span className="font-semibold text-slate-700 shrink-0">{art.source}</span>
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold truncate">{art.signal_label}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{art.title}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{art.why_it_matters}</p>
                </a>
              ))}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800">Bear Case: Cautionary Articles ({bearishArticles.length})</h4>
              {bearishArticles.map((art: any, idx: number) => (
                <a key={idx} href={art.link || "#"} target="_blank" rel="noopener noreferrer" className="block p-2.5 rounded border border-slate-100 hover:border-amber-300 hover:bg-amber-50/30">
                  <div className="flex justify-between gap-2 text-[10px] text-slate-500 mb-1">
                    <span className="font-semibold text-slate-700 shrink-0">{art.source}</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold truncate">{art.signal_label}</span>
                  </div>
                  <p className="text-xs font-bold text-slate-900">{art.title}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{art.why_it_matters}</p>
                </a>
              ))}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
