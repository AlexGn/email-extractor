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
 * Auto-injected via manifest. Runs on all URLs including file://
 * Includes SPA navigation detection for React Router, Next.js, etc.
 */

export default defineContentScript({
  matches: ["<all_urls>", "file://*/*"],
  runAt: "document_idle",

  async main() {
    // Run extraction on initial page load
    await runExtraction(false);

    // Set up SPA navigation detection
    setupSpaObserver();
  },
});

async function runExtraction(silent: boolean): Promise<unknown> {
  try {
    const attempt = performExtraction();

    switch (attempt.kind) {
      case "success": {
        const entry = await saveExtraction(attempt.result);
        if (!silent) {
          showToast(
            `${String(entry.count)} email${entry.count !== 1 ? "s" : ""} extracted`,
            "success"
          );
        }
        return { kind: "success", count: entry.count };
      }
      case "limit_reached": {
        if (!silent) {
          showToast("Free tier limit reached. Upgrade to Pro for unlimited.", "warning");
        }
        return { kind: "limit_reached" };
      }
      case "error": {
        if (!silent) {
          showToast(`Error: ${attempt.message}`, "error");
        }
        return { kind: "error", message: attempt.message };
      }
      case "permission_denied": {
        if (!silent) {
          showToast("Permission denied. Cannot extract emails.", "warning");
        }
        return { kind: "permission_denied" };
      }
      default: {
        const _exhaustive: never = attempt;
        console.error("Unhandled extraction attempt:", _exhaustive);
        return { kind: "error", message: "Unhandled" };
      }
    }
  } catch (err) {
    console.error("Extraction failed:", err);
    if (!silent) {
      showToast("Failed to extract emails. Try again.", "error");
    }
    return { kind: "error", message: "Failed" };
  }
}

function performExtraction(): ExtractionAttempt {
  try {
    // Guard against missing body (rare, during page load)
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (document.body === null) {
      return {
        kind: "success",
        result: buildExtractionResult(window.location.href, []),
      };
    }

    let regexEmails: ReturnType<typeof extractEmailsFromText>;
    let mailtoEmails: ReturnType<typeof extractEmailsFromMailtoLinks>;

    try {
      regexEmails = extractEmailsFromText(document.body.innerText);
    } catch {
      // CSP or other restriction prevents innerText access
      regexEmails = [];
    }

    try {
      mailtoEmails = extractEmailsFromMailtoLinks(document);
    } catch {
      // CSP or other restriction prevents DOM queries
      mailtoEmails = [];
    }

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

function setupSpaObserver(): void {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  function debouncedExtract(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      void runExtraction(true); // silent re-extraction on SPA nav
    }, 500);
  }

  // Watch for DOM mutations that indicate navigation
  let observer: MutationObserver | null = null;
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (document.body !== null) {
    observer = new MutationObserver(() => {
      debouncedExtract();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Auto-disconnect after 5 seconds to avoid performance issues
    setTimeout(() => {
      if (observer !== null) {
        observer.disconnect();
        observer = null;
      }
    }, 5000);
  }

  // Listen for browser navigation events
  const onPopstate = (): void => {
    debouncedExtract();
  };
  const onHashchange = (): void => {
    debouncedExtract();
  };

  window.addEventListener("popstate", onPopstate);
  window.addEventListener("hashchange", onHashchange);

  // Cleanup on page unload to prevent listener accumulation
  window.addEventListener("beforeunload", () => {
    window.removeEventListener("popstate", onPopstate);
    window.removeEventListener("hashchange", onHashchange);
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
    }
    if (observer !== null) {
      observer.disconnect();
    }
  });
}

// Inject toast animation styles once at module initialization
(function injectToastStyles(): void {
  try {
    const existing = document.getElementById("email-extractor-toast-style");
    if (existing !== null) {
      return;
    }
    const style = document.createElement("style");
    style.id = "email-extractor-toast-style";
    style.textContent = `
      @keyframes emailExtractorSlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes emailExtractorSlideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  } catch {
    // CSP may block inline style injection
  }
})();

function showToast(message: string, variant: "success" | "warning" | "error") {
  const existing = document.getElementById("email-extractor-toast");
  if (existing !== null && existing.parentNode !== null) {
    existing.parentNode.removeChild(existing);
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
    animation: emailExtractorSlideIn 0.3s ease-out;
    pointer-events: none;
  `;

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (document.body !== null) {
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = "emailExtractorSlideOut 0.3s ease-out forwards";
      setTimeout(() => {
        if (toast.parentNode !== null) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }
}
