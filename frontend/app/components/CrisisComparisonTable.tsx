"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, TrendingUp, TrendingDown, Minus } from "lucide-react";

interface CrisisMetric {
  metric: string;
  current_value: number;
  z_score: number;
  yoy_change: number;
  benchmark_2006: number;
  benchmark_2000: number;
  status: "ANOMALY" | "ELEVATED" | "NORMAL" | "LOW";
}

interface CrisisComparisonTableProps {
  data: CrisisMetric[];
  title?: string;
}

export function CrisisComparisonTable({ data, title = "Crisis Benchmark Comparison" }: CrisisComparisonTableProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-slate-500">
          No benchmark data available. Run the pipeline first.
        </CardContent>
      </Card>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ANOMALY": return "bg-red-100 text-red-800 border-red-200";
      case "ELEVATED": return "bg-amber-100 text-amber-800 border-amber-200";
      case "NORMAL": return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "LOW": return "bg-slate-100 text-slate-700 border-slate-200";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  const getTrendIcon = (change: number) => {
    if (change > 2) return <TrendingUp className="h-4 w-4 text-red-600" />;
    if (change < -2) return <TrendingDown className="h-4 w-4 text-emerald-600" />;
    return <Minus className="h-4 w-4 text-slate-400" />;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-2 px-3 font-semibold text-slate-700">Metric</th>
                <th className="text-right py-2 px-3 font-semibold text-slate-700">Current</th>
                <th className="text-right py-2 px-3 font-semibold text-slate-700">Z-Score</th>
                <th className="text-right py-2 px-3 font-semibold text-slate-700">YoY %</th>
                <th className="text-right py-2 px-3 font-semibold text-slate-700">vs 2006</th>
                <th className="text-right py-2 px-3 font-semibold text-slate-700">vs 2000</th>
                <th className="text-center py-2 px-3 font-semibold text-slate-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, idx) => (
                <tr key={idx} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-3 font-medium text-slate-900">{row.metric}</td>
                  <td className="py-2 px-3 text-right font-mono">{row.current_value.toFixed(2)}</td>
                  <td className={`py-2 px-3 text-right font-mono font-bold ${
                    Math.abs(row.z_score) > 2 ? "text-red-600" : "text-slate-700"
                  }`}>
                    {row.z_score > 0 ? "+" : ""}{row.z_score.toFixed(2)}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {getTrendIcon(row.yoy_change)}
                      <span className="font-mono">{row.yoy_change.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600">
                    {row.benchmark_2006.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono text-slate-600">
                    {row.benchmark_2000.toFixed(1)}
                  </td>
                  <td className="py-2 px-3 text-center">
                    <span className={`px-2 py-0.5 text-xs font-bold rounded border ${getStatusColor(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
