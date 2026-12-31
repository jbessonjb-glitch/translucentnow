"use client";
import { useState, useEffect } from "react";
import { Share2, Copy, Check, ExternalLink, Globe, Video, ArrowLeftRight, RotateCcw } from "lucide-react";

const SEO_ROUTES = [
  { slug: "denver-vs-new-york", label: "Denver, CO vs. New York, NY", tag: "Popular Matchup", cityA: "Denver", cityB: "New York" },
  { slug: "denver-vs-national", label: "Denver, CO vs. US National", tag: "Metro vs. US", cityA: "Denver", cityB: "US National" },
  { slug: "akron-vs-buffalo", label: "Akron, OH vs. Buffalo, NY", tag: "Great Lakes Peer", cityA: "Akron", cityB: "Buffalo" },
  { slug: "memphis-vs-virginia-beach", label: "Memphis, TN vs. Virginia Beach, VA", tag: "2026 Housing Divergence", cityA: "Memphis", cityB: "Virginia Beach" },
  { slug: "hartford-vs-providence", label: "Hartford, CT vs. Providence, RI", tag: "New England Resilience", cityA: "Hartford", cityB: "Providence" },
  { slug: "concord-nh-vs-new-york", label: "Concord, NH vs. New York, NY", tag: "Northeast Peer", cityA: "Concord, NH", cityB: "New York" },
  { slug: "cincinnati-vs-new-york", label: "Cincinnati, OH vs. New York, NY", tag: "Midwest vs. East", cityA: "Cincinnati", cityB: "New York" },
  { slug: "new-york-vs-new-jersey", label: "New York vs. New Jersey", tag: "Tri-State Peer", cityA: "New York", cityB: "New Jersey" },
  { slug: "miami-vs-atlanta", label: "Miami, FL vs. Atlanta, GA", tag: "Sunbelt Peer", cityA: "Miami", cityB: "Atlanta" },
  { slug: "san-francisco-vs-national", label: "San Francisco, CA vs. US National", tag: "Metro vs. US", cityA: "San Francisco", cityB: "US National" },
];

const CITY_SUGGESTIONS = [
  "US National", "Akron", "Atlanta", "Austin", "Boston", "Buffalo", "Charlotte", "Chicago",
  "Cincinnati", "Cleveland", "Columbus", "Concord, NH", "Dallas", "Denver", "Detroit", "Houston",
  "Hartford", "Indianapolis", "Kansas City", "Memphis", "Las Vegas", "Miami", "Milwaukee", "Minneapolis",
  "Nashville", "New Jersey", "New York", "Orlando", "Philadelphia", "Phoenix",
  "Pittsburgh", "Portland", "Providence", "Raleigh", "Salt Lake City", "San Antonio", "San Diego",
  "San Francisco", "Seattle", "St Louis", "Tampa", "Virginia Beach", "Washington",
];

function toSlugPart(city: string): string {
  const clean = city.trim().toLowerCase().replace(/,/g, "");
  if (!clean || clean === "us national" || clean === "national") return "national";
  return clean.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "denver";
}

export function SocialDistributionPanel({ macro, voiceover, asOfDate }: { macro?: any; voiceover?: any; asOfDate?: string }) {
  const [cityA, setCityA] = useState<string>("Cincinnati");
  const [cityB, setCityB] = useState<string>("New York");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedSlug = `${toSlugPart(cityA)}-vs-${toSlugPart(cityB)}`;
  const labelA = cityA.trim() || "Denver";
  const labelB = cityB.trim() || "US National";
  const shareUrl = `https://translucentnow.com/metro/${selectedSlug}`;

  const sofr = macro?.SOFR ?? "4.35";
  const mtg = macro?.MORTGAGE30US ?? "6.65";
  const sp = macro?.SP500 ? Number(macro.SP500).toLocaleString() : "5,950";

  const buildTemplates = (a: string, b: string, url: string) => ({
    x: `📊 ${a} vs. ${b} — Housing, Jobs & Income Reality Check (${asOfDate || "2026"}):\n• S&P 500: ${sp} | SOFR: ${sofr}% | 30Y Mortgage: ${mtg}%\n\nCompare ${a} against ${b} using raw FRED, BLS & BEA data (zero media spin):\n${url} #Housing #Economy #Macro #TranslucentNow`,
    fb: `How does ${a} compare to ${b} on home prices, unemployment, and per-capita income?\n\nToday's verified Federal Reserve (FRED) backdrop (${asOfDate || "2026"}):\n• 30-Year Fixed Mortgage Rate: ${mtg}%\n• Overnight SOFR Rate: ${sofr}%\n• S&P 500 Spot: ${sp}\n\nExplore the full side-by-side ${a} vs. ${b} data breakdown on TranslucentNow: ${url}`,
    yt: `TITLE: ${a} vs. ${b}: Housing & Income Reality Check (30Y Mortgage at ${mtg}%)\n\n[0:00 HOOK] Most headlines blur local housing and wage trends—here is what raw FRED data actually shows for ${a} vs. ${b}.\n[0:15 CATALYST] ${voiceover?.upstream_catalyst || `SOFR sits at ${sofr}% while 30-year fixed mortgages average ${mtg}%.`}\n[0:30 COMPARISON] We benchmark ${a} directly against ${b} across Home Price Index growth, unemployment, and per-capita income.\n[0:45 TAKEAWAY] Inspect the live ${a} vs. ${b} interactive chart at ${url}\n\nTAGS: #Finance #RealEstate #FRED #Economy #HousingMarket #TranslucentNow`,
  });

  const [xPost, setXPost] = useState<string>(() => buildTemplates(labelA, labelB, shareUrl).x);
  const [fbPost, setFbPost] = useState<string>(() => buildTemplates(labelA, labelB, shareUrl).fb);
  const [ytScript, setYtScript] = useState<string>(() => buildTemplates(labelA, labelB, shareUrl).yt);

  useEffect(() => {
    const t = buildTemplates(labelA, labelB, shareUrl);
    setXPost(t.x);
    setFbPost(t.fb);
    setYtScript(t.yt);
  }, [labelA, labelB, shareUrl, sofr, mtg, sp, asOfDate]);

  const resetScripts = () => {
    const t = buildTemplates(labelA, labelB, shareUrl);
    setXPost(t.x);
    setFbPost(t.fb);
    setYtScript(t.yt);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Share2 className="w-5 h-5 text-blue-600" /> Social &amp; SEO Distribution Studio</h2>
          <p className="text-xs text-slate-500">Select or type any two US cities, edit your SEO scripts directly below, and publish</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={resetScripts}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 inline-flex items-center gap-1 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Templates
          </button>
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline transition">
            View XML Sitemap ↗
          </a>
        </div>
      </div>

      <div className="bg-slate-950 text-white rounded-2xl p-4 sm:p-5 border border-slate-800 space-y-3 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-400">Custom City vs. City Comparison Builder</span>
          <a
            href={`/metro/${selectedSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-mono text-sky-300 hover:text-white hover:underline transition"
          >
            /metro/{selectedSlug} ↗
          </a>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto] items-center gap-2.5">
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Primary City</label>
            <input
              list="tn-city-list"
              value={cityA}
              onChange={(e) => setCityA(e.target.value)}
              placeholder="e.g. Akron, Denver, Cincinnati..."
              className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 transition"
            />
          </div>
          <button
            type="button"
            onClick={() => { const tmp = cityA; setCityA(cityB); setCityB(tmp); }}
            title="Swap cities"
            className="mt-4 sm:mt-5 h-9 w-9 rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-200 inline-flex items-center justify-center self-center transition cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">Comparison / Peer City</label>
            <input
              list="tn-city-list"
              value={cityB}
              onChange={(e) => setCityB(e.target.value)}
              placeholder="e.g. Buffalo, New York, US National..."
              className="w-full h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 transition"
            />
          </div>
          <a
            href={`/metro/${selectedSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 sm:mt-5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 hover:shadow-md text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition cursor-pointer"
          >
            Open Live Page ↗
          </a>
        </div>
        <datalist id="tn-city-list">
          {CITY_SUGGESTIONS.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-800">Pre-Loaded Metro Matchups (Click to Load &amp; Edit Scripts)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {SEO_ROUTES.map((r) => (
            <div
              key={r.slug}
              onClick={() => { setCityA(r.cityA); setCityB(r.cityB); }}
              className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                selectedSlug === r.slug
                  ? "bg-blue-50 border-blue-500 shadow-xs"
                  : "bg-slate-50 border-slate-200 hover:bg-blue-50/50 hover:border-blue-400 hover:shadow-xs"
              }`}
            >
              <div>
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">{r.tag}</span>
                <div className="text-xs font-semibold text-slate-900">{r.label}</div>
              </div>
              <a
                href={`/metro/${r.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-2.5 py-1 rounded bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition shrink-0"
              >
                Open ↗
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <span className="text-base">𝕏</span> (Twitter) Data Thread
            </div>
            <span className="text-[10px] text-slate-500">Editable • {xPost.length} chars</span>
          </div>
          <textarea
            value={xPost}
            onChange={(e) => setXPost(e.target.value)}
            aria-label="X Twitter Data Thread"
            className="w-full h-36 p-2.5 text-xs border border-slate-200 hover:border-blue-300 focus:border-blue-500 focus:bg-white focus:outline-none rounded-lg bg-slate-50 font-mono transition"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => copyText("x", xPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 transition cursor-pointer">
              {copiedKey === "x" ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy Post</>}
            </button>
            <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(xPost)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer">
              <ExternalLink className="w-3.5 h-3.5" /> Post to X 
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Globe className="w-4 h-4 text-blue-600" /> Facebook &amp; LinkedIn Brief
            </div>
            <span className="text-[10px] text-slate-500">Editable • OG Card</span>
          </div>
          <textarea
            value={fbPost}
            onChange={(e) => setFbPost(e.target.value)}
            aria-label="Facebook and LinkedIn Brief"
            className="w-full h-36 p-2.5 text-xs border border-slate-200 hover:border-blue-300 focus:border-blue-500 focus:bg-white focus:outline-none rounded-lg bg-slate-50 font-mono transition"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => copyText("fb", fbPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 transition cursor-pointer">
              {copiedKey === "fb" ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy Post</>}
            </button>
            <a href={`https://facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer">
              <ExternalLink className="w-3.5 h-3.5" /> Facebook 
            </a>
            <a href={`https://linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer">
              <ExternalLink className="w-3.5 h-3.5" /> LinkedIn 
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Video className="w-4 h-4 text-red-600" /> YouTube Shorts / SEO Video Script
            </div>
            <span className="text-[10px] text-slate-500">Editable • 60-Sec Teleprompter</span>
          </div>
          <textarea
            value={ytScript}
            onChange={(e) => setYtScript(e.target.value)}
            aria-label="YouTube Shorts SEO Video Script"
            className="w-full h-44 p-2.5 text-xs border border-slate-200 hover:border-blue-300 focus:border-blue-500 focus:bg-white focus:outline-none rounded-lg bg-slate-50 font-mono transition"
          />
          <button type="button" onClick={() => copyText("yt", ytScript)} className="w-full px-3 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer">
            {copiedKey === "yt" ? <><Check className="w-3.5 h-3.5" /> Copied Script</> : <><Copy className="w-3.5 h-3.5" /> Copy Video Script</>}
          </button>
        </div>
      </div>
    </div>
  );
}
