import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Refresh Flow", () => {
  test("refresh button reloads data", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-refresh-1",
            url: "https://example.com",
            emails: [
              { address: "alice@example.com", source: "regex" },
              { address: "bob@example.com", source: "regex" },
            ],
            count: 2,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("[data-testid='email-item']")).toHaveCount(2);

    await page.locator("button:has-text('Refresh')").click();

    // After refresh, data should still be present
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(2);

    await page.close();
  });

  test("refresh does not crash on rapid clicks", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-refresh-2",
            url: "https://example.com",
            emails: [{ address: "alice@example.com", source: "regex" }],
            count: 1,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    const refreshButton = page.locator("button:has-text('Refresh')");

    // Click Refresh twice rapidly — should not crash
    await refreshButton.click();
    await refreshButton.click();

    // Data should still be present after rapid refreshes
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(1);
    await expect(refreshButton).toBeEnabled();

    await page.close();
  });

  test("refresh handles empty storage", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("text=No emails on this page.")).toBeVisible();

    await page.locator("button:has-text('Refresh')").click();

    // Still shows empty state after refresh
    await expect(page.locator("text=No emails on this page.")).toBeVisible();

    await page.close();
  });
});
