import { ImageResponse } from "next/og";

export const alt = "BriefReady — Catch the disagreement before the work begins";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background: "linear-gradient(135deg, #06070B 0%, #0C0E15 60%, #121520 100%)",
          color: "#EEF0F6",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #5B4BEA, #2F6BFF)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            B
          </div>
          <span style={{ fontSize: "28px", fontWeight: 700, letterSpacing: "-0.02em" }}>BriefReady</span>
          <span
            style={{
              marginLeft: "16px",
              fontSize: "15px",
              color: "#6EE7B7",
              border: "1px solid rgba(52,211,153,0.4)",
              background: "rgba(52,211,153,0.12)",
              padding: "6px 14px",
              borderRadius: "999px",
            }}
          >
            Proof Lock verifies every quote
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "64px", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-0.04em" }}>
            Catch the disagreement before the work begins.
          </div>
          <div style={{ fontSize: "26px", color: "#9AA1B2", lineHeight: 1.4 }}>
            Turn vague client requests into Confirmed, Unclear, and Missing brief fields with Interpretation Forks and Reply Loop.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "18px", color: "#7C8499" }}>
          <span>Built by CodeVortex</span>
          <span>No sign-up · Offline fallback included</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
