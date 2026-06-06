import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Empty State", () => {
  test("shows empty state when no emails", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("text=No emails on this page.")).toBeVisible();

    await page.close();
  });

  test("shows error state when background fails", async ({ extensionId, context }) => {
    const page = await context.newPage();

    // Override chrome.runtime.sendMessage to throw before navigating
    await page.addInitScript(() => {
      chrome.runtime.sendMessage = () => {
        throw new Error("Background crashed");
      };
    });

    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("text=Background crashed")).toBeVisible();

    await page.close();
  });
});
