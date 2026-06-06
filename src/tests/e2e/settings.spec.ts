import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Settings", () => {
  test("opens settings panel", async ({ extensionId, context }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await page.locator("button[title='Settings']").click();
    await expect(page.locator("text=Settings")).toBeVisible();
    await expect(page.locator("text=Hide my email from results")).toBeVisible();

    await page.close();
  });

  test("adds blocked email", async ({ extensionId, context }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await page.locator("button[title='Settings']").click();
    await page.locator("input[type='email']").fill("hide@example.com");
    await page.locator("button:has-text('Hide')").click();

    await expect(page.locator("text=hide@example.com")).toBeVisible();

    await page.close();
  });

  test("removes blocked email", async ({ extensionId, context }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await page.locator("button[title='Settings']").click();
    await page.locator("input[type='email']").fill("hide@example.com");
    await page.locator("button:has-text('Hide')").click();
    await expect(page.locator("text=hide@example.com")).toBeVisible();

    await page.locator("button:has-text('×')").click();
    await expect(page.locator("text=hide@example.com")).not.toBeVisible();

    await page.close();
  });

  test("blocked email filtered from list", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-settings-1",
            url: "https://example.com",
            emails: [
              { address: "alice@example.com", source: "regex" },
              { address: "bob@example.com", source: "regex" },
              { address: "hide@example.com", source: "regex" },
            ],
            count: 3,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    // Verify all 3 initially visible
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(3);

    await page.locator("button[title='Settings']").click();
    await page.locator("input[type='email']").fill("hide@example.com");
    await page.locator("button:has-text('Hide')").click();

    // Verify blocked email is removed from list (now only 2 items)
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(2);

    await page.close();
  });

  test("clears history", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-settings-2",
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
    await page.addInitScript(() => {
      chrome.tabs.query = () =>
        Promise.resolve([{ url: "https://example.com" }] as chrome.tabs.Tab[]);
    });
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await expect(page.locator("[data-testid='email-item']")).toHaveCount(1);

    await page.locator("button[title='Settings']").click();
    await page.locator("text=Clear History").click();

    // After clearing, the email list should be empty
    await expect(page.locator("[data-testid='email-item']")).toHaveCount(0);
    await expect(page.locator("text=No emails on this page.")).toBeVisible();

    await page.close();
  });
});
