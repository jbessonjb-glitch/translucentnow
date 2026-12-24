
        'use client';

import React, { useState, useEffect } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
  ChartData,
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import { ConceptTaxonomyWeb } from '../components/ConceptTaxonomyWeb';
import {
  AlertTriangle,
  TrendingUp,
  Newspaper,
  Search,
  Loader2,
  Home,
  CreditCard,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

// Register Chart.js components explicitly
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

interface DashboardData {
  domain: 'housing' | 'spending';
  selected_year: string;
  available_years: string[];
  narrative: {
    takeaway: string;
    fallacy_title: string;
    fallacy_detail: string;
  };
  buyer_composition: {
    first_time: number;
    repeat_financed: number;
    all_cash: number;
    median_age: number;
  };
  labels: string[];
  series: Record<string, number[]>;
  spending_9_series?: Record<string, any>;
  triangular_audit?: any;
}

interface AuditItem {
  headline: string;
  url?: string;
  is_macro_claim?: boolean;
  fallacy: string;
  evidence: Record<string, string>;
  reality_check: string;
  audited_at?: string;
}

const isDateInSelectedEra = (label: string, selectedYear: string) => {
  if (selectedYear === "All") return true;
  if (selectedYear === "2008-2010") {
    return ["2008", "2009", "2010", "2024", "2025", "2026"].some((y) => label.startsWith(y));
  }
  return label.startsWith(selectedYear);
};

const highlightEra = (labels: string[], selectedYear: string, color: string) => ({
  pointRadius: labels.map((lbl) => (selectedYear !== "All" && isDateInSelectedEra(lbl, selectedYear) ? 3.5 : 0)),
  segment: {
    borderColor: (ctx: any) => {
      const lbl = labels[ctx.p0DataIndex] || "";
      return isDateInSelectedEra(lbl, selectedYear) ? color : "rgba(148, 163, 184, 0.22)";
    },
    borderWidth: (ctx: any) => {
      if (selectedYear === "All") return 2.5;
      const lbl = labels[ctx.p0DataIndex] || "";
      return isDateInSelectedEra(lbl, selectedYear) ? 4.5 : 1.2;
    },
  },
});

export default function FallacyExplorerPage() {
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [domain, setDomain] = useState<'housing' | 'spending'>('housing');
  const [year, setYear] = useState<string>('All');
  const [startYear, setStartYear] = useState<string>('2007');
  const [endYear, setEndYear] = useState<string>('2026');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadingChart, setLoadingChart] = useState<boolean>(true);
  const [chartError, setChartError] = useState<string | null>(null);

  // Sidebar & Manual Headline Audit State
  const [feedItems, setFeedItems] = useState<AuditItem[]>([]);
  const [manualHeadline, setManualHeadline] = useState<string>('');
  const [auditing, setAuditing] = useState<boolean>(false);
  const [manualResult, setManualResult] = useState<AuditItem | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Fetch Dashboard Data on Domain or Year Change
  useEffect(() => {
    let active = true;
    setLoadingChart(true);
    setChartError(null);

    fetch(`${API_BASE}/api/finance/fallacy-dashboard?domain=${domain}&year=${year}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`API Error (${res.status}): Check router prefix in main.py`);
        return res.json();
      })
      .then((json: DashboardData) => {
        if (active) {
          setData(json);
          setLoadingChart(false);
        }
      })
      .catch((err) => {
        if (active) {
          setChartError(err.message || 'Failed to load macro data');
          setLoadingChart(false);
        }
      });

    return () => {
      active = false;
    };
  }, [domain, year]);

  // Fetch Live Categorized RSS Audits from /api/hypothesis/fallacy-feed/{domain}
  useEffect(() => {
    fetch(`${API_BASE}/api/hypothesis/fallacy-feed/${domain}?limit=4`)
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((json) => setFeedItems(json.items || []))
      .catch(() => setFeedItems([]));
  }, [domain]);

  // Submit Manual Headline to Qwen 3.5:9b Auditor
  const handleManualAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualHeadline.trim()) return;

    setAuditing(true);
    setAuditError(null);
    setManualResult(null);

    try {
      const res = await fetch(`${API_BASE}/api/news/audit-headline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headline: manualHeadline.trim() }),
      });
      if (!res.ok) throw new Error(`Audit failed (${res.status})`);
      const result: AuditItem = await res.json();
      setManualResult(result);
    } catch (err: any) {
      setAuditError(err.message || 'Could not reach TranslucentNow ML auditor');
    } finally {
      setAuditing(false);
    }
  };

  // Slice labels and all series to [startYear..endYear] when a custom range is active
  const scopedData = data ? (() => {
    const keepIdx = data.labels
      .map((lbl, idx) => ({ yr: lbl.slice(0, 4), idx }))
      .filter((x) => x.yr >= startYear && x.yr <= endYear)
      .map((x) => x.idx);
    if (keepIdx.length === 0) return data;
    const slicedSeries: Record<string, (number | null)[]> = {};
    for (const [k, arr] of Object.entries(data.series || {})) {
      slicedSeries[k] = keepIdx.map((i) => arr[i] ?? null);
    }
    return {
      ...data,
      labels: keepIdx.map((i) => data.labels[i]),
      series: slicedSeries,
    };
  })() : null;

  // Primary Chart Configuration
  const primaryChartData: ChartData<'line'> = scopedData
    ? domain === 'housing'
      ? {
          labels: scopedData.labels,
          datasets: [
            {
              label: 'Unemployment Rate (UNRATE %)',
              data: scopedData.series.UNRATE || [],
              borderColor: '#ef4444',
              ...highlightEra(scopedData.labels, year, '#ef4444'),
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              borderWidth: 2.5,
              tension: 0.3,
              yAxisID: 'y',
            },
            {
              label: '30-Yr Mortgage Rate (MORTGAGE30US %)',
              data: scopedData.series.MORTGAGE30US || [],
              borderColor: '#f59e0b',
              ...highlightEra(scopedData.labels, year, '#f59e0b'),
              borderDash: [5, 5],
              borderWidth: 2.5,
              tension: 0.3,
              yAxisID: 'y',
            },
            {
              label: 'Case-Shiller Home Price (YoY %)',
              data: scopedData.series.CS_YoY || [],
              borderColor: '#2563eb',
              ...highlightEra(scopedData.labels, year, '#2563eb'),
              backgroundColor: 'rgba(37, 99, 235, 0.08)',
              borderWidth: 3,
              tension: 0.3,
              yAxisID: 'y1',
            },
            {
              label: 'BEA Real Disposable Income (YoY %)',
              data: scopedData.series.Real_Income_YoY || [],
              borderColor: '#10b981',
              ...highlightEra(scopedData.labels, year, '#10b981'),
              borderWidth: 2,
              tension: 0.3,
              yAxisID: 'y1',
            },
          ],
        }
      : {
          labels: scopedData.labels,
          datasets: [
            {
              label: 'Nominal Retail Sales (RSAFS YoY %)',
              data: scopedData.series.Nominal_Retail_YoY || [],
              borderColor: '#f59e0b',
              ...highlightEra(scopedData.labels, year, '#f59e0b'),
              borderDash: [5, 5],
              borderWidth: 2.5,
              tension: 0.3,
              yAxisID: 'y',
            },
            {
              label: 'BEA Real Consumption PCE (PCEC96 YoY %)',
              data: scopedData.series.Real_PCE_YoY || [],
              borderColor: '#2563eb',
              ...highlightEra(scopedData.labels, year, '#2563eb'),
              borderWidth: 3,
              tension: 0.3,
              yAxisID: 'y',
            },
            {
              label: 'BEA Real Disposable Income (DSPIC96 YoY %)',
              data: scopedData.series.Real_Income_YoY || [],
              borderColor: '#10b981',
              ...highlightEra(scopedData.labels, year, '#10b981'),
              borderWidth: 2.5,
              tension: 0.3,
              yAxisID: 'y',
            },
          ],
        }
    : { labels: [], datasets: [] };

  const primaryChartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { position: 'top' },
    },
    scales:
      domain === 'housing'
        ? {
            y: {
              type: 'linear',
              position: 'left',
              title: { display: true, text: 'Rate (%)' },
            },
            y1: {
              type: 'linear',
              position: 'right',
              grid: { drawOnChartArea: false },
              title: { display: true, text: 'YoY Growth (%)' },
            },
          }
        : {
            y: {
              type: 'linear',
              position: 'left',
              title: { display: true, text: 'YoY Growth (%)' },
            },
          },
  };

  // Secondary Chart Configuration (Buyer Mix Bar vs. Saving/Delinquency Dual Line)
  const buyerBarData: ChartData<'bar'> = scopedData
    ? {
        labels: [
          'First-Time Buyers (Rate-Sensitive)',
          'Repeat Buyers (Equity Rollover)',
          'All-Cash Buyers (Rate-Immune)',
        ],
        datasets: [
          {
            label: 'Share of Home Purchases (%)',
            data: [
              scopedData.buyer_composition.first_time,
              scopedData.buyer_composition.repeat_financed,
              scopedData.buyer_composition.all_cash,
            ],
            backgroundColor: ['#94a3b8', '#3b82f6', '#0f172a'],
            borderRadius: 6,
          },
        ],
      }
    : { labels: [], datasets: [] };

  const debtLineData: ChartData<'line'> = scopedData
    ? {
        labels: scopedData.labels,
        datasets: [
          {
            label: 'Personal Saving Rate (PSAVERT %)',
            data: scopedData.series.PSAVERT || [],
            borderColor: '#10b981',
            ...highlightEra(scopedData.labels, year, '#10b981'),
            borderWidth: 2.5,
            tension: 0.3,
            yAxisID: 'y',
          },
          {
            label: 'Credit Card Delinquency Rate (DRCCLACBS %)',
            data: scopedData.series.DRCCLACBS || [],
            borderColor: '#ef4444',
            ...highlightEra(scopedData.labels, year, '#ef4444'),
            borderWidth: 3,
            tension: 0.3,
            yAxisID: 'y1',
          },
        ],
      }
    : { labels: [], datasets: [] };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header & Domain Switcher */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Data Explore
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Objective market cycles, causal rate transmission & narrative reality checks
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition shadow-sm"
            >
              {showGuide ? "Hide Walkthrough ▲" : "💡 Example Walkthrough ▼"}
            </button>
            <div className="inline-flex rounded-xl bg-white p-1 shadow-sm border border-slate-200">
            <button
              onClick={() => setDomain('housing')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                domain === 'housing'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Home className="w-4 h-4" />
              Housing, Labor & Buyer Mix
            </button>
            <button
              onClick={() => setDomain('spending')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
                domain === 'spending'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              Spending, Inflation & Debt
            </button>
            </div>
          </div>
        </div>

        {showGuide && (
          <div className="mb-6 bg-amber-50/90 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-800 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-amber-900">💡 Example Walkthrough: How to Read Data Explore &amp; Narrative Distortion</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setDomain('housing')}
                  className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                >
                  Try Example: Housing &amp; Buyer Mix
                </button>
                <button
                  type="button"
                  onClick={() => setDomain('spending')}
                  className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                >
                  Try Example: Spending, Inflation &amp; Debt
                </button>
              </div>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li><strong>1. The Hook &amp; Upstream Data Reality:</strong> Anchors the macro cycle in verified FRED, BLS, and BEA series (e.g., 30-Year Mortgage Rate, Unemployment, Case-Shiller HPI, and Real Disposable Income) before looking at headlines.</li>
              <li><strong>2. Narrative Distortion &amp; Downstream Risk (Example):</strong> When a headline claims <em>&ldquo;Retail Sales Surge as Shoppers Shrug Off Inflation,&rdquo;</em> this audit checks whether nominal dollar sales merely rose with prices while real inflation-adjusted volume or personal saving rates weakened.</li>
              <li><strong>3. Era Presets &amp; Headline Reality Check:</strong> Toggle between <em>2008 Crash (2007–2012)</em> and <em>Post-2020 Cycle</em>, or paste any headline into the right-hand Reality Check box to score framing distortion against official data.</li>
            </ul>
          </div>
        )}

        {/* Simplified Timeline Range Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">Era Presets:</span>
            {[
              { label: "Full History (2007–2026)", from: "2007", to: "2026", yr: "All" },
              { label: "2008 Crash (2007–2012)", from: "2007", to: "2012", yr: "2008-2010" },
              { label: "Post-2020 Cycle (2020–2026)", from: "2020", to: "2026", yr: "All" },
            ].map((pItem) => {
              const active = startYear === pItem.from && endYear === pItem.to;
              return (
                <button
                  key={pItem.label}
                  onClick={() => { setStartYear(pItem.from); setEndYear(pItem.to); setYear(pItem.yr); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {pItem.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-600">Custom Range:</span>
            <select
              aria-label="From Year"
              value={startYear}
              onChange={(e) => {
                const v = e.target.value;
                setStartYear(v);
                if (v > endYear) setEndYear(v);
                setYear("All");
              }}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
            >
              {Array.from({ length: 20 }, (_, i) => String(2007 + i)).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            <span className="text-slate-400">to</span>
            <select
              aria-label="To Year"
              value={endYear}
              onChange={(e) => {
                const v = e.target.value;
                setEndYear(v);
                if (v < startYear) setStartYear(v);
                setYear("All");
              }}
              className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white font-semibold text-slate-800"
            >
              {Array.from({ length: 20 }, (_, i) => String(2007 + i)).map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN (8 cols): Callouts & Charts */}
          <div className="lg:col-span-8 space-y-6">
            {chartError && (
              <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                {chartError}
              </div>
            )}

            {/* Narrative + Fallacy Guardrail Banner */}
            {data && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg space-y-1.5">
                  <h3 className="font-semibold text-blue-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> The Hook &amp; Upstream Data Reality
                  </h3>
                  <p className="text-sm text-blue-900 font-medium">{data.narrative.takeaway}</p>
                  <p className="text-xs text-blue-700">
                    <strong>Transmission Mechanism:</strong> Rates &amp; credit spreads reprice financing costs first, filtering into home affordability, commercial leases, and household purchasing power over 30–90 days.
                  </p>
                </div>
                <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg space-y-1.5">
                  <h3 className="font-semibold text-amber-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" /> {data.narrative.fallacy_title || "Narrative Distortion & Downstream Risk"}
                  </h3>
                  <p className="text-sm text-amber-900">{data.narrative.fallacy_detail}</p>
                  <p className="text-xs text-amber-800">
                    <strong>Downstream Trade / Risk:</strong> Watch inflation-adjusted disposable income vs. nominal retail &amp; housing headlines to spot margin compression early.
                  </p>
                </div>
              </div>
            )}

            {/* 4-Card KPI Strip + Triangular Cross-Check for Spending, Inflation & Debt */}
            {data && domain === "spending" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Real PCE vs. Retail (Δ 3M)
                    </span>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {data.spending_9_series?.delta_3m?.PCEC96 !== undefined
                        ? `${data.spending_9_series.delta_3m.PCEC96 >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.PCEC96}%`
                        : "+0.3%"}
                    </div>
                    <span className="text-[11px] text-slate-500 block">
                      Nominal Retail:{" "}
                      <strong>
                        {data.spending_9_series?.delta_3m?.RSAFS !== undefined
                          ? `${data.spending_9_series.delta_3m.RSAFS >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.RSAFS}%`
                          : "+0.9%"}
                      </strong>
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Inflation Pressure (Δ 3M)
                    </span>
                    <div className="text-lg font-extrabold text-amber-700 mt-0.5">
                      {data.spending_9_series?.delta_3m?.CPIAUCSL !== undefined
                        ? `${data.spending_9_series.delta_3m.CPIAUCSL >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.CPIAUCSL}%`
                        : "+0.6%"}
                    </div>
                    <span className="text-[11px] text-slate-500 block">
                      Core CPI (Δ 3M):{" "}
                      <strong>
                        {data.spending_9_series?.delta_3m?.CPILFESL !== undefined
                          ? `${data.spending_9_series.delta_3m.CPILFESL >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.CPILFESL}%`
                          : "+0.7%"}
                      </strong>
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Revolving Debt &amp; Card APR
                    </span>
                    <div className="text-lg font-extrabold text-rose-700 mt-0.5">
                      {data.spending_9_series?.delta_3m?.REVOLSL !== undefined
                        ? `${data.spending_9_series.delta_3m.REVOLSL >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.REVOLSL}%`
                        : "+1.4%"}
                    </div>
                    <span className="text-[11px] text-slate-500 block">
                      Avg Card APR:{" "}
                      <strong>{data.spending_9_series?.latest?.TERMCBCCALLNS ?? "21.5"}%</strong>
                    </span>
                  </div>

                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Personal Saving Rate
                    </span>
                    <div className="text-lg font-extrabold text-blue-700 mt-0.5">
                      {data.spending_9_series?.latest?.PSAVERT ?? "4.3"}%
                    </div>
                    <span className="text-[11px] text-slate-500 block">
                      3M Shift:{" "}
                      <strong>
                        {data.spending_9_series?.delta_3m?.PSAVERT !== undefined
                          ? `${data.spending_9_series.delta_3m.PSAVERT >= 0 ? "+" : ""}${data.spending_9_series.delta_3m.PSAVERT} pts`
                          : "-0.2 pts"}
                      </strong>
                    </span>
                  </div>
                </div>

                {data.triangular_audit && (
                  <div className="rounded-xl bg-slate-900 text-white p-4 border border-slate-700 shadow-sm space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400">
                        Triangular Cross-Check • Spending vs. Inflation vs. Debt (9 FRED Series)
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          data.triangular_audit.is_nominal_illusion
                            ? "bg-amber-500/20 text-amber-300 border border-amber-400/40"
                            : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40"
                        }`}
                      >
                        {data.triangular_audit.verdict_badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {data.triangular_audit.triangular_summary}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Primary Macro Line Chart */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-slate-500" />
                {domain === 'housing'
                  ? 'Rates & Unemployment vs. Case-Shiller Home Prices & Real Income'
                  : 'The Illusion: Nominal Retail Sales vs. Inflation-Adjusted Consumption & Income'}
              </h3>
              <div className="h-80">
                {loadingChart ? (
                  <div className="flex items-center justify-center h-full text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading FRED / BEA / Case-Shiller series...
                  </div>
                ) : (
                  <Line key={`primary-${domain}-${year}`} data={primaryChartData} options={primaryChartOptions} />
                )}
              </div>
            </div>

            {/* Secondary Sub-Panel Chart */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
              <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-slate-500" />
                {domain === 'housing'
                  ? `Who Was Actually Buying? (Median Buyer Age: ${data?.buyer_composition.median_age ?? '—'})`
                  : 'Balance Sheet Strain: Personal Saving Rate vs. Credit Card Delinquencies'}
              </h3>
              <div className="h-64">
                {loadingChart ? (
                  <div className="flex items-center justify-center h-full text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    Loading breakdown...
                  </div>
                ) : domain === 'housing' ? (
                  <Bar
                    key={`buyer-${domain}-${year}`}
                    data={buyerBarData}
                    options={{
                      indexAxis: 'y',
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: { x: { min: 0, max: 65, title: { display: true, text: 'Share of Purchases (%)' } } },
                      plugins: { legend: { display: false } },
                    }}
                  />
                ) : (
                  <Line 
                    key={`debt-${domain}-${year}`}
                    data={debtLineData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      interaction: { mode: 'index', intersect: false },
                      scales: {
                        y: { type: 'linear', position: 'left', title: { display: true, text: 'Saving Rate (%)' } },
                        y1: {
                          type: 'linear',
                          position: 'right',
                          grid: { drawOnChartArea: false },
                          title: { display: true, text: 'Delinquency (%)' },
                        },
                      },
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (4 cols): Manual & Live Qwen Headline Reality Check */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-3">
                <Search className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-slate-800">Headline Reality Check</h3>
                <span className="ml-auto text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-600">
                  qwen3.5:9b
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-4">
                Paste any economic headline below to cross-examine it against live FRED, BEA, and Census numbers.
              </p>

              {/* Manual "Paste Any Headline" Form */}
              <form onSubmit={handleManualAudit} className="space-y-3">
                <textarea
                  rows={2}
                  value={manualHeadline}
                  onChange={(e) => setManualHeadline(e.target.value)}
                  placeholder='e.g., "Retail sales surge 0.7% as American shoppers shrug off high rates"'
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={auditing}
                />
                <button
                  type="submit"
                  disabled={auditing || !manualHeadline.trim()}
                  className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-white text-sm font-semibold py-2 px-4 rounded-lg transition"
                >
                  {auditing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Auditing with Qwen...
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      Test Headline Against Raw Data
                    </>
                  )}
                </button>
              </form>

              {auditError && (
                <div className="mt-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  {auditError}
                </div>
              )}

              {/* Manual Audit Result Card */}
              {manualResult && (
                <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-600">Detected Fallacy</span>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{manualResult.fallacy}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Headline</span>
                    <p className="text-sm text-slate-700 mt-1 italic">"{manualResult.headline}"</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Evidence</span>
                    <ul className="mt-1 space-y-1">
                      {Object.entries(manualResult.evidence).map(([ticker, text]) => (
                        <li key={ticker} className="text-xs text-slate-700 flex gap-2">
                          <span className="font-mono font-semibold text-slate-900 min-w-[60px]">{ticker}:</span>
                          <span>• {text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">Reality Check</span>
                    <p className="text-sm text-slate-800 mt-1 leading-relaxed">"{manualResult.reality_check}"</p>
                  </div>
                </div>
              )}
            </div>

            {/* Live Categorized RSS Audits */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-4">
                <Newspaper className="w-5 h-5 text-slate-600" />
                <h3 className="text-lg font-semibold text-slate-800">Recent Audited Headlines</h3>
              </div>

              {feedItems.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  Background RSS scan queued. Paste a headline above for an instant check.
                </div>
              ) : (
                <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  {feedItems.map((item, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-100 hover:border-slate-300 transition-colors">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="px-2 py-0.5 bg-amber-100 text-amber-800 text-[10px] font-bold uppercase rounded-full whitespace-nowrap">
                          {item.fallacy}
                        </span>
                        {item.url && (
                          <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-600 transition-colors">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-900 mb-2 line-clamp-2">{item.headline}</p>
                      <ul className="mb-2 space-y-1">
                        {Object.entries(item.evidence).map(([ticker, text]) => (
                          <li key={ticker} className="text-xs text-slate-600 flex gap-2">
                            <span className="font-mono font-semibold text-slate-800 min-w-[50px]">{ticker}:</span>
                            <span>• {text}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-xs text-slate-700 italic line-clamp-3">"{item.reality_check}"</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <ConceptTaxonomyWeb />
      </div>
    </div>
  );
}