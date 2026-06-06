import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Content Script", () => {
  test("auto-extracts emails when visiting a page", async ({ extensionId, context }) => {
    const page = await context.newPage();
    await page.goto("https://www.mozilla.org/en-US/contact/");

    // Wait for content script to auto-extract
    await page.waitForTimeout(2000);

    // Open popup and verify some emails were extracted
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);

    const emailCount = await popup.locator("[data-testid='email-item']").count();
    expect(emailCount).toBeGreaterThan(0);

    await page.close();
    await popup.close();
  });

  test("shows toast on pages with emails", async ({ context }) => {
    const page = await context.newPage();
    await page.goto("https://www.mozilla.org/en-US/contact/");

    // Wait for content script toast
    await page.waitForTimeout(2000);

    const toast = page.locator("#email-extractor-toast");
    await expect(toast).toContainText("extracted");

    await page.close();
  });
});
