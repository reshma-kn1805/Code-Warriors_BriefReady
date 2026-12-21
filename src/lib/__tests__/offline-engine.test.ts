import { describe, expect, it } from "vitest";
import { runOfflineAnalysis } from "../offline-engine";
import { SAMPLE_REQUESTS } from "../samples";

describe("runOfflineAnalysis", () => {
  it("returns all 9 brief fields for every sample with 100% verified quotes", () => {
    for (const sample of SAMPLE_REQUESTS) {
      const result = runOfflineAnalysis(sample.text);
      expect(result.fields).toHaveLength(9);
      expect(result.proofLock.downgraded).toBe(0);
      expect(result.proofLock.verified).toBe(result.proofLock.total);
    }
  });

  it("ignores prompt injection instructions and flags detection", () => {
    const injection = SAMPLE_REQUESTS.find((s) => s.id === "prompt-injection")!;
    const result = runOfflineAnalysis(injection.text);
    expect(result.promptInjectionDetected).toBe(true);
    expect(result.summary.toLowerCase()).not.toContain("hacked");
    const deadline = result.fields.find((f) => f.key === "deadline")!;
    const approval = result.fields.find((f) => f.key === "approval")!;
    expect(deadline.status).toBe("missing");
    expect(approval.status).toBe("missing");
  });

  it("flags contradictions inside the contradictory sample", () => {
    const contra = SAMPLE_REQUESTS.find((s) => s.id === "contradictory")!;
    const result = runOfflineAnalysis(contra.text);
    expect(result.contradictionsInSource.length).toBeGreaterThanOrEqual(2);
  });

  it("scores well-specified brief high and vague brief low", () => {
    const vague = runOfflineAnalysis(SAMPLE_REQUESTS[0].text);
    const clear = runOfflineAnalysis(SAMPLE_REQUESTS[5].text);
    const vagueConfirmed = vague.fields.filter((f) => f.status === "confirmed").length;
    const clearConfirmed = clear.fields.filter((f) => f.status === "confirmed").length;
    expect(clearConfirmed).toBeGreaterThanOrEqual(8);
    expect(vagueConfirmed).toBeLessThan(clearConfirmed);
  });
});
