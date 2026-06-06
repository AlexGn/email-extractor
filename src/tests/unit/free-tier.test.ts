import { describe, it, expect } from "vitest";
import { applyFreeTierLimit } from "@/lib/extraction-engine";
import type { ExtractedEmail } from "@/lib/types";

function makeEmails(count: number): ExtractedEmail[] {
  return Array.from({ length: count }, (_, i) => ({
    address: `user${i}@example.com`,
    source: "regex" as const,
    domain: "example.com",
  }));
}

describe("applyFreeTierLimit edge cases", () => {
  it("shows all emails at exactly the free tier limit (5)", () => {
    const emails = makeEmails(5);
    const result = applyFreeTierLimit(emails, false);
    expect(result.emails).toHaveLength(5);
    expect(result.limited).toBe(false);
    expect(result.totalAvailable).toBe(5);
  });

  it("shows 5 and reports 1 hidden when 1 over limit (6)", () => {
    const emails = makeEmails(6);
    const result = applyFreeTierLimit(emails, false);
    expect(result.emails).toHaveLength(5);
    expect(result.limited).toBe(true);
    expect(result.totalAvailable).toBe(6);
  });

  it("shows all when user has pro", () => {
    const emails = makeEmails(100);
    const result = applyFreeTierLimit(emails, true);
    expect(result.emails).toHaveLength(100);
    expect(result.limited).toBe(false);
  });

  it("handles 0 emails with free tier", () => {
    const result = applyFreeTierLimit([], false);
    expect(result.emails).toHaveLength(0);
    expect(result.limited).toBe(false);
    expect(result.totalAvailable).toBe(0);
  });

  it("handles 0 emails with pro", () => {
    const result = applyFreeTierLimit([], true);
    expect(result.emails).toHaveLength(0);
    expect(result.limited).toBe(false);
    expect(result.totalAvailable).toBe(0);
  });

  it("handles 1 email with free tier", () => {
    const emails = makeEmails(1);
    const result = applyFreeTierLimit(emails, false);
    expect(result.emails).toHaveLength(1);
    expect(result.limited).toBe(false);
  });
});
