import type { LLMProvider } from "./provider";

export function createAnthropicProvider(apiKey: string, model?: string): LLMProvider {
  const resolvedModel = model?.trim() || "claude-3-5-sonnet-latest";
  return {
    id: "anthropic",
    displayName: `Anthropic (${resolvedModel})`,
    async completeJson({ systemPrompt, userPrompt, signal }) {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        signal,
        body: JSON.stringify({
          model: resolvedModel,
          max_tokens: 2400,
          temperature: 0.1,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!response.ok) {
        throw new Error(`Anthropic HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        content?: Array<{ type?: string; text?: string }>;
      };
      const text = data.content?.find((c) => c.type === "text")?.text;
      if (!text) throw new Error("Anthropic returned empty response");
      return text;
    },
  };
}
