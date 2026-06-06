import path from "node:path";
import { chromium, test as baseTest, type BrowserContext, type Worker } from "@playwright/test";

export interface ExtensionFixtures {
  context: BrowserContext;
  extensionId: string;
  background: Worker;
}

/**
 * Playwright fixture for testing a Chrome MV3 extension.
 *
 * CRITICAL: `channel: 'chromium'` is required for headless extension testing
 * in Playwright v1.49+. Do NOT use `--headless=new` — it causes
 * `waitForEvent('serviceworker')` to hang indefinitely.
 *
 * See: https://playwright.dev/docs/chrome-extensions
 */
export const test = baseTest.extend<ExtensionFixtures>({
  context: async ({}, use) => {
    const pathToExtension = path.resolve(process.cwd(), ".output/chrome-mv3");
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: [
        `--disable-extensions-except=${pathToExtension}`,
        `--load-extension=${pathToExtension}`,
      ],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    let [background] = context.serviceWorkers();
    if (!background) {
      background = await context.waitForEvent("serviceworker", { timeout: 30000 });
    }
    const url = background.url();
    const extensionId = url.split("/")[2];
    if (!extensionId) {
      throw new Error(`Could not determine extension ID from service worker URL: ${url}`);
    }
    await use(extensionId);
  },
  background: async ({ context }, use) => {
    let [background] = context.serviceWorkers();
    if (!background) {
      background = await context.waitForEvent("serviceworker", { timeout: 30000 });
    }
    await use(background);
  },
});
