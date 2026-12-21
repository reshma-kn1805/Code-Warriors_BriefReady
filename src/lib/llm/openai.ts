import type { LLMProvider } from "./provider";

export function createOpenAIProvider(apiKey: string, model?: string): LLMProvider {
  const resolvedModel = model?.trim() || "gpt-4o-mini";
  return {
    id: "openai",
    displayName: `OpenAI (${resolvedModel})`,
    async completeJson({ systemPrompt, userPrompt, signal }) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        signal,
        body: JSON.stringify({
          model: resolvedModel,
          temperature: 0.1,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI HTTP ${response.status}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error("OpenAI returned empty response");
      return text;
    },
  };
}
