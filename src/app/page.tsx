import Link from "next/link";
import { BrandLogo, IconArrowRight, IconShield } from "@/components/icons";
import { LandingHeroPreview } from "@/components/LandingHeroPreview";
import { LandingMiniDemos } from "@/components/LandingMiniDemos";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--text)" }}>
      {/* Sticky translucent top bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "color-mix(in srgb, var(--bg) 82%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight whitespace-nowrap">
            <BrandLogo className="h-7 w-7" />
            <span>BriefReady</span>
          </Link>

          <nav className="flex items-center gap-5" aria-label="Primary navigation">
            <Link
              href="/how-it-works"
              className="hidden text-sm font-medium transition-colors hover:opacity-100 md:inline-block"
              style={{ color: "var(--muted)" }}
            >
              How it works
            </Link>
            <a
              href="#features"
              className="hidden text-sm font-medium transition-colors hover:opacity-100 md:inline-block"
              style={{ color: "var(--muted)" }}
            >
              Features
            </a>
            <a
              href="#privacy"
              className="hidden text-sm font-medium transition-colors hover:opacity-100 md:inline-block"
              style={{ color: "var(--muted)" }}
            >
              Privacy
            </a>
            <ThemeToggle compact />
            <Link href="/app" className="br-btn-primary !min-h-[40px] !px-4 !py-2 text-xs whitespace-nowrap sm:text-sm">
              <span>Open workspace</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content">
        {/* Hero */}
        <section className="hero-backdrop relative pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="hero-grid" aria-hidden="true" />
          <div className="relative z-10 mx-auto max-w-6xl px-4 text-center sm:px-6">
            <p
              className="mono-label inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5"
              style={{
                borderColor: "var(--border-strong)",
                backgroundColor: "var(--surface)",
                color: "var(--muted)",
              }}
            >
              <IconShield size={12} />
              <span>New · Proof lock verifies every quote</span>
            </p>

            <h1
              className="mx-auto mt-6 max-w-4xl font-semibold tracking-[-0.042em]"
              style={{ fontSize: "clamp(2.5rem, 6vw, 5.25rem)", lineHeight: 1.03 }}
            >
              Catch the <span className="brand-gradient-text">disagreement</span> before the work begins.
            </h1>

            <p
              className="mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg"
              style={{ color: "var(--muted)" }}
            >
              Turn vague client requests into clear, verified and actionable project briefs.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/app" className="br-btn-primary px-6 text-sm sm:text-base">
                <span>Try it now</span>
                <IconArrowRight size={16} />
              </Link>
              <Link href="/app?sample=vague-website" className="br-btn-secondary px-5 text-sm sm:text-base">
                <span>Load a sample</span>
              </Link>
            </div>

            <p className="mt-5 text-xs sm:text-sm" style={{ color: "var(--faint)" }}>
              No sign-up · Works without an API key · Your text is not stored
            </p>

            <LandingHeroPreview />
          </div>
        </section>

        {/* Three-step flow */}
        <section className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="mono-label" style={{ color: "var(--brand-text-a)" }}>
                Workflow
              </span>
              <h2
                className="mt-3 font-semibold tracking-[-0.035em]"
                style={{ fontSize: "clamp(1.75rem, 3.4vw, 2.9rem)", lineHeight: 1.1 }}
              >
                From messy email to signed-off scope in three steps.
              </h2>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                {
                  num: "01",
                  title: "Paste",
                  desc: "Drop one client email, Slack thread, or brief into the manuscript sheet. Pick one of six built-in samples anytime.",
                },
                {
                  num: "02",
                  title: "Review",
                  desc: "Every one of the nine brief fields is stamped Confirmed, Unclear, or Missing with numbered markers linking back to the exact words.",
                },
                {
                  num: "03",
                  title: "Agree",
                  desc: "Send prioritized P1/P2/P3 questions in email format, paste the reply back in, and export clean Markdown or PDF.",
                },
              ].map((step) => (
                <article key={step.num} className="br-card p-6">
                  <span className="mono-label" style={{ color: "var(--muted)" }}>
                    {step.num}
                  </span>
                  <h3 className="mt-2.5 text-lg font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                    {step.desc}
                  </p>
                </article>
              ))}
            </div>

            {/* Single editorial Instrument Serif italic pull-quote */}
            <figure className="mx-auto mt-16 max-w-3xl text-center">
              <blockquote
                className="italic leading-tight"
                style={{
                  fontFamily: "var(--font-serif)",
                  fontSize: "clamp(1.75rem, 3.2vw, 2.5rem)",
                  color: "var(--text)",
                }}
              >
                &ldquo;Never present an assumption as a fact. Anything unsettled reads To be confirmed.&rdquo;
              </blockquote>
              <figcaption className="mono-label mt-3" style={{ color: "var(--faint)" }}>
                BriefReady Core Rule
              </figcaption>
            </figure>
          </div>
        </section>

        {/* Three named improvements with live mini-demos */}
        <section id="features" className="border-t py-20 sm:py-24" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <span className="mono-label" style={{ color: "var(--brand-text-a)" }}>
                Three safeguards
              </span>
              <h2
                className="mt-3 font-semibold tracking-[-0.035em]"
                style={{ fontSize: "clamp(1.75rem, 3.4vw, 2.9rem)", lineHeight: 1.1 }}
              >
                Built so nothing is <span className="brand-gradient-text">invented</span>
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--muted)" }}>
                Try each safeguard below. No account, no database, no silent hallucinations.
              </p>
            </div>

            <div className="mt-10">
              <LandingMiniDemos />
            </div>
          </div>
        </section>

        {/* Privacy note */}
        <section id="privacy" className="border-t py-16" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="br-card flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
              <div className="max-w-2xl">
                <span className="mono-label" style={{ color: "var(--confirmed)" }}>
                  Privacy &amp; reliability
                </span>
                <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
                  Your text is not stored on our server.
                </h2>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                  Don&apos;t paste secrets or personal data. When an API key is configured, text is sent directly to the LLM provider with zero server logging. Without a key, everything runs deterministically in Offline mode.
                </p>
              </div>
              <Link href="/how-it-works" className="br-btn-secondary shrink-0 whitespace-nowrap">
                <span>Read architecture</span>
                <IconArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="border-t py-20 text-center" style={{ borderColor: "var(--border)" }}>
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2
              className="font-semibold tracking-[-0.035em]"
              style={{ fontSize: "clamp(1.75rem, 3.4vw, 2.9rem)", lineHeight: 1.1 }}
            >
              Review your next client brief before sending a quote.
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-sm sm:text-base" style={{ color: "var(--muted)" }}>
              Open the workspace and try a real sample in one click — or use the guided Judge Walkthrough.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/app" className="br-btn-primary px-6">
                <span>Open workspace</span>
                <IconArrowRight size={15} />
              </Link>
              <Link href="/app?sample=contradictory" className="br-btn-secondary">
                <span>Try contradictory sample</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8" style={{ borderColor: "var(--border)" }}>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6" style={{ color: "var(--muted)" }}>
          <div className="flex items-center gap-2.5">
            <BrandLogo className="h-5 w-5" />
            <span>Built by CodeVortex · Don&apos;t paste secrets or personal data</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/app" className="hover:underline">
              Workspace
            </Link>
            <Link href="/how-it-works" className="hover:underline">
              How it works
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
