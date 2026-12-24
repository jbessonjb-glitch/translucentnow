import React from "react";

type Band = "low" | "med" | "high";
const band = (s: number): Band => (s <= 30 ? "low" : s <= 65 ? "med" : "high");

const CFG: Record<Band, { text: string; dot: string; chip: string; glow: string; label: string }> = {
  low:  { text: "text-emerald-600", dot: "bg-emerald-500", chip: "bg-emerald-50 text-emerald-800 border-emerald-200", glow: "0 0 10px rgba(16,185,129,0.55)", label: "LOW RISK" },
  med:  { text: "text-amber-600",   dot: "bg-amber-500",   chip: "bg-amber-50 text-amber-800 border-amber-200",       glow: "0 0 12px rgba(245,158,11,0.65)", label: "MEDIUM RISK" },
  high: { text: "text-red-600",     dot: "bg-red-500",     chip: "bg-red-50 text-red-800 border-red-200",             glow: "0 0 14px rgba(239,68,68,0.8)",  label: "HIGH RISK" },
};

export default function RiskLights({ score, showLabel = true, size = "md" }: { score: number; showLabel?: boolean; size?: "sm" | "md" }) {
  const b = CFG[band(score)];
  const num = Number.isFinite(score) ? Math.round(score) : 0;
  const dotSize = size === "sm" ? "h-2 w-2" : "h-2.5 w-2.5";
  const textSize = size === "sm" ? "text-sm" : "text-lg";
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`inline-block rounded-full ${dotSize} ${b.dot}`} style={{ boxShadow: b.glow }} aria-hidden />
      <span className={`font-extrabold tabular-nums ${textSize} ${b.text}`}>{num}/100</span>
      {showLabel && (
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${b.chip}`}>{b.label}</span>
      )}
    </span>
  );
}
