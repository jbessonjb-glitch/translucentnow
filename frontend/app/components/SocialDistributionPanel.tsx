"use client";
import { useState } from "react";
import { Share2, Copy, Check, ExternalLink, Globe, Video, ArrowLeftRight } from "lucide-react";

const SEO_ROUTES = [
  { slug: "denver-vs-new-york", label: "Denver, CO vs. New York, NY", tag: "Popular Matchup", cityA: "Denver", cityB: "New York" },
  { slug: "denver-vs-national", label: "Denver, CO vs. US National", tag: "Metro vs. US", cityA: "Denver", cityB: "US National" },
  { slug: "akron-vs-buffalo", label: "Akron, OH vs. Buffalo, NY", tag: "Great Lakes Peer", cityA: "Akron", cityB: "Buffalo" },
  { slug: "new-york-vs-new-jersey", label: "New York vs. New Jersey", tag: "Tri-State Peer", cityA: "New York", cityB: "New Jersey" },
  { slug: "miami-vs-atlanta", label: "Miami, FL vs. Atlanta, GA", tag: "Sunbelt Peer", cityA: "Miami", cityB: "Atlanta" },
  { slug: "san-francisco-vs-national", label: "San Francisco, CA vs. US National", tag: "Metro vs. US", cityA: "San Francisco", cityB: "US National" },
  { slug: "chicago-vs-national", label: "Chicago, IL vs. US National", tag: "Metro vs. US", cityA: "Chicago", cityB: "US National" },
  { slug: "dallas-vs-national", label: "Dallas-Fort Worth, TX vs. US National", tag: "Metro vs. US", cityA: "Dallas", cityB: "US National" },
];

const CITY_SUGGESTIONS = [
  "US National", "Akron", "Atlanta", "Austin", "Boston", "Buffalo", "Charlotte", "Chicago",
  "Cincinnati", "Cleveland", "Columbus", "Dallas", "Denver", "Detroit", "Houston",
  "Indianapolis", "Kansas City", "Las Vegas", "Miami", "Milwaukee", "Minneapolis",
  "Nashville", "New Jersey", "New York", "Orlando", "Philadelphia", "Phoenix",
  "Pittsburgh", "Portland", "Raleigh", "Salt Lake City", "San Antonio", "San Diego",
  "San Francisco", "Seattle", "St Louis", "Tampa", "Washington",
];

function toSlugPart(city: string): string {
  const clean = city.trim().toLowerCase();
  if (!clean || clean === "us national" || clean === "national") return "national";
  return clean.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "denver";
}

export function SocialDistributionPanel({ macro, voiceover, asOfDate }: { macro?: any; voiceover?: any; asOfDate?: string }) {
  const [cityA, setCityA] = useState("Denver");
  const [cityB, setCityB] = useState("New York");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  
  const selectedSlug = `${toSlugPart(cityA)}-vs-${toSlugPart(cityB)}`;
  const labelA = cityA.trim() || "Denver";
  const labelB = cityB.trim() || "US National";
  const shareUrl = `https://translucentnow.com/metro/${selectedSlug}`;
  
  const sofr = macro?.SOFR ?? "4.35";
  const mtg = macro?.MORTGAGE30US ?? "6.65";
  const sp = macro?.SP500 ? Number(macro.SP500).toLocaleString() : "5,950";
  
  const xPost = `📊 ${labelA} vs. ${labelB} — Housing, Jobs & Income Reality Check (${asOfDate || "2026"}):\n• S&P 500: ${sp} | SOFR: ${sofr}% | 30Y Mortgage: ${mtg}%\n\nCompare ${labelA} against ${labelB} using raw FRED, BLS & BEA data (zero media spin):\n${shareUrl} #Housing #Economy #Macro #TranslucentNow`;
  const fbPost = `How does ${labelA} compare to ${labelB} on home prices, unemployment, and per-capita income?\n\nToday's verified Federal Reserve (FRED) backdrop (${asOfDate || "2026"}):\n• 30-Year Fixed Mortgage Rate: ${mtg}%\n• Overnight SOFR Rate: ${sofr}%\n• S&P 500 Spot: ${sp}\n\nExplore the full side-by-side ${labelA} vs. ${labelB} data breakdown on TranslucentNow: ${shareUrl}`;
  const ytScript = `TITLE: ${labelA} vs. ${labelB}: Housing & Income Reality Check (30Y Mortgage at ${mtg}%)\n\n[0:00 HOOK] Most headlines blur local housing and wage trends—here is what raw FRED data actually shows for ${labelA} vs. ${labelB}.\n[0:15 CATALYST] ${voiceover?.upstream_catalyst || `SOFR sits at ${sofr}% while 30-year fixed mortgages average ${mtg}%.`}\n[0:30 COMPARISON] We benchmark ${labelA} directly against ${labelB} across Home Price Index growth, unemployment, and per-capita income.\n[0:45 TAKEAWAY] Inspect the live ${labelA} vs. ${labelB} interactive chart at ${shareUrl}\n\nTAGS: #Finance #RealEstate #FRED #Economy #HousingMarket #TranslucentNow`;

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-lg font-bold text-slate-900">Social & SEO Distribution Studio</h2>
        <p className="text-xs text-slate-600">Pick a pre-loaded matchup or compare any two US cities (e.g., Akron vs. Buffalo)</p>
      </div>
      <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">View XML Sitemap</a>

      {/* Custom Any-City Pair Selector */}
      <div className="rounded-2xl bg-slate-900 p-5 text-white space-y-4">
        <div className="space-y-1">
          <h3 className="text-sm font-bold">Custom City vs. City Comparison Builder</h3>
          <p className="text-[11px] text-slate-400">/metro/{selectedSlug}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto] gap-3 items-end">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Primary City</label>
            <input
              list="tn-city-list"
              value={cityA}
              onChange={(e) => setCityA(e.target.value)}
              placeholder="e.g. Akron, Denver, Austin..."
              className="w-full h-9 px-3 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <button
            type="button"
            onClick={() => { const tmp = cityA; setCityA(cityB); setCityB(tmp); }}
            title="Swap cities"
            className="mt-4 sm:mt-5 h-9 w-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center self-center"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Comparison / Peer City</label>
            <input
              list="tn-city-list"
              value={cityB}
              onChange={(e) => setCityB(e.target.value)}
              placeholder="e.g. Buffalo, New York, US National..."
              className="w-full h-9 px-3 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>

          <a
            href={`/metro/${selectedSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 sm:mt-5 h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0"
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

      {/* Pre-Loaded Popular Presets */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">Pre-Loaded Metro Matchups (1-Click Load)</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SEO_ROUTES.map((r) => (
            <div
              key={r.slug}
              onClick={() => { setCityA(r.cityA); setCityB(r.cityB); }}
              className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${selectedSlug === r.slug ? "bg-blue-50/80 border-blue-400" : "bg-slate-50 border-slate-200 hover:bg-slate-100"}`}
            >
              <div>
                <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">{r.tag}</span>
                <div className="text-xs font-semibold text-slate-900">{r.label}</div>
              </div>
              <a href={`/metro/${r.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:text-blue-700 shrink-0">
                Open ↗
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Social Copy Blocks */}
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <span className="text-base">𝕏</span> (Twitter) Data Thread 280-Char Ready
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => copyText("x", xPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5">
              {copiedKey === "x" ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy Post</>}
            </button>
            <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(xPost)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1">
              <ExternalLink className="h-3.5 w-3.5" /> Post to X 
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Globe className="h-4 w-4 text-blue-600" /> Facebook & LinkedIn Brief OG Card Enabled
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <button type="button" onClick={() => copyText("fb", fbPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5">
              {copiedKey === "fb" ? <><Check className="h-3.5 w-3.5" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy Post</>}
            </button>
            <a href={`https://facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1">
              <ExternalLink className="h-3.5 w-3.5" /> Facebook 
            </a>
            <a href={`https://linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-1">
              <ExternalLink className="h-3.5 w-3.5" /> LinkedIn 
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Video className="h-4 w-4 text-red-600" /> YouTube Shorts / Brief Script 60-Sec Teleprompter
          </div>
          <button type="button" onClick={() => copyText("yt", ytScript)} className="w-full px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
            {copiedKey === "yt" ? <><Check className="h-3.5 w-3.5" /> Copied Script</> : <><Copy className="h-3.5 w-3.5" /> Copy Video Script</>}
          </button>
        </div>
      </div>
    </div>
  );
}
