import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  saveExtraction,
  getExtractions,
  clearExtractions,
  getPreferences,
  setPreferences,
} from "@/lib/storage";
import type { ExtractionResult, UserPreferences } from "@/lib/types";

describe("storage", () => {
  let storage: Record<string, unknown> = {};
  let lastError: Error | undefined = undefined;

  beforeEach(() => {
    storage = {};
    lastError = undefined;
    vi.stubGlobal("chrome", {
      storage: {
        local: {
          get: vi.fn(
            (
              keys: string | string[] | null,
              callback: (items: Record<string, unknown>) => void
            ) => {
              chrome.runtime.lastError = lastError;
              if (Array.isArray(keys)) {
                const result: Record<string, unknown> = {};
                for (const key of keys) {
                  if (key in storage) {
                    result[key] = storage[key];
                  }
                }
                callback(result);
              } else if (typeof keys === "string") {
                callback(keys in storage ? { [keys]: storage[keys] } : {});
              } else {
                callback({ ...storage });
              }
            }
          ),
          set: vi.fn((items: Record<string, unknown>, callback: () => void) => {
            chrome.runtime.lastError = lastError;
            Object.assign(storage, items);
            callback();
          }),
          remove: vi.fn((keys: string | string[], callback: () => void) => {
            chrome.runtime.lastError = lastError;
            const keyArray = Array.isArray(keys) ? keys : [keys];
            for (const key of keyArray) {
              // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
              delete storage[key];
            }
            callback();
          }),
        },
      },
      runtime: {
        lastError: undefined as Error | undefined,
      },
    });
  });

  describe("saveExtraction", () => {
    it("saves a new extraction", async () => {
      const result: ExtractionResult = {
        url: "https://example.com",
        emails: [{ address: "a@example.com", source: "regex", domain: "example.com" }],
        count: 1,
        timestamp: Date.now(),
      };

      const entry = await saveExtraction(result);
      expect(entry.url).toBe(result.url);
      expect(entry.emails).toHaveLength(1);
      expect(entry.count).toBe(1);
    });

    it("replaces existing entry for same URL", async () => {
      const first: ExtractionResult = {
        url: "https://example.com",
        emails: [{ address: "old@example.com", source: "regex", domain: "example.com" }],
        count: 1,
        timestamp: Date.now() - 1000,
      };
      const second: ExtractionResult = {
        url: "https://example.com",
        emails: [
          { address: "new1@example.com", source: "regex", domain: "example.com" },
          { address: "new2@example.com", source: "regex", domain: "example.com" },
        ],
        count: 2,
        timestamp: Date.now(),
      };

      await saveExtraction(first);
      await saveExtraction(second);

      const all = await getExtractions();
      expect(all).toHaveLength(1);
      expect(all[0]?.count).toBe(2);
    });

    it("appends entries for different URLs", async () => {
      const a: ExtractionResult = {
        url: "https://a.com",
        emails: [{ address: "a@a.com", source: "regex", domain: "a.com" }],
        count: 1,
        timestamp: Date.now(),
      };
      const b: ExtractionResult = {
        url: "https://b.com",
        emails: [{ address: "b@b.com", source: "regex", domain: "b.com" }],
        count: 1,
        timestamp: Date.now(),
      };

      await saveExtraction(a);
      await saveExtraction(b);

      const all = await getExtractions();
      expect(all).toHaveLength(2);
    });

    it("throws on quota error", async () => {
      lastError = new Error("QUOTA_BYTES_PER_ITEM quota exceeded");
      const result: ExtractionResult = {
        url: "https://example.com",
        emails: [{ address: "a@example.com", source: "regex", domain: "example.com" }],
        count: 1,
        timestamp: Date.now(),
      };

      await expect(saveExtraction(result)).rejects.toThrow("quota");
    });
  });

  describe("getExtractions", () => {
    it("returns empty array when no data", async () => {
      const result = await getExtractions();
      expect(result).toHaveLength(0);
    });

    it("filters corrupted entries", async () => {
      storage["extractions"] = [
        {
          id: "good",
          url: "https://good.com",
          emails: [{ address: "a@good.com", source: "regex" }],
          count: 1,
          timestamp: Date.now(),
        },
        {
          id: "bad",
          url: "https://bad.com",
          emails: "not-an-array",
          count: 1,
          timestamp: Date.now(),
        },
        { url: "missing-id", emails: [], count: 0, timestamp: Date.now() },
      ];

      const result = await getExtractions();
      expect(result).toHaveLength(1);
      expect(result[0]?.id).toBe("good");
    });

    it("returns valid entries", async () => {
      const entry = {
        id: "test-1",
        url: "https://example.com",
        emails: [{ address: "a@example.com", source: "regex" }],
        count: 1,
        timestamp: Date.now(),
      };
      storage["extractions"] = [entry];

      const result = await getExtractions();
      expect(result).toHaveLength(1);
      expect(result[0]?.url).toBe("https://example.com");
    });
  });

  describe("clearExtractions", () => {
    it("removes all extractions", async () => {
      storage["extractions"] = [
        { id: "x", url: "https://x.com", emails: [], count: 0, timestamp: Date.now() },
      ];
      await clearExtractions();
      const result = await getExtractions();
      expect(result).toHaveLength(0);
    });
  });

  describe("getPreferences", () => {
    it("returns defaults when no data", async () => {
      const prefs = await getPreferences();
      expect(prefs.hasPro).toBe(false);
      expect(prefs.defaultExportFormat).toBe("csv");
      expect(prefs.blockedEmails).toHaveLength(0);
    });

    it("returns valid preferences", async () => {
      storage["preferences"] = {
        hasPro: true,
        defaultExportFormat: "json",
        blockedEmails: ["a@b.com"],
      };
      const prefs = await getPreferences();
      expect(prefs.hasPro).toBe(true);
      expect(prefs.defaultExportFormat).toBe("json");
    });

    it("returns defaults when corrupted", async () => {
      storage["preferences"] = { hasPro: "not-a-boolean", defaultExportFormat: "xml" };
      const prefs = await getPreferences();
      expect(prefs.hasPro).toBe(false);
      expect(prefs.defaultExportFormat).toBe("csv");
    });
  });

  describe("setPreferences", () => {
    it("saves preferences", async () => {
      const prefs: UserPreferences = {
        hasPro: true,
        defaultExportFormat: "txt",
        blockedEmails: ["spam@example.com"],
      };
      await setPreferences(prefs);
      const result = await getPreferences();
      expect(result.hasPro).toBe(true);
      expect(result.blockedEmails).toContain("spam@example.com");
    });
  });
});
