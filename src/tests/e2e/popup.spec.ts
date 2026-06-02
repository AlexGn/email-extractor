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
            emails: ["alice@example.com", "bob@example.com", "charlie@example.com"],
            count: 3,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: false, defaultExportFormat: "csv" },
      });
    });

    const page = await context.newPage();
    await page.goto(`chrome-extension://${extensionId}/popup.html`);

    const emailItems = page.locator("[data-testid='email-item']");
    await expect(emailItems).toHaveCount(3);
    await expect(page.locator("text=alice@example.com")).toBeVisible();
    await expect(page.locator("text=bob@example.com")).toBeVisible();
    await expect(page.locator("text=charlie@example.com")).toBeVisible();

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
            emails: ["one@test.com", "two@test.com"],
            count: 2,
            timestamp: Date.now(),
          },
        ],
        preferences: { hasPro: true, defaultExportFormat: "txt" },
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
