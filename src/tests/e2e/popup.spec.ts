import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Popup", () => {
  test("renders with title Email Extractor", async ({ context, extensionId }) => {
    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect(page.locator("h1")).toContainText("Email Extractor");
    await page.close();
  });

  test("renders email list and pro banner with mocked storage", async ({
    background,
    extensionId,
    context,
  }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-1",
            url: "https://example.com",
            emails: [
              { address: "alice@example.com", source: "regex" },
              { address: "bob@example.com", source: "regex" },
              { address: "charlie@example.com", source: "regex" },
              { address: "dave@example.com", source: "regex" },
              { address: "eve@example.com", source: "regex" },
              { address: "frank@example.com", source: "regex" },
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

    const emailItems = page.locator("[data-testid='email-item']");
    // Free tier limits to 5 emails
    await expect(emailItems).toHaveCount(5);
    await expect(page.locator("text=alice@example.com")).toBeVisible();
    await expect(page.locator("text=bob@example.com")).toBeVisible();
    await expect(page.locator("text=charlie@example.com")).toBeVisible();
    await expect(page.locator("text=dave@example.com")).toBeVisible();
    await expect(page.locator("text=eve@example.com")).toBeVisible();
    // frank@example.com is hidden due to free tier limit
    await expect(page.locator("text=frank@example.com")).not.toBeVisible();

    await expect(page.locator("[data-testid='pro-banner']")).toBeVisible();

    await page.close();
  });

  test("click Copy All copies emails to clipboard", async ({
    background,
    extensionId,
    context,
  }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [
          {
            id: "ext-2",
            url: "https://test.com",
            emails: [
              { address: "one@test.com", source: "regex" },
              { address: "two@test.com", source: "regex" },
            ],
            count: 2,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "txt", blockedEmails: [] },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    await page.evaluate(() => {
      window.__copiedText = "";
      const originalWrite = navigator.clipboard.writeText.bind(navigator.clipboard);
      navigator.clipboard.writeText = async (text: string): Promise<void> => {
        window.__copiedText = text;
        await originalWrite(text);
      };
    });

    await page.locator("button:has-text('Copy All')").click();

    const copiedText = await page.evaluate<string>(() => {
      return window.__copiedText ?? "";
    });

    expect(copiedText).toContain("one@test.com");
    expect(copiedText).toContain("two@test.com");

    await page.close();
  });
});

declare global {
  interface Window {
    __copiedText?: string;
  }
}
