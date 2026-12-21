"use client";

import React from "react";
import { IconCheck, IconQuestion, IconShield } from "./icons";

/**
 * Animated app-window preview of the real BriefReady workspace inside the landing hero.
 * Animates once on load (highlights draw in, pills appear sequentially); static under reduced motion.
 */
export function LandingHeroPreview() {
  return (
    <div className="relative mx-auto mt-14 max-w-5xl">
      {/* Ambient soft glow behind app window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 -z-10 rounded-3xl opacity-70 blur-3xl"
        style={{
          background:
            "radial-gradient(60% 50% at 30% 35%, rgba(91, 75, 234, 0.35), transparent 70%), radial-gradient(50% 45% at 75% 60%, rgba(45, 212, 191, 0.18), transparent 70%)",
        }}
      />

      <div
        className="overflow-hidden rounded-2xl border shadow-2xl"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border-strong)" }}
      >
        {/* Window chrome */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
          style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}
        >
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--missing-border)" }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--unclear-border)" }} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "var(--confirmed-border)" }} />
            <span className="mono-label ml-2" style={{ color: "var(--muted)" }}>
              briefready.app/workspace
            </span>
          </div>

          <span
            className="mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1"
            style={{
              color: "var(--confirmed)",
              borderColor: "var(--confirmed-border)",
              backgroundColor: "var(--confirmed-tint)",
            }}
          >
            <IconShield size={12} />
            <span>Verified 7/7 quotes</span>
          </span>
        </div>

        {/* Split preview */}
        <div className="grid grid-cols-1 gap-0 md:grid-cols-12">
          {/* Manuscript sheet side */}
          <div
            className="manuscript-sheet relative rounded-none border-0 border-b md:col-span-5 md:border-r md:border-b-0"
            style={{ borderColor: "var(--border)" }}
          >
            <div className="manuscript-margin-line" aria-hidden="true" />
            <div className="p-5 pl-12 text-left text-sm leading-[1.85] sm:p-6 sm:pl-16">
              <span className="mono-label mb-3 block" style={{ color: "var(--faint)" }}>
                Original request
              </span>
              <p style={{ color: "var(--text)" }}>
                Hi team! We need a{" "}
                <span className="quote-marker animate-highlight-in" style={{ animationDelay: "120ms" }}>
                  modern, simple website
                  <span className="quote-marker-num">1</span>
                </span>{" "}
                redesign{" "}
                <span className="quote-marker animate-highlight-in" style={{ animationDelay: "260ms" }}>
                  ASAP
                  <span className="quote-marker-num">2</span>
                </span>{" "}
                with a few pages (Home, About,{" "}
                <span className="quote-marker animate-highlight-in" style={{ animationDelay: "380ms" }}>
                  etc.
                  <span className="quote-marker-num">3</span>
                </span>
                ). Budget is{" "}
                <span
                  data-status="confirmed"
                  className="quote-marker animate-highlight-in"
                  style={{ animationDelay: "500ms" }}
                >
                  $6,500 fixed
                  <span className="quote-marker-num">4</span>
                </span>
                .
              </p>
            </div>
          </div>

          {/* Review side */}
          <div className="space-y-3 p-5 text-left md:col-span-7 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11 shrink-0">
                  <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90" aria-hidden="true">
                    <circle cx="22" cy="22" r="18" fill="none" stroke="var(--border-strong)" strokeWidth="3.5" />
                    <circle
                      cx="22"
                      cy="22"
                      r="18"
                      fill="none"
                      stroke="var(--unclear)"
                      strokeWidth="3.5"
                      strokeDasharray={113.1}
                      strokeDashoffset={62}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold">
                    45%
                  </span>
                </div>
                <div>
                  <span className="text-xs font-semibold" style={{ color: "var(--unclear)" }}>
                    Almost ready
                  </span>
                  <div className="mt-1 flex gap-1">
                    {["c", "u", "u", "m", "u", "c", "m", "m", "u"].map((s, i) => (
                      <span
                        key={i}
                        className="h-1.5 w-3 rounded-full"
                        style={{
                          backgroundColor:
                            s === "c" ? "var(--confirmed)" : s === "u" ? "var(--unclear)" : "var(--surface-3)",
                          border: s === "m" ? "1px dashed var(--missing-border)" : "none",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <span className="mono-label" style={{ color: "var(--faint)" }}>
                Review · Brief · Questions · Reply
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div
                className="animate-reveal rounded-xl border p-3.5"
                style={{
                  animationDelay: "180ms",
                  borderColor: "var(--border)",
                  backgroundColor: "var(--surface-2)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Budget</span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      color: "var(--confirmed)",
                      backgroundColor: "var(--confirmed-tint)",
                      borderColor: "var(--confirmed-border)",
                    }}
                  >
                    <IconCheck size={11} /> Confirmed
                  </span>
                </div>
                <p className="mt-1.5 text-xs" style={{ color: "var(--muted)" }}>
                  &ldquo;$6,500 fixed&rdquo;
                </p>
              </div>

              <div
                className="animate-reveal rounded-xl border p-3.5"
                style={{
                  animationDelay: "300ms",
                  borderColor: "var(--unclear-border)",
                  backgroundColor: "var(--surface-2)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">Deadline</span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      color: "var(--unclear)",
                      backgroundColor: "var(--unclear-tint)",
                      borderColor: "var(--unclear-border)",
                    }}
                  >
                    <IconQuestion size={11} /> Unclear
                  </span>
                </div>
                <p className="mt-1.5 text-xs" style={{ color: "var(--muted)" }}>
                  &ldquo;ASAP&rdquo; · Interpretation Fork open
                </p>
              </div>
            </div>

            <div
              className="animate-reveal flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3.5 py-2.5 text-xs"
              style={{
                animationDelay: "420ms",
                borderColor: "var(--missing-border)",
                backgroundColor: "var(--missing-tint)",
                color: "var(--missing)",
              }}
            >
              <span className="font-semibold">Content owner: To be confirmed</span>
              <span className="mono-label">Not stated</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
