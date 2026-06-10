import type { ExtractionResult, StorageEntry, UserPreferences } from "@/lib/types";

const STORAGE_KEYS = {
  extractions: "extractions",
  preferences: "preferences",
} as const;

function getStorageItems(keys: string | string[] | null): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(keys, (items) => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
      } else {
        resolve(items);
      }
    });
  });
}

function setStorageItems(items: Record<string, unknown>): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(items, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
      } else {
        resolve();
      }
    });
  });
}

function removeStorageItems(keys: string | string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    chrome.storage.local.remove(keys, () => {
      const err = chrome.runtime.lastError;
      if (err) {
        reject(new Error(err.message));
      } else {
        resolve();
      }
    });
  });
}

function isQuotaError(error: unknown): boolean {
  return (
    error instanceof Error && (error.message.includes("QUOTA") || error.message.includes("quota"))
  );
}

function isStoredEmail(value: unknown): value is { address: string; source: "mailto" | "regex" } {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  return typeof v["address"] === "string" && (v["source"] === "mailto" || v["source"] === "regex");
}

function isStorageEntry(value: unknown): value is StorageEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  const emails = v["emails"];
  return (
    typeof v["id"] === "string" &&
    typeof v["url"] === "string" &&
    Array.isArray(emails) &&
    (emails as unknown[]).every(isStoredEmail) &&
    typeof v["count"] === "number" &&
    typeof v["timestamp"] === "number"
  );
}

function isUserPreferences(value: unknown): value is UserPreferences {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const v = value as Record<string, unknown>;
  const blocked = v["blockedEmails"];
  return (
    (v["defaultExportFormat"] === "csv" ||
      v["defaultExportFormat"] === "json" ||
      v["defaultExportFormat"] === "txt") &&
    typeof v["hasPro"] === "boolean" &&
    Array.isArray(blocked) &&
    (blocked as unknown[]).every((e) => typeof e === "string")
  );
}

export async function saveExtraction(result: ExtractionResult): Promise<StorageEntry> {
  try {
    const data = await getStorageItems(STORAGE_KEYS.extractions);
    const rawExtractions: unknown = data[STORAGE_KEYS.extractions];
    const existing: readonly StorageEntry[] = Array.isArray(rawExtractions)
      ? (rawExtractions as unknown[]).filter(isStorageEntry)
      : [];

    const entry: StorageEntry = {
      id: `${Date.now().toString()}-${Math.random().toString(36).slice(2)}`,
      url: result.url,
      emails: result.emails.map((e) => ({ address: e.address, source: e.source })),
      count: result.count,
      timestamp: result.timestamp,
    };

    // Replace existing entry for same URL, otherwise append
    const filtered = existing.filter((e) => e.url !== result.url);
    const updated: StorageEntry[] = [...filtered, entry];
    await setStorageItems({ [STORAGE_KEYS.extractions]: updated });
    return entry;
  } catch (error) {
    if (isQuotaError(error)) {
      throw new Error("Storage quota exceeded. Please clear old extractions.");
    }
    throw error;
  }
}

export async function getExtractions(): Promise<readonly StorageEntry[]> {
  try {
    const data = await getStorageItems(STORAGE_KEYS.extractions);
    const extractions: unknown = data[STORAGE_KEYS.extractions];
    if (!Array.isArray(extractions)) {
      return [];
    }
    return extractions.filter(isStorageEntry);
  } catch (error) {
    console.error("Failed to retrieve extractions:", error);
    return [];
  }
}

export async function clearExtractions(): Promise<void> {
  try {
    await removeStorageItems(STORAGE_KEYS.extractions);
  } catch (error) {
    console.error("Failed to clear extractions:", error);
    throw error;
  }
}

export async function getPreferences(): Promise<UserPreferences> {
  const defaults: UserPreferences = {
    defaultExportFormat: "csv",
    hasPro: false,
    blockedEmails: [],
  };

  try {
    const data = await getStorageItems(STORAGE_KEYS.preferences);
    const prefs: unknown = data[STORAGE_KEYS.preferences];
    if (isUserPreferences(prefs)) {
      return prefs;
    }
    return defaults;
  } catch (error) {
    console.error("Failed to retrieve preferences:", error);
    return defaults;
  }
}

export async function setPreferences(prefs: UserPreferences): Promise<void> {
  try {
    await setStorageItems({ [STORAGE_KEYS.preferences]: prefs });
  } catch (error) {
    if (isQuotaError(error)) {
      throw new Error("Storage quota exceeded.");
    }
    throw error;
  }
}
