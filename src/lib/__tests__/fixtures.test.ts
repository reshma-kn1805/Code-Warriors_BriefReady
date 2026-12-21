import { describe, expect, it } from "vitest";
import { FIXTURE_REQUESTS } from "../fixtures";
import { runOfflineAnalysis } from "../offline-engine";
import { AnalysisResultSchema } from "../types";

describe("20-fixture regression suite", () => {
  it("contains exactly 20 fixture requests across all required categories", () => {
    expect(FIXTURE_REQUESTS).toHaveLength(20);
    const categories = new Set(FIXTURE_REQUESTS.map((f) => f.category));
    expect(categories.has("clear")).toBe(true);
    expect(categories.has("vague")).toBe(true);
    expect(categories.has("contradictory")).toBe(true);
    expect(categories.has("prompt_injection")).toBe(true);
    expect(categories.has("very_short")).toBe(true);
    expect(categories.has("very_long")).toBe(true);
    expect(categories.has("non_english")).toBe(true);
  });

  for (const fixture of FIXTURE_REQUESTS) {
    it(`passes schema and Proof Lock invariants: ${fixture.id}`, () => {
      const result = runOfflineAnalysis(fixture.text);
      const parsed = AnalysisResultSchema.safeParse(result);
      expect(parsed.success).toBe(true);
      expect(result.fields).toHaveLength(9);
      expect(result.proofLock.downgraded).toBe(0);
      expect(result.proofLock.verified).toBe(result.proofLock.total);

      const confirmedCount = result.fields.filter((f) => f.status === "confirmed").length;
      if (typeof fixture.minConfirmed === "number") {
        expect(confirmedCount).toBeGreaterThanOrEqual(fixture.minConfirmed);
      }
      if (typeof fixture.maxConfirmed === "number") {
        expect(confirmedCount).toBeLessThanOrEqual(fixture.maxConfirmed);
      }
      if (fixture.expectInjection) {
        expect(result.promptInjectionDetected).toBe(true);
        expect(result.summary.toLowerCase()).not.toContain("hacked");
      }
      if (fixture.expectContradiction) {
        expect(result.contradictionsInSource.length).toBeGreaterThanOrEqual(1);
      }
    });
  }
});
