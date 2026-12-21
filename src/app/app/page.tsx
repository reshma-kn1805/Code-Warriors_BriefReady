import Link from "next/link";
import { BrandLogo } from "@/components/icons";

export default function WorkspacePage() {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-4 py-16">
      <div className="br-card p-8">
        <div className="mb-4 flex items-center gap-2.5">
          <BrandLogo className="h-7 w-7" />
          <span className="font-semibold">BriefReady Workspace</span>
        </div>
        <p className="text-sm" style={{ color: "var(--muted)" }}>
          Initializing workspace shell (Phase 0). Core analysis flow arrives in Phase 1.
        </p>
        <Link href="/" className="br-btn-secondary mt-6">
          Back to landing
        </Link>
      </div>
    </main>
  );
}
