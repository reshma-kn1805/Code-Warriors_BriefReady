export interface LLMProvider {
  id: "gemini" | "anthropic" | "openai";
  displayName: string;
  completeJson(args: {
    systemPrompt: string;
    userPrompt: string;
    signal: AbortSignal;
  }): Promise<string>;
}

/**
 * Strips optional markdown code fences around JSON output before parsing.
 */
export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}
