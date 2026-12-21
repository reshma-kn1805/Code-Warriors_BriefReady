"use client";

import React from "react";
import { IconPrint } from "./icons";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="br-btn-secondary no-print !min-h-[40px] text-xs"
    >
      <IconPrint size={14} />
      <span className="hidden sm:inline">Print / Save PDF</span>
    </button>
  );
}
