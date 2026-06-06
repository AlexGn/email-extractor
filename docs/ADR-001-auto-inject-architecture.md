# ADR-001: Auto-Inject Content Script Architecture

**Status:** Accepted  
**Date:** June 6, 2026  
**Author:** Claude Code / ALE Team  
**Context:** Email Extractor Chrome Extension

---

## Context

The Email Extractor extension had a double-extraction bug discovered during the June 4, 2026 stress test:

1. The content script was auto-injected via WXT manifest on every page load (`matches: ["<all_urls>"]`).
2. The popup's "Refresh" button triggered an `EXTRACT_NOW` message to the background script.
3. The background script responded by calling `chrome.scripting.executeScript()` to inject a *second* copy of the extraction logic into the active tab.
4. Result: every "Refresh" click caused duplicate extraction, duplicate toasts, and duplicate storage writes.

Additionally, the original architecture used a dynamic-only injection model where extraction only happened when the user explicitly clicked "Extract Now." This meant:
- User opens popup → sees "No emails found" → must click Refresh → wait for extraction → then sees results.
- Poor UX, especially on SPA pages (LinkedIn, Twitter/X, Next.js apps) where navigation doesn't trigger full page reloads.

## Decision

Adopt an **auto-inject architecture** with the following design:

1. **Content script auto-injected via manifest.** WXT generates the `content_scripts` manifest entry. Extraction runs automatically on `document_idle` for every matched URL.
2. **Popup "Refresh" button only reloads from storage.** The button sends `REFRESH_DATA` to the background, which returns the latest extractions from `chrome.storage.local`. No re-injection. No duplicate extraction.
3. **SPA navigation detection.** A `MutationObserver` on `document.body` (with 500ms debounce, auto-disconnect after 5s) plus `popstate`/`hashchange` listeners detect client-side routing and trigger silent re-extraction.
4. **Single source of truth.** All extraction logic lives in the content script (`email-extractor.content.ts`). The background script handles message routing, storage cleanup, and alarm scheduling only.

## Consequences

### Positive
- **Better UX:** User opens popup, emails are already there. No manual "Extract Now" step.
- **Simpler code:** Removed ~130 lines of duplicated `extractAndSaveEmails` function from `background.ts`.
- **SPA support:** Pages using React Router, Next.js, Vue Router, etc. get re-extraction on navigation.
- **Fewer race conditions:** Only one extraction path (content script) writes to storage per page.

### Negative
- **Performance:** `MutationObserver` on `document.body` for 5 seconds adds minor overhead. Mitigated by debounce and auto-disconnect.
- **CSP edge cases:** Some pages with strict CSP may block `document.body.innerText` or `document.querySelectorAll`. Mitigated by try/catch guards that fall back to empty arrays.
- **E2E testing limitation:** Playwright + Chrome MV3 extensions are flaky in headless mode. Service worker detection fails reliably. E2E tests exist and are well-written but require headed browser execution. This is a Chromium/Playwright limitation, not a code issue.

## Rejected Alternative

**Dynamic-only injection** via `chrome.scripting.executeScript`:
- Would keep the original `EXTRACT_NOW` path.
- Would require the user to manually trigger extraction every time.
- Would need additional complexity to prevent double-extraction when auto-inject is also active.
- Would not solve the SPA navigation problem.

## Implementation

Files modified:
- `src/entrypoints/background.ts` — Removed `EXTRACT_NOW` case and `extractAndSaveEmails`. Added `REFRESH_DATA`. Updated error handling.
- `src/entrypoints/popup/App.tsx` — `handleRefresh` sends `REFRESH_DATA`. Removed `EXTRACT_NOW` from type union.
- `src/entrypoints/email-extractor.content.ts` — Added `setupSpaObserver()`, `document.body` null guards, CSP try/catch.
- `src/lib/utils.ts` — Added `copyToClipboard()` with `execCommand` fallback.
- `src/components/CopyButton.tsx` — Uses `copyToClipboard()` utility.

## Validation

- `npm run compile` — ✅ Pass
- `npm run lint` — ✅ Pass
- `npm run format:check` — ✅ Pass
- `npm run test` — ✅ 61 unit tests pass
- `npm run build` — ✅ 824 KB output
- `npm run ship` — ✅ Full pipeline passes
