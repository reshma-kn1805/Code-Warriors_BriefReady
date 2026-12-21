import React from "react";

/**
 * Inline SVG architecture diagram matching BriefReady's Dark SaaS / Paper design tokens.
 */
export function ArchitectureDiagram() {
  return (
    <div className="br-card overflow-x-auto p-4 sm:p-6">
      <svg
        viewBox="0 0 920 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mx-auto h-auto w-full min-w-[680px]"
        role="img"
        aria-label="BriefReady architecture diagram: Browser client sends pasted request to Next.js API route, which wraps text as untrusted data and calls Gemini, Anthropic, or OpenAI. Output is validated with Zod and verified verbatim by Proof Lock; any missing key, timeout, or invalid JSON routes seamlessly to the deterministic offline engine."
      >
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1l8 4-8 4z" fill="var(--muted)" />
          </marker>
          <marker id="arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1l8 4-8 4z" fill="var(--confirmed)" />
          </marker>
          <marker id="arr-fb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1l8 4-8 4z" fill="var(--unclear)" />
          </marker>
        </defs>

        {/* Browser node */}
        <rect x="20" y="42" width="160" height="86" rx="12" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="1.5" />
        <text x="100" y="70" textAnchor="middle" fill="var(--brand-text-a)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">BROWSER UI</text>
        <text x="100" y="92" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">Next.js Client</text>
        <text x="100" y="111" textAnchor="middle" fill="var(--muted)" fontFamily="var(--font-sans)" fontSize="11">Paste · Highlight · Edit</text>

        {/* Arrow Browser -> API */}
        <line x1="180" y1="85" x2="226" y2="85" stroke="var(--muted)" strokeWidth="1.6" markerEnd="url(#arr)" />
        <text x="203" y="76" textAnchor="middle" fill="var(--faint)" fontFamily="var(--font-mono)" fontSize="9">POST</text>

        {/* API Route node */}
        <rect x="230" y="42" width="168" height="86" rx="12" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="1.5" />
        <text x="314" y="70" textAnchor="middle" fill="var(--brand-text-a)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">/API/ANALYZE</text>
        <text x="314" y="92" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">Guard &amp; Router</text>
        <text x="314" y="111" textAnchor="middle" fill="var(--muted)" fontFamily="var(--font-sans)" fontSize="11">Zod · 6k limit · 20s timeout</text>

        {/* Arrow API -> LLM */}
        <line x1="398" y1="85" x2="444" y2="85" stroke="var(--muted)" strokeWidth="1.6" markerEnd="url(#arr)" />
        <text x="421" y="76" textAnchor="middle" fill="var(--faint)" fontFamily="var(--font-mono)" fontSize="9">DATA</text>

        {/* LLM node */}
        <rect x="448" y="42" width="168" height="86" rx="12" fill="var(--surface-2)" stroke="var(--border-strong)" strokeWidth="1.5" />
        <text x="532" y="70" textAnchor="middle" fill="var(--brand-text-a)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">PROVIDER ADAPTER</text>
        <text x="532" y="92" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">Gemini / Claude / GPT</text>
        <text x="532" y="111" textAnchor="middle" fill="var(--muted)" fontFamily="var(--font-sans)" fontSize="11">Delimited · 1 retry on bad JSON</text>

        {/* Arrow LLM -> Proof Lock */}
        <line x1="616" y1="85" x2="662" y2="85" stroke="var(--confirmed)" strokeWidth="1.6" markerEnd="url(#arr-ok)" />
        <text x="639" y="76" textAnchor="middle" fill="var(--confirmed)" fontFamily="var(--font-mono)" fontSize="9">JSON</text>

        {/* Proof Lock node */}
        <rect x="666" y="42" width="234" height="86" rx="12" fill="var(--confirmed-tint)" stroke="var(--confirmed-border)" strokeWidth="1.5" />
        <text x="783" y="70" textAnchor="middle" fill="var(--confirmed)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">ZOD + PROOF LOCK</text>
        <text x="783" y="92" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-sans)" fontSize="13" fontWeight="600">Exact-Quote Verifier</text>
        <text x="783" y="111" textAnchor="middle" fill="var(--muted)" fontFamily="var(--font-sans)" fontSize="11">Downgrades unverified claims</text>

        {/* Fallback paths (cleanly terminating on the box top/left edges) */}
        <path d="M314 128 V198 H355" stroke="var(--unclear)" strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#arr-fb)" />
        <path d="M532 128 V157" stroke="var(--unclear)" strokeWidth="1.5" strokeDasharray="5 4" markerEnd="url(#arr-fb)" />
        <text x="304" y="168" textAnchor="end" fill="var(--unclear)" fontFamily="var(--font-mono)" fontSize="9.5">no key / rate limit</text>
        <text x="542" y="147" textAnchor="start" fill="var(--unclear)" fontFamily="var(--font-mono)" fontSize="9.5">timeout / invalid JSON</text>

        {/* Offline Engine node */}
        <rect x="360" y="162" width="290" height="72" rx="12" fill="var(--unclear-tint)" stroke="var(--unclear-border)" strokeWidth="1.5" />
        <text x="505" y="189" textAnchor="middle" fill="var(--unclear)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">OFFLINE FALLBACK ENGINE</text>
        <text x="505" y="211" textAnchor="middle" fill="var(--text)" fontFamily="var(--font-sans)" fontSize="12.5" fontWeight="600">Deterministic Lexicon (50+ terms) + Regex</text>

        {/* Offline -> Proof Lock */}
        <path d="M650 198 H783 V132" stroke="var(--confirmed)" strokeWidth="1.5" markerEnd="url(#arr-ok)" />
        <text x="720" y="190" textAnchor="middle" fill="var(--confirmed)" fontFamily="var(--font-mono)" fontSize="9">ALSO VERIFIED</text>
      </svg>
    </div>
  );
}
