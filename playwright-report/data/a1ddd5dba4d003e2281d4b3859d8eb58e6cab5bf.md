# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: content-script.spec.ts >> Content Script >> extracts emails from page with mailto links and regex
- Location: src/tests/e2e/content-script.spec.ts:5:3

# Error details

```
Error: expect(received).toBeDefined()

Received: undefined
```

# Test source

```ts
  1   | import { expect } from "@playwright/test";
  2   | import { test } from "./extension-fixtures";
  3   | 
  4   | test.describe("Content Script", () => {
  5   |   test("extracts emails from page with mailto links and regex", async ({ context }) => {
  6   |     // Create a page with embedded emails
  7   |     const page = await context.newPage();
  8   |     await page.setContent(`
  9   |       <!DOCTYPE html>
  10  |       <html>
  11  |         <body>
  12  |           <h1>Contact Us</h1>
  13  |           <a href="mailto:sales@example.com">Email Sales</a>
  14  |           <a href="mailto:support@example.com?cc=help@example.com">Email Support</a>
  15  |           <p>Direct contact: hello@example.com</p>
  16  |           <p>Another: info@test.org</p>
  17  |         </body>
  18  |       </html>
  19  |     `);
  20  | 
  21  |     // Inject content script manually (simulate extension injection)
  22  |     await page.evaluate(async () => {
  23  |       // Simulate what the content script does
  24  |       const EMAIL_REGEX =
  25  |         /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+/g;
  26  | 
  27  |       const text = document.body.innerText;
  28  |       const regexEmails = text.match(EMAIL_REGEX) || [];
  29  | 
  30  |       const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
  31  |       const mailtoEmails: string[] = [];
  32  |       for (const link of mailtoLinks) {
  33  |         const href = link.getAttribute("href");
  34  |         if (href !== null) {
  35  |           const parts = href.replace("mailto:", "").split("?");
  36  |           const match = parts[0];
  37  |           if (match !== undefined && match.length > 0) {
  38  |             mailtoEmails.push(match);
  39  |           }
  40  |         }
  41  |       }
  42  | 
  43  |       const allEmails = [...new Set([...regexEmails, ...mailtoEmails])];
  44  | 
  45  |       // Store in chrome.storage.local (simulated)
  46  |       const w = window as unknown as Record<string, unknown>;
  47  |       const setter = w["__extensionStorageSet"] as
  48  |         | ((items: Record<string, unknown>) => Promise<void>)
  49  |         | undefined;
  50  |       if (setter !== undefined) {
  51  |         await setter({
  52  |           extractions: [
  53  |             {
  54  |               id: "test-extraction",
  55  |               url: window.location.href,
  56  |               emails: allEmails,
  57  |               count: allEmails.length,
  58  |               timestamp: Date.now(),
  59  |             },
  60  |           ],
  61  |         });
  62  |       }
  63  |     });
  64  | 
  65  |     // Verify storage has the emails
  66  |     const extractions = await page.evaluate(() => {
  67  |       const w = window as unknown as Record<string, unknown>;
  68  |       const getter = w["__extensionStorageGet"] as ((key: string) => Promise<unknown>) | undefined;
  69  |       if (getter !== undefined) {
  70  |         return getter("extractions");
  71  |       }
  72  |       return undefined;
  73  |     });
  74  | 
> 75  |     expect(extractions).toBeDefined();
      |                         ^ Error: expect(received).toBeDefined()
  76  |     expect(Array.isArray(extractions)).toBe(true);
  77  | 
  78  |     await page.close();
  79  |   });
  80  | 
  81  |   test("shows toast notification on extraction", async ({ context }) => {
  82  |     const page = await context.newPage();
  83  |     await page.setContent(`
  84  |       <!DOCTYPE html>
  85  |       <html><body><p>Contact: test@demo.com</p></body></html>
  86  |     `);
  87  | 
  88  |     // Simulate toast injection
  89  |     await page.evaluate(() => {
  90  |       const toast = document.createElement("div");
  91  |       toast.id = "email-extractor-toast";
  92  |       toast.textContent = "1 email extracted";
  93  |       toast.style.cssText =
  94  |         "position:fixed;bottom:24px;right:24px;background:#10B981;color:white;padding:12px 20px;border-radius:8px;z-index:999999;";
  95  |       document.body.appendChild(toast);
  96  |     });
  97  | 
  98  |     const toast = page.locator("#email-extractor-toast");
  99  |     await expect(toast).toBeVisible();
  100 |     await expect(toast).toContainText("email");
  101 | 
  102 |     await page.close();
  103 |   });
  104 | });
  105 | 
  106 | declare global {
  107 |   interface Window {
  108 |     __extensionStorageSet?: (items: Record<string, unknown>) => Promise<void>;
  109 |     __extensionStorageGet?: (key: string) => Promise<unknown>;
  110 |   }
  111 | }
  112 | 
```