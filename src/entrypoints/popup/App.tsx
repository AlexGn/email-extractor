import { useState, useEffect, useCallback, useMemo } from "react";
import type { JSX } from "react";
import type { StorageEntry, ExtractedEmail } from "@/lib/types";
import { FREE_TIER_LIMIT } from "@/lib/types";
import { STRIPE_PAYMENT_LINK_URL } from "@/lib/constants";
import EmailList from "@/components/EmailList";
import ExportButton from "@/components/ExportButton";
import ProBanner from "@/components/ProBanner";
import { Mail, RefreshCw, Zap, ChevronDown, Download } from "lucide-react";
import { copyToClipboard } from "@/lib/utils";
import { getExtractions, getPreferences, setPreferences } from "@/lib/storage";

interface PopupMessage {
  readonly type: "GET_EXTRACTIONS" | "CLEAR_EXTRACTIONS" | "REFRESH_DATA";
}

interface GetExtractionsResponse {
  readonly extractions: readonly StorageEntry[];
}

function isGetExtractionsResponse(value: unknown): value is GetExtractionsResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "extractions" in value &&
    Array.isArray((value as Record<string, unknown>)["extractions"])
  );
}

function parseEmailToExtracted(
  email: string,
  source: "mailto" | "regex" = "regex"
): ExtractedEmail {
  const parts = email.split("@");
  const domain = parts.length > 1 ? (parts[parts.length - 1] ?? "unknown") : "unknown";
  return {
    address: email,
    source,
    domain,
  };
}

export default function App(): JSX.Element {
  const [extractions, setExtractions] = useState<readonly StorageEntry[]>([]);
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [hasPro, setHasPro] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [blockedEmails, setBlockedEmails] = useState<readonly string[]>([]);
  const [newBlocked, setNewBlocked] = useState<string>("");

  // Get current tab's URL
  useEffect(() => {
    const getTabUrl = async (): Promise<void> => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.url !== undefined && tab.url.length > 0) {
          setCurrentUrl(tab.url);
        } else {
          setCurrentUrl(null);
        }
      } catch {
        setCurrentUrl(null);
      }
    };
    void getTabUrl();
  }, []);

  // Filter to current page only
  const pageExtractions = useMemo(() => {
    if (currentUrl === null) {
      // Cannot determine current tab — show nothing to prevent privacy leak
      return [];
    }
    return extractions.filter((entry) => entry.url === currentUrl);
  }, [extractions, currentUrl]);

  const filteredEmails: ExtractedEmail[] = useMemo(() => {
    const all = pageExtractions.flatMap((entry: StorageEntry) => {
      // Defensive: corrupted entries may have non-array emails
      if (!Array.isArray(entry.emails)) {
        return [];
      }
      return entry.emails.filter(
        (e): e is { address: string; source: "mailto" | "regex" } =>
          typeof e === "object" &&
          e !== null &&
          "address" in e &&
          typeof (e as Record<string, unknown>)["address"] === "string" &&
          "source" in e &&
          ((e as Record<string, unknown>)["source"] === "mailto" ||
            (e as Record<string, unknown>)["source"] === "regex")
      );
    });
    return all
      .filter((e) => !blockedEmails.includes(e.address.toLowerCase()))
      .map((e) => parseEmailToExtracted(e.address, e.source));
  }, [pageExtractions, blockedEmails]);

  const displayedEmails: ExtractedEmail[] = useMemo(() => {
    return hasPro ? filteredEmails : filteredEmails.slice(0, FREE_TIER_LIMIT);
  }, [filteredEmails, hasPro]);

  const allEmailAddresses: string[] = useMemo(() => {
    // Respect free tier: only export emails the user can actually see
    const visible = hasPro ? filteredEmails : filteredEmails.slice(0, FREE_TIER_LIMIT);
    return visible.map((e) => e.address);
  }, [filteredEmails, hasPro]);

  useEffect(() => {
    const loadData = async (): Promise<void> => {
      try {
        setLoading(true);
        setError(null);

        const preferences = await getPreferences();
        setHasPro(preferences.hasPro);
        setBlockedEmails(preferences.blockedEmails);

        const response = (await chrome.runtime.sendMessage({
          type: "GET_EXTRACTIONS",
        } as PopupMessage)) as unknown;

        setExtractions(isGetExtractionsResponse(response) ? response.extractions : []);
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load data";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    void loadData();
  }, []);

  const handleRefresh = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);
      // Re-query current tab URL in case user switched tabs while popup open
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab?.url !== undefined && tab.url.length > 0) {
          setCurrentUrl(tab.url);
        } else {
          setCurrentUrl(null);
        }
      } catch {
        setCurrentUrl(null);
      }
      const response = (await chrome.runtime.sendMessage({
        type: "REFRESH_DATA",
      } as PopupMessage)) as unknown;
      setExtractions(isGetExtractionsResponse(response) ? response.extractions : []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Refresh failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCopy = useCallback((email: string): void => {
    void copyToClipboard(email);
  }, []);

  const handleCopyAll = useCallback((): void => {
    const text = allEmailAddresses.join("\n");
    void copyToClipboard(text);
  }, [allEmailAddresses]);

  const handleUpgrade = useCallback((): void => {
    window.open(STRIPE_PAYMENT_LINK_URL, "_blank", "noopener,noreferrer");
  }, []);

  const handleClearHistory = useCallback(async (): Promise<void> => {
    try {
      if (currentUrl === null) {
        setError("Cannot clear: current page URL unknown");
        return;
      }
      // Use validated getExtractions to avoid writing back malformed data
      const existing = await getExtractions();
      const filtered = existing.filter((entry) => entry.url !== currentUrl);
      await chrome.storage.local.set({ extractions: filtered });
      // Reload to reflect changes
      const response = (await chrome.runtime.sendMessage({
        type: "GET_EXTRACTIONS",
      } as PopupMessage)) as unknown;
      setExtractions(isGetExtractionsResponse(response) ? response.extractions : []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to clear";
      setError(message);
    }
  }, [currentUrl]);

  const handleAddBlocked = useCallback(async (): Promise<void> => {
    const email = newBlocked.trim().toLowerCase();
    if (!email || blockedEmails.includes(email)) {
      return;
    }
    const updated = [...blockedEmails, email];
    setBlockedEmails(updated);
    setNewBlocked("");
    try {
      const prefs = await getPreferences();
      await setPreferences({ ...prefs, blockedEmails: updated });
    } catch {
      // Rollback optimistic UI on failure
      setBlockedEmails(blockedEmails);
      setError("Failed to save blocked email. Please try again.");
    }
  }, [blockedEmails, newBlocked]);

  const handleRemoveBlocked = useCallback(
    async (email: string): Promise<void> => {
      const updated = blockedEmails.filter((e) => e !== email);
      setBlockedEmails(updated);
      try {
        const prefs = await getPreferences();
        await setPreferences({ ...prefs, blockedEmails: updated });
      } catch {
        // Rollback optimistic UI on failure
        setBlockedEmails(blockedEmails);
        setError("Failed to remove blocked email. Please try again.");
      }
    },
    [blockedEmails]
  );

  const isLimited: boolean = !hasPro && filteredEmails.length > FREE_TIER_LIMIT;

  return (
    <div className="flex flex-col bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100 min-h-0">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 text-white">
            <Mail size={18} />
          </div>
          <h1 className="text-base font-semibold tracking-tight">Email Extractor</h1>
        </div>
        {hasPro && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium dark:bg-amber-900/30 dark:text-amber-400">
            <Zap size={12} />
            PRO
          </span>
        )}
      </header>

      {/* Content */}
      <main className="flex-1 min-h-0">
        {error !== null && (
          <div className="px-4 py-3 text-sm text-red-700 bg-red-50 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        <EmailList emails={displayedEmails} onCopy={handleCopy} onCopyAll={handleCopyAll} />

        {isLimited && (
          <ProBanner totalAvailable={filteredEmails.length} onUpgrade={handleUpgrade} />
        )}
      </main>

      {/* Action Bar */}
      <footer className="flex items-center gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setExportOpen((prev: boolean) => !prev);
            }}
            disabled={allEmailAddresses.length === 0}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-slate-200 text-slate-900 text-sm font-medium hover:bg-slate-300 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <Download size={16} />
            Export
            <ChevronDown size={14} />
          </button>

          {exportOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => {
                  setExportOpen(false);
                }}
                aria-hidden="true"
              />
              <div className="absolute bottom-full right-0 mb-1 w-40 rounded-md border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-950 z-20 overflow-hidden">
                <ExportButton
                  emails={allEmailAddresses}
                  format="csv"
                  disabled={allEmailAddresses.length === 0}
                />
                <ExportButton
                  emails={allEmailAddresses}
                  format="json"
                  disabled={allEmailAddresses.length === 0}
                />
                <ExportButton
                  emails={allEmailAddresses}
                  format="txt"
                  disabled={allEmailAddresses.length === 0}
                />
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setSettingsOpen((prev) => !prev);
          }}
          className="inline-flex items-center px-2 py-2 rounded-md text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          title="Settings"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H2a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V2a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H22a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </footer>

      {/* Settings Panel */}
      {settingsOpen && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="font-medium text-slate-700 dark:text-slate-300">Settings</span>
            <button
              type="button"
              onClick={() => void handleClearHistory()}
              className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
            >
              Clear History
            </button>
          </div>

          <div className="mb-2">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Hide my email from results
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={newBlocked}
                onChange={(e) => {
                  setNewBlocked(e.target.value);
                }}
                placeholder="your@email.com"
                className="flex-1 px-2 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => void handleAddBlocked()}
                className="px-2 py-1.5 text-xs rounded bg-blue-600 text-white hover:bg-blue-700"
              >
                Hide
              </button>
            </div>
          </div>

          {blockedEmails.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {blockedEmails.map((email) => (
                <span
                  key={email}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] dark:bg-slate-800 dark:text-slate-300"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => void handleRemoveBlocked(email)}
                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
