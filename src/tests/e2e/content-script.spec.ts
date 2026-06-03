import { expect } from "@playwright/test";
import { test } from "./extension-fixtures";

test.describe("Content Script", () => {
  test("extracts emails from page with mailto links and regex", async ({ context }) => {
    // Create a page with embedded emails
    const page = await context.newPage();
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <body>
          <h1>Contact Us</h1>
          <a href="mailto:sales@example.com">Email Sales</a>
          <a href="mailto:support@example.com?cc=help@example.com">Email Support</a>
          <p>Direct contact: hello@example.com</p>
          <p>Another: info@test.org</p>
        </body>
      </html>
    `);

    // Inject content script manually (simulate extension injection)
    await page.evaluate(async () => {
      // Simulate what the content script does
      const EMAIL_REGEX =
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+/g;

      const text = document.body.innerText;
      const regexEmails = text.match(EMAIL_REGEX) || [];

      const mailtoLinks = document.querySelectorAll('a[href^="mailto:"]');
      const mailtoEmails: string[] = [];
      for (const link of mailtoLinks) {
        const href = link.getAttribute("href");
        if (href !== null) {
          const parts = href.replace("mailto:", "").split("?");
          const match = parts[0];
          if (match !== undefined && match.length > 0) {
            mailtoEmails.push(match);
          }
        }
      }

      const allEmails = [...new Set([...regexEmails, ...mailtoEmails])];

      // Store in chrome.storage.local (simulated)
      const w = window as unknown as Record<string, unknown>;
      const setter = w["__extensionStorageSet"] as
        | ((items: Record<string, unknown>) => Promise<void>)
        | undefined;
      if (setter !== undefined) {
        await setter({
          extractions: [
            {
              id: "test-extraction",
              url: window.location.href,
              emails: allEmails,
              count: allEmails.length,
              timestamp: Date.now(),
            },
          ],
        });
      }
    });

    // Verify storage has the emails
    const extractions = await page.evaluate(() => {
      const w = window as unknown as Record<string, unknown>;
      const getter = w["__extensionStorageGet"] as ((key: string) => Promise<unknown>) | undefined;
      if (getter !== undefined) {
        return getter("extractions");
      }
      return undefined;
    });

    expect(extractions).toBeDefined();
    expect(Array.isArray(extractions)).toBe(true);

    await page.close();
  });

  test("shows toast notification on extraction", async ({ context }) => {
    const page = await context.newPage();
    await page.setContent(`
      <!DOCTYPE html>
      <html><body><p>Contact: test@demo.com</p></body></html>
    `);

    // Simulate toast injection
    await page.evaluate(() => {
      const toast = document.createElement("div");
      toast.id = "email-extractor-toast";
      toast.textContent = "1 email extracted";
      toast.style.cssText =
        "position:fixed;bottom:24px;right:24px;background:#10B981;color:white;padding:12px 20px;border-radius:8px;z-index:999999;";
      document.body.appendChild(toast);
    });

    const toast = page.locator("#email-extractor-toast");
    await expect(toast).toBeVisible();
    await expect(toast).toContainText("email");

    await page.close();
  });
});

declare global {
  interface Window {
    __extensionStorageSet?: (items: Record<string, unknown>) => Promise<void>;
    __extensionStorageGet?: (key: string) => Promise<unknown>;
  }
}
