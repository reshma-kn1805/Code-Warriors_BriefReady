import Link from "next/link";
import { BrandLogo } from "@/components/icons";

export default function HowItWorksPage() {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-16">
      <div className="br-card p-8">
        <div className="mb-4 flex items-center gap-2.5">
          <BrandLogo className="h-7 w-7" />
          <span className="font-semibold">How BriefReady Works</span>
        </div>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Architecture diagram, verification pipeline, and AI disclosure arrive in Phase 4.
        </p>
        <Link href="/" className="br-btn-secondary mt-6">
          Back to landing
        </Link>
      </div>
    </main>
  );
}
