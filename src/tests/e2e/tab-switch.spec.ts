import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Tab Switch", () => {
  test("filters to current tab URL", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-tab-1",
            url: "https://example.com",
            emails: [
              { address: "alice@example.com", source: "regex" },
              { address: "bob@example.com", source: "regex" },
            ],
            count: 2,
            timestamp: Date.now(),
          },
          {
            id: "ext-tab-2",
            url: "https://other.com",
            emails: [{ address: "other@other.com", source: "regex" }],
            count: 1,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.addInitScript(() => {
      chrome.tabs.query = () =>
        Promise.resolve([{ url: "https://example.com" }] as chrome.tabs.Tab[]);
    });
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    // Only emails from current tab URL should be visible
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(2);
    await expect(page.locator("text=alice@example.com")).toBeVisible();
    await expect(page.locator("text=bob@example.com")).toBeVisible();
    await expect(page.locator("text=other@other.com")).not.toBeVisible();

    await page.close();
  });

  test("shows all extractions when URL can't be determined", async ({
    background,
    extensionId,
    context,
  }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-tab-3",
            url: "https://example.com",
            emails: [{ address: "alice@example.com", source: "regex" }],
            count: 1,
            timestamp: Date.now(),
          },
          {
            id: "ext-tab-4",
            url: "https://other.com",
            emails: [{ address: "other@other.com", source: "regex" }],
            count: 1,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.addInitScript(() => {
      chrome.tabs.query = () => Promise.resolve([] as chrome.tabs.Tab[]);
    });
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    // All emails should be visible because URL could not be determined
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(2);
    await expect(page.locator("text=alice@example.com")).toBeVisible();
    await expect(page.locator("text=other@other.com")).toBeVisible();

    await page.close();
  });
});
