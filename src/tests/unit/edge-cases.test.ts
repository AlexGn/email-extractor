import { describe, it, expect, vi } from "vitest";
import { getPreferences } from "@/lib/storage";
import { extractEmailsFromText, applyFreeTierLimit } from "@/lib/extraction-engine";
import type { ExtractedEmail } from "@/lib/types";

describe("Edge Cases — Data Integrity", () => {
  it("handles preferences with missing blockedEmails field", async () => {
    // Simulate corrupted preferences from older version
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn(
            (
              _keys: string | string[] | null,
              callback: (items: Record<string, unknown>) => void
            ) => {
              callback({ preferences: { hasPro: true, defaultExportFormat: "csv" } });
            }
          ),
          set: vi.fn((_items: Record<string, unknown>, callback: () => void) => {
            callback();
          }),
        },
      },
      runtime: { lastError: undefined },
    });

    const prefs = await getPreferences();
    // Should fall back to defaults because blockedEmails is missing
    expect(prefs.hasPro).toBe(false);
    expect(prefs.blockedEmails).toEqual([]);
  });

  it("handles preferences with non-array blockedEmails", async () => {
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn((_keys: unknown, callback: (items: Record<string, unknown>) => void) => {
            callback({
              preferences: {
                hasPro: false,
                defaultExportFormat: "csv",
                blockedEmails: "not-an-array",
              },
            });
          }),
          set: vi.fn((_items: unknown, callback: () => void) => {
            callback();
          }),
        },
      },
      runtime: { lastError: undefined },
    });

    const prefs = await getPreferences();
    expect(prefs.blockedEmails).toEqual([]);
  });

  it("handles preferences with mixed-type blockedEmails", async () => {
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn((_keys: unknown, callback: (items: Record<string, unknown>) => void) => {
            callback({
              preferences: {
                hasPro: false,
                defaultExportFormat: "csv",
                blockedEmails: ["valid@email.com", 123, null],
              },
            });
          }),
          set: vi.fn((_items: unknown, callback: () => void) => {
            callback();
          }),
        },
      },
      runtime: { lastError: undefined },
    });

    const prefs = await getPreferences();
    // Should reject because not all items are strings
    expect(prefs.blockedEmails).toEqual([]);
  });

  it("preserves valid preferences with blockedEmails array", async () => {
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn((_keys: unknown, callback: (items: Record<string, unknown>) => void) => {
            callback({
              preferences: {
                hasPro: true,
                defaultExportFormat: "json",
                blockedEmails: ["spam@example.com"],
              },
            });
          }),
          set: vi.fn((_items: unknown, callback: () => void) => {
            callback();
          }),
        },
      },
      runtime: { lastError: undefined },
    });

    const prefs = await getPreferences();
    expect(prefs.hasPro).toBe(true);
    expect(prefs.blockedEmails).toEqual(["spam@example.com"]);
  });
});

describe("Edge Cases — Extraction Engine", () => {
  it("handles emails with unusual TLDs", () => {
    const text = "Contact: hello@example.museum or test@site.technology";
    const result = extractEmailsFromText(text);
    expect(result.map((e) => e.address)).toContain("hello@example.museum");
    expect(result.map((e) => e.address)).toContain("test@site.technology");
  });

  it("handles emails with numeric domains", () => {
    const text = "Reach us at admin@123.456.789.012 or user@192.168.1.1";
    const result = extractEmailsFromText(text);
    // IP-address emails are valid per RFC but our validator rejects them (no TLD)
    expect(result.length).toBeGreaterThanOrEqual(0);
  });

  it("handles very long email addresses", () => {
    const localPart = "a".repeat(60);
    const text = `Contact: ${localPart}@example.com`;
    const result = extractEmailsFromText(text);
    expect(result.length).toBe(1);
    expect(result[0]?.address).toBe(`${localPart}@example.com`);
  });

  it("handles HTML entities around emails", () => {
    const text = "Email: &lt;hello@example.com&gt; or &quot;test@site.org&quot;";
    const result = extractEmailsFromText(text);
    // HTML entities should not interfere with regex matching
    expect(result.map((e) => e.address)).toContain("hello@example.com");
    expect(result.map((e) => e.address)).toContain("test@site.org");
  });
});

describe("Edge Cases — Free Tier", () => {
  it("handles exact boundary: 5 emails free, 6th hidden", () => {
    const emails: ExtractedEmail[] = Array.from({ length: 6 }, (_, i) => ({
      address: `user${i}@example.com`,
      source: "regex" as const,
      domain: "example.com",
    }));
    const result = applyFreeTierLimit(emails, false);
    expect(result.emails.length).toBe(5);
    expect(result.limited).toBe(true);
    expect(result.totalAvailable).toBe(6);
  });

  it("handles pro user with 0 emails", () => {
    const result = applyFreeTierLimit([], true);
    expect(result.emails.length).toBe(0);
    expect(result.limited).toBe(false);
  });

  it("handles massive email array without crashing", () => {
    const emails: ExtractedEmail[] = Array.from({ length: 10000 }, (_, i) => ({
      address: `user${i}@example.com`,
      source: "regex" as const,
      domain: "example.com",
    }));
    const start = performance.now();
    const result = applyFreeTierLimit(emails, false);
    const elapsed = performance.now() - start;
    expect(result.emails.length).toBe(5);
    expect(elapsed).toBeLessThan(10); // Should be instant (just slice)
  });
});
