"use client";
import { useState, useEffect } from "react";

export function MetroSeoClient({ primaryKey, benchmarkKey, fallbackCity, fallbackPeer }: { primaryKey: string; benchmarkKey: string; fallbackCity: string; fallbackPeer: string }) {
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    setLoading(true);
    const pClean = primaryKey.replace(/_/g, " ");
    const bClean = benchmarkKey.replace(/_/g, " ");
    fetch(`${API}/api/finance/metro-compare?primary=${encodeURIComponent(pClean)}&benchmark=${encodeURIComponent(bClean)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setPayload(d))
      .finally(() => setLoading(false));
  }, [primaryKey, benchmarkKey]);

  const primary = payload?.primary || {};
  const benchmark = payload?.benchmark || {};
  const pMetrics = primary?.metrics || {};
  const bMetrics = benchmark?.metrics || {};

  const renderCard = (titleTag: string, tagColor: string, regionObj: any, metrics: any, fallbackTitle: string) => (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${tagColor}`}>{titleTag}</span>
        {metrics?.hpi?.series_id && (
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
            FRED: {metrics.hpi.series_id} / {metrics.unrate?.series_id}
          </span>
        )}
      </div>
      <h2 className="text-lg font-extrabold text-slate-900">{regionObj?.name || fallbackTitle}</h2>
      <div className="text-sm space-y-2 text-slate-700 pt-1">
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <span><strong>Home Price Index:</strong></span>
          <span className="font-mono font-bold text-slate-900">
            {loading ? "Indexing..." : metrics?.hpi?.latest !== undefined ? `${metrics.hpi.latest} (${metrics.hpi.yoy_pct >= 0 ? "+" : ""}${metrics.hpi.yoy_pct}% YoY)` : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
          <span><strong>Unemployment Rate:</strong></span>
          <span className="font-mono font-bold text-slate-900">
            {loading ? "Indexing..." : metrics?.unrate?.latest !== undefined ? `${metrics.unrate.latest}% (${metrics.unrate.observation_date})` : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span><strong>BEA Per-Capita Income:</strong></span>
          <span className="font-mono font-bold text-slate-900">
            {loading ? "Indexing..." : metrics?.income?.latest !== undefined ? `$${Number(metrics.income.latest).toLocaleString()} (obs: ${metrics.income.observation_date?.slice(0, 4)})` : "—"}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {loading && (
        <div className="bg-slate-900 text-sky-300 border border-slate-700 rounded-2xl px-4 py-3 text-xs font-semibold flex items-center gap-2.5 animate-pulse">
          <span className="inline-block h-2 w-2 rounded-full bg-sky-400" />
          <span>Please wait — uploading &amp; indexing live FRED, BLS &amp; BEA metrics for {fallbackCity} vs. {fallbackPeer}...</span>
        </div>
      )}
      {!loading && payload?.newly_indexed && (
        <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-2xl px-4 py-2.5 text-xs font-semibold">
          ✓ Custom Metro Added &amp; Indexed in Real Time: <strong>{primary?.name || fallbackCity}</strong> vs. <strong>{benchmark?.name || fallbackPeer}</strong>
        </div>
      )}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderCard("Primary Region", "text-blue-600", primary, pMetrics, fallbackCity)}
        {renderCard("Comparison Benchmark", "text-slate-500", benchmark, bMetrics, fallbackPeer)}
      </section>
      {payload?.regional_brief && (
        <section className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 text-xs text-slate-800 leading-relaxed">
          <strong className="text-blue-900 uppercase tracking-wider block mb-1">Glass-Box Regional Summary</strong>
          {payload.regional_brief}
        </section>
      )}
    </div>
  );
}
