"use client";
import { useState, useEffect } from "react";
import { Sparkles, TrendingUp, BarChart3, Megaphone, ArrowRight, X, CheckCircle2, History } from "lucide-react";

export function HousePromoCard({
  onNavigateTab,
}: {
  onNavigateTab: (tab: string) => void;
}) {
  const [showMediaKit, setShowMediaKit] = useState(false);
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const promos = [
    {
      badge: "THIS TIME 18 YEARS AGO • 2008 CYCLE",
      title: "Median Buyer Age Was 37 in 2008 vs. 50+ Today",
      subtitle:
        "18 years ago in December 2008, ~6.1% mortgages and loose ARM/subprime lending squeezed younger, leveraged buyers. Today’s equity-rich buyers freeze volume without forced selling.",
      cta: "Compare 2008 vs. Today",
      action: "tab",
      targetTab: "macro",
      icon: History,
      accent: "from-slate-900 via-amber-950/90 to-slate-950",
    },
    {
      badge: "ADVERTISE ON TRANSLUCENTNOW",
      title: "Advertise on TranslucentNow — Grow your business faster",
      subtitle:
        "Put your brokerage, fintech tool, research newsletter, or CRE advisory in front of active traders, financial creators, and business operators.",
      cta: "View Media Kit & Specs",
      action: "modal",
      targetTab: "home",
      icon: Megaphone,
      accent: "from-slate-950 via-blue-950 to-slate-900",
    },
    {
      badge: "TRANSLUCENTNOW PRO ENGINE",
      title: "See How Fed Rate Shifts Ripple Into Store Prices in 90 Days",
      subtitle:
        "Test +25 to +75 bps SOFR shocks across Commercial Real Estate NNN leases, retailer margins, and Core Goods CPI.",
      cta: "Launch Causal Model",
      action: "tab",
      targetTab: "macro",
      icon: TrendingUp,
      accent: "from-slate-900 via-slate-800 to-blue-950",
    },
    {
      badge: "10,000-RUN MONTE CARLO",
      title: "16 Institutional Market & Macro Domains — Quantified Daily",
      subtitle:
        "From S&P 500 & Index Futures carry spreads to Credit & Lending and Housing—know and see the raw data behind every move.",
      cta: "Explore Hypothesis",
      action: "tab",
      targetTab: "hypothesis",
      icon: BarChart3,
      accent: "from-slate-900 via-indigo-950 to-slate-900",
    },
    {
      badge: "CREATOR & RESEARCH BRIEFINGS",
      title: "Generate Voiceover-Ready Macro Scripts & Audit Framing in Seconds",
      subtitle:
        "Built for financial YouTubers, Substack writers, and RIAs who need data-backed angles without four hours of spreadsheet prep.",
      cta: "Audit Headlines Now",
      action: "tab",
      targetTab: "analyzer",
      icon: Sparkles,
      accent: "from-slate-900 via-sky-950 to-slate-900",
    },
  ];

  useEffect(() => {
    if (paused || showMediaKit) return;
    const timer = setInterval(() => {
      setIdx((prev) => (prev + 1) % promos.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [paused, showMediaKit, promos.length]);

  const promo = promos[idx % promos.length];
  const Icon = promo.icon;

  return (
    <>
      <div
        id="tn-house-promo-slot"
        data-ad-slot="bottom-leaderboard-970x90"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className={`rounded-2xl bg-gradient-to-r ${promo.accent} text-white px-5 py-4 sm:px-6 md:h-[116px] shadow-md border border-slate-700/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition-all`}
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-sky-500/20 text-sky-300 border border-sky-400/30">
              <Icon className="h-3 w-3" /> {promo.badge}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Slide {idx + 1} of {promos.length} • Partner &amp; Data Spotlight
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug md:line-clamp-1">
            {promo.title}
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">{promo.subtitle}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0 w-full md:w-auto justify-between md:justify-end">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIdx((idx - 1 + promos.length) % promos.length)}
              aria-label="Previous slide"
              className="px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700"
            >
              &larr;
            </button>
            {promos.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Promo ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === idx ? "w-6 bg-sky-400" : "w-2 bg-slate-600 hover:bg-slate-500"
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() => setIdx((idx + 1) % promos.length)}
              aria-label="Next slide"
              className="px-2 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700"
            >
              &rarr;
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              promo.action === "modal" ? setShowMediaKit(true) : onNavigateTab(promo.targetTab)
            }
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow transition"
          >
            <span>{promo.cta}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <AdvertiseMediaKitModal isOpen={showMediaKit} onClose={() => setShowMediaKit(false)} />
    </>
  );
}

export function AdvertiseMediaKitModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;
  const setShowMediaKit = (val: boolean) => { if (!val) onClose(); };
  const showMediaKit = isOpen;
  return (
    <>
      {showMediaKit && (
        <div className="fixed inset-0 z-[115] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex justify-between items-center bg-slate-900 text-white sticky top-0">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 block">
                  Seven Pelican LLC • Sponsor Media Kit
                </span>
                <h2 className="text-lg sm:text-xl font-extrabold">
                  Advertise on TranslucentNow — Grow your business faster
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMediaKit(false)}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close Media Kit"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <h3 className="font-bold text-slate-900 mb-1">High-Intent Audience Reach</h3>
                  <ul className="space-y-1 text-xs text-slate-600">
                    <li>• <strong>Active Retail Traders:</strong> Futures (ES/NQ), options &amp; sector ETF investors</li>
                    <li>• <strong>Financial Creators:</strong> Substack writers, YouTubers &amp; market analysts</li>
                    <li>• <strong>RIAs &amp; Wealth Advisors:</strong> Client-facing macro planners</li>
                    <li>• <strong>CRE &amp; Retail Operators:</strong> Developers, CFOs &amp; commercial lenders</li>
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
                  <h3 className="font-bold text-slate-900 mb-1">Available Ad &amp; Sponsor Units</h3>
                  <ul className="space-y-1 text-xs text-slate-700">
                    <li>• <strong>Hero / Footer Leaderboard:</strong> 970×90 desktop / 320×50 mobile</li>
                    <li>• <strong>Right-Rail MPU / Video Brief:</strong> 300×250 or 16:9 vertical/landscape clip</li>
                    <li>• <strong>60-Sec Briefing Sponsorship:</strong> Presented-by mention + clickable CTA</li>
                    <li>• <strong>Category Exclusive Takeover:</strong> Hypothesis or Data Explore placement</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
                  Creative, Technical &amp; Compliance Requirements
                </h3>
                <div className="grid sm:grid-cols-2 gap-2.5 text-xs text-slate-600">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Display Formats:</strong> Static PNG/JPG/WebP or HTML5 (max 150 KB, zero auto-audio, polite load).</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Video Brief Units:</strong> MP4 (H.264), 16:9 or 9:16, 15–60 sec, burned-in captions or VTT required.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Tracking &amp; Links:</strong> HTTPS landing URLs with UTM parameters; standard IAB impression pixels supported.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Editorial Integrity:</strong> All sponsored units carry clear &ldquo;Sponsored&rdquo; labeling; no guaranteed-return or misleading financial claims.</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-sky-400">Ready to launch a campaign?</p>
                  <p className="text-xs text-slate-300">
                    Include your target dates, preferred ad unit, and HTTPS destination URL when reaching out to Seven Pelican LLC.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMediaKit(false)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-extrabold text-white shrink-0"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
