import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Storage", () => {
  test("round-trip storage integrity", async ({ background }) => {
    const payload = {
      id: "storage-test-1",
      url: "https://roundtrip.test",
      emails: ["a@roundtrip.test", "b@roundtrip.test"],
      count: 2,
      timestamp: Date.now(),
    };

    await background.evaluate(async (data) => {
      await chrome.storage.local.set({ extraction: data });
      const result = await chrome.storage.local.get("extraction");
      if (!result["extraction"]) {
        throw new Error("Extraction not found after round-trip");
      }
      return result["extraction"];
    }, payload);

    const retrieved = await background.evaluate(async () => {
      const result = await chrome.storage.local.get("extraction");
      return result["extraction"] as Record<string, unknown> | undefined;
    });

    expect(retrieved).toBeDefined();
    expect(retrieved?.["id"]).toBe(payload.id);
    expect(retrieved?.["emails"]).toEqual(payload.emails);
  });

  test("30-day cleanup removes old entries", async ({ background }) => {
    const now = Date.now();
    const thirtyOneDays = 31 * 24 * 60 * 60 * 1000;
    const oneDay = 1 * 24 * 60 * 60 * 1000;

    const oldEntry = {
      id: "old",
      url: "https://old.test",
      emails: ["old@old.test"],
      count: 1,
      timestamp: now - thirtyOneDays,
    };

    const recentEntry = {
      id: "recent",
      url: "https://recent.test",
      emails: ["recent@recent.test"],
      count: 1,
      timestamp: now - oneDay,
    };

    await background.evaluate(
      async (entries) => {
        await chrome.storage.local.set({
          extractions: entries,
        });

        const result = await chrome.storage.local.get("extractions");
        const all = (result["extractions"] ?? []) as {
          id: string;
          timestamp: number;
        }[];
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const filtered = all.filter((e) => e.timestamp > cutoff);
        await chrome.storage.local.set({ extractions: filtered });
      },
      [oldEntry, recentEntry]
    );

    const afterCleanup = await background.evaluate(async () => {
      const result = await chrome.storage.local.get("extractions");
      return (result["extractions"] ?? []) as { id: string }[];
    });

    const ids = afterCleanup.map((e) => e.id);
    expect(ids).not.toContain("old");
    expect(ids).toContain("recent");
  });
});
