import { describe, it, expect } from "vitest";
import {
  extractEmailsFromText,
  extractEmailsFromMailtoLinks,
  deduplicateEmails,
} from "@/lib/extraction-engine";

describe("Stress Tests", () => {
  it("handles 1,000 emails in a single page", () => {
    const emails = Array.from({ length: 1000 }, (_, i) => `user${i}@example.com`).join(" ");
    const result = extractEmailsFromText(emails);
    expect(result.length).toBe(1000);
  });

  it("handles 10,000 emails in a single page", () => {
    const emails = Array.from({ length: 10000 }, (_, i) => `user${i}@example.com`).join(" ");
    const start = performance.now();
    const result = extractEmailsFromText(emails);
    const elapsed = performance.now() - start;
    expect(result.length).toBe(10000);
    expect(elapsed).toBeLessThan(1000); // Should complete in under 1 second
  });

  it("handles duplicate emails efficiently", () => {
    const email = "test@example.com";
    const text = Array.from({ length: 5000 }, () => email).join(" ");
    const start = performance.now();
    const result = extractEmailsFromText(text);
    const elapsed = performance.now() - start;
    expect(result.length).toBe(1);
    expect(elapsed).toBeLessThan(500);
  });

  it("handles realistic HTML page with mixed content", () => {
    const html = `
      <html><body>
        <h1>Contact Us</h1>
        <p>Email: hello@example.com</p>
        <p>Support: support@example.com, help@example.com</p>
        <a href="mailto:sales@example.com">Sales</a>
        <a href="mailto:info@example.com?cc=backup@example.com">Info</a>
        <footer>
          <p>admin@example.com, dev@example.com, ops@example.com</p>
          <p>marketing@example.com, hr@example.com, legal@example.com</p>
        </footer>
      </body></html>
    `;
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    // jsdom doesn't support innerText; use textContent for test compatibility
    const text = doc.body.textContent ?? "";
    const regexEmails = extractEmailsFromText(text);
    const mailtoEmails = extractEmailsFromMailtoLinks(doc);
    const all = deduplicateEmails([...mailtoEmails, ...regexEmails]);
    expect(all.length).toBeGreaterThanOrEqual(8);
  });

  it("does not crash on malformed input", () => {
    const badInputs = [
      "",
      "@nope",
      "nope@",
      "a@b",
      "user@.com",
      ".user@domain.com",
      "user@@domain.com",
      "user@domain..com",
      "user@domain.c",
      "valid@example.com invalid@@nope.com another@valid.org",
    ];

    for (const input of badInputs) {
      expect(() => extractEmailsFromText(input)).not.toThrow();
    }
  });

  it("handles very long single-line input", () => {
    const longInput = "a@b.com ".repeat(100000);
    const start = performance.now();
    const result = extractEmailsFromText(longInput);
    const elapsed = performance.now() - start;
    expect(result.length).toBe(1);
    expect(elapsed).toBeLessThan(2000);
  });
});
