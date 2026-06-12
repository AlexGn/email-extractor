import { useState, useCallback, useMemo } from "react";
import type { JSX } from "react";
import type { ExtractedEmail } from "@/lib/types";
import { Mail, Globe, Copy, Check, AlertTriangle } from "lucide-react";
import CopyButton from "./CopyButton";

/** Cap visible emails to prevent popup freeze with massive lists. */
const VISIBLE_EMAIL_CAP = 100;

interface EmailListProps {
  readonly emails: readonly ExtractedEmail[];
  readonly onCopy: (email: string) => void;
  readonly onCopyAll: () => void;
}

export default function EmailList({ emails, onCopy, onCopyAll }: EmailListProps): JSX.Element {
  const [copiedAll, setCopiedAll] = useState<boolean>(false);

  const handleCopyAll = useCallback((): void => {
    onCopyAll();
    setCopiedAll(true);
    window.setTimeout(() => {
      setCopiedAll(false);
    }, 2000);
  }, [onCopyAll]);

  const visibleEmails = useMemo(() => {
    return emails.slice(0, VISIBLE_EMAIL_CAP);
  }, [emails]);

  const hiddenCount = emails.length - VISIBLE_EMAIL_CAP;

  if (emails.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-slate-500 dark:text-slate-400">
        <Mail size={32} className="mb-3 opacity-50" />
        <p className="text-sm font-medium">No emails on this page.</p>
        <p className="text-xs mt-1">Try a different page or check back later.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {emails.length} email{emails.length === 1 ? "" : "s"} found
        </span>
        <button
          type="button"
          onClick={handleCopyAll}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
        >
          {copiedAll ? <Check size={14} /> : <Copy size={14} />}
          {copiedAll ? "Copied!" : "Copy All"}
        </button>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {visibleEmails.map((email: ExtractedEmail) => (
          <li
            key={email.address}
            data-testid="email-item"
            className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
          >
            <Mail size={16} className="shrink-0 text-slate-400 dark:text-slate-500" />
            <span className="flex-1 text-sm font-mono text-slate-900 dark:text-slate-100 truncate">
              {email.address}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              <Globe size={10} />
              {email.domain}
            </span>
            <span
              className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium ${
                email.source === "mailto"
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
              }`}
            >
              {email.source}
            </span>
            <CopyButton
              text={email.address}
              size="sm"
              onCopy={() => {
                onCopy(email.address);
              }}
            />
          </li>
        ))}
        {hiddenCount > 0 && (
          <li className="flex items-center gap-2 px-4 py-3 text-xs text-amber-700 bg-amber-50 dark:bg-amber-900/20 dark:text-amber-400">
            <AlertTriangle size={14} />
            <span>
              {hiddenCount} more {hiddenCount === 1 ? "email" : "emails"} hidden. Use Copy All or
              Export to access all {emails.length}.
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}
