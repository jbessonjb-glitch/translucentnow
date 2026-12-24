import { ImageResponse } from "next/og";

export const alt = "TranslucentNow — Know and see the raw data.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0F172A 0%, #1E293B 60%, #0C4A6E 100%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #2563EB, #38BDF8)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 900,
              color: "#0F172A",
            }}
          >
            TN
          </div>
          <span style={{ fontSize: "38px", fontWeight: 800, letterSpacing: "-0.02em" }}>
            Translucent<span style={{ color: "#38BDF8" }}>Now</span>
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "62px", fontWeight: 900, lineHeight: 1.1, color: "#FFFFFF" }}>
            Know and see the raw data.
          </div>
          <div style={{ fontSize: "26px", color: "#94A3B8", lineHeight: 1.4 }}>
            Real-Time Market Indices • Causal Macro Trees • Glass-Box NLP Audits • Sports Intelligence
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(148, 163, 184, 0.25)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#38BDF8",
          }}
        >
          <span>S&P 500 • SOFR • FRED • BEA • BLS • S&P Case-Shiller</span>
          <span style={{ color: "#CBD5E1" }}>Seven Pelican LLC</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
