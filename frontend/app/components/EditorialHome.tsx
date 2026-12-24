"use client";
import { useState, useEffect } from "react";
import { HousePromoCard } from "./HousePromoCard";
import { TrendingUp, Zap, Globe, PlayCircle, ArrowUpRight, ShieldCheck, Megaphone, Captions } from "lucide-react";

interface EditorialHomeProps {
  news: any[];
  isLoadingNews: boolean;
  onNavigateTab: (tab: string, category?: string) => void;
  onAnalyzeHeadline: (headline: string) => void;
}

export function EditorialHome({ news, isLoadingNews, onNavigateTab, onAnalyzeHeadline }: EditorialHomeProps) {
  const [macroSnap, setMacroSnap] = useState<any>(null);
  const [asOfDate, setAsOfDate] = useState<string>("");
  const [voiceover, setVoiceover] = useState<any>(null);
  const [briefStep, setBriefStep] = useState<number>(0);
  const [isPlayingBrief, setIsPlayingBrief] = useState<boolean>(false);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);
  const [sportsTrending, setSportsTrending] = useState<any[]>([]);
  const [heroIdx, setHeroIdx] = useState<number>(0);
  const [heroPaused, setHeroPaused] = useState<boolean>(false);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    fetch(`${API}/api/finance/concept-trees?rate_shock_bps=25&retailer_passthrough=0.60`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setMacroSnap(d.baselines);
          setAsOfDate(d.as_of_date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
          setVoiceover(d.voiceover_outline);
        }
      })
      .catch(() => {});

    fetch(`${API}/api/sports/trending`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setSportsTrending((d.items || []).slice(0, 4)))
      .catch(() => {});
  }, []);

  // Build 1 top story per category for the Hero Carousel
  const heroCategories = ["Economy", "Tech", "World", "Housing", "Sports"];
  const pickedLeads: any[] = [];
  const usedInHero = new Set<string>();
  for (const cat of heroCategories) {
    const found = news.find((a) => (a.category || "").toLowerCase() === cat.toLowerCase() && !usedInHero.has(a.title));
    if (found) {
      pickedLeads.push(found);
      usedInHero.add(found.title);
    }
  }
  const activeLeads = pickedLeads.length > 0 ? pickedLeads : news.slice(0, 5);
  const safeIdx = activeLeads.length > 0 ? heroIdx % activeLeads.length : 0;
  const leadStory = activeLeads[safeIdx];

  // Secondary 2x3 grid picks 1 distinct outlet per slot so Guardian, Yahoo, Al Jazeera & MSNBC appear up front
  const nonHeroHardNews = news.filter(
    (a) => !["sports", "arts, indie & live", "entertainment & books"].includes((a.category || "").toLowerCase()) && !usedInHero.has(a.title)
  );
  const priorityOutlets = ["guardian", "yahoo", "al jazeera", "msnbc", "npr", "bbc", "cnbc", "techcrunch", "verge"];
  const pickedSecondary: any[] = [];
  const usedOutlets = new Set<string>();
  const usedTitles = new Set<string>(usedInHero);

  for (const key of priorityOutlets) {
    if (pickedSecondary.length >= 6) break;
    const match = nonHeroHardNews.find(
      (a) => (a.source || "").toLowerCase().includes(key) && !usedOutlets.has((a.source || "").toLowerCase()) && !usedTitles.has(a.title)
    );
    if (match) {
      pickedSecondary.push(match);
      usedOutlets.add((match.source || "").toLowerCase());
      usedTitles.add(match.title);
    }
  }
  for (const a of nonHeroHardNews) {
    if (pickedSecondary.length >= 6) break;
    if (!usedTitles.has(a.title)) {
      pickedSecondary.push(a);
      usedTitles.add(a.title);
    }
  }
  const secondaryStories = pickedSecondary;

  // Track every story shown above the fold so bottom swimlanes never repeat headlines
  const shownAboveFold = new Set<string>([
    ...Array.from(usedInHero),
    ...secondaryStories.map((a: any) => a.title),
  ]);

  useEffect(() => {
    if (heroPaused || activeLeads.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % activeLeads.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [heroPaused, activeLeads.length]);

  const briefSlides = voiceover
    ? [
        { tag: "1. The Hook", text: voiceover.hook },
        { tag: "2. Upstream Catalyst", text: voiceover.upstream_catalyst },
        { tag: "3. Transmission", text: voiceover.transmission_mechanism },
        { tag: "4. Downstream Trade", text: voiceover.downstream_trade_risk },
      ]
    : [
        { tag: "1. Market Pulse", text: "Rates, credit spreads, and inflation data are actively repricing across equities and commercial real estate." },
      ];

  useEffect(() => {
    if (!isPlayingBrief) return;
    const timer = setInterval(() => {
      setBriefStep((prev) => {
        if (prev + 1 >= briefSlides.length) {
          setIsPlayingBrief(false);
          return 0;
        }
        return prev + 1;
      });
    }, 6500);
    return () => clearInterval(timer);
  }, [isPlayingBrief, briefSlides.length]);

  const toggleBriefPlay = () => {
    if (isPlayingBrief) {
      setIsPlayingBrief(false);
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      return;
    }
    setBriefStep(0);
    setIsPlayingBrief(true);
    if (typeof window !== "undefined" && "speechSynthesis" in window && voiceover) {
      window.speechSynthesis.cancel();
      const fullScript = `${voiceover.hook} ${voiceover.upstream_catalyst} ${voiceover.transmission_mechanism} ${voiceover.downstream_trade_risk}`;
      const utter = new SpeechSynthesisUtterance(fullScript);
      utter.rate = 1.02;
      utter.onend = () => setIsPlayingBrief(false);
      window.speechSynthesis.speak(utter);
    }
  };

  const swimlanes = [
    { title: "Markets & Economy", cat: "Economy", filter: (a: any) => ["Economy", "Housing"].includes(a.category) && !shownAboveFold.has(a.title) },
    { title: "Tech & AI", cat: "Tech", filter: (a: any) => a.category === "Tech" && !shownAboveFold.has(a.title) },
    { title: "World & Geopolitics", cat: "World", filter: (a: any) => a.category === "World" && !shownAboveFold.has(a.title) },
    { title: "Housing & Real Estate", cat: "Housing", filter: (a: any) => !shownAboveFold.has(a.title) && /\b(housing|home|homes|mortgage|real estate|property|rent|rental|reit|condo|apartment|commercial real estate|cre|builder|foreclosure|zillow|redfin|buyer|seller|landlord|rate|fed)\b/i.test(`${a.title} ${a.summary || ""}`) && (a.category === "Housing" || /\b(mortgage|home price|housing|real estate|reit|condo|rent)\b/i.test(a.title)) },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-4">
          {isLoadingNews && !leadStory ? (
            <div className="h-64 rounded-2xl border border-slate-200 bg-white p-6 animate-pulse flex items-center justify-center text-sm text-slate-400">
              Curating top verified stories...
            </div>
          ) : leadStory ? (
            <article
              onMouseEnter={() => setHeroPaused(true)}
              onMouseLeave={() => setHeroPaused(false)}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm hover:border-blue-300 transition"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeLeads.map((item: any, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${idx === safeIdx ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                    >
                      {item.category === "Arts, Indie & Live" ? "Arts & Indie" : item.category}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-mono text-slate-400 mr-1">{safeIdx + 1} of {activeLeads.length}</span>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((safeIdx - 1 + activeLeads.length) % activeLeads.length)}
                    className="px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold"
                    aria-label="Previous top story"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIdx((safeIdx + 1) % activeLeads.length)}
                    className="px-2 py-0.5 rounded border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold"
                    aria-label="Next top story"
                  >
                    →
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-slate-900 text-white">
                    Top Story • {leadStory.category}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{leadStory.source}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onAnalyzeHeadline(leadStory.title)}
                  className="text-xs font-semibold text-purple-700 hover:text-purple-900 flex items-center gap-1"
                >
                  <Zap className="h-3.5 w-3.5" /> Audit Framing
                </button>
              </div>

              <a href={leadStory.link || "#"} target="_blank" rel="noopener noreferrer" className="group block">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 group-hover:text-blue-700 transition leading-snug">
                  {leadStory.title}
                </h2>
                {leadStory.summary && (
                  <p className="text-sm text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                    {String(leadStory.summary).split("<").join(" <").replace(/\s+/g, " ").trim()}
                  </p>
                )}
              </a>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Verb Tone: <strong className="text-slate-800">{leadStory.verb_heat || "MEASURED"}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("news", "All")}
                  className="font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  Open Full Live Feed ({news.length} stories) <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ) : null}

          {secondaryStories.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {secondaryStories.map((art: any, idx: number) => (
                <article key={idx} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:bg-slate-50/70 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">{art.category}</span>
                      <span className="text-[11px] text-slate-400 truncate">{art.source}</span>
                    </div>
                    <a href={art.link || "#"} target="_blank" rel="noopener noreferrer">
                      <h3 className="text-sm font-bold text-slate-900 hover:text-blue-700 line-clamp-2 leading-snug">
                        {art.title}
                      </h3>
                    </a>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-slate-500">Signal: <strong>{art.verb_heat || "MEASURED"}</strong></span>
                    <button
                      type="button"
                      onClick={() => onAnalyzeHeadline(art.title)}
                      className="text-purple-700 font-semibold hover:underline"
                    >
                      Bias Check →
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <TrendingUp className="h-4 w-4 text-blue-600" /> Market &amp; Rate Pulse <span className="text-[10px] font-semibold normal-case text-slate-400">• {asOfDate}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("macro")}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                Metric Explorer →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">S&amp;P 500 Spot</span>
                <span className="text-sm font-extrabold text-slate-900">{macroSnap?.SP500 ? Number(macroSnap.SP500).toLocaleString() : "5,950"}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">SOFR Rate</span>
                <span className="text-sm font-extrabold text-blue-700">{macroSnap?.SOFR ?? "4.35"}%</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">30Y Mortgage</span>
                <span className="text-sm font-extrabold text-slate-900">{macroSnap?.MORTGAGE30US ?? "6.65"}%</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Core Goods CPI</span>
                <span className="text-sm font-extrabold text-amber-700">{macroSnap?.CORE_GOODS_CPI ?? "0.4"}%</span>
              </div>
            </div>
          </div>

          <div
            id="tn-video-sponsor-slot"
            data-ad-slot="right-rail-video-300x250"
            className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-4 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-sky-400">
              <span className="flex items-center gap-1.5"><PlayCircle className="h-3.5 w-3.5" /> 60-Sec Market Brief • {asOfDate}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCaptions((v) => !v)}
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-bold transition ${showCaptions ? "bg-slate-700 border-sky-400 text-sky-300" : "bg-slate-800 border-slate-600 text-slate-400"}`}
                  title="Toggle Live Captions"
                >
                  CC
                </button>
                <button
                  type="button"
                  onClick={toggleBriefPlay}
                  className="px-2 py-0.5 rounded bg-sky-500 text-slate-950 font-extrabold hover:bg-sky-400 transition"
                >
                  {isPlayingBrief ? "Stop" : "Play Brief"}
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-800/95 border border-slate-700 p-3.5 min-h-[132px] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    {briefSlides[briefStep]?.tag}
                  </span>
                  <div className="flex gap-1">
                    {briefSlides.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setBriefStep(i)}
                        className={`h-1.5 rounded-full transition-all ${i === briefStep ? "w-5 bg-sky-400" : "w-1.5 bg-slate-600"}`}
                        aria-label={`Slide ${i + 1}`}
                      />
                    ))}
                  </div>
                </div>
                {showCaptions ? (
                  <p className="text-xs text-slate-100 leading-relaxed">{briefSlides[briefStep]?.text}</p>
                ) : (
                  <p className="text-xs text-slate-400 italic py-3">Audio mode active — click CC to show live captions</p>
                )}
              </div>
              <div className="mt-2.5 pt-2 border-t border-slate-700/80 flex items-center justify-between text-[10px] text-slate-400">
                <span>Live FRED + Market Synthesis</span>
                <span>Slide {briefStep + 1} / {briefSlides.length}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab("macro")}
              className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition"
            >
              Open Full Transmission Model &rarr;
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-emerald-600" /> Sports Intelligence
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab("sports")}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                Team Projections &rarr;
              </button>
            </div>
            {sportsTrending.length > 0 ? (
              <div className="space-y-2">
                {sportsTrending.map((st: any, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onNavigateTab("sports")}
                    className="w-full text-left p-2 rounded-lg hover:bg-slate-50 border border-slate-100 block"
                  >
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">{st.league || "Sports"}</span>
                    <span className="text-xs font-semibold text-slate-800 line-clamp-1">{st.title}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Explore win probabilities, team trajectories &amp; injury reports across 10 leagues.</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
        {swimlanes.map((lane) => {
          const items = news.filter(lane.filter).slice(0, 3);
          return (
            <section key={lane.title} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-sm font-extrabold text-slate-900">{lane.title}</h3>
                <button
                  type="button"
                  onClick={() => onNavigateTab("news", lane.cat)}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  More in {lane.title} &rarr;
                </button>
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">Loading {lane.title} headlines...</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {items.map((art: any, idx: number) => (
                    <div key={idx} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                      <a href={art.link || "#"} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-slate-800 hover:text-blue-700 line-clamp-2 leading-snug">
                        {art.title}
                      </a>
                      <span className="text-[10px] font-medium text-slate-400 shrink-0">{art.source}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      <HousePromoCard onNavigateTab={(tab) => onNavigateTab(tab)} />
    </div>
  );
}
