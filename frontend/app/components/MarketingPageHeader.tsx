"use client";
import React from "react"; 
import Link from "next/link";
import { ArrowRight, ShieldCheck, Activity, MapPin, Scale, User } from "lucide-react";
import { TranslucentLogo } from "./TranslucentLogo";

interface MarketingHeaderProps {
  onRequestKit?: () => void;
}

export function MarketingPageHeader({ onRequestKit }: MarketingHeaderProps) {
  const highlights = [
    {
      num: "01",
      icon: Scale,
      accent: "text-sky-400",
      title: "Glass-Box Bias & Verb Analyzer (0–100)",
      desc: "Flags subjective verbs and compares media claims directly against raw FRED & BEA series.",
    },
    {
      num: "02",
      icon: Activity,
      accent: "text-emerald-400",
      title: "10,000-Path Hypothesis & Rate Trees",
      desc: "Deterministic Python Decimal math modeling SOFR, 30Y mortgage spreads, and CPI pass-through.",
    },
    {
      num: "03",
      icon: MapPin,
      accent: "text-indigo-400",
      title: "Local Metro & 10-League Telemetry",
      desc: "Side-by-side Denver vs. US National housing & income benchmarks plus live sports projections.",
    },
  ];

  return (
    <header className="relative overflow-hidden bg-[#0B1120] text-slate-100 border-b border-slate-800">
      <div className="pointer-events-none absolute -top-24 left-1/3 h-80 w-[640px] rounded-full bg-blue-600/15 blur-3xl" />

      {/* Top Navigation Bar */}
      <nav className="relative border-b border-slate-800/80 bg-[#0B1120]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="focus:outline-none">
            <div className="bg-white/95 px-2.5 py-1 rounded-xl inline-flex items-center">
              <TranslucentLogo size={28} showWordmark={true} />
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              Live Platform
            </Link>
            <a
              href="#sponsorship-tiers"
              className="hidden sm:inline text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              Sponsorships
            </a>
            <Link
              href="/"
              aria-label="Account"
              className="h-9 w-9 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 inline-flex items-center justify-center transition"
            >
              <User className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Split Hero Body */}
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column (7 cols): Executive Pitch */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-300 font-mono text-[11px] font-bold uppercase tracking-widest">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>TranslucentNow • Real Data Real News!</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
              Where Decision-Makers Compare Headlines Against Raw Data.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              TranslucentNow puts the math and truth first—delivering verified Federal Reserve, market, and local metro intelligence without pop-ups, clickbait, or algorithmic noise.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onRequestKit}
                className="px-6 py-3 rounded-full bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-lg shadow-blue-950/50 transition"
              >
                <span>Request Media Kit &amp; Slots</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                href="/"
                className="px-6 py-3 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs sm:text-sm font-semibold transition"
              >
                Explore Live Platform
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-[11px] font-mono text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                100% Primary FRED / BLS / BEA Data
              </span>
              <span>•</span>
              <span>Zero Ad-Network Clutter</span>
            </div>
          </div>

          {/* Right Column (5 cols): Live Platform Highlights Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-sky-400">
                  Platform Highlights
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-mono text-[10px] font-bold">
                  LIVE TELEMETRY
                </span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {highlights.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.num} className="py-3.5 first:pt-1 last:pb-1 flex items-start gap-3">
                      <span className="font-mono text-xs font-bold text-slate-500 pt-0.5">
                        {item.num}
                      </span>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white">
                          <Icon className={`h-3.5 w-3.5 ${item.accent} shrink-0`} />
                          <span>{item.title}</span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
