export function validateEmail(address: string): {
  readonly valid: boolean;
  readonly error?: string;
} {
  if (!address || typeof address !== "string") {
    return { valid: false, error: "Address is required" };
  }

  const trimmed = address.trim();
  if (trimmed.length === 0) {
    return { valid: false, error: "Address cannot be empty" };
  }

  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1) {
    return { valid: false, error: "Invalid email format" };
  }

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);

  if (!local || !domain) {
    return { valid: false, error: "Invalid email format" };
  }

  if (!domain.includes(".")) {
    return { valid: false, error: "Domain must contain a period" };
  }

  return { valid: true };
}

export function validateUrl(url: string): { readonly valid: boolean; readonly error?: string } {
  if (!url || typeof url !== "string") {
    return { valid: false, error: "URL is required" };
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "URL must use http or https protocol" };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
}

export function sanitizeStorageKey(key: string): string {
  return key.replace(/[^a-zA-Z0-9]/g, "");
}
