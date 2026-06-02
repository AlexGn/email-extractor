/**
 * Core extraction engine.
 * Pure functions. No side effects. No `any`.
 * Tested first (TDD). Every function has a deterministic output for a given input.
 */

import type { ExtractedEmail, ExtractionResult } from "./types";
import { FREE_TIER_LIMIT } from "@/lib/constants";

/** RFC 5322 compliant-ish email regex. Validates local-part@domain.tld structure. */
const EMAIL_REGEX =
  /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+/g;

/** Extracts domain from an email address. */
function extractDomain(email: string): string {
  const parts = email.split("@");
  if (parts.length !== 2) {
    return "unknown";
  }
  return parts[1] ?? "unknown";
}

/**
 * Extracts valid emails from raw text using regex.
 * Deduplicates within the same text.
 * Filters out invalid patterns (like `@nope`, `nope@`, etc.).
 */
export function extractEmailsFromText(text: string): readonly ExtractedEmail[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const matches = text.match(EMAIL_REGEX);
  if (!matches) {
    return [];
  }

  const seen = new Set<string>();
  const results: ExtractedEmail[] = [];

  for (const match of matches) {
    const address = match.toLowerCase().trim();
    if (seen.has(address)) {
      continue;
    }

    // Additional validation: must have valid local part and domain
    if (!isValidEmail(address)) {
      continue;
    }

    seen.add(address);
    results.push({
      address,
      source: "regex",
      domain: extractDomain(address),
    });
  }

  return results;
}

/**
 * Extracts emails from mailto: links in a Document.
 * Parses the href to extract the primary recipient and any cc/bcc emails.
 */
export function extractEmailsFromMailtoLinks(doc: Document): readonly ExtractedEmail[] {
  const anchors = doc.querySelectorAll('a[href^="mailto:"]');
  const seen = new Set<string>();
  const results: ExtractedEmail[] = [];

  for (const anchor of anchors) {
    const href = anchor.getAttribute("href");
    if (href === null || href.length === 0) {
      continue;
    }

    const emails = parseMailtoHref(href);
    for (const address of emails) {
      const normalized = address.toLowerCase().trim();
      if (seen.has(normalized)) {
        continue;
      }
      if (!isValidEmail(normalized)) {
        continue;
      }

      seen.add(normalized);
      results.push({
        address: normalized,
        source: "mailto",
        domain: extractDomain(normalized),
      });
    }
  }

  return results;
}

/** Parses a mailto: href and extracts all email addresses. */
function parseMailtoHref(href: string): readonly string[] {
  try {
    const url = new URL(href);
    if (url.protocol !== "mailto:") {
      return [];
    }

    const emails: string[] = [];

    // Primary recipient
    const to = url.pathname.replace(/^mailto:/, "");
    if (to.length > 0 && isValidEmail(to)) {
      emails.push(to);
    }

    // CC and BCC
    for (const key of ["cc", "bcc"] as const) {
      const value = url.searchParams.get(key);
      if (value === null || value.length === 0) {
        continue;
      }
      for (const addr of value.split(",")) {
        const trimmed = addr.trim();
        if (trimmed.length > 0 && isValidEmail(trimmed)) {
          emails.push(trimmed);
        }
      }
    }

    return emails;
  } catch {
    // Invalid URL parsing
    return [];
  }
}

/**
 * Extra validation beyond regex:
 * - Local part must not start/end with dot
 * - Domain must have at least one dot
 * - No consecutive dots
 * - TLD must be at least 2 chars
 */
function isValidEmail(address: string): boolean {
  const parts = address.split("@");
  if (parts.length !== 2) {
    return false;
  }

  const [local, domain] = parts;
  if (local === undefined || domain === undefined) {
    return false;
  }

  if (local.startsWith(".") || local.endsWith(".")) {
    return false;
  }
  if (domain.startsWith(".") || domain.endsWith(".")) {
    return false;
  }
  if (address.includes("..")) {
    return false;
  }

  const domainParts = domain.split(".");
  if (domainParts.length < 2) {
    return false;
  }

  const tld = domainParts[domainParts.length - 1];
  if (tld === undefined || tld.length < 2) {
    return false;
  }

  return true;
}

/** Deduplicates emails by address, preserving the first source encountered. */
export function deduplicateEmails(emails: readonly ExtractedEmail[]): readonly ExtractedEmail[] {
  const seen = new Map<string, ExtractedEmail>();

  for (const email of emails) {
    if (!seen.has(email.address)) {
      seen.set(email.address, email);
    }
  }

  return Array.from(seen.values());
}

/** Builds the final extraction result object with metadata. */
export function buildExtractionResult(
  url: string,
  emails: readonly ExtractedEmail[]
): ExtractionResult {
  return {
    url,
    emails: Object.freeze(emails),
    count: emails.length,
    timestamp: Date.now(),
  };
}

interface LimitResult {
  readonly emails: readonly ExtractedEmail[];
  readonly limited: boolean;
  readonly totalAvailable: number;
}

/** Applies the free tier limit. Pure function. */
export function applyFreeTierLimit(
  emails: readonly ExtractedEmail[],
  hasPro: boolean
): LimitResult {
  const total = emails.length;

  if (hasPro || total <= FREE_TIER_LIMIT) {
    return {
      emails: Object.freeze(emails.slice()),
      limited: false,
      totalAvailable: total,
    };
  }

  return {
    emails: Object.freeze(emails.slice(0, FREE_TIER_LIMIT)),
    limited: true,
    totalAvailable: total,
  };
}
