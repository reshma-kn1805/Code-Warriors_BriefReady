"use client";

import React, { useSyncExternalStore } from "react";
import { IconMoon, IconSun } from "./icons";

type Theme = "dark" | "paper";

function subscribeTheme(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("storage", onStoreChange);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onStoreChange);
  };
}

function getThemeSnapshot(): Theme {
  const attr = document.documentElement.getAttribute("data-theme");
  return attr === "paper" ? "paper" : "dark";
}

function getServerSnapshot(): Theme {
  return "dark";
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerSnapshot);

  function toggle() {
    const next: Theme = theme === "dark" ? "paper" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("briefready:theme", next);
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to Paper mode" : "Switch to Dark mode"}
      title={theme === "dark" ? "Switch to Paper mode" : "Switch to Dark mode"}
      className="br-btn-secondary !min-h-[40px] !px-3 !py-2 text-xs font-medium whitespace-nowrap"
    >
      {theme === "dark" ? <IconSun size={15} /> : <IconMoon size={15} />}
      {!compact && <span>{theme === "dark" ? "Paper" : "Dark"}</span>}
    </button>
  );
}
