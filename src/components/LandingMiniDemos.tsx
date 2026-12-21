"use client";

import React, { useState } from "react";
import { IconAlert, IconCheck, IconFork, IconReply, IconShield } from "./icons";

/**
 * Three live interactive mini-demos showcasing BriefReady's named differentiators on the landing page.
 */
export function LandingMiniDemos() {
  const [forkChoice, setForkChoice] = useState<"editorial" | "saas" | null>(null);
  const [tampered, setTampered] = useState(false);
  const [resolved, setResolved] = useState<"prev" | "reply" | null>(null);

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      {/* Mini Demo 1: Interpretation Forks */}
      <article className="br-card flex flex-col justify-between p-5">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--unclear-tint)",
                borderColor: "var(--unclear-border)",
                color: "var(--unclear)",
              }}
            >
              <IconFork size={15} />
            </span>
            <h3 className="text-base font-semibold tracking-tight">Interpretation Forks</h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Vague terms become side-by-side readings with scope and time impacts. Nothing enters the brief unselected.
          </p>

          <div className="mt-4 rounded-xl border p-3.5" style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--border)" }}>
            <span
              className="mono-label mb-2 inline-block rounded-full border px-2 py-0.5"
              style={{
                color: forkChoice ? "var(--confirmed)" : "var(--unclear)",
                borderColor: forkChoice ? "var(--confirmed-border)" : "var(--unclear-border)",
                backgroundColor: forkChoice ? "var(--confirmed-tint)" : "var(--unclear-tint)",
              }}
            >
              {forkChoice ? "Chosen by client" : "Possible reading, not a fact"}
            </span>
            <p className="mb-2.5 text-xs font-medium">&ldquo;Modern&rdquo; means:</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForkChoice("editorial")}
                className={`rounded-lg border p-2.5 text-left text-xs transition-all ${
                  forkChoice === "editorial" ? "fork-selected" : ""
                }`}
                style={{
                  borderColor: forkChoice === "editorial" ? "var(--confirmed-border)" : "var(--border)",
                  backgroundColor: forkChoice === "editorial" ? "var(--confirmed-tint)" : "var(--surface)",
                }}
              >
                <span className="block font-semibold">Minimal editorial</span>
                <span className="mt-0.5 block font-mono text-[10px]" style={{ color: "var(--muted)" }}>
                  +0–2 days
                </span>
              </button>
              <button
                type="button"
                onClick={() => setForkChoice("saas")}
                className={`rounded-lg border p-2.5 text-left text-xs transition-all ${
                  forkChoice === "saas" ? "fork-selected" : ""
                }`}
                style={{
                  borderColor: forkChoice === "saas" ? "var(--confirmed-border)" : "var(--border)",
                  backgroundColor: forkChoice === "saas" ? "var(--confirmed-tint)" : "var(--surface)",
                }}
              >
                <span className="block font-semibold">Dark SaaS UI</span>
                <span className="mt-0.5 block font-mono text-[10px]" style={{ color: "var(--muted)" }}>
                  +3–5 days
                </span>
              </button>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs" style={{ color: "var(--faint)" }}>
          {forkChoice ? "Click the other reading to switch, or try it inside the workspace." : "Click a reading to see it turn Confirmed."}
        </p>
      </article>

      {/* Mini Demo 2: Proof Lock */}
      <article className="br-card flex flex-col justify-between p-5">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--confirmed-tint)",
                borderColor: "var(--confirmed-border)",
                color: "var(--confirmed)",
              }}
            >
              <IconShield size={15} />
            </span>
            <h3 className="text-base font-semibold tracking-tight">Proof Lock</h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Deterministic code verifies every Confirmed quote exists verbatim in the source. Failures downgrade automatically.
          </p>

          <div className="mt-4 rounded-xl border p-3.5" style={{ backgroundColor: "var(--surface-2)", borderColor: "var(--border)" }}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className="mono-label inline-flex items-center gap-1 rounded-full border px-2 py-0.5"
                style={{
                  color: tampered ? "var(--unclear)" : "var(--confirmed)",
                  borderColor: tampered ? "var(--unclear-border)" : "var(--confirmed-border)",
                  backgroundColor: tampered ? "var(--unclear-tint)" : "var(--confirmed-tint)",
                }}
              >
                {tampered ? <IconAlert size={11} /> : <IconCheck size={11} />}
                <span>{tampered ? "Quote could not be verified" : "Verified exact match"}</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
              Source: &ldquo;Budget is strictly $4,000 fixed.&rdquo;
            </p>
            <p className="mt-1.5 rounded border px-2.5 py-1.5 font-mono text-[11px]" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}>
              {tampered ? '"Budget is $8,000 flexible"' : '"$4,000 fixed"'}
            </p>
            <button
              type="button"
              onClick={() => setTampered((v) => !v)}
              className="br-btn-secondary mt-3 !min-h-[36px] w-full text-xs"
            >
              {tampered ? "Restore verbatim quote" : "Test hallucinated quote"}
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs" style={{ color: "var(--faint)" }}>
          {tampered ? "Automatically downgraded from Confirmed to Unclear." : "Toggle to watch Proof Lock reject invented wording."}
        </p>
      </article>

      {/* Mini Demo 3: Reply Loop */}
      <article className="br-card flex flex-col justify-between p-5">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg border"
              style={{
                backgroundColor: "var(--missing-tint)",
                borderColor: "var(--missing-border)",
                color: "var(--missing)",
              }}
            >
              <IconReply size={15} />
            </span>
            <h3 className="text-base font-semibold tracking-tight">Reply Loop</h3>
          </div>
          <p className="text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
            Paste a follow-up email to spot new answers and contradictions. Conflicts always require your decision.
          </p>

          <div
            className="mt-4 rounded-xl border p-3.5"
            style={{
              backgroundColor: resolved ? "var(--confirmed-tint)" : "var(--missing-tint)",
              borderColor: resolved ? "var(--confirmed-border)" : "var(--missing-border)",
            }}
          >
            <span
              className="mono-label mb-2 inline-block"
              style={{ color: resolved ? "var(--confirmed)" : "var(--missing)" }}
            >
              {resolved ? `Resolved: ${resolved === "prev" ? "5 pages" : "single page"}` : "Needs your decision"}
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => setResolved("prev")}
                className="rounded-lg border p-2.5 text-left"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: resolved === "prev" ? "var(--confirmed-border)" : "var(--border)",
                }}
              >
                <span className="mono-label block" style={{ color: "var(--faint)" }}>
                  Previous
                </span>
                <span className="mt-1 block font-semibold">5 pages</span>
              </button>
              <button
                type="button"
                onClick={() => setResolved("reply")}
                className="rounded-lg border p-2.5 text-left"
                style={{
                  backgroundColor: "var(--surface)",
                  borderColor: resolved === "reply" ? "var(--confirmed-border)" : "var(--border)",
                }}
              >
                <span className="mono-label block" style={{ color: "var(--unclear)" }}>
                  New reply
                </span>
                <span className="mt-1 block font-semibold">single page</span>
              </button>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs" style={{ color: "var(--faint)" }}>
          {resolved ? "Click either card to revisit the decision." : "Never auto-resolved — pick a side explicitly."}
        </p>
      </article>
    </div>
  );
}
