"use client";
import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowUpRight } from "lucide-react";
import { MarketingPageHeader } from "../components/MarketingPageHeader";

export default function AdvertisePage() {
  const [submitted, setSubmitted] = useState(false);
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [tier, setTier] = useState("Telemetry Spotlight");

  const tiers = [
    {
      num: "01",
      name: "Telemetry Spotlight",
      badge: "HIGH-INTENT MACRO",
      desc: "Exclusive native placement alongside the 2008 Cycle Benchmark & Market Rate Pulse rail.",
      bullets: [
        "100% share-of-voice in primary desktop & mobile spotlight card",
        "Contextual adjacency to S&P 500, SOFR & FRED telemetry",
        "Zero programmatic ad-network clutter or pop-ups",
      ],
    },
    {
      num: "02",
      name: "Regional Metro Sponsor",
      badge: "DENVER & PEER CITIES",
      desc: "Integrated directly into Denver vs. US National housing, mortgage, and income benchmarks.",
      bullets: [
        "Featured on /metro/denver-vs-national & Metro Explorer",
        "Built for regional banks, lenders, CRE & wealth advisors",
        "Direct attribution link with verified market context",
      ],
    },
    {
      num: "03",
      name: "60-Sec Brief Underwriter",
      badge: "SINGLE SPONSOR",
      desc: "Exclusive 'Presented with [Partner]' underwriting tag on the daily macro synthesis brief.",
      bullets: [
        "Top-of-rail daily visibility across web & mobile sessions",
        "Aligned with deterministic Python & FRED data releases",
        "Includes quarterly executive audience insights report",
      ],
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <MarketingPageHeader
        onRequestKit={() => {
          document.getElementById("request-kit")?.scrollIntoView({ behavior: "smooth" });
        }}
      />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-14 flex-1 w-full">
        <section id="sponsorship-tiers" className="space-y-6">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-blue-600">
              Institutional Sponsorship Placements
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Brand-Safe Formats Built Around Raw Data
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {tiers.map((t) => (
              <div
                key={t.num}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-xs flex flex-col justify-between space-y-6"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-xs font-bold text-slate-400">{t.num}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 font-mono text-[10px] font-bold">
                      {t.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 mb-1.5">{t.name}</h3>
                  <p className="text-xs text-slate-600 mb-3">{t.desc}</p>
                  <ul className="space-y-1.5 mb-4">
                    {t.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTier(t.name);
                    document.getElementById("request-kit")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                >
                  Inquire About {t.name}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section id="request-kit" className="rounded-2xl bg-slate-900 text-white p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-sky-400">
              Seven Pelican LLC • Partnerships
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">Request the 2026 Media Kit & Availability</h2>
            <p className="text-sm text-slate-400 max-w-2xl">
              Tell us which placement fits your brand. Our team responds within one business day with current slot availability and audience metrics.
            </p>
          </div>

          {submitted ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-5 text-emerald-300 text-sm">
              <div className="font-bold mb-1 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> Media Kit Request Logged
              </div>
              Thank you, {company}. We have noted your interest in <span className="font-bold">{tier}</span> and will follow up at {email}.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company / Organization"
                className="h-10 px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work Email"
                className="h-10 px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-400"
              />
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-400 sm:col-span-2"
              >
                <option>01 — Telemetry Spotlight</option>
                <option>02 — Regional Metro Sponsor (Denver / US)</option>
                <option>03 — 60-Sec Brief Underwriter</option>
              </select>
              <button
                type="submit"
                className="sm:col-span-2 h-11 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                Send Media Kit Request
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-[11px] text-slate-500">
        <p className="mb-1.5">© 2026 Seven Pelican LLC. All rights reserved.</p>
        <Link href="/" className="text-blue-600 hover:text-blue-800 font-semibold inline-flex items-center gap-1">
          • Back to TranslucentNow Live Dashboard
        </Link>
      </footer>
    </div>
  );
}
