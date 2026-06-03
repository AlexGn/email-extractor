# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: popup.spec.ts >> Popup >> renders email list and pro banner with mocked storage
- Location: src/tests/e2e/popup.spec.ts:12:3

# Error details

```
Test timeout of 30000ms exceeded while setting up "background".
```

```
Error: browserContext.waitForEvent: Target page, context or browser has been closed
```

# Test source

```ts
  1  | import { mkdtempSync } from "node:fs";
  2  | import { tmpdir } from "node:os";
  3  | import path from "node:path";
  4  | import { chromium, test as baseTest, type BrowserContext, type Worker } from "@playwright/test";
  5  | 
  6  | export interface ExtensionFixtures {
  7  |   context: BrowserContext;
  8  |   extensionId: string;
  9  |   background: Worker;
  10 | }
  11 | 
  12 | export const test = baseTest.extend<ExtensionFixtures>({
  13 |   context: async ({}, use) => {
  14 |     const pathToExtension = path.resolve(process.cwd(), ".output/chrome-mv3-dev");
  15 |     const userDataDir = mkdtempSync(path.join(tmpdir(), "pw-ext-"));
  16 |     const context = await chromium.launchPersistentContext(userDataDir, {
  17 |       headless: true,
  18 |       args: [
  19 |         "--headless=new",
  20 |         `--disable-extensions-except=${pathToExtension}`,
  21 |         `--load-extension=${pathToExtension}`,
  22 |       ],
  23 |     });
  24 |     await use(context);
  25 |     await context.close();
  26 |   },
  27 |   extensionId: async ({ context }, use) => {
  28 |     let [background] = context.serviceWorkers();
  29 |     if (!background) {
  30 |       background = await context.waitForEvent("serviceworker");
  31 |     }
  32 |     const url = background.url();
  33 |     const extensionId = url.split("/")[2];
  34 |     if (!extensionId) {
  35 |       throw new Error(`Could not determine extension ID from service worker URL: ${url}`);
  36 |     }
  37 |     await use(extensionId);
  38 |   },
  39 |   background: async ({ context }, use) => {
  40 |     let [background] = context.serviceWorkers();
  41 |     if (!background) {
> 42 |       background = await context.waitForEvent("serviceworker");
     |                                  ^ Error: browserContext.waitForEvent: Target page, context or browser has been closed
  43 |     }
  44 |     await use(background);
  45 |   },
  46 | });
  47 | 
```