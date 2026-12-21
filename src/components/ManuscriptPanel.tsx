"use client";

import React, { useMemo } from "react";
import { findQuoteRange } from "@/lib/normalize";
import { SAMPLE_REQUESTS, type SampleRequest } from "@/lib/samples";
import { MAX_REQUEST_CHARS, type AnalysisResult } from "@/lib/types";
import { IconCopy, IconEdit } from "./icons";

interface MarkerSpan {
  markerId: number;
  start: number;
  end: number;
  status: "confirmed" | "unclear";
  label: string;
}

interface ManuscriptPanelProps {
  text: string;
  onTextChange: (value: string) => void;
  analysis: AnalysisResult | null;
  activeMarkerId: number | null;
  onSelectMarker: (markerId: number) => void;
  onLoadSample: (sample: SampleRequest) => void;
  onCopyOriginal: () => void;
  isEditingInput: boolean;
  onToggleEditInput: () => void;
  isLoading: boolean;
}

export function ManuscriptPanel({
  text,
  onTextChange,
  analysis,
  activeMarkerId,
  onSelectMarker,
  onLoadSample,
  onCopyOriginal,
  isEditingInput,
  onToggleEditInput,
  isLoading,
}: ManuscriptPanelProps) {
  const showReadOnly = !!analysis && !isEditingInput;
  const charCount = text.length;
  const overLimit = charCount > MAX_REQUEST_CHARS;

  const segments = useMemo(() => {
    if (!analysis) return [];
    const raw = analysis.originalText;
    const occupied: Array<{ start: number; end: number }> = [];
    const spans: MarkerSpan[] = [];

    // Collect unique markers from fields and interpretation forks
    const candidates: Array<{ markerId: number; quote: string; status: "confirmed" | "unclear"; label: string }> = [];
    const seenMarkerIds = new Set<number>();

    for (const field of analysis.fields) {
      if (field.markerId && field.quote && field.quoteVerified && field.status !== "missing" && !seenMarkerIds.has(field.markerId)) {
        seenMarkerIds.add(field.markerId);
        candidates.push({
          markerId: field.markerId,
          quote: field.quote,
          status: field.status === "confirmed" ? "confirmed" : "unclear",
          label: field.label,
        });
      }
    }

    for (const fork of analysis.forks) {
      if (fork.markerId && fork.quote && fork.quoteVerified && !seenMarkerIds.has(fork.markerId)) {
        seenMarkerIds.add(fork.markerId);
        candidates.push({
          markerId: fork.markerId,
          quote: fork.quote,
          status: fork.selectedOptionId || fork.customValue ? "confirmed" : "unclear",
          label: `Fork: ${fork.term}`,
        });
      }
    }

    candidates.sort((a, b) => a.markerId - b.markerId);

    for (const c of candidates) {
      const range = findQuoteRange(raw, c.quote, occupied);
      if (range) {
        occupied.push(range);
        spans.push({
          markerId: c.markerId,
          start: range.start,
          end: range.end,
          status: c.status,
          label: c.label,
        });
      }
    }

    spans.sort((a, b) => a.start - b.start);

    const out: Array<{ type: "text"; text: string } | { type: "mark"; text: string; span: MarkerSpan }> = [];
    let cursor = 0;
    for (const span of spans) {
      if (span.start > cursor) {
        out.push({ type: "text", text: raw.slice(cursor, span.start) });
      }
      out.push({ type: "mark", text: raw.slice(span.start, span.end), span });
      cursor = span.end;
    }
    if (cursor < raw.length) {
      out.push({ type: "text", text: raw.slice(cursor) });
    }
    return out;
  }, [analysis]);

  return (
    <section aria-label="Original client request" className="manuscript-sheet flex h-full flex-col overflow-hidden">
      {/* Header strip */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-3 sm:px-5"
        style={{ borderColor: "var(--border)" }}
      >
        <div className="flex min-w-0 items-center gap-2 pl-7 sm:pl-9">
          <span className="mono-label truncate" style={{ color: "var(--muted)" }}>
            Original Request
          </span>
          {analysis && !isEditingInput && (
            <span
              className="hidden rounded-full px-2 py-0.5 font-mono text-[11px] sm:inline-block"
              style={{ backgroundColor: "var(--surface-3)", color: "var(--muted)" }}
            >
              Read-only
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {analysis && (
            <button
              type="button"
              onClick={onToggleEditInput}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface-2)",
                color: "var(--text)",
              }}
            >
              <IconEdit size={13} />
              <span>{isEditingInput ? "View highlights" : "Edit text"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCopyOriginal}
            disabled={!text.trim()}
            className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-45"
            style={{
              borderColor: "var(--border)",
              backgroundColor: "var(--surface-2)",
              color: "var(--text)",
            }}
          >
            <IconCopy size={13} />
            <span className="hidden sm:inline">Copy original</span>
            <span className="sm:hidden">Copy</span>
          </button>
        </div>
      </div>

      {/* Manuscript body */}
      <div className="relative flex-1 overflow-y-auto">
        <div className="manuscript-margin-line" aria-hidden="true" />

        {showReadOnly ? (
          <div className="py-6 pr-5 pl-12 text-[16px] leading-[1.95] sm:pr-7 sm:pl-16 sm:text-[18px]">
            <p className="whitespace-pre-wrap break-words" style={{ color: "var(--text)" }}>
              {segments.map((seg, i) => {
                if (seg.type === "text") {
                  return <React.Fragment key={i}>{seg.text}</React.Fragment>;
                }
                const isActive = activeMarkerId === seg.span.markerId;
                return (
                  <button
                    key={seg.span.markerId}
                    type="button"
                    data-marker-id={seg.span.markerId}
                    data-status={seg.span.status}
                    data-active={isActive ? "true" : "false"}
                    onClick={() => onSelectMarker(seg.span.markerId)}
                    title={`Jump to ${seg.span.label}`}
                    style={{
                      animationDelay: `${Math.min(seg.span.markerId - 1, 7) * 60}ms`,
                      textAlign: "left",
                      font: "inherit",
                      display: "inline",
                      borderTop: "none",
                      borderLeft: "none",
                      borderRight: "none",
                    }}
                    className="quote-marker animate-highlight-in"
                  >
                    <span>{seg.text}</span>
                    <span className="quote-marker-num" aria-label={`Marker ${seg.span.markerId}`}>
                      {seg.span.markerId}
                    </span>
                  </button>
                );
              })}
            </p>
            <p className="mt-6 text-xs" style={{ color: "var(--muted)" }}>
              Click any numbered marker to jump to its matching review card.
            </p>
          </div>
        ) : (
          <div className="flex h-full flex-col py-5 pr-4 pl-12 sm:pr-6 sm:pl-16">
            <label htmlFor="client-request-input" className="sr-only">
              Paste client project request
            </label>
            <textarea
              id="client-request-input"
              value={text}
              onChange={(e) => onTextChange(e.target.value)}
              disabled={isLoading}
              maxLength={MAX_REQUEST_CHARS}
              placeholder="Paste one client project request from email, Slack, or WhatsApp here..."
              className="min-h-[240px] w-full flex-1 resize-none border-0 bg-transparent text-[16px] leading-[1.72] outline-none placeholder:opacity-55 sm:text-[18px]"
              style={{ color: "var(--text)" }}
            />

            {/* Sample chips inside empty/edit state */}
            <div className="no-print mt-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="mono-label" style={{ color: "var(--muted)" }}>
                  Try a sample
                </span>
                <span
                  className="font-mono text-[11px]"
                  style={{ color: overLimit ? "var(--missing)" : "var(--muted)" }}
                  aria-live="polite"
                >
                  {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_REQUESTS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onLoadSample(sample)}
                    title={sample.shortDesc}
                    className="min-h-[38px] rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:opacity-100"
                    style={{
                      borderColor: "var(--border-strong)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--text)",
                    }}
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer privacy note */}
      <div
        className="border-t px-4 py-2.5 pl-12 text-xs sm:px-5 sm:pl-16"
        style={{ borderColor: "var(--border)", color: "var(--muted)" }}
      >
        Don&apos;t paste secrets or personal data. Text is sent to an AI provider and is not stored on our server.
      </div>
    </section>
  );
}
