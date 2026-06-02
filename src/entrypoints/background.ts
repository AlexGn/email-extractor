import { defineBackground } from "wxt/utils/define-background";

/**
 * Background service worker for Email Extractor.
 * Event-driven only. No persistent state.
 * Handles: message relay, storage cleanup, alarm scheduling.
 */

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const CLEANUP_ALARM_NAME = "daily-cleanup";

export default defineBackground(() => {
  // Listen for messages from popup / content script
  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Unknown error";
        sendResponse({ kind: "error", message: msg });
      });
    return true; // async response
  });

  // Daily alarm for storage cleanup
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === CLEANUP_ALARM_NAME) {
      cleanupOldExtractions().catch(() => {
        /* silently ignore cleanup errors */
      });
    }
  });

  // Schedule daily alarm on install/update
  chrome.runtime.onInstalled.addListener(() => {
    void chrome.alarms.create(CLEANUP_ALARM_NAME, {
      periodInMinutes: 24 * 60,
      delayInMinutes: 1, // first run in 1 minute for testing
    });
  });
});

async function handleMessage(message: unknown): Promise<unknown> {
  if (typeof message !== "object" || message === null) {
    throw new Error("Invalid message");
  }

  const msg = message as Record<string, unknown>;
  const type = msg["type"];

  switch (type) {
    case "EXTRACT_NOW": {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id === undefined) {
        throw new Error("No active tab");
      }
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["/content-scripts/email-extractor.js"],
      });
      return { kind: "success", message: "Extraction triggered" };
    }

    case "GET_EXTRACTIONS": {
      const data = await chrome.storage.local.get("extractions");
      return data["extractions"] ?? [];
    }

    case "CLEAR_EXTRACTIONS": {
      await chrome.storage.local.remove("extractions");
      return { kind: "success", message: "Extractions cleared" };
    }

    default:
      throw new Error(`Unknown message type: ${String(type)}`);
  }
}

async function cleanupOldExtractions(): Promise<void> {
  const data = await chrome.storage.local.get("extractions");
  const extractions: unknown = data["extractions"];
  if (!Array.isArray(extractions)) {
    return;
  }

  const cutoff = Date.now() - THIRTY_DAYS_MS;
  const filtered = extractions.filter((entry: unknown) => {
    if (typeof entry !== "object" || entry === null) {
      return false;
    }
    const ts = (entry as Record<string, unknown>)["timestamp"];
    return typeof ts === "number" && ts > cutoff;
  });

  await chrome.storage.local.set({ extractions: filtered });
}
