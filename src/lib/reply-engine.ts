import { verifyExactQuote } from "./normalize";
import type {
  AnalysisResult,
  BriefField,
  Contradiction,
  FieldKey,
  ReplyComparison,
  ReplyUpdate,
} from "./types";

interface ReplyCandidate {
  fieldKey: FieldKey;
  quote: string;
  value: string;
}

const REPLY_FIELD_MATCHERS: Array<{ key: FieldKey; patterns: RegExp[] }> = [
  {
    key: "scope",
    patterns: [
      /(?:^|[-•*]\s*)(?:scope|pages?|deliverable)\s*:\s*(.+)$/i,
      /((?:single[- ]page|1[- ]page|\d+\s*pages?)[^.!?\n]*)/i,
    ],
  },
  {
    key: "deadline",
    patterns: [
      /(?:^|[-•*]\s*)(?:deadline|launch(?: date)?|timeline)\s*:\s*(.+)$/i,
      /((?:launch|live|demo|delivery|printer needs).*?(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s*\d{4})?[^.!?\n]*)/i,
    ],
  },
  {
    key: "budget",
    patterns: [
      /(?:^|[-•*]\s*)(?:budget|price|fee)\s*:\s*(.+)$/i,
      /([^.!?\n]*(?:\$|USD\s?|£|€|₹)\s?[\d,]+(?:\.\d+)?k?[^.!?\n]*)/i,
    ],
  },
  {
    key: "content_owner",
    patterns: [
      /(?:^|[-•*]\s*)(?:content owner|copy|assets)\s*:\s*(.+)$/i,
      /([^.!?\n]*(?:will deliver|will provide|will send|supplies?)[^.!?\n]*(?:copy|photos|assets|content)[^.!?\n]*)/i,
    ],
  },
  {
    key: "platform",
    patterns: [
      /(?:^|[-•*]\s*)(?:platform|tech(?: stack)?|stack)\s*:\s*(.+)$/i,
      /([^.!?\n]*(?:webflow|wordpress|shopify|next\.?js|react native|responsive web app)[^.!?\n]*)/i,
    ],
  },
  {
    key: "approval",
    patterns: [
      /(?:^|[-•*]\s*)(?:approval(?: process)?|sign[- ]?off)\s*:\s*(.+)$/i,
      /([^.!?\n]*(?:signs? off|approves?|revision rounds?)[^.!?\n]*)/i,
    ],
  },
  {
    key: "done_criteria",
    patterns: [
      /(?:^|[-•*]\s*)(?:definition of done|done|acceptance)\s*:\s*(.+)$/i,
    ],
  },
  {
    key: "features",
    patterns: [
      /(?:^|[-•*]\s*)(?:features?|payments?)\s*:\s*(.+)$/i,
    ],
  },
  {
    key: "goal",
    patterns: [
      /(?:^|[-•*]\s*)(?:goal|objective)\s*:\s*(.+)$/i,
    ],
  },
];

function extractNumber(text: string): number | null {
  const m = /([\d,]+(?:\.\d+)?)\s*(k)?/i.exec(text);
  if (!m || !m[1]) return null;
  const val = parseFloat(m[1].replace(/,/g, ""));
  if (!Number.isFinite(val)) return null;
  return m[2] ? val * 1000 : val;
}

function normalizePageCount(text: string): number | null {
  if (/\bsingle[- ]page\b|\bone[- ]page\b|\b1[- ]page\b/i.test(text)) return 1;
  const m = /\b(\d+)\s*-?\s*pages?\b/i.exec(text);
  return m ? parseInt(m[1], 10) : null;
}

function normalizeDateToken(text: string): string | null {
  const m = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:,?\s*(\d{4}))?/i.exec(
    text
  );
  if (!m) return null;
  return `${m[1].slice(0, 3).toLowerCase()} ${parseInt(m[2], 10)}${m[3] ? ` ${m[3]}` : ""}`;
}

export function detectFieldContradiction(
  field: BriefField,
  replyQuote: string,
  replyValue: string
): Contradiction | null {
  if (field.status !== "confirmed" || !field.value || field.value === "To be confirmed") {
    return null;
  }

  const prev = field.value;
  if (prev.toLowerCase().trim() === replyValue.toLowerCase().trim()) {
    return null;
  }

  if (field.key === "scope") {
    const prevPages = normalizePageCount(prev);
    const nextPages = normalizePageCount(replyValue);
    if (prevPages !== null && nextPages !== null && prevPages !== nextPages) {
      return {
        id: `contra-reply-scope-${Date.now()}`,
        fieldKey: "scope",
        previousQuote: field.quote ?? prev,
        previousValue: prev,
        replyQuote,
        replyValue,
        explanation: `Previously confirmed ${prevPages} page${prevPages === 1 ? "" : "s"}, but the reply specifies ${nextPages} page${nextPages === 1 ? "" : "s"}.`,
        resolved: false,
        chosenSide: null,
        resolvedValue: null,
      };
    }
  }

  if (field.key === "budget") {
    const prevAmt = extractNumber(prev);
    const nextAmt = extractNumber(replyValue);
    if (prevAmt !== null && nextAmt !== null && Math.abs(prevAmt - nextAmt) >= 1) {
      return {
        id: `contra-reply-budget-${Date.now()}`,
        fieldKey: "budget",
        previousQuote: field.quote ?? prev,
        previousValue: prev,
        replyQuote,
        replyValue,
        explanation: `Previously confirmed budget differs from the new reply amount.`,
        resolved: false,
        chosenSide: null,
        resolvedValue: null,
      };
    }
  }

  if (field.key === "deadline") {
    const prevDate = normalizeDateToken(prev);
    const nextDate = normalizeDateToken(replyValue);
    if (prevDate && nextDate && prevDate !== nextDate) {
      return {
        id: `contra-reply-deadline-${Date.now()}`,
        fieldKey: "deadline",
        previousQuote: field.quote ?? prev,
        previousValue: prev,
        replyQuote,
        replyValue,
        explanation: `Previously confirmed deadline (${prevDate}) conflicts with reply date (${nextDate}).`,
        resolved: false,
        chosenSide: null,
        resolvedValue: null,
      };
    }
  }

  if (field.key === "platform") {
    const stacks = ["webflow", "wordpress", "shopify", "next.js", "nextjs", "react native", "flutter", "squarespace"];
    const prevStack = stacks.find((s) => prev.toLowerCase().includes(s));
    const nextStack = stacks.find((s) => replyValue.toLowerCase().includes(s));
    if (prevStack && nextStack && prevStack.replace(".", "") !== nextStack.replace(".", "")) {
      return {
        id: `contra-reply-platform-${Date.now()}`,
        fieldKey: "platform",
        previousQuote: field.quote ?? prev,
        previousValue: prev,
        replyQuote,
        replyValue,
        explanation: `Platform changed from ${prevStack} to ${nextStack}.`,
        resolved: false,
        chosenSide: null,
        resolvedValue: null,
      };
    }
  }

  return null;
}

/**
 * Analyzes a client's reply against the current analysis.
 * Verifies every extracted reply quote verbatim against replyText (Proof Lock for replies).
 * Flags contradictions for human decision — NEVER auto-resolves them.
 */
export function analyzeClientReply(analysis: AnalysisResult, replyText: string): ReplyComparison {
  const lines = replyText
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const candidates: ReplyCandidate[] = [];
  const seenKeys = new Set<FieldKey>();

  for (const matcher of REPLY_FIELD_MATCHERS) {
    if (seenKeys.has(matcher.key)) continue;
    for (const line of lines) {
      for (const pattern of matcher.patterns) {
        const match = pattern.exec(line);
        if (match && match[1]) {
          const quote = line.replace(/^[-•*]\s*/, "").trim();
          const value = match[1].replace(/\.$/, "").trim();
          if (value.length >= 2) {
            seenKeys.add(matcher.key);
            candidates.push({ fieldKey: matcher.key, quote, value });
            break;
          }
        }
      }
      if (seenKeys.has(matcher.key)) break;
    }
  }

  const updates: ReplyUpdate[] = [];
  const contradictions: Contradiction[] = [];
  let verifiedReplyQuotes = 0;

  for (const c of candidates) {
    const field = analysis.fields.find((f) => f.key === c.fieldKey);
    if (!field) continue;

    const quoteVerified = verifyExactQuote(replyText, c.quote);
    if (quoteVerified) verifiedReplyQuotes += 1;

    const contradiction = detectFieldContradiction(field, c.quote, c.value);
    if (contradiction) {
      contradictions.push(contradiction);
      continue;
    }

    const kind: ReplyUpdate["kind"] =
      field.status === "missing"
        ? "newly_confirmed"
        : field.status === "unclear"
          ? "clarified"
          : "changed";

    updates.push({
      id: `reply-upd-${c.fieldKey}`,
      fieldKey: c.fieldKey,
      previousStatus: field.status,
      previousValue: field.status === "confirmed" ? field.value : "To be confirmed",
      replyQuote: c.quote,
      quoteVerified,
      newValue: c.value,
      kind,
      applied: false,
    });
  }

  return {
    replyText,
    analyzedAt: new Date().toISOString(),
    updates,
    contradictions,
    verifiedReplyQuotes,
    totalReplyQuotes: candidates.length,
  };
}
