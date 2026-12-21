"use client";

import React, { useEffect, useRef } from "react";
import { IconArrowRight, IconClose, IconFork, IconReply, IconShield } from "./icons";

export interface WalkthroughStep {
  id: "proof-lock" | "forks" | "reply-loop";
  title: string;
  tag: string;
  body: string;
  tryHint: string;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: "proof-lock",
    title: "Proof Lock verifies every quote",
    tag: "Differentiator 1 of 3",
    body: "Before any claim enters the brief as Confirmed, code checks that its cited quote exists verbatim inside the client's message (whitespace-normalised). Fabricated or paraphrased quotes are automatically downgraded to Unclear with \"Quote could not be verified\".",
    tryHint: "Hover or click the green \"Verified X/Y quotes\" badge in the Review header to inspect the guarantee and limit.",
  },
  {
    id: "forks",
    title: "Interpretation Forks block silent assumptions",
    tag: "Differentiator 2 of 3",
    body: "For each vague term like \"modern\", \"simple\", \"ASAP\", or \"etc.\", BriefReady renders 2–3 plausible readings side by side — explicitly labelled \"POSSIBLE READING, NOT A FACT\" — showing scope and estimated time implications. Nothing enters the brief until you choose one or write your own.",
    tryHint: "Scroll down in Review and click Choose on any reading card to watch it flip to Confirmed with a green Chosen by client stamp.",
  },
  {
    id: "reply-loop",
    title: "Reply Loop catches contradictions",
    tag: "Differentiator 3 of 3",
    body: "When the client responds, paste their follow-up in the Reply tab. New claims are verified against the reply text, diffs are displayed side by side, and conflicting numbers (like \"5 pages\" vs \"single page\") are flagged \"Needs your decision\" — never auto-resolved.",
    tryHint: "Open the Reply tab and click \"Load sample reply\" to test the diff and contradiction flags.",
  },
];

interface WalkthroughModalProps {
  open: boolean;
  stepIndex: number;
  onChangeStep: (index: number) => void;
  onClose: () => void;
}

/**
 * Focus-trapped, Esc-closable Judge Walkthrough modal stepping through the three differentiators.
 */
export function WalkthroughModal({
  open,
  stepIndex,
  onChangeStep,
  onClose,
}: WalkthroughModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevFocused = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      prevFocused?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const step = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0];
  const isLast = stepIndex >= WALKTHROUGH_STEPS.length - 1;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(4, 5, 10, 0.72)", backdropFilter: "blur(6px)" }}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="walkthrough-title"
        className="animate-reveal w-full max-w-lg rounded-2xl border p-6 shadow-2xl"
        style={{
          backgroundColor: "var(--surface)",
          borderColor: "var(--border-strong)",
          color: "var(--text)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: "var(--surface-2)",
                borderColor: "var(--border-strong)",
                color:
                  step.id === "proof-lock"
                    ? "var(--confirmed)"
                    : step.id === "forks"
                      ? "var(--unclear)"
                      : "var(--brand-text-a)",
              }}
            >
              {step.id === "proof-lock" ? (
                <IconShield size={18} />
              ) : step.id === "forks" ? (
                <IconFork size={18} />
              ) : (
                <IconReply size={18} />
              )}
            </span>
            <div>
              <span className="mono-label block" style={{ color: "var(--muted)" }}>
                {step.tag}
              </span>
              <h2 id="walkthrough-title" className="text-lg font-semibold tracking-tight">
                {step.title}
              </h2>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close walkthrough"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
            style={{
              backgroundColor: "var(--surface-2)",
              borderColor: "var(--border)",
              color: "var(--muted)",
            }}
          >
            <IconClose size={16} />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed" style={{ color: "var(--text)" }}>
          {step.body}
        </p>

        <div
          className="mt-4 rounded-xl border p-3.5 text-xs leading-relaxed"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border)",
            color: "var(--muted)",
          }}
        >
          <span className="mono-label mr-2" style={{ color: "var(--brand-text-a)" }}>
            Try it now
          </span>
          {step.tryHint}
        </div>

        {/* Step dots */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-label={`Step ${stepIndex + 1} of ${WALKTHROUGH_STEPS.length}`}>
            {WALKTHROUGH_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to step ${idx + 1}: ${s.title}`}
                onClick={() => onChangeStep(idx)}
                className="h-2 rounded-full transition-all"
                style={{
                  width: idx === stepIndex ? 24 : 8,
                  backgroundColor: idx === stepIndex ? "var(--brand-a)" : "var(--border-strong)",
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => onChangeStep(stepIndex - 1)}
                className="br-btn-secondary !min-h-[40px] text-xs"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  onChangeStep(stepIndex + 1);
                }
              }}
              className="br-btn-primary !min-h-[40px] text-xs"
            >
              <span>{isLast ? "Done" : "Next step"}</span>
              {!isLast && <IconArrowRight size={14} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
