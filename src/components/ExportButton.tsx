import { useCallback } from "react";
import type { JSX } from "react";
import { FileText, FileCode, Table } from "lucide-react";

interface ExportButtonProps {
  readonly emails: readonly string[];
  readonly format: "csv" | "json" | "txt";
  readonly disabled?: boolean;
}

export default function ExportButton({
  emails,
  format,
  disabled = false,
}: ExportButtonProps): JSX.Element {
  const handleClick = useCallback((): void => {
    if (emails.length === 0 || disabled) {
      return;
    }

    let blob: Blob;
    let filename: string;

    switch (format) {
      case "csv": {
        const csvContent = `Email\n${emails.join("\n")}`;
        blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        filename = "emails.csv";
        break;
      }
      case "json": {
        const jsonContent = JSON.stringify(
          emails.map((address: string) => ({ address })),
          null,
          2
        );
        blob = new Blob([jsonContent], { type: "application/json" });
        filename = "emails.json";
        break;
      }
      case "txt": {
        const txtContent = emails.join("\n");
        blob = new Blob([txtContent], { type: "text/plain" });
        filename = "emails.txt";
        break;
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [emails, format, disabled]);

  const icon =
    format === "csv" ? (
      <Table size={14} />
    ) : format === "json" ? (
      <FileCode size={14} />
    ) : (
      <FileText size={14} />
    );

  const label = format.toUpperCase();

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || emails.length === 0}
      className="w-full inline-flex items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {icon}
      {label}
    </button>
  );
}
