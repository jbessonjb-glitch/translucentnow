import React from "react";

export function TranslucentLogo({
  size = 34,
  showWordmark = true,
  showTagline = true,
}: {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none text-left">
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://w3.org"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="tnLensLeft" x1="4" y1="6" x2="26" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E3A8A" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="tnLensRight" x1="14" y1="6" x2="36" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0284C7" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="tnCorePrism" x1="15" y1="8" x2="25" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F0F9FF" />
            <stop offset="100%" stopColor="#BAE6FD" />
          </linearGradient>
        </defs>

        {/* Overlapping Translucent Panes */}
        <rect x="4" y="7" width="21" height="26" rx="6" fill="url(#tnLensLeft)" />
        <rect x="15" y="7" width="21" height="26" rx="6" fill="url(#tnLensRight)" />

        {/* Illuminated Center Prism Intersection */}
        <path
          d="M15 13C15 9.68629 17.6863 7 21 7H25V27C25 30.3137 22.3137 33 19 33H15V13Z"
          fill="url(#tnCorePrism)"
          fillOpacity="0.94"
        />

        {/* Rising Data-Signal Trajectory & Apex Node */}
        <path
          d="M16.5 24.5L19.2 21L21.2 22.4L23.5 16.5"
          stroke="#0F172A"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.5" cy="16.5" r="2.1" fill="#0284C7" stroke="#0F172A" strokeWidth="1.2" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Translucent<span className="text-blue-600">Now</span>
          </span>
          {showTagline && (
            <span className="text-[11px] font-semibold tracking-wide text-sky-700 mt-0.5">
              Less noise. Better data. Total clarity.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
