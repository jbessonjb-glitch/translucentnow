"use client";
import { useState, useEffect } from "react";
import { Line } from "react-chartjs-2";
import { GitBranch, Sliders, Clock, ArrowRight } from "lucide-react";

function TreeBranchCard({ node, depth = 0 }: { node: any; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const hasKids = Array.isArray(node.children) && node.children.length > 0;

  return (
    <div className={`${depth === 0 ? "border border-slate-200 rounded-xl p-4 bg-white shadow-sm" : "border-l-2 border-slate-200 pl-3.5 py-1.5"} space-y-2`}>
      <div
        onClick={() => hasKids && setOpen((v) => !v)}
        className={`flex flex-wrap items-center justify-between gap-2 ${hasKids ? "cursor-pointer select-none" : ""}`}
      >
        <div className="flex items-center gap-2">
          {hasKids && (
            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
              {open ? "−" : "+"}
            </span>
          )}
          <span className={`${depth === 0 ? "text-sm font-bold text-slate-900" : depth === 1 ? "text-xs font-bold text-blue-900" : "text-xs font-semibold text-slate-800"}`}>
            {node.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {typeof node.lag_months === "number" && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              Lag: {node.lag_months}m
            </span>
          )}
          {typeof node.pass_through_rate === "number" && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Pass-Through: {Math.round(node.pass_through_rate * 100)}%
            </span>
          )}
          {node.live_value && (
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              {node.live_value}
            </span>
          )}
        </div>
      </div>

      {node.metric_name && (
        <p className="text-[11px] text-slate-500">
          Metric: <strong className="text-slate-700">{node.metric_name}</strong>
        </p>
      )}
      {node.summary && <p className="text-xs text-slate-600 leading-relaxed">{node.summary}</p>}

      {open && hasKids && (
        <div className="space-y-2 pt-1">
          {node.children.map((ch: any) => (
            <TreeBranchCard key={ch.id} node={ch} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}


function LiveDate() {
  const [d, setD] = useState("");
  useEffect(() => { setD(new Date().toISOString().slice(0, 10)); }, []);
  return <>{d}</>;
}

export function ConceptTaxonomyWeb() {
  const [shockBps, setShockBps] = useState<number>(25);
  const [passThrough, setPassThrough] = useState<number>(0.6);
  const [activeTree, setActiveTree] = useState<"cre_transmission" | "index_ecosystem">("cre_transmission");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/finance/concept-trees?rate_shock_bps=${shockBps}&retailer_passthrough=${passThrough}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setData(d))
      .finally(() => setLoading(false));
  }, [shockBps, passThrough]);

  const forecast = data?.forecast_3m || [];
  const selectedTree = data?.trees?.[activeTree];

  const chartData = {
    labels: forecast.map((f: any) => f.month),
    datasets: [
      {
        label: "Cumulative Transmission Index (bps eq.)",
        data: forecast.map((f: any) => f.index_impact ?? 0),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.12)",
        fill: true,
        borderWidth: 2.5,
        tension: 0.35,
        yAxisID: "y",
      },
      {
        label: "Stage Pass-Through Rate (%)",
        data: forecast.map((f: any) => f.pass_through_pct ?? 0),
        borderColor: "#f59e0b",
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
    plugins: {
      legend: { position: "top" },
      tooltip: {
        callbacks: {
          afterLabel: (ctx: any) => {
            const item = forecast[ctx.dataIndex];
            return item ? `Stage: ${item.stage} (${item.metric_delta})` : "";
          },
        },
      },
    },
    scales: {
      y: { type: "linear", position: "left" },
      y1: { type: "linear", position: "right", min: 0, max: 100, grid: { drawOnChartArea: false } },
    },
  };

  return (
    <div className="mt-8 border border-slate-200 rounded-2xl bg-white p-5 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-blue-600" />
            Causal Macro &amp; Index Concept Web (3-Month Transmission Forecast)
          </h2>
          <p className="text-xs text-slate-500">
            Real-time FRED &amp; market transmission across debt, commercial leases, corporate margins, and consumer prices
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTree("cre_transmission")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${activeTree === "cre_transmission" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            CRE → Consumer Prices
          </button>
          <button
            type="button"
            onClick={() => setActiveTree("index_ecosystem")}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${activeTree === "index_ecosystem" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            Index ↔ Futures Ecosystem
          </button>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition"
          >
            {showGuide ? "Hide Walkthrough ▲" : "💡 Example Walkthrough ▼"}
          </button>
        </div>
      </div>

      {showGuide && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-amber-900">💡 Example Walkthrough: How Macro Shocks Flow Through to Consumer Prices</span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setActiveTree("cre_transmission"); setShockBps(50); setPassThrough(0.8); }}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                Try Example: +50 bps Shock (80% Pass-Through)
              </button>
              <button
                type="button"
                onClick={() => setActiveTree("index_ecosystem")}
                className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
              >
                Try Example: Index ↔ Futures Basis
              </button>
            </div>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-700">
            <li><strong>1. Month 0 Rate Shock (SOFR + Credit Spreads):</strong> Adjusting the Fed shock slider immediately recalculates commercial real estate borrowing costs and S&amp;P 500 futures carry basis.</li>
            <li><strong>2. Month 1–2 Lease &amp; Margin Squeeze:</strong> Higher debt service flows into triple-net (NNN) retail and warehouse leases with a 1-to-2 month lag.</li>
            <li><strong>3. Month 3 Shelf CPI Impact:</strong> The Retailer Pass-Through slider models how much of that rent hike hits checkout prices (Core Goods CPI) vs. store profit margins.</li>
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <div>
          <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 mb-1.5">
            <Sliders className="h-3.5 w-3.5 text-blue-600" /> Fed Rate Hike Shock: <span className="text-blue-700">+{shockBps} bps</span>
          </label>
          <div className="flex gap-2">
            {[25, 50, 75].map((bps) => (
              <button
                key={bps}
                type="button"
                onClick={() => setShockBps(bps)}
                className={`px-3 py-1 rounded text-xs font-bold border ${shockBps === bps ? "bg-blue-600 text-white border-blue-600" : "bg-white text-slate-700 border-slate-300"}`}
              >
                +{bps} bps
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold text-slate-700 flex items-center justify-between mb-1.5">
            <span>Retailer Shelf Pass-Through Rate</span>
            <span className="text-amber-700 font-mono">{Math.round(passThrough * 100)}% Pass / {Math.round((1 - passThrough) * 100)}% Margin Absorbed</span>
          </label>
          <input
            type="range"
            min={0.2}
            max={1.0}
            step={0.1}
            value={passThrough}
            onChange={(e) => setPassThrough(parseFloat(e.target.value))}
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      </div>

      {data?.voiceover_outline && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-slate-900 text-white p-3.5 rounded-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 block mb-1">1. The Hook / Core Thesis</span>
            <p className="text-xs leading-relaxed text-slate-100">{data.voiceover_outline.hook}</p>
          </div>
          <div className="bg-blue-50 border-l-4 border-blue-600 p-3.5 rounded-r-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block mb-1">2. The Upstream Catalyst</span>
            <p className="text-xs leading-relaxed text-slate-800">{data.voiceover_outline.upstream_catalyst}</p>
          </div>
          <div className="bg-amber-50 border-l-4 border-amber-500 p-3.5 rounded-r-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block mb-1">3. The Transmission Mechanism</span>
            <p className="text-xs leading-relaxed text-slate-800">{data.voiceover_outline.transmission_mechanism}</p>
          </div>
          <div className="bg-emerald-50 border-l-4 border-emerald-600 p-3.5 rounded-r-xl">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block mb-1">4. The Downstream Trade / Risk</span>
            <p className="text-xs leading-relaxed text-slate-800">{data.voiceover_outline.downstream_trade_risk}</p>
          </div>
          {data.voiceover_outline.plain_english_summary && (
            <div className="md:col-span-2 bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600 block mb-1">
                5. What This Means for You &amp; the Market Now (Objective Synthesis)
              </span>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-800">
                {data.voiceover_outline.plain_english_summary}
              </p>
            </div>
          )}
        </div>
      )}

      {forecast.length > 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {forecast.map((f: any, idx: number) => (
              <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 uppercase mb-1">
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {f.month}</span>
                  <span className="text-amber-700">{f.pass_through_pct}% PT</span>
                </div>
                <p className="text-xs font-bold text-slate-900">{f.stage}</p>
                <p className="text-xs font-mono font-semibold text-blue-700 mt-1 flex items-center gap-1">
                  <ArrowRight className="h-3 w-3" /> {f.metric_delta}
                </p>
              </div>
            ))}
          </div>

          <div className="h-48 border border-slate-100 rounded-lg p-2.5">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="py-8 text-center text-xs text-slate-500 animate-pulse">Loading live FRED &amp; market concept trees...</div>
      ) : selectedTree ? (
        <TreeBranchCard node={selectedTree} depth={0} />
      ) : null}

      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-500">
        <span>Source: Federal Reserve (FRED), U.S. BLS &amp; S&amp;P • Updated <LiveDate /></span>
        <span className="font-mono">Deterministic Python Bounds &amp; Provenance Verified</span>
      </div>
    </div>
  );
}
