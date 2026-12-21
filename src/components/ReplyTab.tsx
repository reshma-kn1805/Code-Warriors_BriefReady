"use client";

import React, { useState } from "react";
import { FIELD_LABELS, type AnalysisResult, type Contradiction, type ReplyComparison, type ReplyUpdate } from "@/lib/types";
import { IconAlert, IconArrowRight, IconCheck, IconReply, IconShield, IconSparkle } from "./icons";

interface ReplyTabProps {
  analysis: AnalysisResult;
  comparison: ReplyComparison | null;
  suggestedReply?: string;
  onAnalyzeReply: (replyText: string) => void;
  onApplyUpdate: (update: ReplyUpdate) => void;
  onApplyAllUpdates: () => void;
  onResolveContradiction: (contradiction: Contradiction, side: "previous" | "reply") => void;
}

/**
 * Reply Loop: user pastes the client's reply and sees:
 * - Previous information vs Client's new reply
 * - Changed / clarified / newly confirmed items (verified verbatim against reply)
 * - Contradictions flagged "Needs your decision" with explicit Resolve buttons (never auto-resolved)
 */
export function ReplyTab({
  analysis,
  comparison,
  suggestedReply,
  onAnalyzeReply,
  onApplyUpdate,
  onApplyAllUpdates,
  onResolveContradiction,
}: ReplyTabProps) {
  const [replyDraft, setReplyDraft] = useState(comparison?.replyText ?? "");

  const pendingUpdates = comparison?.updates.filter((u) => !u.applied) ?? [];
  const unresolvedCount = comparison?.contradictions.filter((c) => !c.resolved).length ?? 0;

  return (
    <div className="space-y-5">
      <div className="br-card p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IconReply size={16} />
            <h3 className="text-sm font-semibold sm:text-base">Reply Loop</h3>
          </div>
          {suggestedReply && (
            <button
              type="button"
              onClick={() => {
                setReplyDraft(suggestedReply);
                onAnalyzeReply(suggestedReply);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface-2)",
                color: "var(--text)",
              }}
            >
              <IconSparkle size={13} />
              <span>Load sample reply</span>
            </button>
          )}
        </div>

        <p className="mb-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
          Paste the client&apos;s follow-up message. BriefReady verifies every new quote verbatim against the reply, shows what changed, and flags contradictions without auto-resolving them.
        </p>

        <label htmlFor="client-reply-input" className="sr-only">
          Paste client follow-up reply
        </label>
        <textarea
          id="client-reply-input"
          rows={5}
          value={replyDraft}
          onChange={(e) => setReplyDraft(e.target.value)}
          placeholder="Example: Scope: 5 pages total. Deadline: May 14, 2026. Budget: $6,500 fixed..."
          className="w-full rounded-xl border px-3.5 py-3 text-[16px] leading-relaxed sm:text-sm"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border-strong)",
            color: "var(--text)",
          }}
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Current confirmed fields: {analysis.fields.filter((f) => f.status === "confirmed").length}/9
          </span>
          <button
            type="button"
            onClick={() => onAnalyzeReply(replyDraft)}
            disabled={!replyDraft.trim()}
            className="br-btn-primary !min-h-[42px] text-xs sm:text-sm"
          >
            <span>Compare reply</span>
            <IconArrowRight size={14} />
          </button>
        </div>
      </div>

      {comparison && (
        <div className="space-y-4">
          {/* Verification header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className="mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1"
              style={{
                color: "var(--confirmed)",
                borderColor: "var(--confirmed-border)",
                backgroundColor: "var(--confirmed-tint)",
              }}
            >
              <IconShield size={12} />
              <span>
                Reply quotes verified {comparison.verifiedReplyQuotes}/{comparison.totalReplyQuotes}
              </span>
            </span>

            {pendingUpdates.length > 0 && (
              <button
                type="button"
                onClick={onApplyAllUpdates}
                className="br-btn-secondary !min-h-[38px] text-xs"
              >
                <IconCheck size={13} />
                <span>Apply {pendingUpdates.length} non-conflicting update{pendingUpdates.length === 1 ? "" : "s"}</span>
              </button>
            )}
          </div>

          {/* Contradictions (NEVER auto-resolved) */}
          {comparison.contradictions.length > 0 && (
            <div className="space-y-3" role="alert">
              <div className="flex items-center gap-2">
                <IconAlert size={15} />
                <h4 className="mono-label" style={{ color: "var(--missing)" }}>
                  Needs your decision · {unresolvedCount} unresolved contradiction{unresolvedCount === 1 ? "" : "s"}
                </h4>
              </div>

              {comparison.contradictions.map((c) => (
                <article
                  key={c.id}
                  className="br-card p-4"
                  style={{
                    borderColor: c.resolved ? "var(--confirmed-border)" : "var(--missing-border)",
                    backgroundColor: c.resolved ? "var(--surface)" : "var(--missing-tint)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                      {FIELD_LABELS[c.fieldKey]} contradiction
                    </span>
                    <span
                      className="mono-label rounded-full border px-2 py-0.5"
                      style={{
                        color: c.resolved ? "var(--confirmed)" : "var(--missing)",
                        borderColor: c.resolved ? "var(--confirmed-border)" : "var(--missing-border)",
                      }}
                    >
                      {c.resolved ? "Resolved by you" : "Needs your decision"}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs" style={{ color: "var(--muted)" }}>
                    {c.explanation}
                  </p>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div
                      className="rounded-lg border p-3"
                      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
                    >
                      <span className="mono-label" style={{ color: "var(--faint)" }}>
                        Previous brief
                      </span>
                      <p className="mt-1 text-xs font-semibold" style={{ color: "var(--text)" }}>
                        {c.previousValue}
                      </p>
                      <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                        &ldquo;{c.previousQuote}&rdquo;
                      </p>
                      {!c.resolved && (
                        <button
                          type="button"
                          onClick={() => onResolveContradiction(c, "previous")}
                          className="br-btn-secondary mt-3 !min-h-[36px] w-full text-xs"
                        >
                          Resolve: keep previous
                        </button>
                      )}
                    </div>

                    <div
                      className="rounded-lg border p-3"
                      style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
                    >
                      <span className="mono-label" style={{ color: "var(--unclear)" }}>
                        Client&apos;s new reply
                      </span>
                      <p className="mt-1 text-xs font-semibold" style={{ color: "var(--text)" }}>
                        {c.replyValue}
                      </p>
                      <p className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
                        &ldquo;{c.replyQuote}&rdquo;
                      </p>
                      {!c.resolved && (
                        <button
                          type="button"
                          onClick={() => onResolveContradiction(c, "reply")}
                          className="br-btn-primary mt-3 !min-h-[36px] w-full text-xs"
                        >
                          Resolve: use new reply
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Non-conflicting updates */}
          {comparison.updates.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="mono-label" style={{ color: "var(--muted)" }}>
                Comparison diff ({comparison.updates.length})
              </h4>

              {comparison.updates.map((upd) => (
                <div key={upd.id} className="br-card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                          {FIELD_LABELS[upd.fieldKey]}
                        </span>
                        <span
                          className="mono-label rounded-full border px-2 py-0.5"
                          style={{
                            color: "var(--confirmed)",
                            borderColor: "var(--confirmed-border)",
                            backgroundColor: "var(--confirmed-tint)",
                          }}
                        >
                          {upd.kind === "newly_confirmed"
                            ? "Newly confirmed"
                            : upd.kind === "clarified"
                              ? "Clarified"
                              : "Changed"}
                        </span>
                        {upd.quoteVerified && (
                          <span className="mono-label" style={{ color: "var(--muted)" }}>
                            Verified quote
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                        <div className="rounded-lg border p-2.5 text-xs" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}>
                          <span className="mono-label block" style={{ color: "var(--faint)" }}>
                            Previous
                          </span>
                          <span className="mt-1 block" style={{ color: "var(--muted)" }}>
                            {upd.previousValue}
                          </span>
                        </div>
                        <div className="rounded-lg border p-2.5 text-xs" style={{ borderColor: "var(--confirmed-border)", backgroundColor: "var(--confirmed-tint)" }}>
                          <span className="mono-label block" style={{ color: "var(--confirmed)" }}>
                            Client reply
                          </span>
                          <span className="mt-1 block font-medium" style={{ color: "var(--text)" }}>
                            {upd.newValue}
                          </span>
                        </div>
                      </div>

                      <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>
                        Source quote: &ldquo;{upd.replyQuote}&rdquo;
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={upd.applied}
                      onClick={() => onApplyUpdate(upd)}
                      className={
                        upd.applied
                          ? "br-btn-secondary !min-h-[38px] text-xs"
                          : "br-btn-primary !min-h-[38px] text-xs"
                      }
                    >
                      {upd.applied ? (
                        <>
                          <IconCheck size={13} />
                          <span>Applied</span>
                        </>
                      ) : (
                        <span>Apply to brief</span>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {comparison.updates.length === 0 && comparison.contradictions.length === 0 && (
            <div className="br-card p-5 text-sm" style={{ color: "var(--muted)" }}>
              No new structured brief fields detected in that reply. Try labelling lines like <code className="font-mono text-xs">Scope: 5 pages</code>, <code className="font-mono text-xs">Budget: $5,000</code>, or <code className="font-mono text-xs">Deadline: June 12, 2026</code>.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
