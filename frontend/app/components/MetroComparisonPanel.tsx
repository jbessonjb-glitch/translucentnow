"use client";
import { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import { MapPin, Lightbulb, ArrowLeftRight } from "lucide-react";

export function MetroComparisonPanel() {
  const [primary, setPrimary] = useState<string>("denver");
  const [benchmark, setBenchmark] = useState<string>("national");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    const syncGeoMetro = () => {
      try {
        const cached = localStorage.getItem("nexus_geo_cache");
        if (!cached) return;
        const parsed = JSON.parse(cached);
        const city = (parsed?.city || "").toLowerCase().trim();
        const region = (parsed?.region || "").toUpperCase().trim();
        const aliases: Record<string, string> = {
          "new york": "new york", "brooklyn": "new york", "queens": "new york", "manhattan": "new york", "bronx": "new york",
          "newark": "new jersey", "jersey city": "new jersey", "hoboken": "new jersey",
          "miami": "miami", "fort lauderdale": "miami", "west palm beach": "miami", "boca raton": "miami",
          "atlanta": "atlanta", "marietta": "atlanta", "sandy springs": "atlanta",
          "san francisco": "san francisco", "oakland": "san francisco", "san jose": "san francisco", "berkeley": "san francisco",
          "chicago": "chicago", "evanston": "chicago", "naperville": "chicago",
          "dallas": "dallas", "fort worth": "dallas", "plano": "dallas", "irving": "dallas", "austin": "dallas", "houston": "dallas",
          "seattle": "seattle", "bellevue": "seattle", "tacoma": "seattle",
          "denver": "denver", "aurora": "denver", "boulder": "denver", "lakewood": "denver",
        };
        const stateFallback: Record<string, string> = {
          NY: "new york", NJ: "new jersey", FL: "miami", GA: "atlanta",
          CA: "san francisco", IL: "chicago", TX: "dallas", WA: "seattle", CO: "denver",
        };
        const matched = aliases[city] || stateFallback[region];
        if (matched) setPrimary(matched);
      } catch {}
    };
    syncGeoMetro();
    window.addEventListener("nexus_geo_updated", syncGeoMetro);
    return () => window.removeEventListener("nexus_geo_updated", syncGeoMetro);
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/finance/metro-compare?primary=${encodeURIComponent(primary)}&benchmark=${encodeURIComponent(benchmark)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setData(d))
      .finally(() => setLoading(false));
  }, [primary, benchmark]);

  const metros = data?.metros || [
    { key: "national", name: "US National Benchmark" },
    { key: "denver", name: "Denver-Aurora-Centennial, CO" },
    { key: "miami", name: "Miami-Fort Lauderdale, FL" },
    { key: "atlanta", name: "Atlanta-Sandy Springs, GA" },
    { key: "san francisco", name: "San Francisco-Oakland, CA" },
    { key: "new york", name: "New York State / NYC, NY" },
    { key: "new jersey", name: "New Jersey / Newark, NJ" },
    { key: "chicago", name: "Chicago-Naperville, IL" },
    { key: "dallas", name: "Dallas-Fort Worth, TX" },
    { key: "seattle", name: "Seattle-Tacoma, WA" },
  ];

  const pMet = data?.primary?.metrics;
  const bMet = data?.benchmark?.metrics;

  const chartData = {
    labels: data?.labels || [],
    datasets: [
      {
        label: `${data?.primary?.name || primary} Home Price Index (Indexed = 100)`,
        data: data?.primary?.hpi_normalized || [],
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.08)",
        borderWidth: 2.5,
        tension: 0.3,
        yAxisID: "y",
      },
      {
        label: `${data?.benchmark?.name || benchmark} Home Price Index (Indexed = 100)`,
        data: data?.benchmark?.hpi_normalized || [],
        borderColor: "#64748b",
        borderDash: [5, 5],
        borderWidth: 2,
        tension: 0.3,
        yAxisID: "y",
      },
      {
        label: `${data?.primary?.name || primary} Unemployment (%)`,
        data: pMet?.unrate?.values || [],
        borderColor: "#f59e0b",
        borderWidth: 2,
        tension: 0.3,
        yAxisID: "y1",
      },
      {
        label: `${data?.benchmark?.name || benchmark} Unemployment (%)`,
        data: bMet?.unrate?.values || [],
        borderColor: "#10b981",
        borderDash: [5, 5],
        borderWidth: 2,
        tension: 0.3,
        yAxisID: "y1",
      },
    ],
  };

  const chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: { legend: { position: "top" } },
    scales: {
      y: { type: "linear", position: "left" },
      y1: { type: "linear", position: "right", grid: { drawOnChartArea: false } },
    },
  };

  return (
    <div className="mt-8 border border-slate-200 rounded-2xl bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-blue-600" />
            Metro vs. National &amp; Peer City Explorer (FRED / BLS / BEA)
          </h2>
          <p className="text-xs text-slate-500">
            Compare your local metro against US National averages or peer cities across home prices, unemployment, and personal income
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 flex items-center gap-1.5"
          >
            <Lightbulb className="h-3.5 w-3.5" /> {showGuide ? "Hide Guide" : "How This Works / See Example"}
          </button>

          <select
            value={primary}
            onChange={(e) => setPrimary(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white text-slate-800"
          >
            {metros.filter((m: any) => m.key !== "national").map((m: any) => (
              <option key={m.key} value={m.key}>{m.name}</option>
            ))}
          </select>

          <ArrowLeftRight className="h-3.5 w-3.5 text-slate-400" />

          <select
            value={benchmark}
            onChange={(e) => setBenchmark(e.target.value)}
            className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold bg-white text-slate-800"
          >
            {metros.map((m: any) => (
              <option key={m.key} value={m.key}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {showGuide && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-900">💡 Example Walkthrough: How to Read Metro vs. Peer City Gaps</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setPrimary("miami"); setBenchmark("atlanta"); }}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                Try Example: Miami vs. Atlanta
              </button>
              <button
                type="button"
                onClick={() => { setPrimary("denver"); setBenchmark("national"); }}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                Try Example: Denver vs. US National
              </button>
            </div>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li><strong>1. Home Price Growth vs. Local Income:</strong> If Case-Shiller Home Prices (+6.5% YoY) grow faster than BEA Per-Capita Income (+5.2% YoY), local affordability is tightening.</li>
            <li><strong>2. Labor Cushion:</strong> Comparing local BLS Unemployment (e.g., Miami 3.1% vs. Atlanta 3.6%) shows which metro has stronger job demand supporting rents and retail spending.</li>
            <li><strong>3. Indexed Baseline (Start = 100):</strong> Both home price lines start at 100 two years ago so you can immediately see which city appreciated faster regardless of starting price level.</li>
          </ul>
        </div>
      )}

      {loading && !data ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">Loading regional FRED, BLS &amp; BEA metro series...</div>
      ) : pMet && bMet ? (
        <>
          {Array.isArray(data?.stale_warnings) && data.stale_warnings.length > 0 && (
            <div className="bg-amber-50 border border-amber-300 text-amber-900 rounded-lg px-3 py-2 text-[11px] font-medium">
              ⚠️ <strong>Vintage Notice:</strong> {data.stale_warnings.join(" • ")}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg border border-blue-200 bg-blue-50/60">
              <span className="text-[10px] font-bold uppercase text-blue-800 block">Home Price Index YoY</span>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {pMet.hpi?.yoy_pct >= 0 ? `+${pMet.hpi?.yoy_pct}%` : `${pMet.hpi?.yoy_pct}%`}{" "}
                <span className="text-xs font-normal text-slate-600">vs. {bMet.hpi?.yoy_pct >= 0 ? `+${bMet.hpi?.yoy_pct}%` : `${bMet.hpi?.yoy_pct}%`}</span>
              </p>
              <span className="text-[10px] text-slate-500 block mt-1">
                Source: {pMet.hpi?.source_label || "S&P / FHFA via FRED"} • Updated {pMet.hpi?.last_updated || "Live"}
              </span>
            </div>

            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60">
              <span className="text-[10px] font-bold uppercase text-amber-800 block">BLS Metro Unemployment</span>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {pMet.unrate?.latest}%{" "}
                <span className="text-xs font-normal text-slate-600">vs. {bMet.unrate?.latest}% benchmark</span>
              </p>
              <span className="text-[10px] text-slate-500 block mt-1">
                Source: U.S. BLS via FRED • Updated {pMet.unrate?.last_updated || "Live"}
              </span>
            </div>

            <div className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/60">
              <span className="text-[10px] font-bold uppercase text-emerald-800 block">BEA Per-Capita Personal Income</span>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                ${Number(pMet.income?.latest || 0).toLocaleString()}{" "}
                <span className="text-xs font-normal text-slate-600">({pMet.income?.yoy_pct >= 0 ? `+${pMet.income?.yoy_pct}%` : `${pMet.income?.yoy_pct}%`} YoY)</span>
              </p>
              <span className="text-[10px] text-slate-500 block mt-1">
                Source: U.S. BEA via FRED • Obs {pMet.income?.observation_date || "Latest"} • Updated {pMet.income?.last_updated || "Live"}
              </span>
            </div>
          </div>

          {data?.regional_brief && (
            <div className="bg-slate-50 border-l-4 border-slate-700 p-3 rounded-r-lg">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                TranslucentNow ML &amp; NLP Regional Comparison Brief
              </span>
              <p className="text-xs text-slate-800 leading-relaxed">{data.regional_brief}</p>
            </div>
          )}

          <div className="h-52 border border-slate-100 rounded-lg p-2.5">
            <Line data={chartData} options={chartOptions} />
          </div>
        </>
      ) : null}
    </div>
  );
}
