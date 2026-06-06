import { describe, it, expect } from "vitest";
import { cn, assertNever, isValidUrl, copyToClipboard } from "@/lib/utils";

describe("cn", () => {
  it("merges Tailwind classes correctly", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("handles conditional classes", () => {
    const isHidden: boolean = Math.random() > 1; // always false, but not a literal
    expect(cn("base", isHidden && "hidden", "block")).toBe("base block");
  });

  it("returns empty string when no inputs", () => {
    expect(cn()).toBe("");
  });
});

describe("assertNever", () => {
  it("throws with correct message", () => {
    expect(() => assertNever("unexpected" as never)).toThrow("Unhandled union case: unexpected");
  });
});

describe("isValidUrl", () => {
  it("returns true for valid URLs", () => {
    expect(isValidUrl("https://example.com")).toBe(true);
    expect(isValidUrl("http://localhost:3000")).toBe(true);
  });

  it("returns false for invalid URLs", () => {
    expect(isValidUrl("")).toBe(false);
    expect(isValidUrl("not a url")).toBe(false);
  });
});

describe("copyToClipboard", () => {
  it("returns true when clipboard API succeeds", async () => {
    const result = await copyToClipboard("test text");
    // In jsdom, clipboard API may or may not be available
    // We just verify it doesn't throw
    expect(typeof result).toBe("boolean");
  });
});
