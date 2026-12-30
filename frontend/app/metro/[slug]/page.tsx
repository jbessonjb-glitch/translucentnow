import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MetroSeoClient } from "./MetroSeoClient";

const METRO_PRESETS: Record<string, { primaryKey: string; benchmarkKey: string; city: string; peer: string; title: string; desc: string }> = {
  "denver-vs-national": {
    primaryKey: "denver",
    benchmarkKey: "national",
    city: "Denver, CO",
    peer: "US National",
    title: "Denver, CO Housing, Unemployment & Income vs. US National Average (2026) | TranslucentNow",
    desc: "Compare Denver-Aurora-Centennial Home Price Index growth, BLS unemployment rate, and BEA per-capita income against the US national benchmark.",
  },
  "new-york-vs-new-jersey": {
    primaryKey: "new_york",
    benchmarkKey: "new_jersey",
    city: "New York, NY",
    peer: "New Jersey",
    title: "New York vs. New Jersey Home Prices, Unemployment & Income (2026) | TranslucentNow",
    desc: "Side-by-side comparison of New York State and New Jersey FHFA Home Price Index, unemployment rate, and BEA per-capita personal income.",
  },
  "miami-vs-atlanta": {
    primaryKey: "miami",
    benchmarkKey: "atlanta",
    city: "Miami, FL",
    peer: "Atlanta, GA",
    title: "Miami vs. Atlanta Housing Growth, Jobs & Income Comparison (2026) | TranslucentNow",
    desc: "Compare Miami-Fort Lauderdale and Atlanta metro housing appreciation, unemployment trends, and per-capita income with live FRED data.",
  },
  "san-francisco-vs-national": {
    primaryKey: "san_francisco",
    benchmarkKey: "national",
    city: "San Francisco, CA",
    peer: "US National",
    title: "San Francisco, CA Home Prices, Unemployment & Income vs. US National (2026) | TranslucentNow",
    desc: "Objective FRED, BLS, and BEA economic breakdown for San Francisco-Oakland-Berkeley vs. the United States national baseline.",
  },
  "chicago-vs-national": {
    primaryKey: "chicago",
    benchmarkKey: "national",
    city: "Chicago, IL",
    peer: "US National",
    title: "Chicago, IL Housing, Labor Market & Income vs. US National (2026) | TranslucentNow",
    desc: "Track Chicago-Naperville-Elgin home price appreciation, unemployment rate, and per-capita income against US national averages.",
  },
  "dallas-vs-national": {
    primaryKey: "dallas",
    benchmarkKey: "national",
    city: "Dallas, TX",
    peer: "US National",
    title: "Dallas-Fort Worth, TX Housing, Jobs & Income vs. US National (2026) | TranslucentNow",
    desc: "Compare Dallas-Fort Worth-Arlington home price index growth, labor market tightness, and BEA personal income against US benchmarks.",
  },
  "seattle-vs-national": {
    primaryKey: "seattle",
    benchmarkKey: "national",
    city: "Seattle, WA",
    peer: "US National",
    title: "Seattle, WA Housing, Unemployment & Income vs. US National (2026) | TranslucentNow",
    desc: "Live FRED & BEA benchmark comparing Seattle-Tacoma-Bellevue housing costs, unemployment, and income to the US average.",
  },
};

function resolveMetroPreset(slug: string) {
  if (METRO_PRESETS[slug]) return METRO_PRESETS[slug];
  const parts = slug.split("-vs-");
  const rawA = (parts[0] || "denver").replace(/-/g, " ").trim();
  const rawB = (parts[1] || "national").replace(/-/g, " ").trim();
  const fmt = (s: string) =>
    s.toLowerCase() === "national"
      ? "US National"
      : s.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const city = fmt(rawA);
  const peer = fmt(rawB);
  return {
    primaryKey: rawA.toLowerCase(),
    benchmarkKey: rawB.toLowerCase(),
    city,
    peer,
    title: `${city} vs. ${peer}: Housing, Unemployment & Income Benchmark (2026) | TranslucentNow`,
    desc: `Compare ${city} and ${peer} Home Price Index growth, BLS unemployment rate, and BEA per-capita personal income with live FRED data.`,
  };
}

export function generateStaticParams() {
  return Object.keys(METRO_PRESETS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const preset = resolveMetroPreset(slug);
  const canonical = `translucentnow.com{slug}`;
  return {
    title: preset.title,
    description: preset.desc,
    alternates: { canonical },
    openGraph: {
      title: preset.title,
      description: preset.desc,
      url: canonical,
      siteName: "TranslucentNow",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: preset.title,
      description: preset.desc,
    },
  };
}

async function MetroSeoBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const preset = resolveMetroPreset(slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: preset.title,
    description: preset.desc,
    url: `translucentnow.com{slug}`,
    creator: { "@type": "Organization", name: "TranslucentNow", url: "https://translucentnow.com" },
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link href="/" className="font-bold text-blue-600 hover:underline">← Back to TranslucentNow Live Dashboard</Link>
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold">
          Verified FRED • BLS • BEA Data
        </span>
      </div>

      <header className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          {preset.city} vs. {preset.peer}: Housing, Labor &amp; Income Benchmark
        </h1>
        <p className="text-sm text-slate-600">{preset.desc}</p>
      </header>

      <MetroSeoClient
        primaryKey={preset.primaryKey}
        benchmarkKey={preset.benchmarkKey}
        fallbackCity={preset.city}
        fallbackPeer={preset.peer}
      />

      <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-800">Explore Other Metro &amp; State SEO Benchmarks</h3>
        <div className="flex flex-wrap gap-2">
          {Object.keys(METRO_PRESETS).map((k) => (
            <Link
              key={k}
              href={`/metro/${k}`}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                k === slug ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50"
              }`}
            >
              {k.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MetroSeoPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6">
      <Suspense fallback="Loading verified FRED metro benchmark...">
        <MetroSeoBody params={params} />
      </Suspense>
    </main>
  );
}
