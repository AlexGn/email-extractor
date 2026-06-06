import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

async function mockExtractions(
  background: import("@playwright/test").Worker,
  extractions: unknown[]
) {
  await background.evaluate(async (data) => {
    await chrome.storage.local.set({
      extractions: data,
      preferences: { hasPro: true, defaultExportFormat: "csv", blockedEmails: [] },
    });
  }, extractions);
}

async function openPopup(context: import("@playwright/test").BrowserContext, extensionId: string) {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${extensionId}/popup.html`);
  return page;
}

test.describe("Export", () => {
  test("exports emails as CSV", async ({ background, extensionId, context }) => {
    await mockExtractions(background, [
      {
        id: "ext-export-1",
        url: "https://example.com",
        emails: [
          { address: "alice@example.com", source: "regex" },
          { address: "bob@example.com", source: "mailto" },
          { address: "charlie@example.com", source: "regex" },
        ],
        count: 3,
        timestamp: Date.now(),
      },
    ]);

    const page = await openPopup(context, extensionId);

    let downloadFilename = "";
    page.on("download", (dl) => {
      downloadFilename = dl.suggestedFilename();
    });

    await page.locator("button:has-text('Export')").click();
    await page.locator("button:has-text('CSV')").click();

    await expect.poll(() => downloadFilename).toBe("emails.csv");

    await page.close();
  });

  test("exports emails as JSON", async ({ background, extensionId, context }) => {
    await mockExtractions(background, [
      {
        id: "ext-export-2",
        url: "https://example.com",
        emails: [
          { address: "alice@example.com", source: "regex" },
          { address: "bob@example.com", source: "mailto" },
          { address: "charlie@example.com", source: "regex" },
        ],
        count: 3,
        timestamp: Date.now(),
      },
    ]);

    const page = await openPopup(context, extensionId);

    let downloadFilename = "";
    page.on("download", (dl) => {
      downloadFilename = dl.suggestedFilename();
    });

    await page.locator("button:has-text('Export')").click();
    await page.locator("button:has-text('JSON')").click();

    await expect.poll(() => downloadFilename).toBe("emails.json");

    await page.close();
  });

  test("exports emails as TXT", async ({ background, extensionId, context }) => {
    await mockExtractions(background, [
      {
        id: "ext-export-3",
        url: "https://example.com",
        emails: [
          { address: "alice@example.com", source: "regex" },
          { address: "bob@example.com", source: "mailto" },
          { address: "charlie@example.com", source: "regex" },
        ],
        count: 3,
        timestamp: Date.now(),
      },
    ]);

    const page = await openPopup(context, extensionId);

    let downloadFilename = "";
    page.on("download", (dl) => {
      downloadFilename = dl.suggestedFilename();
    });

    await page.locator("button:has-text('Export')").click();
    await page.locator("button:has-text('TXT')").click();

    await expect.poll(() => downloadFilename).toBe("emails.txt");

    await page.close();
  });

  test("export button disabled when no emails", async ({ background, extensionId, context }) => {
    await background.evaluate(async () => {
      await chrome.storage.local.set({
        extractions: [],
        preferences: { hasPro: false, defaultExportFormat: "csv", blockedEmails: [] },
      });
    });

    const page = await openPopup(context, extensionId);
    const exportButton = page.locator("button:has-text('Export')");
    await expect(exportButton).toBeDisabled();

    await page.close();
  });
});
