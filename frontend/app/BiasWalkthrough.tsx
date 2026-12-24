"use client";

export default function BiasWalkthrough({ onExample }: { onExample?: (s: string) => void }) {
  const sample = "Housing market is strong as home prices hit record highs";

  return (
    <div className="rounded-xl border border-amber-200/90 bg-amber-50/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base" aria-hidden="true">💡</span>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-950">
            How TranslucentNow Audits Headlines
          </h3>
        </div>
        {onExample && (
          <button
            type="button"
            onClick={() => onExample(sample)}
            className="text-xs font-semibold text-amber-800 hover:text-amber-950 px-2.5 py-1 rounded-lg border border-amber-300 bg-white shadow-xs transition"
          >
            Try Sample &rarr;
          </button>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-lg bg-white/90 border border-amber-200/80 space-y-1">
          <div className="font-bold text-slate-900">1. Framing &amp; Tone (0–100)</div>
          <p className="text-[11px] text-slate-600 leading-snug">
            Scores emotional spin and subjectivity: <span className="font-semibold text-emerald-700">0–30 Fact-Led</span>,{" "}
            <span className="font-semibold text-amber-700">31–65 Mixed</span>,{" "}
            <span className="font-semibold text-rose-700">66+ Loaded</span>.
          </p>
        </div>

        <div className="p-2.5 rounded-lg bg-white/90 border border-amber-200/80 space-y-1">
          <div className="font-bold text-slate-900">2. Neutral Rewrite</div>
          <p className="text-[11px] text-slate-600 leading-snug">
            Strips hype down to the core event—e.g., <em>&ldquo;Markets CRASH&rdquo;</em> &rarr; <em>&ldquo;Markets decline 2.3% on rate volume.&rdquo;</em>
          </p>
        </div>

        <div className="p-2.5 rounded-lg bg-white/90 border border-blue-200 space-y-1">
          <div className="font-bold text-blue-900">3. Macro Reality Check</div>
          <p className="text-[11px] text-slate-600 leading-snug">
            Tests claims against live <strong>FRED / BLS / BEA</strong> data to expose blind spots like nominal vs. real price illusions.
          </p>
        </div>
      </div>
    </div>
  );
}
