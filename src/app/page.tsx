import Link from "next/link";
import { BrandLogo, IconArrowRight } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LandingPage() {
  return (
    <div className="hero-backdrop min-h-screen">
      <div className="hero-grid" aria-hidden="true" />
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          borderColor: "var(--border)",
          backgroundColor: "color-mix(in srgb, var(--bg) 82%, transparent)",
        }}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight">
            <BrandLogo className="h-7 w-7" />
            <span>BriefReady</span>
          </Link>
          <nav className="flex items-center gap-3" aria-label="Primary">
            <Link href="/how-it-works" className="hidden text-sm font-medium sm:inline-block" style={{ color: "var(--muted)" }}>
              How it works
            </Link>
            <ThemeToggle compact />
            <Link href="/app" className="br-btn-primary !min-h-[40px] !px-4 !py-2 text-xs sm:text-sm">
              <span>Open workspace</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="relative z-10 mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
        <p className="mono-label mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5" style={{ borderColor: "var(--border-strong)", backgroundColor: "var(--surface)", color: "var(--muted)" }}>
          New · Proof lock verifies every quote
        </p>
        <h1
          className="mx-auto font-semibold tracking-[-0.04em]"
          style={{ fontSize: "clamp(2.5rem, 6vw, 5.25rem)", lineHeight: 1.04 }}
        >
          Catch the <span className="brand-gradient-text">disagreement</span> before the work begins.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-base sm:text-lg" style={{ color: "var(--muted)" }}>
          Turn vague client requests into clear, verified and actionable project briefs.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/app" className="br-btn-primary">
            <span>Try it now</span>
            <IconArrowRight size={15} />
          </Link>
          <Link href="/app?sample=vague-website" className="br-btn-secondary">
            <span>Load a sample</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
