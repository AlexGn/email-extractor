import { useState, useEffect, useCallback, useMemo } from "react";
import type { JSX } from "react";
import type { StorageEntry, ExtractedEmail, UserPreferences } from "@/lib/types";
import { FREE_TIER_LIMIT } from "@/lib/types";
import EmailList from "@/components/EmailList";
import ExportButton from "@/components/ExportButton";
import ProBanner from "@/components/ProBanner";
import { Mail, Zap, ChevronDown, Download } from "lucide-react";

const STRIPE_PAYMENT_LINK = "https://buy.stripe.com/YOUR_PAYMENT_LINK";

interface PopupMessage {
  readonly type: "GET_EXTRACTIONS" | "EXTRACT_NOW";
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

function parseEmailToExtracted(email: string): ExtractedEmail {
  const parts = email.split("@");
  const domain = parts.length > 1 ? (parts[parts.length - 1] ?? "unknown") : "unknown";
  return {
    address: email,
    source: "regex",
    domain,
  };
}

export default function App(): JSX.Element {
  const [extractions, setExtractions] = useState<readonly StorageEntry[]>([]);
  const [hasPro, setHasPro] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState<boolean>(false);

  const totalEmails: number = useMemo(() => {
    return extractions.reduce((sum: number, entry: StorageEntry) => sum + entry.count, 0);
  }, [extractions]);

  const displayedEmails: ExtractedEmail[] = useMemo(() => {
    const allEmails: string[] = extractions.flatMap((entry: StorageEntry) => [...entry.emails]);
    const limitedEmails: string[] = hasPro ? allEmails : allEmails.slice(0, FREE_TIER_LIMIT);
    return limitedEmails.map(parseEmailToExtracted);
  }, [extractions, hasPro]);

  const allEmailAddresses: string[] = useMemo(() => {
    return extractions.flatMap((entry: StorageEntry) => [...entry.emails]);
  }, [extractions]);

  useEffect(() => {
    const loadData = async (): Promise<void> => {
      try {
        setLoading(true);
        setError(null);

        const prefsData = await chrome.storage.local.get("preferences");
        const preferences = (prefsData["preferences"] ?? { hasPro: false }) as UserPreferences;
        setHasPro(preferences.hasPro);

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

  const handleExtractNow = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      await chrome.runtime.sendMessage({ type: "EXTRACT_NOW" } as PopupMessage);
      const response = (await chrome.runtime.sendMessage({
        type: "GET_EXTRACTIONS",
      } as PopupMessage)) as unknown;
      setExtractions(isGetExtractionsResponse(response) ? response.extractions : []);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Extraction failed";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCopy = useCallback((email: string): void => {
    void navigator.clipboard.writeText(email);
  }, []);

  const handleCopyAll = useCallback((): void => {
    const text = allEmailAddresses.join("\n");
    void navigator.clipboard.writeText(text);
  }, [allEmailAddresses]);

  const handleUpgrade = useCallback((): void => {
    window.open(STRIPE_PAYMENT_LINK, "_blank", "noopener,noreferrer");
  }, []);

  const isLimited: boolean = !hasPro && totalEmails > FREE_TIER_LIMIT;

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

        {isLimited && <ProBanner totalAvailable={totalEmails} onUpgrade={handleUpgrade} />}
      </main>

      {/* Action Bar */}
      <footer className="flex items-center gap-2 px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => void handleExtractNow()}
          disabled={loading}
          className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Zap size={16} />
          {loading ? "Extracting..." : "Extract Now"}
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
      </footer>
    </div>
  );
}
