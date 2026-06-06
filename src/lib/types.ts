/**
 * Contract-first domain types for Email Extractor.
 * No `any`. No optional chaining abuse. Explicit null handling.
 */

export interface ExtractedEmail {
  readonly address: string;
  readonly source: "mailto" | "regex";
  readonly domain: string;
}

export interface ExtractionResult {
  readonly url: string;
  readonly emails: readonly ExtractedEmail[];
  readonly count: number;
  readonly timestamp: number;
}

export interface StoredEmail {
  readonly address: string;
  readonly source: "mailto" | "regex";
}

export interface StorageEntry {
  readonly id: string;
  readonly url: string;
  readonly emails: readonly StoredEmail[];
  readonly count: number;
  readonly timestamp: number;
}

export interface UserPreferences {
  readonly defaultExportFormat: "csv" | "json" | "txt";
  readonly hasPro: boolean;
  readonly blockedEmails: readonly string[];
}

/** Free tier limits. Imported from constants for auditability. */
export { FREE_TIER_LIMIT, PRO_TIER_PRICE_CENTS } from "@/lib/constants";

/** Result of an extraction attempt. */
export type ExtractionAttempt =
  | { readonly kind: "success"; readonly result: ExtractionResult }
  | { readonly kind: "limit_reached"; readonly currentCount: number }
  | { readonly kind: "permission_denied" }
  | { readonly kind: "error"; readonly message: string };
