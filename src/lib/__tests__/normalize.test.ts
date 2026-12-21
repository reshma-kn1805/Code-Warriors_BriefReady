import { describe, expect, it } from "vitest";
import { applyProofLock, normalizeWhitespace, UNVERIFIED_QUOTE_WARNING, verifyExactQuote } from "../normalize";
import { runOfflineAnalysis } from "../offline-engine";

describe("normalizeWhitespace", () => {
  it("collapses newlines, tabs, NBSP, and multiple spaces", () => {
    expect(normalizeWhitespace("  need\n\ta\u00A0  modern   site ")).toBe("need a modern site");
  });

  it("normalizes curly quotes to straight quotes", () => {
    expect(normalizeWhitespace("it\u2019s \u201Csimple\u201D")).toBe("it's \"simple\"");
  });
});

describe("verifyExactQuote", () => {
  it("matches verbatim quotes regardless of whitespace wrapping", () => {
    const source = "We need a\n  modern,\tsimple website ASAP.";
    expect(verifyExactQuote(source, "modern, simple website ASAP.")).toBe(true);
  });

  it("rejects fabricated or paraphrased quotes", () => {
    const source = "We need a simple landing page for our bakery.";
    expect(verifyExactQuote(source, "We need a 5-page e-commerce store")).toBe(false);
    expect(verifyExactQuote(source, "")).toBe(false);
    expect(verifyExactQuote(source, null)).toBe(false);
  });
});

describe("applyProofLock", () => {
  it("downgrades Confirmed fields whose quotes cannot be verified", () => {
    const base = runOfflineAnalysis("We need a website for our bakery. Budget is $3,000.");
    const tampered = {
      ...base,
      fields: base.fields.map((f) =>
        f.key === "deadline"
          ? {
              ...f,
              status: "confirmed" as const,
              value: "Next Monday",
              quote: "LAUNCH BY NEXT MONDAY GUARANTEED",
              source: "quote" as const,
              userEdited: false,
              chosenByClient: false,
              fromReply: false,
            }
          : f
      ),
    };

    const locked = applyProofLock(tampered);
    const deadline = locked.fields.find((f) => f.key === "deadline")!;
    expect(deadline.status).toBe("unclear");
    expect(deadline.value).toBe("To be confirmed");
    expect(deadline.quoteVerified).toBe(false);
    expect(deadline.quoteWarning).toBe(UNVERIFIED_QUOTE_WARNING);
    expect(locked.proofLock.downgraded).toBeGreaterThanOrEqual(1);
  });
});
