import type { Metadata } from "next";
import Link from "next/link";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { BrandLogo, IconArrowRight, IconFork, IconReply, IconShield } from "@/components/icons";
import { PrintButton } from "@/components/PrintButton";
import { ThemeToggle } from "@/components/ThemeToggle";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "Architecture, Proof Lock verification, Interpretation Forks, Reply Loop, AI disclosure, testing summary, and roadmap for BriefReady.",
};

const DISCLOSURE_ROWS = [
  {
    layer: "Runtime AI analysis",
    tool: "Optional Gemini / Anthropic / OpenAI API",
    purpose: "Extracts structured JSON brief fields, vague terms, and client questions from delimited untrusted text.",
  },
  {
    layer: "Deterministic fallback",
    tool: "Built-in offline lexicon (50+ terms) + regex",
    purpose: "Runs automatically with zero API key, rate limits, timeouts, or invalid LLM JSON.",
  },
  {
    layer: "Verification guard",
    tool: "TypeScript Proof Lock + Zod v4",
    purpose: "Validates JSON shape and confirms every Confirmed quote is a verbatim substring of the source.",
  },
  {
    layer: "Development tools",
    tool: "AI coding assistant (Gemini), Next.js 16, Tailwind v4, Vitest",
    purpose: "Used to architect, implement, test, and refine UI components and core extraction engines.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      <header
        className="no-print sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "color-mix(in srgb, var(--bg) 86%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <BrandLogo className="h-7 w-7" />
            <span>BriefReady</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <PrintButton />
            <ThemeToggle compact />
            <Link href="/app" className="br-btn-primary !min-h-[40px] !px-3.5 !py-2 text-xs whitespace-nowrap sm:!px-4 sm:text-sm">
              <span className="sm:hidden">Workspace</span>
              <span className="hidden sm:inline">Open workspace</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        <section>
          <span className="mono-label" style={{ color: "var(--brand-text-a)" }}>
            Judge overview · Team CodeVortex
          </span>
          <h1
            className="mt-3 font-semibold tracking-[-0.04em]"
            style={{ fontSize: "clamp(2rem, 4.5vw, 3.5rem)", lineHeight: 1.08 }}
          >
            How BriefReady prevents silent assumptions.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed" style={{ color: "var(--muted)" }}>
            Every client request passes through strict input limits, prompt-injection delimiters, Zod schema validation, exact-quote Proof Lock verification, and a deterministic offline fallback — so the app never invents facts and never shows a blank error.
          </p>
        </section>

        {/* Architecture Diagram */}
        <section aria-labelledby="arch-heading" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="arch-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
              Verification pipeline architecture
            </h2>
            <span className="mono-label" style={{ color: "var(--muted)" }}>
              Zero content stored or logged
            </span>
          </div>
          <ArchitectureDiagram />
        </section>

        {/* Three differentiators */}
        <section aria-labelledby="diff-heading" className="space-y-4">
          <h2 id="diff-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            The three differentiators
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                icon: <IconFork size={17} />,
                color: "var(--unclear)",
                title: "1. Interpretation Forks",
                body: "Vague words like \"modern\", \"simple\", \"ASAP\", and \"etc.\" generate 2–3 readings labelled POSSIBLE READING, NOT A FACT with scope and time impacts. Choosing one marks the field Confirmed with source Client choice; nothing enters unselected.",
              },
              {
                icon: <IconShield size={17} />,
                color: "var(--confirmed)",
                title: "2. Proof Lock",
                body: "Whitespace-normalized substring verification checks every Confirmed quote against the client text. Failures downgrade to Unclear with \"Quote could not be verified\". A tooltip explicitly reminds reviewers that exact wording does not guarantee interpretation accuracy.",
              },
              {
                icon: <IconReply size={17} />,
                color: "var(--missing)",
                title: "3. Reply Loop",
                body: "Follow-up replies are diffed against the brief, new quotes are verified the same way against the reply text, and contradictions (e.g., \"5 pages\" vs \"single page\") are flagged \"Needs your decision\" with explicit Resolve buttons — never auto-resolved.",
              },
            ].map((item) => (
              <article key={item.title} className="br-card p-5">
                <span style={{ color: item.color }}>{item.icon}</span>
                <h3 className="mt-3 text-base font-semibold tracking-tight">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                  {item.body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* AI & Tools Disclosure table (stacks cleanly under 640px) */}
        <section aria-labelledby="disclosure-heading" className="space-y-4">
          <h2 id="disclosure-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Tools &amp; AI disclosure
          </h2>
          <div className="br-card overflow-hidden">
            {/* Desktop table */}
            <table className="hidden w-full border-collapse text-left text-sm sm:table">
              <thead>
                <tr className="border-b" style={{ borderColor: "var(--border)", backgroundColor: "var(--surface-2)" }}>
                  <th className="mono-label px-4 py-3" style={{ color: "var(--muted)" }}>Layer</th>
                  <th className="mono-label px-4 py-3" style={{ color: "var(--muted)" }}>Tool / API</th>
                  <th className="mono-label px-4 py-3" style={{ color: "var(--muted)" }}>Role</th>
                </tr>
              </thead>
              <tbody>
                {DISCLOSURE_ROWS.map((row) => (
                  <tr key={row.layer} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                    <td className="px-4 py-3 font-medium whitespace-nowrap">{row.layer}</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--brand-text-a)" }}>
                      {row.tool}
                    </td>
                    <td className="px-4 py-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                      {row.purpose}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile stacked cards */}
            <div className="divide-y sm:hidden" style={{ borderColor: "var(--border)" }}>
              {DISCLOSURE_ROWS.map((row) => (
                <div key={row.layer} className="p-4">
                  <span className="mono-label block" style={{ color: "var(--muted)" }}>{row.layer}</span>
                  <p className="mt-1 font-mono text-xs font-medium" style={{ color: "var(--brand-text-a)" }}>{row.tool}</p>
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>{row.purpose}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testing Summary */}
        <section aria-labelledby="testing-heading" className="space-y-4">
          <h2 id="testing-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Testing evidence summary
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "Unit test suites", value: "Vitest", detail: "Quote verifier, whitespace normalizer, readiness score, offline engine, contradiction detector" },
              { label: "Fixture coverage", value: "20 briefs", detail: "Clear, vague, contradictory, prompt injection, very short, very long, non-English" },
              { label: "Quality gates", value: "CI-ready", detail: "ESLint, tsc --noEmit, Vitest, and Next.js production build checked after every phase" },
            ].map((card) => (
              <div key={card.label} className="br-card p-5">
                <span className="mono-label" style={{ color: "var(--muted)" }}>{card.label}</span>
                <p className="mt-1.5 text-xl font-semibold tracking-tight">{card.value}</p>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>{card.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Limitations & Roadmap */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="br-card p-5">
            <h2 className="text-base font-semibold">Known limitations</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              <li>• Offline regex mode is strongest on English requests; non-English requests stay conservative and leave uncertain items Unclear/Missing.</li>
              <li>• Exact-quote matching verifies wording presence, not semantic interpretation — human sign-off remains required.</li>
              <li>• Rate limiting is in-memory per serverless instance (sufficient for hackathon traffic without external Redis).</li>
            </ul>
          </div>
          <div className="br-card p-5">
            <h2 className="text-base font-semibold">Roadmap</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              <li>• Multi-language offline lexicon and locale-aware date/currency extraction.</li>
              <li>• Shareable read-only client sign-off links with zero-login fork selection.</li>
              <li>• Optional diff history across multiple client reply rounds.</li>
            </ul>
          </div>
        </section>

        <div className="no-print flex flex-wrap items-center justify-between gap-4 border-t pt-8" style={{ borderColor: "var(--border)" }}>
          <Link href="/" className="br-btn-secondary">
            Back to overview
          </Link>
          <Link href="/app?sample=vague-website" className="br-btn-primary">
            <span>Open workspace with sample</span>
            <IconArrowRight size={15} />
          </Link>
        </div>
      </main>
    </div>
  );
}
