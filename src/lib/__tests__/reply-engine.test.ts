import { describe, expect, it } from "vitest";
import { analyzeClientReply, detectFieldContradiction } from "../reply-engine";
import { runOfflineAnalysis } from "../offline-engine";
import { SAMPLE_REQUESTS } from "../samples";

describe("analyzeClientReply", () => {
  it("extracts newly confirmed fields and verifies reply quotes verbatim", () => {
    const vague = SAMPLE_REQUESTS[0];
    const analysis = runOfflineAnalysis(vague.text);
    const comparison = analyzeClientReply(analysis, vague.suggestedReply);

    expect(comparison.updates.length).toBeGreaterThanOrEqual(3);
    expect(comparison.verifiedReplyQuotes).toBe(comparison.totalReplyQuotes);
    expect(comparison.updates.some((u) => u.fieldKey === "budget")).toBe(true);
    expect(comparison.updates.some((u) => u.fieldKey === "deadline")).toBe(true);
  });

  it("flags scope contradiction (5 pages vs single page) and never auto-resolves", () => {
    const wellSpec = SAMPLE_REQUESTS[5];
    const analysis = runOfflineAnalysis(wellSpec.text);
    const comparison = analyzeClientReply(analysis, wellSpec.suggestedReply);

    const scopeContra = comparison.contradictions.find((c) => c.fieldKey === "scope");
    expect(scopeContra).toBeDefined();
    expect(scopeContra?.resolved).toBe(false);
    expect(scopeContra?.chosenSide).toBeNull();
  });

  it("detects budget contradiction between confirmed value and reply", () => {
    const analysis = runOfflineAnalysis("Budget: $5,000 fixed.");
    const budgetField = analysis.fields.find((f) => f.key === "budget")!;
    const contra = detectFieldContradiction(budgetField, "Budget: $2,000 max", "$2,000 max");
    expect(contra).not.toBeNull();
    expect(contra?.resolved).toBe(false);
  });

  it("does not flag contradiction when values match", () => {
    const analysis = runOfflineAnalysis("Budget: $5,000 fixed.");
    const budgetField = analysis.fields.find((f) => f.key === "budget")!;
    const contra = detectFieldContradiction(budgetField, "Budget: $5,000 fixed", "$5,000 fixed");
    expect(contra).toBeNull();
  });
});
