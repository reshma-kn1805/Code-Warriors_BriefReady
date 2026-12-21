import { describe, expect, it } from "vitest";
import { calculateReadiness } from "../readiness";
import { runOfflineAnalysis } from "../offline-engine";
import { SAMPLE_REQUESTS } from "../samples";

describe("calculateReadiness", () => {
  it("reports Not ready to quote for a vague request", () => {
    const analysis = runOfflineAnalysis(SAMPLE_REQUESTS[0].text);
    const report = calculateReadiness(analysis.fields);
    expect(report.segments).toHaveLength(9);
    expect(report.confirmedCount).toBeLessThan(3);
    expect(report.status).toBe("Not ready to quote");
  });

  it("reports Ready to start for a complete well-specified brief", () => {
    const analysis = runOfflineAnalysis(SAMPLE_REQUESTS[5].text);
    const report = calculateReadiness(analysis.fields);
    expect(report.confirmedCount).toBeGreaterThanOrEqual(8);
    expect(report.percent).toBeGreaterThanOrEqual(80);
    expect(report.status).toBe("Ready to start");
  });

  it("counts confirmed + unclear + missing = 9 always", () => {
    const analysis = runOfflineAnalysis("Short ping");
    const report = calculateReadiness(analysis.fields);
    expect(report.confirmedCount + report.unclearCount + report.missingCount).toBe(9);
  });
});
