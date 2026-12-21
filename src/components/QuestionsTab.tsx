"use client";

import React from "react";
import { formatQuestionsEmail, formatQuestionsPlain } from "@/lib/export";
import type { AnalysisResult, ClientQuestion, QuestionPriority } from "@/lib/types";
import { IconCopy, IconMail } from "./icons";

interface QuestionsTabProps {
  analysis: AnalysisResult;
  onNotify: (msg: string) => void;
}

const PRIORITY_META: Record<QuestionPriority, { title: string; subtitle: string; color: string; tint: string; border: string }> = {
  P1: {
    title: "P1 · Blocks starting",
    subtitle: "Must be answered before quoting or kickoff",
    color: "var(--missing)",
    tint: "var(--missing-tint)",
    border: "var(--missing-border)",
  },
  P2: {
    title: "P2 · Affects scope",
    subtitle: "Changes build effort, tooling, or timeline",
    color: "var(--unclear)",
    tint: "var(--unclear-tint)",
    border: "var(--unclear-border)",
  },
  P3: {
    title: "P3 · Nice to know",
    subtitle: "Reduces friction during feedback and handoff",
    color: "var(--muted)",
    tint: "var(--surface-3)",
    border: "var(--border-strong)",
  },
};

export function QuestionsTab({ analysis, onNotify }: QuestionsTabProps) {
  async function copyText(content: string, message: string) {
    try {
      await navigator.clipboard.writeText(content);
      onNotify(message);
    } catch {
      onNotify("Clipboard copy was blocked by the browser.");
    }
  }

  function formatOne(q: ClientQuestion): string {
    const opts = q.choices.length
      ? `\n${q.choices.map((c, i) => `  ${String.fromCharCode(65 + i)}. ${c}`).join("\n")}`
      : "";
    return `[${q.priority}] ${q.question}${opts}`;
  }

  if (analysis.questions.length === 0) {
    return (
      <div className="br-card p-6 text-center">
        <p className="text-sm font-medium" style={{ color: "var(--confirmed)" }}>
          All 9 brief fields are confirmed — no blocking client questions remain.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm" style={{ color: "var(--muted)" }}>
          {analysis.questions.length} prioritized question{analysis.questions.length === 1 ? "" : "s"}
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => copyText(formatQuestionsPlain(analysis.questions), "All questions copied.")}
            className="br-btn-secondary !min-h-[40px] text-xs"
          >
            <IconCopy size={14} />
            <span>Copy all</span>
          </button>
          <button
            type="button"
            onClick={() => copyText(formatQuestionsEmail(analysis), "Email draft copied to clipboard.")}
            className="br-btn-primary !min-h-[40px] text-xs"
          >
            <IconMail size={14} />
            <span>Copy email format</span>
          </button>
        </div>
      </div>

      {(["P1", "P2", "P3"] as QuestionPriority[]).map((priority) => {
        const items = analysis.questions.filter((q) => q.priority === priority);
        if (items.length === 0) return null;
        const meta = PRIORITY_META[priority];

        return (
          <div key={priority} className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="mono-label" style={{ color: meta.color }}>
                {meta.title} ({items.length})
              </h3>
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                {meta.subtitle}
              </span>
            </div>

            {items.map((q) => (
              <div key={q.id} className="br-card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className="mono-label rounded-full border px-2 py-0.5"
                        style={{ color: meta.color, backgroundColor: meta.tint, borderColor: meta.border }}
                      >
                        {q.priority}
                      </span>
                      {q.sourceForkId && (
                        <span
                          className="mono-label rounded-full px-2 py-0.5"
                          style={{ backgroundColor: "var(--surface-3)", color: "var(--muted)" }}
                        >
                          Multiple-choice fork
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--text)" }}>
                      {q.question}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                      {q.whyItMatters}
                    </p>

                    {q.choices.length > 0 && (
                      <ul className="mt-2.5 space-y-1">
                        {q.choices.map((choice, ci) => (
                          <li
                            key={ci}
                            className="rounded-lg border px-2.5 py-1.5 text-xs"
                            style={{
                              borderColor: "var(--border)",
                              backgroundColor: "var(--surface-2)",
                              color: "var(--text)",
                            }}
                          >
                            <span className="mr-2 font-mono font-bold" style={{ color: "var(--muted)" }}>
                              {String.fromCharCode(65 + ci)}.
                            </span>
                            {choice}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => copyText(formatOne(q), "Question copied.")}
                    aria-label={`Copy question: ${q.question}`}
                    className="no-print inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--text)",
                    }}
                  >
                    <IconCopy size={13} />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
