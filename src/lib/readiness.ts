import type { BriefField, ReadinessReport } from "./types";

/**
 * Calculates brief readiness across the 9 mandatory fields.
 * Confirmed = 100% weight, Unclear = 35% weight, Missing = 0% weight.
 * Thresholds:
 *   - >= 85% and >= 7 confirmed and 0 missing P1 blockers => "Ready to start"
 *   - >= 45% => "Almost ready"
 *   - < 45% => "Not ready to quote"
 */
export function calculateReadiness(fields: BriefField[]): ReadinessReport {
  const confirmedCount = fields.filter((f) => f.status === "confirmed").length;
  const unclearCount = fields.filter((f) => f.status === "unclear").length;
  const missingCount = fields.filter((f) => f.status === "missing").length;

  const totalFields = Math.max(fields.length, 1);
  const score = (confirmedCount * 1 + unclearCount * 0.35) / totalFields;
  const percent = Math.round(score * 100);

  const p1Keys = new Set(["goal", "scope", "deadline", "budget"]);
  const p1Confirmed = fields.filter((f) => p1Keys.has(f.key) && f.status === "confirmed").length;

  let status: ReadinessReport["status"];
  if (percent >= 80 && confirmedCount >= 7 && p1Confirmed === p1Keys.size) {
    status = "Ready to start";
  } else if (percent >= 42 || confirmedCount >= 3) {
    status = "Almost ready";
  } else {
    status = "Not ready to quote";
  }

  return {
    percent,
    confirmedCount,
    unclearCount,
    missingCount,
    status,
    segments: fields.map((f) => ({
      key: f.key,
      label: f.label,
      status: f.status,
    })),
  };
}
