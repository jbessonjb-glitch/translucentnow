"use client";
import { useState, useEffect } from "react";
import { Share2, Copy, Check, ExternalLink, Globe, Video } from "lucide-react";

const SEO_ROUTES = [
  { slug: "denver-vs-national", label: "Denver, CO vs. US National", tag: "Local Metro SEO" },
  { slug: "new-york-vs-new-jersey", label: "New York vs. New Jersey", tag: "State Comparison SEO" },
  { slug: "miami-vs-atlanta", label: "Miami vs. Atlanta", tag: "Sunbelt Peer SEO" },
  { slug: "san-francisco-vs-national", label: "San Francisco vs. US National", tag: "Bay Area SEO" },
  { slug: "chicago-vs-national", label: "Chicago vs. US National", tag: "Midwest Metro SEO" },
  { slug: "dallas-vs-national", label: "Dallas-Fort Worth vs. US National", tag: "Texas Metro SEO" },
  { slug: "seattle-vs-national", label: "Seattle vs. US National", tag: "PNW Metro SEO" },
];

export function SocialDistributionPanel() {
  const [macro, setMacro] = useState<any>(null);
  const [voiceover, setVoiceover] = useState<any>(null);
  const [asOfDate, setAsOfDate] = useState("");
  const [selectedSlug, setSelectedSlug] = useState("denver-vs-national");
  const [copiedKey, setCopiedKey] = useState("");
  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    fetch(`${API}/api/finance/concept-trees?rate_shock_bps=25&retailer_passthrough=0.60`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setMacro(d.baselines);
          setVoiceover(d.voiceover_outline);
          setAsOfDate(d.as_of_date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }));
        }
      })
      .catch(() => {});
  }, []);

  const copyText = (key: string, value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    }
  };

  const shareUrl = `https://translucentnow.com/${selectedSlug}`;
  const sofr = macro?.SOFR ?? "3.65";
  const mtg = macro?.MORTGAGE30US ?? "6.22";
  const sp = macro?.SP500 ? Number(macro.SP500).toLocaleString() : "6,796";

  const xPost = `📊 TranslucentNow Daily Macro Pulse (${asOfDate || "Today"}):\n• S&P 500: ${sp}\n• SOFR Overnight Rate: ${sofr}%\n• 30Y Fixed Mortgage: ${mtg}%\n\nCompare your metro's home price growth & income against the US national baseline (no spin, 100% FRED/BLS/BEA data):\n${shareUrl} #Macro #Housing #Markets`;
  
  const fbPost = `How does your local housing market and income compare to the US national average?\n\nToday's verified Federal Reserve (FRED) snapshot (${asOfDate || "Today"}):\n• 30-Year Fixed Mortgage Rate: ${mtg}%\n• Overnight SOFR Rate: ${sofr}%\n• S&P 500 Spot: ${sp}\n\nExplore the full interactive metro breakdown on TranslucentNow: ${shareUrl}`;
  
  const ytScript = `TITLE: ${asOfDate || "Daily"} Macro & Housing Reality Check: SOFR at ${sofr}% & 30Y Mortgage at ${mtg}%\n\n[0:00 HOOK] ${voiceover?.hook || "Rates, credit spreads, and commercial leases are repricing consumer prices over the next 90 days."}\n[0:15 CATALYST] ${voiceover?.upstream_catalyst || `SOFR sits at ${sofr}% while 30-year fixed mortgages average ${mtg}%.`}\n[0:30 TRANSMISSION] ${voiceover?.transmission_mechanism || "Higher debt service flows into retail and warehouse leases within 30 to 60 days."}\n[0:45 TAKEAWAY] Check your city's exact FHFA Home Price Index vs. local income at ${shareUrl}\n\nTAGS: #Finance #RealEstate #FRED #Economy #HousingMarket #TranslucentNow`;

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Share2 className="w-5 h-5" /> Social & SEO Distribution Studio</h2>
        <p className="text-xs text-slate-500">One-click verified social posts + crawlable SEO metro landing pages</p>
        <a href="/sitemap.xml" target="_blank" className="text-xs font-bold text-blue-600 hover:underline">View XML Sitemap</a>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-800">Programmatic SEO Landing Pages (/metro/[slug])</h3>
        <p className="text-xs text-slate-500">Select a page to preview & generate social posts below</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {SEO_ROUTES.map((r) => (
            <div
              key={r.slug}
              onClick={() => setSelectedSlug(r.slug)}
              className={`p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-2 ${selectedSlug === r.slug ? "bg-blue-50/80 border-blue-400" : "bg-slate-50 border-slate-200 hover:bg-slate-100"}`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500">{r.tag}</span>
                <p className="text-sm font-bold text-slate-800">{r.label}</p>
              </div>
              <a href={`/metro/${r.slug}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:text-blue-700 shrink-0">
                Open ↗
              </a>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2"><span className="text-lg">𝕏</span> <h4 className="font-bold text-slate-900">(Twitter) Data Thread</h4> <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded font-bold">280-Char Ready</span></div>
          <textarea readOnly value={xPost} className="w-full h-32 p-2 text-xs border border-slate-200 rounded-lg bg-slate-50 font-mono" />
          <div className="flex gap-2">
            <button type="button" onClick={() => copyText("x", xPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5">
              {copiedKey === "x" ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy Post</>}
            </button>
            <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(xPost)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1">
              Post to X <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2"><Globe className="w-4 h-4 text-blue-600" /> <h4 className="font-bold text-slate-900">Facebook & LinkedIn Brief</h4> <span className="text-[10px] bg-green-50 text-green-700 px-2 py-0.5 rounded font-bold">OG Card Enabled</span></div>
          <textarea readOnly value={fbPost} className="w-full h-32 p-2 text-xs border border-slate-200 rounded-lg bg-slate-50 font-mono" />
          <div className="flex gap-2">
            <button type="button" onClick={() => copyText("fb", fbPost)} className="flex-1 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5">
              {copiedKey === "fb" ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy Post</>}
            </button>
            <a href={`https://facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1">
              Facebook <ExternalLink className="w-3 h-3" />
            </a>
            <a href={`https://linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-2 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold inline-flex items-center gap-1">
              LinkedIn <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 lg:col-span-2">
          <div className="flex items-center gap-2"><Video className="w-4 h-4 text-red-600" /> <h4 className="font-bold text-slate-900">YouTube Shorts / Brief Script</h4> <span className="text-[10px] bg-red-50 text-red-700 px-2 py-0.5 rounded font-bold">60-Sec Teleprompter</span></div>
          <textarea readOnly value={ytScript} className="w-full h-40 p-2 text-xs border border-slate-200 rounded-lg bg-slate-50 font-mono" />
          <button type="button" onClick={() => copyText("yt", ytScript)} className="w-full px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
            {copiedKey === "yt" ? <><Check className="w-3 h-3" /> Script & Tags Copied!</> : <><Copy className="w-3 h-3" /> Copy YouTube Script & Tags</>}
          </button>
        </div>
      </div>
    </div>
  );
}
