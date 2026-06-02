import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, test as baseTest, type BrowserContext, type Worker } from "@playwright/test";

export interface ExtensionFixtures {
  context: BrowserContext;
  extensionId: string;
  background: Worker;
}

export const test = baseTest.extend<ExtensionFixtures>({
  context: async ({}, use) => {
    const pathToExtension = path.resolve(process.cwd(), ".output/chrome-mv3-dev");
    const userDataDir = mkdtempSync(path.join(tmpdir(), "pw-ext-"));
    const context = await chromium.launchPersistentContext(userDataDir, {
      headless: true,
      args: [
        "--headless=new",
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
      background = await context.waitForEvent("serviceworker");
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
      background = await context.waitForEvent("serviceworker");
    }
    await use(background);
  },
});
