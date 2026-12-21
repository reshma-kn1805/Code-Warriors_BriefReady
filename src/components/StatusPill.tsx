"use client";

import React from "react";
import { IconAlert, IconCheck, IconQuestion } from "./icons";
import type { Status } from "@/lib/types";

interface StatusPillProps {
  status: Status;
  animate?: boolean;
  labelOverride?: string;
}

export function StatusPill({ status, animate = false, labelOverride }: StatusPillProps) {
  if (status === "confirmed") {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
          animate ? "animate-stamp" : ""
        }`}
        style={{
          color: "var(--confirmed)",
          backgroundColor: "var(--confirmed-tint)",
          borderColor: "var(--confirmed-border)",
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: "var(--confirmed)" }}
          aria-hidden="true"
        />
        <IconCheck size={12} />
        <span>{labelOverride ?? "Confirmed"}</span>
      </span>
    );
  }

  if (status === "unclear") {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
          animate ? "animate-stamp" : ""
        }`}
        style={{
          color: "var(--unclear)",
          backgroundColor: "var(--unclear-tint)",
          borderColor: "var(--unclear-border)",
        }}
      >
        <IconQuestion size={12} />
        <span>{labelOverride ?? "Unclear"}</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-dashed px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{
        color: "var(--missing)",
        backgroundColor: "var(--missing-tint)",
        borderColor: "var(--missing-border)",
      }}
    >
      <IconAlert size={12} />
      <span>{labelOverride ?? "Missing"}</span>
    </span>
  );
}
