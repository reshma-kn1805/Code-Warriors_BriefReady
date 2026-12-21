import { calculateReadiness } from "./readiness";
import { SOURCE_LABELS, type AnalysisResult, type ClientQuestion } from "./types";

export function formatQuestionsPlain(questions: ClientQuestion[]): string {
  return questions
    .map((q, idx) => {
      const choices = q.choices.length
        ? `\n${q.choices.map((c, ci) => `   ${String.fromCharCode(65 + ci)}. ${c}`).join("\n")}`
        : "";
      return `${idx + 1}. [${q.priority}] ${q.question}${choices}`;
    })
    .join("\n\n");
}

export function formatQuestionsEmail(analysis: AnalysisResult): string {
  const p1 = analysis.questions.filter((q) => q.priority === "P1");
  const p2 = analysis.questions.filter((q) => q.priority === "P2");
  const p3 = analysis.questions.filter((q) => q.priority === "P3");

  const renderGroup = (heading: string, items: ClientQuestion[]) => {
    if (items.length === 0) return "";
    const lines = items.map((q, idx) => {
      const opts = q.choices.length
        ? `\n${q.choices.map((c) => `   - ${c}`).join("\n")}\n   - Other (please specify)`
        : "";
      return `${idx + 1}. ${q.question}${opts}`;
    });
    return `\n${heading}\n${lines.join("\n")}\n`;
  };

  return `Subject: Quick questions to finalize your ${analysis.projectType.toLowerCase()} brief

Hi,

Thanks for sending over the project details! So we can share an accurate quote and avoid any surprises later, could you confirm the points below?
${renderGroup("Blocks starting (P1)", p1)}${renderGroup("Affects scope & estimate (P2)", p2)}${renderGroup("Nice to know (P3)", p3)}
Once these are confirmed, we'll lock the brief and kick off.

Best,`;
}

export function buildBriefMarkdown(analysis: AnalysisResult): string {
  const readiness = calculateReadiness(analysis.fields);
  const confirmedDeliverables = analysis.extractedItems.filter(
    (item) => (item.category === "deliverable" || item.category === "feature") && item.status === "confirmed"
  );

  const fieldRows = analysis.fields
    .map((f) => {
      const statusTag =
        f.status === "confirmed" ? "Confirmed" : f.status === "unclear" ? "Unclear" : "Missing";
      const val = f.status === "confirmed" ? f.value : "To be confirmed";
      const quotePart = f.quote ? `\n  - Quote: "${f.quote}"${f.quoteVerified ? " (verified)" : " (unverified)"}` : "";
      const sourceLabel = f.userEdited
        ? "Edited by you"
        : f.chosenByClient
          ? "Client choice"
          : f.fromReply
            ? "Client reply"
            : SOURCE_LABELS[f.source];
      return `- **${f.label}** [${statusTag} · ${sourceLabel}]: ${val}${quotePart}`;
    })
    .join("\n");

  const checklist =
    confirmedDeliverables.length > 0
      ? confirmedDeliverables.map((d) => `- [${d.checked ? "x" : " "}] ${d.text}`).join("\n")
      : "- [ ] To be confirmed (no verified deliverables locked yet)";

  const questions = analysis.questions.length > 0 ? formatQuestionsPlain(analysis.questions) : "None — all 9 fields confirmed.";

  return `# Project Brief — ${analysis.projectType}

- **Readiness:** ${readiness.status} (${readiness.percent}% · ${readiness.confirmedCount}/9 confirmed)
- **Proof Lock:** Verified ${analysis.proofLock.verified}/${analysis.proofLock.total} quotes
- **Engine:** ${analysis.engine === "llm" ? analysis.providerName : "Offline deterministic engine"}

## Summary

${analysis.summary}

## Brief Fields (only confirmed items populated)

${fieldRows}

## Deliverables Checklist (confirmed only)

${checklist}

## Open Client Questions

${questions}

---
_Generated with BriefReady by CodeVortex. Unsettled items intentionally read "To be confirmed"._
`;
}

export function downloadMarkdown(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
