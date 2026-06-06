import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Pro Banner", () => {
  test("shows pro banner when over free tier", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-pro-1",
            url: "https://example.com",
            emails: [
              { address: "a1@example.com", source: "regex" },
              { address: "a2@example.com", source: "regex" },
              { address: "a3@example.com", source: "regex" },
              { address: "a4@example.com", source: "regex" },
              { address: "a5@example.com", source: "regex" },
              { address: "a6@example.com", source: "regex" },
            ],
            count: 6,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("[data-testid='pro-banner']")).toBeVisible();
    await expect(page.locator("text=1 more email found")).toBeVisible();

    await page.close();
  });

  test("hides pro banner at exactly free tier limit", async ({
    background,
    extensionId,
    context,
  }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-pro-2",
            url: "https://example.com",
            emails: [
              { address: "a1@example.com", source: "regex" },
              { address: "a2@example.com", source: "regex" },
              { address: "a3@example.com", source: "regex" },
              { address: "a4@example.com", source: "regex" },
              { address: "a5@example.com", source: "regex" },
            ],
            count: 5,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("[data-testid='pro-banner']")).not.toBeVisible();

    await page.close();
  });

  test("hides pro banner when user has pro", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-pro-3",
            url: "https://example.com",
            emails: [
              { address: "a1@example.com", source: "regex" },
              { address: "a2@example.com", source: "regex" },
              { address: "a3@example.com", source: "regex" },
              { address: "a4@example.com", source: "regex" },
              { address: "a5@example.com", source: "regex" },
              { address: "a6@example.com", source: "regex" },
            ],
            count: 6,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("[data-testid='pro-banner']")).not.toBeVisible();
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(6);

    await page.close();
  });

  test("upgrade button is clickable", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-pro-4",
            url: "https://example.com",
            emails: [
              { address: "a1@example.com", source: "regex" },
              { address: "a2@example.com", source: "regex" },
              { address: "a3@example.com", source: "regex" },
              { address: "a4@example.com", source: "regex" },
              { address: "a5@example.com", source: "regex" },
              { address: "a6@example.com", source: "regex" },
            ],
            count: 6,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    // Verify button exists and clicking it does not throw
    const upgradeButton = page.locator("[data-testid='pro-banner'] button:has-text('Unlock Pro')");
    await expect(upgradeButton).toBeVisible();
    await expect(upgradeButton).toBeEnabled();

    // Click should not error (window.open to Stripe may open a new tab in headed mode)
    await upgradeButton.click();

    await page.close();
  });
});
