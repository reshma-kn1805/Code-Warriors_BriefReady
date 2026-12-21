import { NextResponse } from "next/server";
import { createAnthropicProvider } from "@/lib/llm/anthropic";
import { createGeminiProvider } from "@/lib/llm/gemini";
import { createOpenAIProvider } from "@/lib/llm/openai";
import { buildUserPrompt, SYSTEM_PROMPT } from "@/lib/llm/prompt";
import { extractJsonString, type LLMProvider } from "@/lib/llm/provider";
import { applyProofLock } from "@/lib/normalize";
import { detectPromptInjection, runOfflineAnalysis } from "@/lib/offline-engine";
import {
  AnalyzeRequestSchema,
  FIELD_LABELS,
  FIELD_ORDER,
  LLMOutputSchema,
  type AnalysisResult,
  type BriefField,
  type ClientQuestion,
  type InterpretationFork,
} from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REQUEST_TIMEOUT_MS = 20_000;
const RATE_WINDOW_MS = 60_000;
const DEFAULT_RATE_LIMIT = 20;

// In-memory best-effort rate limiter (zero content stored, IP hash window only)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(clientKey: string): boolean {
  const limit = Number(process.env.RATE_LIMIT_PER_MIN) || DEFAULT_RATE_LIMIT;
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || now >= bucket.resetAt) {
    if (rateBuckets.size > 500) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now >= v.resetAt) rateBuckets.delete(k);
      }
    }
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

function resolveProvider(): LLMProvider | null {
  const explicit = (process.env.LLM_PROVIDER || "").trim().toLowerCase();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();

  if (explicit === "gemini" && geminiKey) {
    return createGeminiProvider(geminiKey, process.env.GEMINI_MODEL);
  }
  if (explicit === "anthropic" && anthropicKey) {
    return createAnthropicProvider(anthropicKey, process.env.ANTHROPIC_MODEL);
  }
  if (explicit === "openai" && openaiKey) {
    return createOpenAIProvider(openaiKey, process.env.OPENAI_MODEL);
  }

  if (geminiKey) return createGeminiProvider(geminiKey, process.env.GEMINI_MODEL);
  if (anthropicKey) return createAnthropicProvider(anthropicKey, process.env.ANTHROPIC_MODEL);
  if (openaiKey) return createOpenAIProvider(openaiKey, process.env.OPENAI_MODEL);

  return null;
}

function mapLLMToAnalysis(
  originalText: string,
  parsed: ReturnType<typeof LLMOutputSchema.parse>,
  providerName: string
): AnalysisResult {
  const byKey = new Map(parsed.fields.map((f) => [f.key, f]));
  const injectionFlag = parsed.promptInjectionDetected || detectPromptInjection(originalText);

  // Guarantee all 9 mandatory brief fields exist in deterministic order
  const fields: BriefField[] = FIELD_ORDER.map((key) => {
    const raw = byKey.get(key);
    if (!raw) {
      return {
        key,
        label: FIELD_LABELS[key],
        status: "missing",
        value: "To be confirmed",
        interpretation: "Not stated in the request.",
        quote: null,
        quoteVerified: false,
        quoteWarning: null,
        source: "missing",
        markerId: null,
        userEdited: false,
        chosenByClient: false,
        fromReply: false,
      };
    }

    return {
      key,
      label: FIELD_LABELS[key],
      status: raw.status,
      value: raw.status === "confirmed" && raw.value.trim() ? raw.value.trim() : "To be confirmed",
      interpretation: raw.interpretation.trim() || "Extracted from request.",
      quote: raw.status === "missing" ? null : raw.quote,
      quoteVerified: false,
      quoteWarning: null,
      source: raw.status === "missing" ? "missing" : "quote",
      markerId: null,
      userEdited: false,
      chosenByClient: false,
      fromReply: false,
    };
  });

  const forks: InterpretationFork[] = parsed.forks.map((fork, idx) => ({
    id: `llm-fork-${idx + 1}`,
    term: fork.term,
    quote: fork.quote,
    quoteVerified: false,
    fieldKey: fork.fieldKey,
    question: fork.question,
    priority: fork.priority,
    options: fork.options.map((opt, oi) => ({
      id: `llm-fork-${idx + 1}-opt-${oi + 1}`,
      ...opt,
    })),
    selectedOptionId: null,
    customValue: null,
    markerId: null,
  }));

  // Ensure each fork is also surfaced as a multiple-choice client question
  const questions: ClientQuestion[] = parsed.questions.map((q, idx) => ({
    id: `llm-q-${idx + 1}`,
    priority: q.priority,
    fieldKey: q.fieldKey ?? null,
    question: q.question,
    whyItMatters: q.whyItMatters,
    choices: q.choices ?? [],
    sourceForkId: null,
  }));

  for (const fork of forks) {
    const alreadyCovered = questions.some(
      (q) => q.question.toLowerCase().trim() === fork.question.toLowerCase().trim()
    );
    if (!alreadyCovered) {
      questions.unshift({
        id: `q-for-${fork.id}`,
        priority: fork.priority,
        fieldKey: fork.fieldKey,
        question: fork.question,
        whyItMatters: `Clarifies "${fork.quote}" before quoting.`,
        choices: fork.options.map((o) => `${o.label} (${o.timeImpact})`),
        sourceForkId: fork.id,
      });
    }
  }

  return applyProofLock({
    originalText,
    summary: parsed.summary,
    projectType: parsed.projectType,
    fields,
    extractedItems: parsed.extractedItems.map((item, idx) => ({
      id: `llm-item-${idx + 1}`,
      ...item,
      quoteVerified: false,
      checked: false,
    })),
    forks,
    questions,
    engine: "llm",
    providerName,
    fallbackReason: null,
    promptInjectionDetected: injectionFlag,
    contradictionsInSource: [],
    analyzedAt: new Date().toISOString(),
  });
}

async function callProviderWithOneRetry(
  provider: LLMProvider,
  text: string
): Promise<ReturnType<typeof LLMOutputSchema.parse>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const rawReply = await provider.completeJson({
        systemPrompt: SYSTEM_PROMPT,
        userPrompt: buildUserPrompt(text, attempt === 1),
        signal: controller.signal,
      });

      try {
        const json = JSON.parse(extractJsonString(rawReply));
        const validated = LLMOutputSchema.safeParse(json);
        if (validated.success) return validated.data;
      } catch {
        // Retry once on invalid JSON
      }
    }
    throw new Error("Invalid JSON output after retry");
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: Request) {
  // Never log client request text
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsedInput = AnalyzeRequestSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      { error: parsedInput.error.issues[0]?.message ?? "Invalid request." },
      { status: 400 }
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "local";

  const { text } = parsedInput.data;

  // On rate limit, serve deterministic offline fallback smoothly rather than failing blank
  if (!checkRateLimit(ip)) {
    const fallback = runOfflineAnalysis(text, "Rate limit reached — switched to offline analysis.");
    return NextResponse.json(fallback, { status: 200 });
  }

  const provider = resolveProvider();
  if (!provider) {
    const fallback = runOfflineAnalysis(text, "No server API key configured.");
    return NextResponse.json(fallback, { status: 200 });
  }

  try {
    const llmOutput = await callProviderWithOneRetry(provider, text);
    const analysis = mapLLMToAnalysis(text, llmOutput, provider.displayName);
    return NextResponse.json(analysis, { status: 200 });
  } catch (error) {
    const reason =
      error instanceof Error && error.name === "AbortError"
        ? "AI request timed out after 20s — switched to offline analysis."
        : "AI provider unavailable or returned invalid JSON — switched to offline analysis.";
    const fallback = runOfflineAnalysis(text, reason);
    return NextResponse.json(fallback, { status: 200 });
  }
}
