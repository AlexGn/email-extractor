import { useState, useCallback } from "react";
import type { JSX } from "react";
import { Copy, Check } from "lucide-react";

interface CopyButtonProps {
  readonly text: string;
  readonly size?: "sm" | "md";
  readonly onCopy?: () => void;
}

export default function CopyButton({ text, size = "md", onCopy }: CopyButtonProps): JSX.Element {
  const [copied, setCopied] = useState<boolean>(false);

  const handleClick = useCallback(async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onCopy?.();
      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Silently fail if clipboard access is denied
    }
  }, [text, onCopy]);

  const iconSize = size === "sm" ? 14 : 16;
  const buttonSize = size === "sm" ? "w-7 h-7" : "w-8 h-8";

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      title="Copy"
      className={`inline-flex items-center justify-center rounded-md text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-blue-900/30 transition-all ${buttonSize}`}
    >
      {copied ? (
        <Check size={iconSize} className="text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Copy size={iconSize} />
      )}
    </button>
  );
}
