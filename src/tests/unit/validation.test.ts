import { describe, it, expect } from "vitest";
import { validateEmail, validateUrl, sanitizeStorageKey } from "@/lib/validation";

describe("validateEmail", () => {
  it("returns valid for simple email", () => {
    expect(validateEmail("hello@example.com").valid).toBe(true);
  });

  it("returns valid for email with plus sign", () => {
    expect(validateEmail("user+tag@domain.com").valid).toBe(true);
  });

  it("returns valid for email with subdomain", () => {
    expect(validateEmail("sales@us.example.co.uk").valid).toBe(true);
  });

  it("returns invalid for @nope", () => {
    expect(validateEmail("@nope").valid).toBe(false);
  });

  it("returns invalid for nope@", () => {
    expect(validateEmail("nope@").valid).toBe(false);
  });

  it("returns invalid for empty string", () => {
    expect(validateEmail("").valid).toBe(false);
  });

  it("returns invalid for missing domain period", () => {
    expect(validateEmail("user@domain").valid).toBe(false);
  });
});

describe("validateUrl", () => {
  it("returns valid for http URL", () => {
    expect(validateUrl("http://example.com").valid).toBe(true);
  });

  it("returns valid for https URL", () => {
    expect(validateUrl("https://example.com/path?query=1").valid).toBe(true);
  });

  it("returns invalid for ftp://", () => {
    const result = validateUrl("ftp://files.example.com");
    expect(result.valid).toBe(false);
  });

  it("returns invalid for mailto:", () => {
    const result = validateUrl("mailto:test@example.com");
    expect(result.valid).toBe(false);
  });

  it("returns invalid for empty string", () => {
    expect(validateUrl("").valid).toBe(false);
  });

  it("returns invalid for malformed URLs", () => {
    expect(validateUrl("not a url").valid).toBe(false);
  });
});

describe("sanitizeStorageKey", () => {
  it("removes non-alphanumeric chars", () => {
    expect(sanitizeStorageKey("hello@world!#")).toBe("helloworld");
  });

  it("keeps allowed characters", () => {
    expect(sanitizeStorageKey("abcXYZ123")).toBe("abcXYZ123");
  });
});
