"use client";

import React from "react";
import { calculateReadiness } from "@/lib/readiness";
import type { BriefField } from "@/lib/types";

interface ReadinessRingProps {
  fields: BriefField[];
  size?: "sm" | "md";
}

export function ReadinessRing({ fields, size = "md" }: ReadinessRingProps) {
  const report = calculateReadiness(fields);
  const dim = size === "sm" ? 42 : 48;
  const stroke = 3.5;
  const r = (dim - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (report.percent / 100) * circumference;

  const toneColor =
    report.status === "Ready to start"
      ? "var(--confirmed)"
      : report.status === "Almost ready"
        ? "var(--unclear)"
        : "var(--missing)";

  return (
    <div className="flex items-center gap-3" aria-label={`Brief readiness: ${report.percent}% — ${report.status}`}>
      <div className="relative shrink-0" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`} className="-rotate-90" aria-hidden="true">
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth={stroke}
          />
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={r}
            fill="none"
            stroke={toneColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 280ms ease-out" }}
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold"
          style={{ color: "var(--text)" }}
        >
          {report.percent}%
        </span>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold whitespace-nowrap" style={{ color: toneColor }}>
            {report.status}
          </span>
          <span className="font-mono text-[11px]" style={{ color: "var(--muted)" }}>
            {report.confirmedCount}/9
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1" role="img" aria-label={`${report.confirmedCount} confirmed, ${report.unclearCount} unclear, ${report.missingCount} missing`}>
          {report.segments.map((seg) => (
            <span
              key={seg.key}
              title={`${seg.label}: ${seg.status}`}
              className="h-1.5 w-3.5 rounded-full transition-colors duration-200"
              style={{
                backgroundColor:
                  seg.status === "confirmed"
                    ? "var(--confirmed)"
                    : seg.status === "unclear"
                      ? "var(--unclear)"
                      : "var(--surface-3)",
                border: seg.status === "missing" ? "1px dashed var(--missing-border)" : "none",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
