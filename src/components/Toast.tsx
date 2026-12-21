"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { IconAlert, IconCheck, IconClose } from "./icons";

type ToastKind = "success" | "info" | "warning";

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback((message: string, kind: ToastKind = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        className="toast-region no-print pointer-events-none fixed right-4 bottom-20 z-50 flex flex-col gap-2 md:bottom-5"
        aria-live="polite"
        aria-atomic="true"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="animate-reveal pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-lg"
            style={{
              backgroundColor: "var(--surface-2)",
              borderColor:
                toast.kind === "success"
                  ? "var(--confirmed-border)"
                  : toast.kind === "warning"
                    ? "var(--unclear-border)"
                    : "var(--border-strong)",
              color: "var(--text)",
            }}
          >
            <span
              className="shrink-0"
              style={{
                color:
                  toast.kind === "success"
                    ? "var(--confirmed)"
                    : toast.kind === "warning"
                      ? "var(--unclear)"
                      : "var(--muted)",
              }}
            >
              {toast.kind === "success" ? <IconCheck size={15} /> : <IconAlert size={15} />}
            </span>
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 opacity-70 hover:opacity-100"
              style={{ color: "var(--muted)" }}
            >
              <IconClose size={13} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
