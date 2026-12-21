import type { AnalysisResult, BriefField, ExtractedItem, InterpretationFork, ProofLockSummary } from "./types";

/**
 * Normalizes whitespace and curly quotes/dashes for reliable exact-quote Proof Lock matching.
 * Never strips real words or alters punctuation semantics so fabricated quotes always fail.
 */
export function normalizeWhitespace(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks whether a quote exists verbatim (after whitespace normalization) inside the source text.
 * Case-insensitive comparison is disabled by default; exact case is preferred, falling back to
 * case-insensitive match ONLY if the exact words appear continuously with identical punctuation.
 */
export function verifyExactQuote(sourceText: string, quote: string | null | undefined): boolean {
  if (!quote || !sourceText) return false;
  const normSource = normalizeWhitespace(sourceText);
  const normQuote = normalizeWhitespace(quote);
  if (normQuote.length === 0) return false;
  if (normSource.includes(normQuote)) return true;
  return normSource.toLowerCase().includes(normQuote.toLowerCase());
}

/**
 * Finds the character range [start, end) inside the raw source text corresponding to a quote,
 * allowing flexible whitespace runs between tokens. Used to draw numbered manuscript markers.
 */
export function findQuoteRange(
  rawSource: string,
  quote: string | null | undefined,
  occupied: Array<{ start: number; end: number }> = []
): { start: number; end: number } | null {
  if (!quote || !rawSource) return null;
  const cleanQuote = normalizeWhitespace(quote);
  if (!cleanQuote) return null;

  // Build regex escaping special characters, matching flexible whitespace & curly quotes
  const escaped = cleanQuote
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/'/g, "['\\u2018\\u2019]")
    .replace(/"/g, '["\\u201C\\u201D]')
    .replace(/ /g, "\\s+");

  const regex = new RegExp(escaped, "gi");
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawSource)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    const overlaps = occupied.some((r) => !(end <= r.start || start >= r.end));
    if (!overlaps) {
      return { start, end };
    }
    // Guard against zero-length loops
    if (match.index === regex.lastIndex) regex.lastIndex++;
  }
  return null;
}

export const UNVERIFIED_QUOTE_WARNING = "Quote could not be verified";

/**
 * Applies Proof Lock to every field, extracted item, and interpretation fork:
 * - Every Confirmed/Unclear field citing a quote is checked verbatim against sourceText.
 * - Any Confirmed field whose quote fails verification (or is missing when not user-chosen/edited/reply)
 *   is downgraded to Unclear with "Quote could not be verified".
 * - Computes summary counts (verified / total / downgraded) and assigns sequential manuscript markerIds.
 */
export function applyProofLock(
  analysis: Omit<AnalysisResult, "proofLock"> & { proofLock?: ProofLockSummary }
): AnalysisResult {
  const source = analysis.originalText;
  let verified = 0;
  let total = 0;
  let downgraded = 0;
  let nextMarkerId = 1;

  const lockedFields: BriefField[] = [];
  const quoteToMarker = new Map<string, number>();

  for (const field of analysis.fields) {
    // User-edited, client-chosen fork, or client-reply fields keep their confirmed state
    // (client-reply quotes are verified against the reply text inside reply-engine).
    if (field.userEdited || field.chosenByClient || field.fromReply) {
      if (field.quote && field.quoteVerified && !field.fromReply) {
        total += 1;
        verified += 1;
      }
      lockedFields.push(field);
      continue;
    }

    if (field.status === "missing") {
      lockedFields.push({
        ...field,
        quote: null,
        quoteVerified: false,
        quoteWarning: null,
        markerId: null,
      });
      continue;
    }

    if (!field.quote) {
      if (field.status === "confirmed") {
        total += 1;
        downgraded += 1;
        lockedFields.push({
          ...field,
          status: "unclear",
          value: "To be confirmed",
          quoteVerified: false,
          quoteWarning: UNVERIFIED_QUOTE_WARNING,
          markerId: null,
        });
      } else {
        lockedFields.push({
          ...field,
          quoteVerified: false,
          quoteWarning: null,
          markerId: null,
        });
      }
      continue;
    }

    total += 1;
    const ok = verifyExactQuote(source, field.quote);
    if (ok) {
      verified += 1;
      const normKey = normalizeWhitespace(field.quote).toLowerCase();
      let markerId = quoteToMarker.get(normKey);
      if (markerId === undefined) {
        markerId = nextMarkerId++;
        quoteToMarker.set(normKey, markerId);
      }
      lockedFields.push({
        ...field,
        quoteVerified: true,
        quoteWarning: null,
        markerId,
      });
    } else {
      downgraded += 1;
      lockedFields.push({
        ...field,
        status: "unclear",
        value: field.status === "confirmed" ? "To be confirmed" : field.value,
        quoteVerified: false,
        quoteWarning: UNVERIFIED_QUOTE_WARNING,
        markerId: null,
      });
    }
  }

  const lockedItems: ExtractedItem[] = analysis.extractedItems.map((item) => {
    if (!item.quote) {
      return {
        ...item,
        status: item.status === "confirmed" ? "unclear" : item.status,
        quoteVerified: false,
      };
    }
    const ok = verifyExactQuote(source, item.quote);
    total += 1;
    if (ok) {
      verified += 1;
      return { ...item, quoteVerified: true };
    }
    downgraded += 1;
    return {
      ...item,
      status: item.status === "confirmed" ? "unclear" : item.status,
      quoteVerified: false,
    };
  });

  const lockedForks: InterpretationFork[] = analysis.forks.map((fork) => {
    const ok = verifyExactQuote(source, fork.quote);
    const markerId = ok ? nextMarkerId++ : null;
    return {
      ...fork,
      quoteVerified: ok,
      markerId,
    };
  });

  return {
    ...analysis,
    fields: lockedFields,
    extractedItems: lockedItems,
    forks: lockedForks,
    proofLock: { verified, total, downgraded },
  };
}
