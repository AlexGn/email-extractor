import { defineContentScript } from "wxt/utils/define-content-script";
import {
  extractEmailsFromText,
  extractEmailsFromMailtoLinks,
  deduplicateEmails,
  buildExtractionResult,
} from "@/lib/extraction-engine";
import { saveExtraction } from "@/lib/storage";
import type { ExtractionAttempt } from "@/lib/types";

/**
 * Content Script: Email Extractor
 * Scans the current page for email addresses and saves them to storage.
 * Build Estimate: 4 hours
 */

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",

  async main() {
    // Request optional host permission before scraping
    const granted = await requestHostPermission();
    if (!granted) {
      showToast("Permission needed to extract emails", "warning");
      return;
    }

    try {
      const attempt = performExtraction();

      switch (attempt.kind) {
        case "success": {
          const entry = await saveExtraction(attempt.result);
          showToast(
            `${String(entry.count)} email${entry.count !== 1 ? "s" : ""} extracted`,
            "success"
          );
          break;
        }
        case "limit_reached": {
          showToast("Free tier limit reached. Upgrade to Pro for unlimited.", "warning");
          break;
        }
        case "error": {
          showToast(`Error: ${attempt.message}`, "error");
          break;
        }
        case "permission_denied": {
          showToast("Permission denied. Cannot extract emails.", "warning");
          break;
        }
        default: {
          // Exhaustive check
          const _exhaustive: never = attempt;
          console.error("Unhandled extraction attempt:", _exhaustive);
        }
      }
    } catch (err) {
      console.error("Extraction failed:", err);
      showToast("Failed to extract emails. Try again.", "error");
    }
  },
});

async function requestHostPermission(): Promise<boolean> {
  try {
    const granted = await chrome.permissions.request({
      origins: [window.location.origin + "/*"],
    });
    return granted;
  } catch {
    // If permission API fails (e.g., on internal pages), silently fail
    return false;
  }
}

function performExtraction(): ExtractionAttempt {
  try {
    const regexEmails = extractEmailsFromText(document.body.innerText);
    const mailtoEmails = extractEmailsFromMailtoLinks(document);
    const allEmails = deduplicateEmails([...mailtoEmails, ...regexEmails]);

    if (allEmails.length === 0) {
      return {
        kind: "success",
        result: buildExtractionResult(window.location.href, []),
      };
    }

    const result = buildExtractionResult(window.location.href, allEmails);
    return { kind: "success", result };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown extraction error";
    return { kind: "error", message };
  }
}

function showToast(message: string, variant: "success" | "warning" | "error") {
  const existing = document.getElementById("email-extractor-toast");
  if (existing) {
    existing.remove();
  }

  const toast = document.createElement("div");
  toast.id = "email-extractor-toast";
  toast.textContent = message;

  const colors = {
    success: "#10B981",
    warning: "#F59E0B",
    error: "#EF4444",
  };

  toast.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: ${colors[variant]};
    color: white;
    padding: 12px 20px;
    border-radius: 8px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 14px;
    font-weight: 500;
    z-index: 999999;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    animation: slideIn 0.3s ease-out;
    pointer-events: none;
  `;

  const style = document.createElement("style");
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(100%); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;
  document.head.appendChild(style);
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = "slideIn 0.3s ease-out reverse";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}
