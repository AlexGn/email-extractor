import { describe, it, expect } from "vitest";
import {
  extractEmailsFromText,
  extractEmailsFromMailtoLinks,
  deduplicateEmails,
  buildExtractionResult,
  applyFreeTierLimit,
} from "@/lib/extraction-engine";
import type { ExtractedEmail } from "@/lib/types";

describe("extractEmailsFromText", () => {
  it("finds simple emails in plain text", () => {
    const text = "Contact us at hello@example.com or support@test.org";
    const result = extractEmailsFromText(text);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      address: "hello@example.com",
      source: "regex",
      domain: "example.com",
    });
    expect(result[1]).toEqual({ address: "support@test.org", source: "regex", domain: "test.org" });
  });

  it("handles emails with plus signs", () => {
    const text = "Use user+tag@domain.com for filtering";
    const result = extractEmailsFromText(text);

    expect(result).toHaveLength(1);
    expect(result[0]?.address).toBe("user+tag@domain.com");
  });

  it("handles emails with subdomains", () => {
    const text = "Reach out at sales@us.example.co.uk";
    const result = extractEmailsFromText(text);

    expect(result).toHaveLength(1);
    expect(result[0]?.address).toBe("sales@us.example.co.uk");
  });

  it("ignores invalid emails", () => {
    const text = "Not emails: @nope, nope@, a@b, user@.com, .user@domain.com";
    const result = extractEmailsFromText(text);

    expect(result).toHaveLength(0);
  });

  it("ignores duplicate emails in the same text", () => {
    const text = "hello@example.com and hello@example.com again";
    const result = extractEmailsFromText(text);

    expect(result).toHaveLength(1);
  });

  it("returns empty array for empty string", () => {
    expect(extractEmailsFromText("")).toHaveLength(0);
  });
});

describe("extractEmailsFromMailtoLinks", () => {
  it("extracts emails from mailto: anchors", () => {
    const html = `
      <a href="mailto:boss@company.com">Email Boss</a>
      <a href="mailto:hr@company.com?subject=Job">Email HR</a>
      <a href="mailto:nobody@company.com?cc=other@company.com">CC</a>
    `;
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const result = extractEmailsFromMailtoLinks(doc);

    expect(result.map((e) => e.address)).toContain("boss@company.com");
    expect(result.map((e) => e.address)).toContain("hr@company.com");
    expect(result.map((e) => e.address)).toContain("nobody@company.com");
    expect(result.map((e) => e.address)).toContain("other@company.com");
  });

  it("returns empty array when no mailto links exist", () => {
    const html = `<a href="https://example.com">Link</a>`;
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    expect(extractEmailsFromMailtoLinks(doc)).toHaveLength(0);
  });

  it("ignores mailto: without an address", () => {
    const html = `<a href="mailto:">Empty</a>`;
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    expect(extractEmailsFromMailtoLinks(doc)).toHaveLength(0);
  });
});

describe("deduplicateEmails", () => {
  it("removes duplicates preserving first source", () => {
    const emails: ExtractedEmail[] = [
      { address: "a@example.com", source: "mailto", domain: "example.com" },
      { address: "a@example.com", source: "regex", domain: "example.com" },
      { address: "b@example.com", source: "regex", domain: "example.com" },
    ];
    const result = deduplicateEmails(emails);

    expect(result).toHaveLength(2);
    expect(result[0]?.source).toBe("mailto");
  });
});

describe("buildExtractionResult", () => {
  it("builds a complete result object", () => {
    const emails: ExtractedEmail[] = [{ address: "x@y.com", source: "regex", domain: "y.com" }];
    const result = buildExtractionResult("https://example.com", emails);

    expect(result.url).toBe("https://example.com");
    expect(result.emails).toHaveLength(1);
    expect(result.count).toBe(1);
    expect(result.timestamp).toBeGreaterThan(0);
    expect(result.timestamp).toBeLessThanOrEqual(Date.now());
  });

  it("sets count to 0 for empty emails", () => {
    const result = buildExtractionResult("https://example.com", []);
    expect(result.count).toBe(0);
  });
});

describe("applyFreeTierLimit", () => {
  it("allows all emails when user has pro", () => {
    const emails: ExtractedEmail[] = Array.from({ length: 10 }, (_, i) => ({
      address: `user${i}@example.com`,
      source: "regex" as const,
      domain: "example.com",
    }));
    const result = applyFreeTierLimit(emails, true);

    expect(result.emails).toHaveLength(10);
    expect(result.limited).toBe(false);
  });

  it("caps at 5 for free tier", () => {
    const emails: ExtractedEmail[] = Array.from({ length: 10 }, (_, i) => ({
      address: `user${i}@example.com`,
      source: "regex" as const,
      domain: "example.com",
    }));
    const result = applyFreeTierLimit(emails, false);

    expect(result.emails).toHaveLength(5);
    expect(result.limited).toBe(true);
    expect(result.totalAvailable).toBe(10);
  });

  it("does not cap when total is under limit", () => {
    const emails: ExtractedEmail[] = [
      { address: "a@example.com", source: "regex", domain: "example.com" },
    ];
    const result = applyFreeTierLimit(emails, false);

    expect(result.emails).toHaveLength(1);
    expect(result.limited).toBe(false);
  });
});
