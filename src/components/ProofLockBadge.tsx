"use client";

import React, { useEffect, useRef, useState } from "react";
import { IconShield } from "./icons";

interface ProofLockBadgeProps {
  verified: number;
  total: number;
  downgraded?: number;
}

/**
 * Calm Proof Lock badge showing exact-substring verification ratio,
 * with an accessible hover/focus/click tooltip explaining its guarantee and limit.
 */
export function ProofLockBadge({ verified, total, downgraded = 0 }: ProofLockBadgeProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const allClean = downgraded === 0 && verified === total;

  return (
    <div
      ref={wrapperRef}
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-describedby="proof-lock-tooltip"
        className="mono-label inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 transition-colors"
        style={{
          color: allClean ? "var(--confirmed)" : "var(--unclear)",
          borderColor: allClean ? "var(--confirmed-border)" : "var(--unclear-border)",
          backgroundColor: allClean ? "var(--confirmed-tint)" : "var(--unclear-tint)",
        }}
      >
        <IconShield size={13} />
        <span>
          Verified {verified}/{total} quotes
        </span>
      </button>

      {open && (
        <div
          id="proof-lock-tooltip"
          role="tooltip"
          className="animate-reveal absolute right-0 z-40 mt-2 w-72 rounded-xl border p-3.5 text-left text-xs leading-relaxed shadow-xl sm:w-80"
          style={{
            backgroundColor: "var(--surface-2)",
            borderColor: "var(--border-strong)",
            color: "var(--text)",
          }}
        >
          <p className="font-semibold">Proof Lock verification</p>
          <p className="mt-1" style={{ color: "var(--muted)" }}>
            Verification proves the exact wording exists in the source text (whitespace-normalised) — not that the interpretation is correct, so you still decide.
          </p>
          {downgraded > 0 && (
            <p className="mt-2 font-medium" style={{ color: "var(--unclear)" }}>
              {downgraded} claim{downgraded === 1 ? " was" : "s were"} downgraded to Unclear because the cited quote could not be verified.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
