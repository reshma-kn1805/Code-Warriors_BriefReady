"use client";

import React, { useState } from "react";
import { buildBriefMarkdown, downloadMarkdown } from "@/lib/export";
import { SOURCE_LABELS, type AnalysisResult, type FieldKey } from "@/lib/types";
import { IconCheck, IconCopy, IconDownload, IconEdit, IconPrint } from "./icons";
import { StatusPill } from "./StatusPill";

interface BriefTabProps {
  analysis: AnalysisResult;
  onUpdateFieldValue: (key: FieldKey, nextValue: string) => void;
  onToggleItemChecked: (itemId: string) => void;
  onNotify: (msg: string) => void;
}

export function BriefTab({
  analysis,
  onUpdateFieldValue,
  onToggleItemChecked,
  onNotify,
}: BriefTabProps) {
  const [editingKey, setEditingKey] = useState<FieldKey | null>(null);
  const [draftValue, setDraftValue] = useState("");

  const confirmedItems = analysis.extractedItems.filter(
    (item) => (item.category === "deliverable" || item.category === "feature") && item.status === "confirmed"
  );

  function startEdit(key: FieldKey, currentValue: string) {
    setEditingKey(key);
    setDraftValue(currentValue === "To be confirmed" ? "" : currentValue);
  }

  function saveEdit(key: FieldKey) {
    const trimmed = draftValue.trim();
    if (!trimmed) {
      setEditingKey(null);
      return;
    }
    onUpdateFieldValue(key, trimmed);
    setEditingKey(null);
  }

  async function handleCopyMarkdown() {
    const md = buildBriefMarkdown(analysis);
    try {
      await navigator.clipboard.writeText(md);
      onNotify("Brief copied as Markdown.");
    } catch {
      onNotify("Copy blocked — use Download .md instead.");
    }
  }

  function handleDownload() {
    const md = buildBriefMarkdown(analysis);
    const slug = analysis.projectType.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    downloadMarkdown(`briefready-${slug}.md`, md);
    onNotify("Downloaded Markdown brief.");
  }

  return (
    <div className="space-y-6">
      {/* Export toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Built strictly from confirmed details. Unsettled fields stay <strong style={{ color: "var(--text)" }}>&ldquo;To be confirmed&rdquo;</strong>.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleCopyMarkdown} className="br-btn-secondary !min-h-[40px] text-xs">
            <IconCopy size={14} />
            <span>Copy Markdown</span>
          </button>
          <button type="button" onClick={handleDownload} className="br-btn-secondary !min-h-[40px] text-xs">
            <IconDownload size={14} />
            <span>Download .md</span>
          </button>
          <button type="button" onClick={() => window.print()} className="br-btn-secondary !min-h-[40px] text-xs">
            <IconPrint size={14} />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Editable Brief Fields */}
      <div className="grid gap-3">
        {analysis.fields.map((field) => {
          const isConfirmed = field.status === "confirmed";
          const sourceText = field.userEdited
            ? "Edited by you"
            : field.chosenByClient
              ? "Client choice"
              : field.fromReply
                ? "Client reply"
                : SOURCE_LABELS[field.source];
          const isEditing = editingKey === field.key;

          return (
            <div
              key={field.key}
              className="br-card p-4 transition-colors"
              style={{
                borderStyle: field.status === "missing" ? "dashed" : "solid",
                borderColor:
                  field.status === "missing"
                    ? "var(--missing-border)"
                    : field.status === "confirmed"
                      ? "var(--border)"
                      : "var(--unclear-border)",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                      {field.label}
                    </h3>
                    <StatusPill status={field.status} animate={field.userEdited || field.chosenByClient} />
                    <span
                      className="mono-label rounded-full px-2 py-0.5"
                      style={{
                        backgroundColor: "var(--surface-3)",
                        color: "var(--muted)",
                      }}
                    >
                      {sourceText}
                    </span>
                    {field.chosenByClient && (
                      <span
                        className="mono-label rounded-full border px-2 py-0.5"
                        style={{
                          color: "var(--confirmed)",
                          borderColor: "var(--confirmed-border)",
                          backgroundColor: "var(--confirmed-tint)",
                        }}
                      >
                        Chosen by client
                      </span>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-3 space-y-2">
                      <label htmlFor={`edit-field-${field.key}`} className="sr-only">
                        Edit {field.label}
                      </label>
                      <textarea
                        id={`edit-field-${field.key}`}
                        rows={2}
                        value={draftValue}
                        onChange={(e) => setDraftValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") setEditingKey(null);
                          if ((e.metaKey || e.ctrlKey) && e.key === "Enter") saveEdit(field.key);
                        }}
                        autoFocus
                        placeholder={`Enter confirmed ${field.label.toLowerCase()}...`}
                        className="w-full rounded-lg border px-3 py-2 text-[16px] sm:text-sm"
                        style={{
                          backgroundColor: "var(--surface-2)",
                          borderColor: "var(--border-strong)",
                          color: "var(--text)",
                        }}
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(field.key)}
                          className="br-btn-primary !min-h-[38px] !px-3.5 !py-1.5 text-xs"
                        >
                          <IconCheck size={13} />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingKey(null)}
                          className="br-btn-secondary !min-h-[38px] !px-3.5 !py-1.5 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p
                      className="mt-2 text-sm leading-relaxed"
                      style={{ color: isConfirmed ? "var(--text)" : "var(--muted)", fontStyle: isConfirmed ? "normal" : "italic" }}
                    >
                      {isConfirmed ? field.value : "To be confirmed"}
                    </p>
                  )}

                  {field.quote && !isEditing && (
                    <p className="mt-2 border-l-2 pl-2.5 text-xs" style={{ borderColor: "var(--border-strong)", color: "var(--muted)" }}>
                      &ldquo;{field.quote}&rdquo;
                    </p>
                  )}
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(field.key, field.value)}
                    className="no-print inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: "var(--border)",
                      backgroundColor: "var(--surface-2)",
                      color: "var(--text)",
                    }}
                  >
                    <IconEdit size={13} />
                    <span>Edit</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Deliverables Checklist (confirmed only) */}
      <div className="br-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-base font-semibold" style={{ color: "var(--text)" }}>
            Deliverables checklist
          </h3>
          <span className="mono-label" style={{ color: "var(--muted)" }}>
            Confirmed items only
          </span>
        </div>

        {confirmedItems.length === 0 ? (
          <p className="text-sm italic" style={{ color: "var(--muted)" }}>
            To be confirmed — no verified deliverables or features have been locked yet. Confirm open items in Review or Interpretation Forks first.
          </p>
        ) : (
          <ul className="space-y-2.5">
            {confirmedItems.map((item) => (
              <li key={item.id}>
                <label className="flex min-h-[40px] cursor-pointer items-start gap-3 rounded-lg border p-2.5 transition-colors hover:opacity-95" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleItemChecked(item.id)}
                    className="mt-0.5 h-4 w-4 accent-[#5B4BEA]"
                  />
                  <div className="min-w-0 flex-1">
                    <span
                      className="text-sm font-medium"
                      style={{
                        color: "var(--text)",
                        textDecoration: item.checked ? "line-through" : "none",
                        opacity: item.checked ? 0.65 : 1,
                      }}
                    >
                      {item.text}
                    </span>
                    {item.quote && (
                      <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                        Verified from quote: &ldquo;{item.quote}&rdquo;
                      </p>
                    )}
                  </div>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
