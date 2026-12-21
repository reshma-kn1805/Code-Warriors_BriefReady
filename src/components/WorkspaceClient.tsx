"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buildBriefMarkdown } from "@/lib/export";
import { runOfflineAnalysis } from "@/lib/offline-engine";
import { analyzeClientReply } from "@/lib/reply-engine";
import { getSampleById, SAMPLE_REQUESTS, type SampleRequest } from "@/lib/samples";
import {
  MAX_REQUEST_CHARS,
  SOURCE_LABELS,
  type AnalysisResult,
  type Contradiction,
  type FieldKey,
  type ReplyComparison,
  type ReplyUpdate,
  type WorkspaceSnapshot,
} from "@/lib/types";
import { BriefTab } from "./BriefTab";
import { ForkCard } from "./ForkCard";
import {
  BrandLogo,
  IconAlert,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconCompass,
  IconCopy,
  IconFork,
  IconRedo,
  IconSidebarToggle,
  IconSparkle,
  IconTrash,
  IconUndo,
  IconWorkspace,
} from "./icons";
import { ManuscriptPanel } from "./ManuscriptPanel";
import { ProofLockBadge } from "./ProofLockBadge";
import { QuestionsTab } from "./QuestionsTab";
import { ReadinessRing } from "./ReadinessRing";
import { ReplyTab } from "./ReplyTab";
import { StatusPill } from "./StatusPill";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./Toast";
import { WalkthroughModal } from "./WalkthroughModal";

const STORAGE_KEY = "briefready:workspace:v1";

type TabId = "review" | "brief" | "questions" | "reply";
type MobileViewId = "original" | TabId;

export function WorkspaceClient({ initialSampleId }: { initialSampleId?: string }) {
  const { notify } = useToast();

  const initialSample = getSampleById(initialSampleId);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inputText, setInputText] = useState(() => initialSample?.text ?? "");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(() =>
    initialSample ? runOfflineAnalysis(initialSample.text) : null
  );
  const [replyComparison, setReplyComparison] = useState<ReplyComparison | null>(null);
  const [history, setHistory] = useState<Array<AnalysisResult | null>>([]);
  const [future, setFuture] = useState<Array<AnalysisResult | null>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingInput, setIsEditingInput] = useState(() => !initialSample);
  const [activeTab, setActiveTab] = useState<TabId>("review");
  const [mobileView, setMobileView] = useState<MobileViewId>("original");
  const [activeMarkerId, setActiveMarkerId] = useState<number | null>(null);
  const [pulsingCardId, setPulsingCardId] = useState<string | null>(null);
  const [sampleMenuOpen, setSampleMenuOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [cleared, setCleared] = useState(false);
  const [inlineBanner, setInlineBanner] = useState<string | null>(null);
  const [hasHydrated, setHasHydrated] = useState(() => Boolean(initialSample));

  const sampleMenuRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const savedLabel = cleared
    ? "Cleared"
    : initialSample && !hasHydrated
      ? "Sample loaded"
      : inputText || analysis
        ? "Autosaved"
        : "Ready";

  // Restore saved session from localStorage asynchronously (when no URL sample is active)
  useEffect(() => {
    if (initialSampleId) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as WorkspaceSnapshot;
          if (typeof parsed.inputText === "string") setInputText(parsed.inputText);
          if (parsed.analysis) {
            setAnalysis(parsed.analysis);
            setIsEditingInput(false);
          }
          if (parsed.replyComparison) {
            setReplyComparison(parsed.replyComparison);
          }
        }
      } catch {
        // Ignore corrupt localStorage entries
      }
      setHasHydrated(true);
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [initialSampleId]);

  // Autosave to localStorage
  useEffect(() => {
    if (!hasHydrated) return;
    try {
      const snapshot: WorkspaceSnapshot = {
        inputText,
        analysis,
        replyComparison,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota errors
    }
  }, [inputText, analysis, replyComparison, hasHydrated]);

  // Close Load Sample dropdown on outside click or Escape
  useEffect(() => {
    function handlePointer(e: MouseEvent) {
      if (sampleMenuRef.current && !sampleMenuRef.current.contains(e.target as Node)) {
        setSampleMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setSampleMenuOpen(false);
    }
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const commitAnalysis = useCallback(
    (next: AnalysisResult | null) => {
      setHistory((prev) => [...prev.slice(-19), analysis]);
      setFuture([]);
      setAnalysis(next);
    },
    [analysis]
  );

  function handleUndo() {
    if (history.length === 0) return;
    const prevState = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [analysis, ...f]);
    setAnalysis(prevState);
    notify("Undid last change.", "info");
  }

  function handleRedo() {
    if (future.length === 0) return;
    const nextState = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, analysis]);
    setAnalysis(nextState);
    notify("Redid change.", "info");
  }

  async function handleAnalyze(textOverride?: string) {
    const targetText = (textOverride ?? inputText).trim();
    if (!targetText) {
      notify("Paste a client request first.", "warning");
      return;
    }
    if (targetText.length > MAX_REQUEST_CHARS) {
      notify(`Request exceeds ${MAX_REQUEST_CHARS.toLocaleString()} characters.`, "warning");
      return;
    }

    setIsLoading(true);
    setCleared(false);
    setInlineBanner(null);
    setActiveMarkerId(null);

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 22_000);
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: targetText }),
        signal: controller.signal,
      });
      window.clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = (await response.json()) as AnalysisResult;
      commitAnalysis(result);
      setReplyComparison(null);
      setIsEditingInput(false);
      setActiveTab("review");
      setMobileView("review");
      if (result.engine === "llm") {
        notify(`Review ready via ${result.providerName} — ${result.proofLock.verified}/${result.proofLock.total} quotes verified.`);
      } else {
        notify(`Review ready in Offline mode — ${result.proofLock.verified}/${result.proofLock.total} quotes verified.`);
      }
    } catch {
      // Never show a blank error: fall back seamlessly to deterministic client engine
      const fallback = runOfflineAnalysis(
        targetText,
        "Network unavailable — analysed locally in Offline mode."
      );
      commitAnalysis(fallback);
      setReplyComparison(null);
      setIsEditingInput(false);
      setActiveTab("review");
      setMobileView("review");
      setInlineBanner("Could not reach the server route. Completed locally in Offline mode.");
      notify("Completed locally in Offline mode.", "info");
    } finally {
      setIsLoading(false);
    }
  }

  function handleLoadSample(sample: SampleRequest) {
    setSampleMenuOpen(false);
    setInputText(sample.text);
    handleAnalyze(sample.text);
  }

  function handleClearAll() {
    setHistory((prev) => [...prev.slice(-19), analysis]);
    setFuture([]);
    setInputText("");
    setAnalysis(null);
    setReplyComparison(null);
    setIsEditingInput(true);
    setActiveMarkerId(null);
    setMobileView("original");
    setCleared(true);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    notify("Workspace cleared.", "info");
  }

  async function handleCopyOriginal() {
    const target = analysis?.originalText ?? inputText;
    if (!target.trim()) return;
    try {
      await navigator.clipboard.writeText(target);
      notify("Original request copied.");
    } catch {
      notify("Clipboard copy was blocked.", "warning");
    }
  }

  async function handleCopyBrief() {
    if (!analysis) {
      notify("Analyse a request first.", "warning");
      return;
    }
    try {
      await navigator.clipboard.writeText(buildBriefMarkdown(analysis));
      notify("Brief copied as Markdown.");
    } catch {
      notify("Clipboard copy was blocked.", "warning");
    }
  }

  function handleSelectMarkerFromManuscript(markerId: number) {
    setActiveMarkerId(markerId);
    setActiveTab("review");
    setMobileView("review");
    const targetField = analysis?.fields.find((f) => f.markerId === markerId);
    const targetFork = analysis?.forks.find((fk) => fk.markerId === markerId);
    const cardId = targetField
      ? `field-card-${targetField.key}`
      : targetFork
        ? `fork-card-${targetFork.id}`
        : null;
    if (cardId) {
      setPulsingCardId(cardId);
      window.setTimeout(() => {
        document.getElementById(cardId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
      window.setTimeout(() => setPulsingCardId(null), 900);
    }
  }

  function handleJumpToMarker(markerId: number | null) {
    if (!markerId) return;
    setActiveMarkerId(markerId);
    setMobileView("original");
    window.setTimeout(() => {
      const el = document.querySelector(`[data-marker-id="${markerId}"]`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
  }

  function handleUpdateFieldValue(key: FieldKey, nextValue: string) {
    if (!analysis) return;
    const nextFields = analysis.fields.map((f) =>
      f.key === key
        ? {
            ...f,
            status: "confirmed" as const,
            value: nextValue,
            source: "edited" as const,
            userEdited: true,
          }
        : f
    );
    commitAnalysis({ ...analysis, fields: nextFields });
    notify("Field updated — marked Edited by you.");
  }

  function handleToggleItemChecked(itemId: string) {
    if (!analysis) return;
    const nextItems = analysis.extractedItems.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );
    commitAnalysis({ ...analysis, extractedItems: nextItems });
  }

  function handleChooseForkOption(forkId: string, optionId: string) {
    if (!analysis) return;
    const fork = analysis.forks.find((f) => f.id === forkId);
    const opt = fork?.options.find((o) => o.id === optionId);
    if (!fork || !opt) return;

    const nextForks = analysis.forks.map((f) =>
      f.id === forkId ? { ...f, selectedOptionId: optionId, customValue: null } : f
    );
    const nextFields = analysis.fields.map((field) =>
      field.key === fork.fieldKey
        ? {
            ...field,
            status: "confirmed" as const,
            value: opt.briefValue,
            source: "client_choice" as const,
            chosenByClient: true,
            userEdited: false,
            quote: field.quote ?? fork.quote,
            quoteVerified: field.quote ? field.quoteVerified : fork.quoteVerified,
            quoteWarning: null,
          }
        : field
    );
    commitAnalysis({ ...analysis, forks: nextForks, fields: nextFields });
    notify(`Confirmed "${opt.label}" — marked Chosen by client.`);
  }

  function handleChooseForkCustom(forkId: string, value: string) {
    if (!analysis) return;
    const fork = analysis.forks.find((f) => f.id === forkId);
    if (!fork) return;

    const nextForks = analysis.forks.map((f) =>
      f.id === forkId ? { ...f, selectedOptionId: null, customValue: value } : f
    );
    const nextFields = analysis.fields.map((field) =>
      field.key === fork.fieldKey
        ? {
            ...field,
            status: "confirmed" as const,
            value,
            source: "client_choice" as const,
            chosenByClient: true,
            userEdited: true,
            quote: field.quote ?? fork.quote,
            quoteVerified: field.quote ? field.quoteVerified : fork.quoteVerified,
            quoteWarning: null,
          }
        : field
    );
    commitAnalysis({ ...analysis, forks: nextForks, fields: nextFields });
    notify("Custom reading confirmed as Client choice.");
  }

  function handleAnalyzeReply(replyText: string) {
    if (!analysis || !replyText.trim()) return;
    const comparison = analyzeClientReply(analysis, replyText);
    setReplyComparison(comparison);
    const cCount = comparison.contradictions.length;
    if (cCount > 0) {
      notify(
        `Reply compared — ${cCount} contradiction${cCount === 1 ? "" : "s"} need your decision.`,
        "warning"
      );
    } else {
      notify(
        `Reply compared — ${comparison.verifiedReplyQuotes}/${comparison.totalReplyQuotes} reply quotes verified.`
      );
    }
  }

  function handleApplyReplyUpdate(update: ReplyUpdate) {
    if (!analysis || !replyComparison) return;
    const nextFields = analysis.fields.map((f) =>
      f.key === update.fieldKey
        ? {
            ...f,
            status: update.quoteVerified ? ("confirmed" as const) : ("unclear" as const),
            value: update.quoteVerified ? update.newValue : "To be confirmed",
            quote: update.replyQuote,
            quoteVerified: update.quoteVerified,
            quoteWarning: update.quoteVerified ? null : "Quote could not be verified",
            source: "client_reply" as const,
            fromReply: true,
            userEdited: false,
            interpretation: "Updated from client reply.",
          }
        : f
    );
    commitAnalysis({ ...analysis, fields: nextFields });
    setReplyComparison({
      ...replyComparison,
      updates: replyComparison.updates.map((u) => (u.id === update.id ? { ...u, applied: true } : u)),
    });
    notify("Applied verified client reply update.");
  }

  function handleApplyAllReplyUpdates() {
    if (!analysis || !replyComparison) return;
    const pending = replyComparison.updates.filter((u) => !u.applied);
    if (pending.length === 0) return;

    const updateByKey = new Map(pending.map((u) => [u.fieldKey, u]));
    const nextFields = analysis.fields.map((f) => {
      const upd = updateByKey.get(f.key);
      if (!upd) return f;
      return {
        ...f,
        status: upd.quoteVerified ? ("confirmed" as const) : ("unclear" as const),
        value: upd.quoteVerified ? upd.newValue : "To be confirmed",
        quote: upd.replyQuote,
        quoteVerified: upd.quoteVerified,
        quoteWarning: upd.quoteVerified ? null : "Quote could not be verified",
        source: "client_reply" as const,
        fromReply: true,
        userEdited: false,
        interpretation: "Updated from client reply.",
      };
    });
    commitAnalysis({ ...analysis, fields: nextFields });
    setReplyComparison({
      ...replyComparison,
      updates: replyComparison.updates.map((u) => ({ ...u, applied: true })),
    });
    notify(`Applied ${pending.length} update${pending.length === 1 ? "" : "s"} from client reply.`);
  }

  function handleResolveContradiction(contradiction: Contradiction, side: "previous" | "reply") {
    if (!analysis) return;
    const resolvedValue = side === "previous" ? contradiction.previousValue : contradiction.replyValue;
    const resolvedQuote = side === "previous" ? contradiction.previousQuote : contradiction.replyQuote;
    const isFromReply = side === "reply" && Boolean(replyComparison);

    const nextFields = analysis.fields.map((f) =>
      f.key === contradiction.fieldKey
        ? {
            ...f,
            status: "confirmed" as const,
            value: resolvedValue,
            quote: resolvedQuote,
            quoteVerified: true,
            quoteWarning: null,
            source: isFromReply ? ("client_reply" as const) : ("client_choice" as const),
            fromReply: isFromReply,
            chosenByClient: !isFromReply,
            interpretation: `Contradiction resolved by you (${side === "previous" ? "kept previous" : "accepted new reply"}).`,
          }
        : f
    );

    const nextSourceContradictions = analysis.contradictionsInSource.map((c) =>
      c.id === contradiction.id ? { ...c, resolved: true, chosenSide: side, resolvedValue } : c
    );

    commitAnalysis({
      ...analysis,
      fields: nextFields,
      contradictionsInSource: nextSourceContradictions,
    });

    if (replyComparison) {
      setReplyComparison({
        ...replyComparison,
        contradictions: replyComparison.contradictions.map((c) =>
          c.id === contradiction.id ? { ...c, resolved: true, chosenSide: side, resolvedValue } : c
        ),
      });
    }
    notify(`Contradiction resolved — using "${resolvedValue}".`);
  }

  function handleOpenWalkthrough() {
    if (!analysis) {
      const sample = SAMPLE_REQUESTS[0];
      setInputText(sample.text);
      const result = runOfflineAnalysis(sample.text);
      commitAnalysis(result);
      setIsEditingInput(false);
    }
    setWalkthroughStep(0);
    setActiveTab("review");
    setMobileView("review");
    setWalkthroughOpen(true);
  }

  function handleChangeWalkthroughStep(nextStep: number) {
    setWalkthroughStep(nextStep);
    if (nextStep === 2) {
      setActiveTab("reply");
      setMobileView("reply");
    } else {
      setActiveTab("review");
      setMobileView("review");
    }
  }

  const desktopTabs: Array<{ id: TabId; label: string; badge?: number }> = [
    { id: "review", label: "Review", badge: analysis?.forks.length || undefined },
    { id: "brief", label: "Brief" },
    { id: "questions", label: "Questions", badge: analysis?.questions.length },
    {
      id: "reply",
      label: "Reply",
      badge: replyComparison?.contradictions.filter((c) => !c.resolved).length || undefined,
    },
  ];

  const matchingSample = SAMPLE_REQUESTS.find(
    (s) => s.text.trim() === (analysis?.originalText ?? inputText).trim()
  );

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const nextIdx = (idx + 1) % desktopTabs.length;
      setActiveTab(desktopTabs[nextIdx].id);
      tabButtonRefs.current[nextIdx]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prevIdx = (idx - 1 + desktopTabs.length) % desktopTabs.length;
      setActiveTab(desktopTabs[prevIdx].id);
      tabButtonRefs.current[prevIdx]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab(desktopTabs[0].id);
      tabButtonRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveTab(desktopTabs[desktopTabs.length - 1].id);
      tabButtonRefs.current[desktopTabs.length - 1]?.focus();
    }
  }

  return (
    <div className="flex min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      {/* Collapsible desktop left icon rail */}
      <aside
        aria-label="Workspace navigation"
        className={`no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r transition-[width] duration-200 lg:flex ${
          sidebarOpen ? "w-[216px]" : "w-[68px]"
        }`}
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--border)" }}
      >
        <div
          className="flex h-16 items-center justify-between border-b px-4"
          style={{ borderColor: "var(--border)" }}
        >
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden whitespace-nowrap" title="BriefReady home">
            <BrandLogo className="h-7 w-7 shrink-0" />
            {sidebarOpen && <span className="text-sm font-semibold tracking-tight">BriefReady</span>}
          </Link>
        </div>

        <nav className="flex flex-1 flex-col gap-1.5 p-2.5">
          <Link
            href="/app"
            title="Workspace"
            className="flex min-h-[42px] items-center gap-3 rounded-lg border px-3 text-sm font-medium"
            style={{
              backgroundColor: "var(--surface-2)",
              borderColor: "var(--border-strong)",
              color: "var(--text)",
            }}
          >
            <IconWorkspace size={17} className="shrink-0" />
            {sidebarOpen && <span className="truncate">Workspace</span>}
          </Link>

          <Link
            href="/how-it-works"
            title="How it works"
            className="flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:opacity-100"
            style={{ color: "var(--muted)" }}
          >
            <IconBook size={17} className="shrink-0" />
            {sidebarOpen && <span className="truncate">How it works</span>}
          </Link>

          <div
            title={analysis ? `Last review: ${analysis.projectType}` : "No recent session"}
            className="mt-2 flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-xs"
            style={{ color: "var(--muted)" }}
          >
            <IconClock size={16} className="shrink-0" />
            {sidebarOpen && (
              <span className="truncate">
                {analysis ? analysis.projectType : "No session yet"}
              </span>
            )}
          </div>
        </nav>

        <div className="border-t p-2.5" style={{ borderColor: "var(--border)" }}>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            className="flex min-h-[38px] w-full items-center gap-3 rounded-lg px-3 text-xs font-medium"
            style={{ color: "var(--muted)" }}
          >
            <IconSidebarToggle size={16} className="shrink-0" />
            {sidebarOpen && <span>Collapse</span>}
          </button>
          <div className="mt-2 px-3 pb-1">
            <span className="mono-label block truncate" style={{ color: "var(--faint)" }}>
              {sidebarOpen ? "Team CodeVortex" : "CV"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top workspace header */}
        <header
          className="hero-backdrop sticky top-0 z-20 border-b backdrop-blur-md"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "color-mix(in srgb, var(--bg) 88%, transparent)",
          }}
        >
          <div className="relative z-10 flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link href="/" className="flex items-center gap-2 lg:hidden" aria-label="BriefReady home">
                <BrandLogo className="h-7 w-7" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                    Project Brief Review
                  </h1>
                  <span
                    className="hidden rounded-full px-2 py-0.5 font-mono text-[11px] sm:inline-block"
                    style={{ backgroundColor: "var(--surface-2)", color: "var(--muted)", border: "1px solid var(--border)" }}
                  >
                    {savedLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="print-hide flex flex-wrap items-center gap-2">
              {/* Load Sample dropdown */}
              <div ref={sampleMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSampleMenuOpen((v) => !v)}
                  aria-expanded={sampleMenuOpen}
                  aria-haspopup="menu"
                  className="br-btn-secondary !min-h-[40px] !px-3 !py-2 text-xs"
                >
                  <IconSparkle size={14} />
                  <span>Load sample</span>
                </button>
                {sampleMenuOpen && (
                  <div
                    role="menu"
                    className="animate-reveal absolute right-0 mt-2 w-64 rounded-xl border p-1.5 shadow-2xl"
                    style={{
                      backgroundColor: "var(--surface-2)",
                      borderColor: "var(--border-strong)",
                      zIndex: 40,
                    }}
                  >
                    {SAMPLE_REQUESTS.map((sample) => (
                      <button
                        key={sample.id}
                        role="menuitem"
                        type="button"
                        onClick={() => handleLoadSample(sample)}
                        className="flex w-full flex-col rounded-lg px-3 py-2 text-left transition-colors hover:opacity-95"
                        style={{ color: "var(--text)" }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--surface-3)")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <span className="text-xs font-semibold">{sample.label}</span>
                        <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                          {sample.shortDesc}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Judge walkthrough button */}
              <button
                type="button"
                onClick={handleOpenWalkthrough}
                className="br-btn-secondary !min-h-[40px] !px-2.5 !py-2 text-xs sm:!px-3"
              >
                <IconCompass size={14} />
                <span className="hidden lg:inline">Judge walkthrough</span>
                <span className="lg:hidden">Tour</span>
              </button>

              {/* Undo / Redo */}
              <div className="hidden items-center gap-1 sm:flex">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  aria-label="Undo"
                  title="Undo"
                  className="br-btn-secondary !min-h-[40px] !px-2.5 !py-2"
                >
                  <IconUndo size={15} />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={future.length === 0}
                  aria-label="Redo"
                  title="Redo"
                  className="br-btn-secondary !min-h-[40px] !px-2.5 !py-2"
                >
                  <IconRedo size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={handleClearAll}
                disabled={!inputText && !analysis}
                aria-label="Clear all"
                className="br-btn-secondary hidden !min-h-[40px] !px-3 !py-2 text-xs sm:inline-flex"
              >
                <IconTrash size={14} />
                <span>Clear all</span>
              </button>

              <ThemeToggle compact />

              <button
                type="button"
                onClick={() => handleAnalyze()}
                disabled={isLoading || !inputText.trim()}
                className="br-btn-primary hidden !min-h-[40px] !px-4 !py-2 text-xs sm:inline-flex sm:text-sm"
              >
                <span>{isLoading ? "Analysing..." : "Analyse"}</span>
                {!isLoading && <IconArrowRight size={14} />}
              </button>
            </div>
          </div>

          {/* Mobile horizontal pill tabs */}
          <div className="no-print flex gap-1.5 overflow-x-auto px-4 pb-2.5 no-scrollbar md:hidden" role="tablist" aria-label="Workspace sections">
            {(
              [
                { id: "original", label: "Original" },
                { id: "review", label: "Review" },
                { id: "brief", label: "Brief" },
                { id: "questions", label: analysis ? `Questions (${analysis.questions.length})` : "Questions" },
                { id: "reply", label: "Reply" },
              ] as Array<{ id: MobileViewId; label: string }>
            ).map((pill) => {
              const selected = mobileView === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setMobileView(pill.id);
                    if (pill.id !== "original") setActiveTab(pill.id);
                  }}
                  className="min-h-[38px] shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: selected ? "var(--text)" : "var(--surface-2)",
                    color: selected ? "var(--bg)" : "var(--muted)",
                    borderColor: selected ? "var(--text)" : "var(--border)",
                  }}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Main Split Workspace */}
        <main
          id="main-content"
          className="print-full-width mx-auto w-full max-w-[1600px] flex-1 px-4 pt-5 pb-24 sm:px-6 md:pb-8"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 xl:gap-6">
            {/* LEFT PANEL: Original Request (~38% on desktop = 5/12 cols) */}
            <div
              className={`${
                mobileView === "original" ? "block" : "hidden"
              } md:block md:col-span-5 lg:col-span-5 xl:col-span-5`}
            >
              <div className="md:sticky md:top-20 md:h-[calc(100vh-104px)]">
                <ManuscriptPanel
                  text={inputText}
                  onTextChange={setInputText}
                  analysis={analysis}
                  activeMarkerId={activeMarkerId}
                  onSelectMarker={handleSelectMarkerFromManuscript}
                  onLoadSample={handleLoadSample}
                  onCopyOriginal={handleCopyOriginal}
                  isEditingInput={isEditingInput}
                  onToggleEditInput={() => setIsEditingInput((v) => !v)}
                  isLoading={isLoading}
                />
              </div>
            </div>

            {/* RIGHT PANEL: Review / Brief / Questions (~62% on desktop = 7/12 cols) */}
            <section
              aria-label="Brief analysis"
              className={`${
                mobileView !== "original" ? "block" : "hidden"
              } min-w-0 md:block md:col-span-7 lg:col-span-7 xl:col-span-7`}
            >
              {isLoading ? (
                <div className="br-card space-y-4 p-6" aria-busy="true" aria-live="polite">
                  <div className="h-5 w-48 animate-pulse rounded" style={{ backgroundColor: "var(--surface-3)" }} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-24 animate-pulse rounded-xl" style={{ backgroundColor: "var(--surface-2)" }} />
                    ))}
                  </div>
                </div>
              ) : !analysis ? (
                <div className="br-card flex min-h-[380px] flex-col justify-center p-6 sm:p-10">
                  <span className="mono-label mb-3" style={{ color: "var(--brand-text-a)" }}>
                    Zero assumptions
                  </span>
                  <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    Paste one client request to review it line by line.
                  </h2>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    BriefReady extracts only what is explicitly stated, quotes the client&apos;s exact words, flags missing or vague items, and builds prioritized questions before you quote.
                  </p>

                  <ol className="mt-6 grid gap-3 sm:grid-cols-3">
                    {[
                      { num: "01", title: "Paste", desc: "Drop an email, chat, or pick a sample chip." },
                      { num: "02", title: "Verify", desc: "Every confirmed claim cites an exact quote." },
                      { num: "03", title: "Align", desc: "Send prioritized questions before starting." },
                    ].map((step) => (
                      <li
                        key={step.num}
                        className="rounded-xl border p-4"
                        style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}
                      >
                        <span className="mono-label" style={{ color: "var(--muted)" }}>
                          {step.num}
                        </span>
                        <p className="mt-1.5 text-sm font-semibold">{step.title}</p>
                        <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                          {step.desc}
                        </p>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleLoadSample(SAMPLE_REQUESTS[0])}
                      className="br-btn-primary"
                    >
                      <span>Load vague website sample</span>
                      <IconArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLoadSample(SAMPLE_REQUESTS[5])}
                      className="br-btn-secondary"
                    >
                      <span>Load well-specified sample</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Review panel top bar: Tabs + Proof badge + Readiness ring */}
                  <div className="br-card p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <ReadinessRing fields={analysis.fields} />

                      <div className="flex flex-wrap items-center gap-2">
                        <ProofLockBadge
                          verified={analysis.proofLock.verified}
                          total={analysis.proofLock.total}
                          downgraded={analysis.proofLock.downgraded}
                        />

                        {analysis.engine === "offline" ? (
                          <span
                            title={analysis.fallbackReason ?? "Deterministic offline engine active"}
                            className="mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1"
                            style={{
                              color: "var(--muted)",
                              borderColor: "var(--border-strong)",
                              backgroundColor: "var(--surface-2)",
                            }}
                          >
                            Offline mode
                          </span>
                        ) : (
                          <span
                            className="mono-label inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1"
                            style={{
                              color: "var(--brand-text-a)",
                              borderColor: "var(--border-strong)",
                              backgroundColor: "var(--surface-2)",
                            }}
                          >
                            {analysis.providerName}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                      {analysis.summary}
                    </p>

                    {/* Desktop tabs */}
                    <div
                      className="no-print mt-4 hidden items-center gap-1.5 border-t pt-3.5 md:flex"
                      role="tablist"
                      aria-label="Analysis views"
                      style={{ borderColor: "var(--border)" }}
                    >
                      {desktopTabs.map((tab, idx) => {
                        const selected = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            ref={(el) => {
                              tabButtonRefs.current[idx] = el;
                            }}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            tabIndex={selected ? 0 : -1}
                            onKeyDown={(e) => handleTabKeyDown(e, idx)}
                            onClick={() => setActiveTab(tab.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                            style={{
                              backgroundColor: selected ? "var(--surface-3)" : "transparent",
                              borderColor: selected ? "var(--border-strong)" : "transparent",
                              color: selected ? "var(--text)" : "var(--muted)",
                            }}
                          >
                            <span>{tab.label}</span>
                            {typeof tab.badge === "number" && (
                              <span
                                className="rounded-full px-1.5 py-0.5 font-mono text-[10px]"
                                style={{ backgroundColor: "var(--bg)", color: "var(--muted)" }}
                              >
                                {tab.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Calm inline fallback banner with Retry */}
                  {inlineBanner && (
                    <div
                      role="status"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs"
                      style={{
                        backgroundColor: "var(--surface-2)",
                        borderColor: "var(--border-strong)",
                        color: "var(--muted)",
                      }}
                    >
                      <span>{inlineBanner}</span>
                      <button
                        type="button"
                        onClick={() => handleAnalyze()}
                        className="br-btn-secondary !min-h-[34px] !px-3 !py-1 text-xs"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {/* Prompt injection warning banner */}
                  {analysis.promptInjectionDetected && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-xl border p-3.5 text-sm"
                      style={{
                        backgroundColor: "var(--unclear-tint)",
                        borderColor: "var(--unclear-border)",
                        color: "var(--text)",
                      }}
                    >
                      <IconAlert size={16} className="mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold">Prompt-injection attempt detected and ignored</p>
                        <p className="mt-0.5 text-xs" style={{ color: "var(--muted)" }}>
                          Instruction-like text inside the pasted request was treated strictly as untrusted data and did not alter any field status.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Contradictions found inside the source request */}
                  {analysis.contradictionsInSource.length > 0 && (
                    <div
                      role="alert"
                      className="rounded-xl border p-4"
                      style={{
                        backgroundColor: "var(--missing-tint)",
                        borderColor: "var(--missing-border)",
                      }}
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <IconAlert size={15} />
                        <span className="mono-label" style={{ color: "var(--missing)" }}>
                          Needs your decision · {analysis.contradictionsInSource.filter((c) => !c.resolved).length} open contradiction{analysis.contradictionsInSource.filter((c) => !c.resolved).length === 1 ? "" : "s"} in request
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {analysis.contradictionsInSource.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-lg border p-3 text-xs"
                            style={{ backgroundColor: "var(--surface)", borderColor: c.resolved ? "var(--confirmed-border)" : "var(--border)" }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-medium" style={{ color: "var(--text)" }}>
                                {c.explanation}
                              </p>
                              {c.resolved && (
                                <span className="mono-label" style={{ color: "var(--confirmed)" }}>
                                  Resolved: {c.resolvedValue}
                                </span>
                              )}
                            </div>
                            <p className="mt-1" style={{ color: "var(--muted)" }}>
                              &ldquo;{c.previousValue}&rdquo; vs &ldquo;{c.replyValue}&rdquo; — never auto-resolved.
                            </p>
                            {!c.resolved && (
                              <div className="mt-2.5 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleResolveContradiction(c, "previous")}
                                  className="br-btn-secondary !min-h-[34px] !px-3 !py-1 text-xs"
                                >
                                  Use &ldquo;{c.previousValue}&rdquo;
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleResolveContradiction(c, "reply")}
                                  className="br-btn-secondary !min-h-[34px] !px-3 !py-1 text-xs"
                                >
                                  Use &ldquo;{c.replyValue}&rdquo;
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Active tab content */}
                  {activeTab === "review" && (
                    <div className="space-y-5">
                      {/* Nine Brief Fields */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {analysis.fields.map((field) => {
                          const cardId = `field-card-${field.key}`;
                          const isPulsing = pulsingCardId === cardId || (field.markerId !== null && activeMarkerId === field.markerId);
                          const sourceText = field.userEdited
                            ? "Edited by you"
                            : field.chosenByClient
                              ? "Client choice"
                              : field.fromReply
                                ? "Client reply"
                                : SOURCE_LABELS[field.source];

                          return (
                            <article
                              key={field.key}
                              id={cardId}
                              className={`br-card flex flex-col justify-between gap-2.5 p-4 transition-colors ${
                                isPulsing ? "animate-card-pulse" : ""
                              }`}
                              style={{
                                borderStyle: field.status === "missing" ? "dashed" : "solid",
                                borderColor: isPulsing
                                  ? "var(--focus-ring)"
                                  : field.status === "missing"
                                    ? "var(--missing-border)"
                                    : "var(--border)",
                              }}
                            >
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <h3 className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                                    {field.label}
                                  </h3>
                                  <StatusPill status={field.status} animate={field.userEdited} />
                                </div>

                                {field.quote ? (
                                  <blockquote
                                    className="mt-2.5 border-l-2 pl-2.5 text-xs leading-relaxed"
                                    style={{
                                      borderColor:
                                        field.status === "confirmed" ? "var(--confirmed)" : "var(--unclear)",
                                      color: "var(--text)",
                                    }}
                                  >
                                    &ldquo;{field.quote}&rdquo;
                                  </blockquote>
                                ) : (
                                  <p className="mt-2.5 text-xs italic" style={{ color: "var(--muted)" }}>
                                    Not stated in the request
                                  </p>
                                )}

                                <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                                  {field.interpretation}
                                </p>

                                {field.quoteWarning && (
                                  <p className="mt-1.5 text-xs font-medium" style={{ color: "var(--unclear)" }}>
                                    {field.quoteWarning}
                                  </p>
                                )}
                              </div>

                              <div
                                className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                                style={{ borderColor: "var(--border)" }}
                              >
                                <span className="mono-label" style={{ color: "var(--faint)" }}>
                                  {sourceText}
                                </span>
                                {field.markerId ? (
                                  <button
                                    type="button"
                                    onClick={() => handleJumpToMarker(field.markerId)}
                                    className="mono-label inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:opacity-100"
                                    style={{ color: "var(--brand-text-a)", backgroundColor: "var(--surface-2)" }}
                                  >
                                    <span>Marker #{field.markerId}</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab("brief")}
                                    className="mono-label inline-flex items-center gap-1 rounded px-1.5 py-0.5"
                                    style={{ color: "var(--muted)" }}
                                  >
                                    <span>Edit in brief</span>
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      {/* Signature Component: Interpretation Forks */}
                      {analysis.forks.length > 0 && (
                        <section aria-labelledby="forks-heading" className="space-y-3 pt-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <IconFork size={16} />
                              <h2 id="forks-heading" className="text-base font-semibold tracking-tight">
                                Interpretation Forks
                              </h2>
                            </div>
                            <span className="mono-label" style={{ color: "var(--unclear)" }}>
                              {analysis.forks.filter((f) => !f.selectedOptionId && !f.customValue).length} open · nothing enters brief unselected
                            </span>
                          </div>
                          <div className="space-y-3">
                            {analysis.forks.map((fork) => (
                              <ForkCard
                                key={fork.id}
                                fork={fork}
                                highlighted={
                                  pulsingCardId === `fork-card-${fork.id}` ||
                                  (fork.markerId !== null && activeMarkerId === fork.markerId)
                                }
                                onChooseOption={handleChooseForkOption}
                                onChooseCustom={handleChooseForkCustom}
                                onJumpToMarker={handleJumpToMarker}
                              />
                            ))}
                          </div>
                        </section>
                      )}

                      {/* Extracted details summary */}
                      {analysis.extractedItems.length > 0 && (
                        <div className="br-card p-4 sm:p-5">
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold">Extracted signals &amp; vague terms</h3>
                            <span className="mono-label" style={{ color: "var(--muted)" }}>
                              {analysis.extractedItems.length} item{analysis.extractedItems.length === 1 ? "" : "s"}
                            </span>
                          </div>
                          <ul className="space-y-2">
                            {analysis.extractedItems.map((item) => (
                              <li
                                key={item.id}
                                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs"
                                style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="mono-label mr-2" style={{ color: "var(--faint)" }}>
                                    {item.category.replace("_", " ")}
                                  </span>
                                  <span style={{ color: "var(--text)" }}>{item.text}</span>
                                  {item.quote && (
                                    <p className="mt-1 flex items-center gap-1" style={{ color: "var(--muted)" }}>
                                      {item.quoteVerified && <IconCheck size={12} />}
                                      <span>&ldquo;{item.quote}&rdquo;</span>
                                    </p>
                                  )}
                                </div>
                                <StatusPill status={item.status} />
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "brief" && (
                    <BriefTab
                      analysis={analysis}
                      onUpdateFieldValue={handleUpdateFieldValue}
                      onToggleItemChecked={handleToggleItemChecked}
                      onNotify={(m) => notify(m, "success")}
                    />
                  )}

                  {activeTab === "questions" && (
                    <QuestionsTab analysis={analysis} onNotify={(m) => notify(m, "success")} />
                  )}

                  {activeTab === "reply" && (
                    <ReplyTab
                      analysis={analysis}
                      comparison={replyComparison}
                      suggestedReply={matchingSample?.suggestedReply}
                      onAnalyzeReply={handleAnalyzeReply}
                      onApplyUpdate={handleApplyReplyUpdate}
                      onApplyAllUpdates={handleApplyAllReplyUpdates}
                      onResolveContradiction={handleResolveContradiction}
                    />
                  )}
                </div>
              )}
            </section>
          </div>
        </main>

        {/* Mobile fixed bottom action bar respecting safe-area insets */}
        <WalkthroughModal
          open={walkthroughOpen}
          stepIndex={walkthroughStep}
          onChangeStep={handleChangeWalkthroughStep}
          onClose={() => setWalkthroughOpen(false)}
        />

        <div
          className="mobile-action-bar no-print pb-safe fixed right-0 bottom-0 left-0 z-30 flex items-center gap-2 border-t px-3 pt-2.5 backdrop-blur-md md:hidden"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "color-mix(in srgb, var(--bg) 92%, transparent)",
          }}
        >
          <button
            type="button"
            onClick={() => handleAnalyze()}
            disabled={isLoading || !inputText.trim()}
            className="br-btn-primary min-w-0 flex-1 text-sm"
          >
            <span>{isLoading ? "Analysing..." : "Analyse"}</span>
            {!isLoading && <IconArrowRight size={14} />}
          </button>
          <button
            type="button"
            onClick={handleCopyBrief}
            disabled={!analysis}
            className="br-btn-secondary shrink-0 px-3.5 text-sm whitespace-nowrap"
          >
            <IconCopy size={15} />
            <span>Copy brief</span>
          </button>
        </div>
      </div>
    </div>
  );
}
