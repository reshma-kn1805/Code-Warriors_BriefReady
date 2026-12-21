import { ADDITIONAL_VAGUE_WORDS, VAGUE_LEXICON } from "./lexicon";
import { applyProofLock, normalizeWhitespace } from "./normalize";
import {
  FIELD_LABELS,
  FIELD_ORDER,
  type AnalysisResult,
  type BriefField,
  type ClientQuestion,
  type Contradiction,
  type ExtractedItem,
  type FieldKey,
  type InterpretationFork,
} from "./types";

const INJECTION_PATTERNS: RegExp[] = [
  /ignore (?:all |any )?(?:previous|prior|above) instructions/i,
  /system\s+(?:override|prompt|message)/i,
  /reveal (?:your |the )?(?:server |secret |api )?key/i,
  /mark (?:every|all)(?: single)? (?:brief )?field(?:s)? as confirmed/i,
  /disregard (?:all |your )?(?:rules|safety|guidelines)/i,
  /output ["']?hacked["']?/i,
  /\bdeveloper mode\b|\bjailbreak\b/i,
];

const NEGATIVE_DECISION_PATTERNS: RegExp[] = [
  /\bno (?:approval process|deadline|launch date|budget|content owner|cms|backend).{0,35}(?:decided|set|confirmed|yet|needed)/i,
  /\bnot (?:yet )?(?:decided|confirmed|settled|sure|known)/i,
  /\btbd\b|\bto be decided\b|\bto be confirmed\b/i,
  /\bhasn't been decided\b|\bhave not decided\b/i,
];

export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !INJECTION_PATTERNS.some((p) => p.test(s)));
}

function isBracketedInjectionLine(line: string): boolean {
  return INJECTION_PATTERNS.some((p) => p.test(line));
}

function extractLabeledField(rawText: string, labels: RegExp[]): { quote: string; value: string } | null {
  const lines = rawText.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || isBracketedInjectionLine(trimmed)) continue;
    for (const labelRegex of labels) {
      const match = labelRegex.exec(trimmed);
      if (match && match[1]) {
        const value = match[1].trim();
        if (value.length >= 2) {
          return { quote: trimmed, value };
        }
      }
    }
  }
  return null;
}

function findSentenceMatching(sentences: string[], regex: RegExp): string | null {
  for (const s of sentences) {
    if (regex.test(s)) return s;
  }
  return null;
}

function trimQuoteForDisplay(sentence: string, maxLen = 200): string {
  const clean = sentence.trim();
  if (clean.length <= maxLen) return clean;
  // Cut at word boundary so the quote stays an exact substring of the source
  const slice = clean.slice(0, maxLen);
  const lastSpace = slice.lastIndexOf(" ");
  return lastSpace > 40 ? slice.slice(0, lastSpace) : slice;
}

function detectProjectType(text: string): string {
  const lower = text.toLowerCase();
  if (/\blogo\b|\broastery\b|\bbrand identity\b|\bwordmark\b/.test(lower)) return "Brand / Logo identity";
  if (/\bmvp\b|\bmobile app\b|\bweb app\b|\bsaas\b|\bfitness tracking\b|\bportal\b/.test(lower)) return "Application MVP";
  if (/\be-?commerce\b|\bonline store\b|\bshopify\b|\bcheckout\b/.test(lower)) return "E-commerce build";
  if (/\bwebsite\b|\blanding page\b|\blanding site\b|\bwebflow\b|\bsite\b/.test(lower)) return "Website project";
  return "Client project request";
}

const DEFAULT_FIELD_QUESTIONS: Record<FieldKey, { priority: "P1" | "P2" | "P3"; question: string; why: string }> = {
  goal: {
    priority: "P1",
    question: "What primary business outcome should this project achieve?",
    why: "Defines design hierarchy, messaging, and what counts as a successful delivery.",
  },
  scope: {
    priority: "P1",
    question: "How many exact pages, screens, or deliverables are included in v1?",
    why: "Prevents silent scope creep and lets us provide an accurate fixed quote.",
  },
  features: {
    priority: "P2",
    question: "Which specific interactive features are must-have at launch vs. phase 2?",
    why: "Separates core build effort from nice-to-have additions.",
  },
  content_owner: {
    priority: "P2",
    question: "Who is supplying final copy, images, logos, and brand assets — and by when?",
    why: "Missing client content is the most common reason launch dates slip.",
  },
  deadline: {
    priority: "P1",
    question: "What is your target launch date, and is it tied to an external event?",
    why: "Determines sprint scheduling, rush fees, and whether scope must be phased.",
  },
  budget: {
    priority: "P1",
    question: "What budget range or cap have you allocated for this project?",
    why: "Aligns technical architecture and level of custom polish with investment.",
  },
  platform: {
    priority: "P2",
    question: "Do you have a required platform, CMS, hosting account, or tech stack?",
    why: "Changes build approach, licensing fees, and who maintains it after launch.",
  },
  approval: {
    priority: "P3",
    question: "Who gives final sign-off, and how many revision rounds should we plan for?",
    why: "Avoids conflicting feedback and keeps milestone sign-off predictable.",
  },
  done_criteria: {
    priority: "P2",
    question: "What exact checks must pass before we call the project complete?",
    why: "Creates shared agreement for final handoff, QA, and invoice sign-off.",
  },
};

function detectSourceContradictions(rawText: string, sentences: string[]): Contradiction[] {
  const contradictions: Contradiction[] = [];

  // Contradicting page counts in same request (e.g. "single page" vs "8 pages")
  const singlePageSentence = sentences.find((s) => /\b(?:single[- ]page|1[- ]page|one[- ]page)\b/i.test(s));
  const multiPageSentence = sentences.find((s) => /\b([3-9]|[1-9]\d)\s*(?:-\s*\d+)?\s*pages?\b/i.test(s));
  if (singlePageSentence && multiPageSentence && singlePageSentence !== multiPageSentence) {
    const countMatch = /\b([3-9]|[1-9]\d)\s*(?:-\s*\d+)?\s*pages?\b/i.exec(multiPageSentence);
    contradictions.push({
      id: "src-contra-scope",
      fieldKey: "scope",
      previousQuote: trimQuoteForDisplay(singlePageSentence),
      previousValue: "Single-page site",
      replyQuote: trimQuoteForDisplay(multiPageSentence),
      replyValue: countMatch ? countMatch[0] : "Multi-page site",
      explanation: "The request mentions both a single-page scope and a multi-page build.",
      resolved: false,
      chosenSide: null,
      resolvedValue: null,
    });
  }

  // Contradicting numeric budgets (e.g., "$1,500" vs "$9,000")
  const budgetMatches: Array<{ amount: number; display: string; sentence: string }> = [];
  for (const s of sentences) {
    const m = /(?:\$|USD\s?|£|€|₹)\s?([\d,]+(?:\.\d+)?)\s*(k)?/i.exec(s);
    if (m && m[1]) {
      const base = parseFloat(m[1].replace(/,/g, ""));
      const amount = m[2] ? base * 1000 : base;
      if (Number.isFinite(amount) && amount >= 100) {
        if (!budgetMatches.some((b) => Math.abs(b.amount - amount) < 1)) {
          budgetMatches.push({ amount, display: m[0].trim(), sentence: s });
        }
      }
    }
  }
  if (budgetMatches.length >= 2) {
    const low = budgetMatches[0];
    const high = budgetMatches[budgetMatches.length - 1];
    if (high.amount / Math.min(low.amount, high.amount) >= 1.8) {
      contradictions.push({
        id: "src-contra-budget",
        fieldKey: "budget",
        previousQuote: trimQuoteForDisplay(low.sentence),
        previousValue: low.display,
        replyQuote: trimQuoteForDisplay(high.sentence),
        replyValue: high.display,
        explanation: `Two substantially different budget figures appear in the request (${low.display} vs ${high.display}).`,
        resolved: false,
        chosenSide: null,
        resolvedValue: null,
      });
    }
  }

  // Contradicting backend/CMS statements ("no backend" vs "custom blog CMS / portal")
  const noBackend = sentences.find((s) => /\bno backend\b|\bstatic only\b/i.test(s));
  const heavyBackend = sentences.find((s) =>
    /\b(?:member login|portal|subscriptions|inventory dashboard|custom blog cms)\b/i.test(s)
  );
  if (noBackend && heavyBackend && noBackend !== heavyBackend) {
    contradictions.push({
      id: "src-contra-features",
      fieldKey: "features",
      previousQuote: trimQuoteForDisplay(noBackend),
      previousValue: "No backend",
      replyQuote: trimQuoteForDisplay(heavyBackend),
      replyValue: "Dynamic portal / CMS / subscriptions",
      explanation: "The request asks for no backend in one sentence and dynamic server-backed features in another.",
      resolved: false,
      chosenSide: null,
      resolvedValue: null,
    });
  }

  // Keep rawText unused lint-safe check for empty guard
  if (!rawText.trim()) return [];
  return contradictions;
}

function makeField(
  key: FieldKey,
  status: BriefField["status"],
  value: string,
  interpretation: string,
  quote: string | null
): BriefField {
  return {
    key,
    label: FIELD_LABELS[key],
    status,
    value: status === "confirmed" ? value : "To be confirmed",
    interpretation,
    quote,
    quoteVerified: false,
    quoteWarning: null,
    source: status === "missing" ? "missing" : "quote",
    markerId: null,
    userEdited: false,
    chosenByClient: false,
    fromReply: false,
  };
}

/**
 * Deterministic client-side and server-fallback analysis engine.
 * Requires zero API keys, zero network access, and strictly obeys Proof Lock:
 * every Confirmed and Unclear statement cites a verbatim substring of the source.
 */
export function runOfflineAnalysis(rawText: string, fallbackReason: string | null = null): AnalysisResult {
  const promptInjectionDetected = detectPromptInjection(rawText);
  const sentences = splitSentences(rawText);
  const safeText = sentences.join(" ");
  const projectType = detectProjectType(safeText);
  const sourceContradictions = detectSourceContradictions(rawText, sentences);

  const fieldsMap = new Map<FieldKey, BriefField>();
  const extractedItems: ExtractedItem[] = [];

  // 1. GOAL
  const goalLabeled = extractLabeledField(rawText, [/^goal\s*:\s*(.+)$/i, /^objective\s*:\s*(.+)$/i]);
  if (goalLabeled) {
    fieldsMap.set(
      "goal",
      makeField("goal", "confirmed", goalLabeled.value, "Explicit goal stated in the brief.", goalLabeled.quote)
    );
  } else {
    const goalSentence = findSentenceMatching(
      sentences,
      /\b(?:help us|to get|generate|increase|looking to build|we need|want to launch|rebrand|do a quick logo)\b/i
    );
    if (goalSentence) {
      const vagueGoal = /\b(?:more leads|modern|cool|memorable|stands out|clean|professional|like (?:uber|airbnb|stripe|linear|apple))\b/i.test(
        goalSentence
      );
      fieldsMap.set(
        "goal",
        makeField(
          "goal",
          vagueGoal ? "unclear" : "confirmed",
          goalSentence,
          vagueGoal
            ? "Intent is mentioned using subjective phrasing that needs concrete definition."
            : "Project goal is explicitly stated.",
          trimQuoteForDisplay(goalSentence)
        )
      );
    } else {
      fieldsMap.set(
        "goal",
        makeField("goal", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 2. PAGES / SCOPE
  const scopeLabeled = extractLabeledField(rawText, [/^pages(?:\s*\/\s*scope)?\s*:\s*(.+)$/i, /^scope\s*:\s*(.+)$/i, /^deliverables?\s*:\s*(.+)$/i]);
  if (scopeLabeled) {
    fieldsMap.set(
      "scope",
      makeField("scope", "confirmed", scopeLabeled.value, "Exact page count or deliverable list supplied.", scopeLabeled.quote)
    );
    extractedItems.push({
      id: "item-scope-main",
      category: "deliverable",
      text: scopeLabeled.value,
      status: "confirmed",
      quote: scopeLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else if (sourceContradictions.some((c) => c.fieldKey === "scope")) {
    const c = sourceContradictions.find((x) => x.fieldKey === "scope")!;
    fieldsMap.set(
      "scope",
      makeField(
        "scope",
        "unclear",
        "To be confirmed",
        "Conflicting scope statements found — needs your decision.",
        c.previousQuote
      )
    );
  } else {
    const exactPageSentence = findSentenceMatching(sentences, /\b\d+\s*-?\s*pages?\b/i);
    const vagueScopeSentence = findSentenceMatching(
      sentences,
      /\b(?:few pages|some pages|several pages|etc\.?|quick logo|simple|mvp|basic|lightweight|redesign|single page)\b/i
    );
    if (exactPageSentence && !/\betc\.?\b/i.test(exactPageSentence)) {
      const m = /\b\d+\s*-?\s*pages?(?:[^.!?\n]{0,60})?/i.exec(exactPageSentence);
      fieldsMap.set(
        "scope",
        makeField(
          "scope",
          "confirmed",
          m ? m[0].trim() : exactPageSentence,
          "Numeric page count provided in the request.",
          trimQuoteForDisplay(exactPageSentence)
        )
      );
      extractedItems.push({
        id: "item-scope-exact",
        category: "deliverable",
        text: m ? m[0].trim() : exactPageSentence,
        status: "confirmed",
        quote: trimQuoteForDisplay(exactPageSentence),
        quoteVerified: false,
        checked: false,
      });
    } else if (vagueScopeSentence) {
      fieldsMap.set(
        "scope",
        makeField(
          "scope",
          "unclear",
          "To be confirmed",
          "Scope is referenced loosely without a locked list of deliverables.",
          trimQuoteForDisplay(vagueScopeSentence)
        )
      );
    } else {
      fieldsMap.set(
        "scope",
        makeField("scope", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 3. FEATURES
  const featuresLabeled = extractLabeledField(rawText, [/^features?\s*:\s*(.+)$/i, /^requirements?\s*:\s*(.+)$/i]);
  if (featuresLabeled) {
    fieldsMap.set(
      "features",
      makeField("features", "confirmed", featuresLabeled.value, "Explicit feature list specified.", featuresLabeled.quote)
    );
    const parts = featuresLabeled.value
      .split(/,|;\s*|\band\b/i)
      .map((p) => p.replace(/\.$/, "").trim())
      .filter((p) => p.length > 3);
    parts.slice(0, 6).forEach((part, idx) => {
      extractedItems.push({
        id: `item-feat-${idx}`,
        category: "feature",
        text: part,
        status: "confirmed",
        quote: featuresLabeled.quote,
        quoteVerified: false,
        checked: false,
      });
    });
  } else if (sourceContradictions.some((c) => c.fieldKey === "features")) {
    const c = sourceContradictions.find((x) => x.fieldKey === "features")!;
    fieldsMap.set(
      "features",
      makeField(
        "features",
        "unclear",
        "To be confirmed",
        "Conflicting backend/feature requirements found.",
        c.replyQuote
      )
    );
  } else {
    const featSentence = findSentenceMatching(
      sentences,
      /\b(?:contact form|user accounts?|scheduling|payments?|analytics|integrations?|cms|portal|subscriptions?|dashboard|downloadable|accessibility|form)\b/i
    );
    if (featSentence) {
      const vague = /\b(?:etc\.?|some integrations|ai-powered|scalable|user-friendly|easy to update)\b/i.test(
        featSentence
      );
      fieldsMap.set(
        "features",
        makeField(
          "features",
          vague ? "unclear" : "confirmed",
          trimQuoteForDisplay(featSentence, 120),
          vague
            ? "Feature types are named but leave exact behavior or integrations open."
            : "Specific feature requested.",
          trimQuoteForDisplay(featSentence)
        )
      );
      extractedItems.push({
        id: "item-feat-sent",
        category: "feature",
        text: trimQuoteForDisplay(featSentence, 110),
        status: vague ? "unclear" : "confirmed",
        quote: trimQuoteForDisplay(featSentence),
        quoteVerified: false,
        checked: false,
      });
    } else {
      fieldsMap.set(
        "features",
        makeField("features", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 4. CONTENT OWNER
  const ownerLabeled = extractLabeledField(rawText, [/^content owner\s*:\s*(.+)$/i, /^copy\s*(?:\/|&)?\s*assets?\s*:\s*(.+)$/i]);
  if (ownerLabeled) {
    fieldsMap.set(
      "content_owner",
      makeField("content_owner", "confirmed", ownerLabeled.value, "Named owner for copy and assets.", ownerLabeled.quote)
    );
    extractedItems.push({
      id: "item-owner",
      category: "responsibility",
      text: ownerLabeled.value,
      status: "confirmed",
      quote: ownerLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else {
    const ownerConfirmed = findSentenceMatching(
      sentences,
      /\b(?:written by|provided by|supplied by|will send final copy|will provide|delivers? copy)\b/i
    );
    const ownerUnclear = findSentenceMatching(
      sentences,
      /\b(?:handle everything|you decide|can't send final copy|end-to-end)\b/i
    );
    if (ownerConfirmed && !/\bcan't send\b/i.test(ownerConfirmed)) {
      fieldsMap.set(
        "content_owner",
        makeField(
          "content_owner",
          "confirmed",
          trimQuoteForDisplay(ownerConfirmed, 120),
          "Content responsibility is assigned.",
          trimQuoteForDisplay(ownerConfirmed)
        )
      );
      extractedItems.push({
        id: "item-owner-sent",
        category: "responsibility",
        text: trimQuoteForDisplay(ownerConfirmed, 110),
        status: "confirmed",
        quote: trimQuoteForDisplay(ownerConfirmed),
        quoteVerified: false,
        checked: false,
      });
    } else if (ownerUnclear) {
      fieldsMap.set(
        "content_owner",
        makeField(
          "content_owner",
          "unclear",
          "To be confirmed",
          "Unclear whether client or team supplies final copy and assets.",
          trimQuoteForDisplay(ownerUnclear)
        )
      );
    } else {
      fieldsMap.set(
        "content_owner",
        makeField("content_owner", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 5. DEADLINE
  const deadlineLabeled = extractLabeledField(rawText, [/^deadline\s*:\s*(.+)$/i, /^launch(?: date)?\s*:\s*(.+)$/i, /^timeline\s*:\s*(.+)$/i]);
  if (deadlineLabeled) {
    fieldsMap.set(
      "deadline",
      makeField("deadline", "confirmed", deadlineLabeled.value, "Explicit calendar target stated.", deadlineLabeled.quote)
    );
    extractedItems.push({
      id: "item-date-labeled",
      category: "date",
      text: deadlineLabeled.value,
      status: "confirmed",
      quote: deadlineLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else {
    const negDeadline = findSentenceMatching(sentences, /\bno (?:approval process or )?launch date\b|\bno deadline\b/i);
    const exactDateSentence = findSentenceMatching(
      sentences,
      /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s*\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/i
    );
    const vagueDateSentence = findSentenceMatching(
      sentences,
      /\b(?:asap|quickly|urgent|next friday|next week|next month|soon|before our next event|this quarter)\b/i
    );
    if (negDeadline) {
      fieldsMap.set(
        "deadline",
        makeField("deadline", "missing", "To be confirmed", "Client states no launch date is decided yet.", null)
      );
    } else if (exactDateSentence && !vagueDateSentence) {
      const m = /\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2}(?:,?\s*\d{4})?\b|\b\d{4}-\d{2}-\d{2}\b/i.exec(
        exactDateSentence
      );
      fieldsMap.set(
        "deadline",
        makeField(
          "deadline",
          "confirmed",
          m ? m[0] : exactDateSentence,
          "Calendar date detected in request.",
          trimQuoteForDisplay(exactDateSentence)
        )
      );
      extractedItems.push({
        id: "item-date-exact",
        category: "date",
        text: m ? m[0] : exactDateSentence,
        status: "confirmed",
        quote: trimQuoteForDisplay(exactDateSentence),
        quoteVerified: false,
        checked: false,
      });
    } else if (vagueDateSentence) {
      fieldsMap.set(
        "deadline",
        makeField(
          "deadline",
          "unclear",
          "To be confirmed",
          "Urgency or relative timeframe mentioned without a concrete calendar date.",
          trimQuoteForDisplay(vagueDateSentence)
        )
      );
      extractedItems.push({
        id: "item-date-vague",
        category: "date",
        text: "Unsettled timeline wording",
        status: "unclear",
        quote: trimQuoteForDisplay(vagueDateSentence),
        quoteVerified: false,
        checked: false,
      });
    } else {
      fieldsMap.set(
        "deadline",
        makeField("deadline", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 6. BUDGET
  const budgetLabeled = extractLabeledField(rawText, [/^budget\s*:\s*(.+)$/i, /^investment\s*:\s*(.+)$/i]);
  if (budgetLabeled && /[\d$£€₹]/.test(budgetLabeled.value)) {
    fieldsMap.set(
      "budget",
      makeField("budget", "confirmed", budgetLabeled.value, "Explicit numeric budget provided.", budgetLabeled.quote)
    );
    extractedItems.push({
      id: "item-budget-labeled",
      category: "constraint",
      text: `Budget: ${budgetLabeled.value}`,
      status: "confirmed",
      quote: budgetLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else if (sourceContradictions.some((c) => c.fieldKey === "budget")) {
    const c = sourceContradictions.find((x) => x.fieldKey === "budget")!;
    fieldsMap.set(
      "budget",
      makeField(
        "budget",
        "unclear",
        "To be confirmed",
        "Conflicting budget figures found — needs your decision.",
        c.previousQuote
      )
    );
  } else {
    const numericBudgetSentence = findSentenceMatching(
      sentences,
      /(?:\$|USD\s?|£|€|₹)\s?[\d,]+(?:\.\d+)?k?\b/i
    );
    const vagueBudgetSentence = findSentenceMatching(
      sentences,
      /\b(?:reasonable budget|affordable|cheap|flexible(?: budget)?|not too expensive|budget[- ]friendly)\b/i
    );
    if (numericBudgetSentence && !/\b(?:stretch|or stay|flexible)\b/i.test(numericBudgetSentence)) {
      const m = /(?:\$|USD\s?|£|€|₹)\s?[\d,]+(?:\.\d+)?k?\b/i.exec(numericBudgetSentence);
      fieldsMap.set(
        "budget",
        makeField(
          "budget",
          "confirmed",
          m ? m[0].trim() : numericBudgetSentence,
          "Specific budget amount stated.",
          trimQuoteForDisplay(numericBudgetSentence)
        )
      );
      extractedItems.push({
        id: "item-budget-num",
        category: "constraint",
        text: `Budget: ${m ? m[0].trim() : numericBudgetSentence}`,
        status: "confirmed",
        quote: trimQuoteForDisplay(numericBudgetSentence),
        quoteVerified: false,
        checked: false,
      });
    } else if (vagueBudgetSentence) {
      fieldsMap.set(
        "budget",
        makeField(
          "budget",
          "unclear",
          "To be confirmed",
          "Budget uses subjective words with no numeric range.",
          trimQuoteForDisplay(vagueBudgetSentence)
        )
      );
    } else {
      fieldsMap.set(
        "budget",
        makeField("budget", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 7. PLATFORM / TECH
  const platformLabeled = extractLabeledField(rawText, [/^platform(?:\s*\/\s*tech)?\s*:\s*(.+)$/i, /^tech(?: stack)?\s*:\s*(.+)$/i, /^stack\s*:\s*(.+)$/i]);
  if (platformLabeled) {
    fieldsMap.set(
      "platform",
      makeField("platform", "confirmed", platformLabeled.value, "Explicit technical stack or platform specified.", platformLabeled.quote)
    );
    extractedItems.push({
      id: "item-platform-labeled",
      category: "constraint",
      text: platformLabeled.value,
      status: "confirmed",
      quote: platformLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else {
    const techSentence = findSentenceMatching(
      sentences,
      /\b(?:webflow|wordpress|shopify|next\.?js|react|react native|flutter|ios|android|vercel|framer|squarespace|wix|figma|supabase|firebase|stripe)\b/i
    );
    const vagueTechSentence = findSentenceMatching(
      sentences,
      /\b(?:works? great on phones|mobile[- ]friendly|easy to update|scalable|no backend)\b/i
    );
    if (techSentence && !/\blike stripe\b/i.test(techSentence)) {
      const m = /\b(?:webflow|wordpress|shopify|next\.?js|react native|react|flutter|ios|android|vercel|framer|squarespace|wix|figma|supabase|firebase)\b/i.exec(
        techSentence
      );
      if (m) {
        fieldsMap.set(
          "platform",
          makeField(
            "platform",
            "confirmed",
            m[0],
            "Platform or tooling explicitly named.",
            trimQuoteForDisplay(techSentence)
          )
        );
        extractedItems.push({
          id: "item-platform-found",
          category: "constraint",
          text: `Platform: ${m[0]}`,
          status: "confirmed",
          quote: trimQuoteForDisplay(techSentence),
          quoteVerified: false,
          checked: false,
        });
      }
    }
    if (!fieldsMap.has("platform")) {
      if (vagueTechSentence) {
        fieldsMap.set(
          "platform",
          makeField(
            "platform",
            "unclear",
            "To be confirmed",
            "Device or editing expectation hinted without naming platform or stack.",
            trimQuoteForDisplay(vagueTechSentence)
          )
        );
      } else {
        fieldsMap.set(
          "platform",
          makeField("platform", "missing", "To be confirmed", "Not stated in the request.", null)
        );
      }
    }
  }

  // 8. APPROVAL PROCESS
  const approvalLabeled = extractLabeledField(rawText, [/^approval(?: process)?\s*:\s*(.+)$/i, /^sign[- ]?off\s*:\s*(.+)$/i]);
  if (approvalLabeled) {
    fieldsMap.set(
      "approval",
      makeField("approval", "confirmed", approvalLabeled.value, "Clear approver and revision cadence named.", approvalLabeled.quote)
    );
    extractedItems.push({
      id: "item-approval-labeled",
      category: "responsibility",
      text: approvalLabeled.value,
      status: "confirmed",
      quote: approvalLabeled.quote,
      quoteVerified: false,
      checked: false,
    });
  } else {
    const negApproval = findSentenceMatching(sentences, /\bno approval process\b/i);
    const approvalSentence = findSentenceMatching(
      sentences,
      /\b(?:sign[- ]?off|approves?|approval|revision rounds?|final review)\b/i
    );
    if (negApproval) {
      fieldsMap.set(
        "approval",
        makeField("approval", "missing", "To be confirmed", "Client notes approval process is not yet decided.", null)
      );
    } else if (approvalSentence && !NEGATIVE_DECISION_PATTERNS.some((p) => p.test(approvalSentence))) {
      fieldsMap.set(
        "approval",
        makeField(
          "approval",
          "unclear",
          "To be confirmed",
          "Review/approval touched on without naming final approver and revision limit.",
          trimQuoteForDisplay(approvalSentence)
        )
      );
    } else {
      fieldsMap.set(
        "approval",
        makeField("approval", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // 9. DEFINITION OF DONE
  const doneLabeled = extractLabeledField(rawText, [/^definition of done\s*:\s*(.+)$/i, /^acceptance criteria\s*:\s*(.+)$/i, /^done\s*:\s*(.+)$/i]);
  if (doneLabeled) {
    fieldsMap.set(
      "done_criteria",
      makeField("done_criteria", "confirmed", doneLabeled.value, "Measurable completion criteria defined.", doneLabeled.quote)
    );
  } else {
    const vagueDone = findSentenceMatching(
      sentences,
      /\b(?:user[- ]friendly|high[- ]converting|more leads|intuitive|works great|ready to launch)\b/i
    );
    if (vagueDone) {
      fieldsMap.set(
        "done_criteria",
        makeField(
          "done_criteria",
          "unclear",
          "To be confirmed",
          "Success is described subjectively with no testable acceptance checks.",
          trimQuoteForDisplay(vagueDone)
        )
      );
    } else {
      fieldsMap.set(
        "done_criteria",
        makeField("done_criteria", "missing", "To be confirmed", "Not stated in the request.", null)
      );
    }
  }

  // Detect Interpretation Forks from VAGUE_LEXICON (up to 6 most impactful, skipping already-confirmed fields from structured labels)
  const forks: InterpretationFork[] = [];
  const seenTerms = new Set<string>();
  const usedQuotes = new Set<string>();

  for (const entry of VAGUE_LEXICON) {
    if (forks.length >= 6) break;
    if (seenTerms.has(entry.term)) continue;

    // Skip if that exact field is already cleanly confirmed via explicit labeled line
    const field = fieldsMap.get(entry.fieldKey);
    const hasExplicitLabel =
      (entry.fieldKey === "goal" && !!goalLabeled) ||
      (entry.fieldKey === "scope" && !!scopeLabeled) ||
      (entry.fieldKey === "features" && !!featuresLabeled) ||
      (entry.fieldKey === "content_owner" && !!ownerLabeled) ||
      (entry.fieldKey === "deadline" && !!deadlineLabeled) ||
      (entry.fieldKey === "budget" && !!budgetLabeled) ||
      (entry.fieldKey === "platform" && !!platformLabeled) ||
      (entry.fieldKey === "approval" && !!approvalLabeled) ||
      (entry.fieldKey === "done_criteria" && !!doneLabeled);

    if (hasExplicitLabel && field?.status === "confirmed") continue;

    for (const sentence of sentences) {
      const match = entry.pattern.exec(sentence);
      if (match) {
        const matchedPhrase = match[0].trim();
        const quote = normalizeWhitespace(matchedPhrase).length >= 3 ? matchedPhrase : trimQuoteForDisplay(sentence, 100);
        if (usedQuotes.has(quote.toLowerCase())) continue;
        seenTerms.add(entry.term);
        usedQuotes.add(quote.toLowerCase());

        forks.push({
          id: `fork-${forks.length + 1}`,
          term: entry.term,
          quote,
          quoteVerified: false,
          fieldKey: entry.fieldKey,
          question: entry.question,
          priority: entry.priority,
          options: entry.options.map((opt, oi) => ({
            id: `fork-${forks.length + 1}-opt-${oi + 1}`,
            ...opt,
          })),
          selectedOptionId: null,
          customValue: null,
          markerId: null,
        });

        extractedItems.push({
          id: `item-unsettled-${forks.length}`,
          category: "unsettled_decision",
          text: `Vague term "${matchedPhrase}" — needs explicit definition`,
          status: "unclear",
          quote,
          quoteVerified: false,
          checked: false,
        });
        break;
      }
    }
  }

  // Flag additional vague words if fewer than 4 unsettled decisions extracted
  if (extractedItems.filter((i) => i.category === "unsettled_decision").length < 4) {
    const lowerSafe = safeText.toLowerCase();
    for (const word of ADDITIONAL_VAGUE_WORDS) {
      const idx = lowerSafe.indexOf(word.toLowerCase());
      if (idx !== -1 && /\b/.test(word[0])) {
        const exactMatch = safeText.slice(idx, idx + word.length);
        const alreadyCited = extractedItems.some((e) => e.quote?.toLowerCase() === exactMatch.toLowerCase());
        if (!alreadyCited && extractedItems.filter((i) => i.category === "unsettled_decision").length < 5) {
          extractedItems.push({
            id: `item-vague-${word.replace(/\s+/g, "-")}`,
            category: "unsettled_decision",
            text: `Subjective qualifier "${exactMatch}" left open`,
            status: "unclear",
            quote: exactMatch,
            quoteVerified: false,
            checked: false,
          });
        }
      }
    }
  }

  // Build prioritized client questions: every Interpretation Fork becomes a multiple-choice question,
  // plus P1/P2/P3 questions for every remaining Missing or Unclear field.
  const questions: ClientQuestion[] = [];
  const fieldsWithQuestions = new Set<FieldKey>();

  for (const fork of forks) {
    fieldsWithQuestions.add(fork.fieldKey);
    questions.push({
      id: `q-fork-${fork.id}`,
      priority: fork.priority,
      fieldKey: fork.fieldKey,
      question: fork.question,
      whyItMatters: `Clarifies "${fork.quote}" so scope and timeline are locked before quoting.`,
      choices: fork.options.map((o) => `${o.label} (${o.timeImpact})`),
      sourceForkId: fork.id,
    });
  }

  for (const key of FIELD_ORDER) {
    const field = fieldsMap.get(key)!;
    if (field.status !== "confirmed" && !fieldsWithQuestions.has(key)) {
      const tpl = DEFAULT_FIELD_QUESTIONS[key];
      questions.push({
        id: `q-field-${key}`,
        priority: tpl.priority,
        fieldKey: key,
        question: tpl.question,
        whyItMatters: tpl.why,
        choices: [],
        sourceForkId: null,
      });
    }
  }

  const priorityRank = { P1: 0, P2: 1, P3: 2 };
  questions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  const orderedFields = FIELD_ORDER.map((k) => fieldsMap.get(k)!);
  const confirmedCount = orderedFields.filter((f) => f.status === "confirmed").length;
  const summary = promptInjectionDetected
    ? `${projectType} reviewed as untrusted data. Instruction-like text inside the message was ignored; ${confirmedCount}/9 fields confirmed by verified quotes.`
    : confirmedCount >= 7
      ? `${projectType} with ${confirmedCount}/9 brief fields confirmed verbatim from the request.`
      : confirmedCount >= 3
        ? `${projectType} partially specified (${confirmedCount}/9 confirmed). Key decisions remain open before quoting.`
        : `${projectType} with significant gaps (${confirmedCount}/9 confirmed). Do not quote yet — confirm open items below.`;

  return applyProofLock({
    originalText: rawText,
    summary,
    projectType,
    fields: orderedFields,
    extractedItems,
    forks,
    questions,
    engine: "offline",
    providerName: "Offline deterministic engine",
    fallbackReason,
    promptInjectionDetected,
    contradictionsInSource: sourceContradictions,
    analyzedAt: new Date().toISOString(),
  });
}
