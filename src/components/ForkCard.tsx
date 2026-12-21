"use client";

import React, { useState } from "react";
import { FIELD_LABELS, type InterpretationFork } from "@/lib/types";
import { IconCheck, IconEdit, IconFork } from "./icons";

interface ForkCardProps {
  fork: InterpretationFork;
  highlighted?: boolean;
  onChooseOption: (forkId: string, optionId: string) => void;
  onChooseCustom: (forkId: string, value: string) => void;
  onJumpToMarker: (markerId: number | null) => void;
}

/**
 * Signature component: Interpretation Forks.
 * Side-by-side readings labelled "POSSIBLE READING, NOT A FACT" showing scope
 * and time implications, Choose action, and "Write my own". Nothing enters the
 * brief unselected; selecting one promotes the field to Confirmed ("Client choice").
 */
export function ForkCard({
  fork,
  highlighted = false,
  onChooseOption,
  onChooseCustom,
  onJumpToMarker,
}: ForkCardProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const [customText, setCustomText] = useState(fork.customValue ?? "");
  const isResolved = Boolean(fork.selectedOptionId || fork.customValue);

  function submitCustom() {
    const trimmed = customText.trim();
    if (!trimmed) return;
    onChooseCustom(fork.id, trimmed);
    setCustomOpen(false);
  }

  return (
    <article
      id={`fork-card-${fork.id}`}
      className={`br-card p-4 transition-colors sm:p-5 ${highlighted ? "animate-card-pulse" : ""}`}
      style={{
        borderColor: isResolved
          ? "var(--confirmed-border)"
          : highlighted
            ? "var(--focus-ring)"
            : "var(--unclear-border)",
      }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5"
              style={{
                color: isResolved ? "var(--confirmed)" : "var(--unclear)",
                borderColor: isResolved ? "var(--confirmed-border)" : "var(--unclear-border)",
                backgroundColor: isResolved ? "var(--confirmed-tint)" : "var(--unclear-tint)",
              }}
            >
              <IconFork size={12} />
              <span>{isResolved ? "Chosen by client" : "Possible reading, not a fact"}</span>
            </span>
            <span className="mono-label" style={{ color: "var(--faint)" }}>
              Maps to: {FIELD_LABELS[fork.fieldKey]}
            </span>
            <span
              className="mono-label rounded-full px-2 py-0.5"
              style={{ backgroundColor: "var(--surface-3)", color: "var(--muted)" }}
            >
              {fork.priority}
            </span>
          </div>

          <h4 className="mt-2.5 text-sm font-semibold sm:text-base" style={{ color: "var(--text)" }}>
            &ldquo;{fork.quote}&rdquo; — {fork.question}
          </h4>
        </div>

        {fork.markerId && (
          <button
            type="button"
            onClick={() => onJumpToMarker(fork.markerId)}
            className="mono-label inline-flex min-h-[32px] shrink-0 items-center rounded-md px-2 py-1"
            style={{ color: "var(--brand-text-a)", backgroundColor: "var(--surface-2)" }}
          >
            Marker #{fork.markerId}
          </button>
        )}
      </div>

      {/* Side-by-side option cards */}
      <div
        className={`mt-4 grid gap-3 ${
          fork.options.length === 3 ? "md:grid-cols-3" : "sm:grid-cols-2"
        }`}
      >
        {fork.options.map((opt) => {
          const isSelected = fork.selectedOptionId === opt.id;
          return (
            <div
              key={opt.id}
              className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-200 ${
                isSelected ? "fork-selected animate-stamp" : ""
              }`}
              style={{
                backgroundColor: isSelected ? "var(--confirmed-tint)" : "var(--surface-2)",
                borderColor: isSelected ? "var(--confirmed-border)" : "var(--border)",
              }}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                    {opt.label}
                  </span>
                  {isSelected && (
                    <span
                      className="mono-label inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-0.5"
                      style={{ color: "var(--confirmed)" }}
                    >
                      <IconCheck size={11} />
                      <span>Chosen</span>
                    </span>
                  )}
                </div>

                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  {opt.summary}
                </p>

                <dl className="mt-3 space-y-1.5 border-t pt-2.5 text-xs" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <dt className="mono-label" style={{ color: "var(--faint)" }}>
                      Scope impact
                    </dt>
                    <dd className="mt-0.5" style={{ color: "var(--text)" }}>
                      {opt.scopeImpact}
                    </dd>
                  </div>
                  <div>
                    <dt className="mono-label" style={{ color: "var(--faint)" }}>
                      Time impact
                    </dt>
                    <dd className="mt-0.5 font-mono text-[11px] font-bold" style={{ color: "var(--text)" }}>
                      {opt.timeImpact}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => onChooseOption(fork.id, opt.id)}
                className={`mt-3.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  isSelected ? "" : "hover:opacity-95"
                }`}
                style={{
                  backgroundColor: isSelected ? "var(--confirmed)" : "var(--surface)",
                  color: isSelected ? "#062116" : "var(--text)",
                  borderColor: isSelected ? "var(--confirmed)" : "var(--border-strong)",
                }}
              >
                {isSelected && <IconCheck size={13} />}
                <span>{isSelected ? "Chosen by client" : "Choose"}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom client wording */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "var(--border)" }}>
        {fork.customValue && !customOpen && (
          <p className="text-xs font-medium" style={{ color: "var(--confirmed)" }}>
            Custom client choice: &ldquo;{fork.customValue}&rdquo;
          </p>
        )}
        {!customOpen ? (
          <button
            type="button"
            onClick={() => setCustomOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-2)",
              color: "var(--text)",
            }}
          >
            <IconEdit size={13} />
            <span>{fork.customValue ? "Edit custom wording" : "Write my own"}</span>
          </button>
        ) : (
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <label htmlFor={`fork-custom-${fork.id}`} className="sr-only">
              Write custom client decision for {fork.term}
            </label>
            <input
              id={`fork-custom-${fork.id}`}
              type="text"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") submitCustom();
                if (e.key === "Escape") setCustomOpen(false);
              }}
              placeholder="Write the exact definition agreed with the client..."
              autoFocus
              className="min-h-[40px] flex-1 rounded-lg border px-3 py-2 text-[16px] sm:text-xs"
              style={{
                backgroundColor: "var(--surface-2)",
                borderColor: "var(--border-strong)",
                color: "var(--text)",
              }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={submitCustom}
                className="br-btn-primary !min-h-[40px] !px-3.5 !py-1.5 text-xs"
              >
                Use wording
              </button>
              <button
                type="button"
                onClick={() => setCustomOpen(false)}
                className="br-btn-secondary !min-h-[40px] !px-3 !py-1.5 text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
