import type { JSX } from "react";
import { Zap } from "lucide-react";
import { FREE_TIER_LIMIT } from "@/lib/types";

interface ProBannerProps {
  readonly totalAvailable: number;
  readonly onUpgrade: () => void;
}

export default function ProBanner({ totalAvailable, onUpgrade }: ProBannerProps): JSX.Element {
  const freeLimit: number = FREE_TIER_LIMIT;
  const hiddenCount = Math.max(0, totalAvailable - freeLimit);

  return (
    <div
      data-testid="pro-banner"
      className="mx-4 my-3 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 p-4 text-white shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <p className="text-sm font-semibold">
            {hiddenCount} more {hiddenCount === 1 ? "email" : "emails"} found
          </p>
          <p className="text-xs opacity-90 mt-0.5">Upgrade to Pro to see all.</p>
          <p className="text-xs font-medium mt-2 opacity-90">
            {freeLimit} {freeLimit === 1 ? "email" : "emails"} shown of {totalAvailable} total
          </p>
        </div>
        <div className="shrink-0">
          <Zap size={24} className="opacity-80" />
        </div>
      </div>
      <button
        type="button"
        onClick={onUpgrade}
        className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-md bg-white px-3 py-2 text-sm font-semibold text-orange-600 hover:bg-orange-50 transition-colors shadow-sm"
      >
        <Zap size={16} />
        Unlock Pro — $4.99/mo
      </button>
    </div>
  );
}
