# Email Extractor — Comprehensive Audit Report
## Date: June 6, 2026

## Executive Summary
- Total issues found: 36
- Critical: 4 | High: 5 | Medium: 13 | Low: 14
- Ship readiness: NEEDS_FIX

## Critical Issues (Must Fix Before Ship)
| # | Issue | File | Fix |
|---|-------|------|-----|
| 1 | Export bypasses free tier limit: `allEmailAddresses` is built from `filteredEmails` (all emails) instead of `displayedEmails` (sliced to 5), so free users can export hidden emails | `src/entrypoints/popup/App.tsx:88` | Build `allEmailAddresses` from `displayedEmails` instead of `filteredEmails` |
| 2 | Pro status is unverified client-side boolean: `hasPro` is read blindly from `chrome.storage.local` with no server-side verification, webhook, or license key. Any user can set `preferences: { hasPro: true }` in DevTools | `src/lib/storage.ts:145-173`, `src/lib/constants.ts:3` | Implement server-side verification (webhook, license key check, or signed JWT) before granting Pro features |
| 3 | No list virtualization: `EmailList.tsx` renders every email as a DOM node. 1000+ emails in a Chrome popup will cause severe jank, layout thrashing, and potential crashes | `src/components/EmailList.tsx` | Implement windowing with `react-window` or `react-virtuoso`; cap visible items to ~50 with overscroll padding |
| 4 | Corrupted storage entries crash popup: Background returns raw `extractions` array without validating individual items. If an entry has `emails: undefined`, `flatMap((entry) => [...entry.emails])` throws | `src/entrypoints/popup/App.tsx:104`, `src/entrypoints/background.ts:54-55` | Validate each entry conforms to `StorageEntry` in the background before returning, or defensively filter in the popup |

## High Priority
| # | Issue | File | Fix |
|---|-------|------|-----|
| 1 | Toast `<style>` tag leaked on every extraction: `showToast` injects a new `<style>` element into `document.head` on every call. These accumulate indefinitely | `src/entrypoints/email-extractor.content.ts:193-204` | Inject the animation style once at module init (e.g., check for an existing `id`), or use inline `style.transition` instead of keyframes |
| 2 | Cleanup reads/writes entire storage blob: `cleanupOldExtractions` loads the full `extractions` array, filters in memory, and writes it all back. With thousands of pages this approaches the 5MB quota and risks corruption | `src/entrypoints/background.ts:69-86` | Store extractions keyed by URL or timestamp bucket, or migrate to IndexedDB for chunked partial cleanup |
| 3 | Privacy leak when URL is unknown: If `chrome.tabs.query` fails or returns empty, `currentUrl` stays `""` and `pageExtractions` returns **all extractions ever visited** instead of none | `src/entrypoints/popup/App.tsx:71-75` | Use `null` sentinel for unknown URL; return empty array and show "Unable to determine current page" error |
| 4 | `chrome.tabs.query` empty array shows all extractions: When popup opens with no active tab focused, `tab` is undefined, `tab?.url` is undefined, and the popup falls back to showing every extraction from all pages | `src/entrypoints/popup/App.tsx:58` | Check `tab?.url` explicitly; if missing, set `currentUrl = null` and render empty state |
| 5 | `setPreferences` unhandled rejection in block/unblock: `handleAddBlocked` and `handleRemoveBlocked` call `await setPreferences(...)` without try/catch. Storage quota failures become unhandled rejections and optimistic UI updates are never persisted | `src/entrypoints/popup/App.tsx:175-195` | Wrap in try/catch; rollback local `blockedEmails` state on failure and show an error toast |

## Medium Priority
| # | Issue | File | Fix |
|---|-------|------|-----|
| 1 | Refresh does not re-extract from live DOM: `REFRESH_DATA` in the background returns cached storage; it does not message the content script to re-scan the page. Dynamic content (infinite scroll, SPA lazy load) is missed | `src/entrypoints/background.ts:52-56`, `src/entrypoints/popup/App.tsx:129` | Have the popup message the active tab's content script to trigger `runExtraction()` before reloading data |
| 2 | SPA observer misses `pushState` and dies after 5s: `history.pushState`/`replaceState` do not fire `popstate`; the `MutationObserver` auto-disconnects after 5 seconds. Late SPA navigation is never re-scanned | `src/entrypoints/email-extractor.content.ts:123-158` | Intercept `history.pushState`/`replaceState`, and remove the 5-second auto-disconnect (or use `document.title` observation) |
| 3 | Clear History has no confirmation dialog: Clicking "Clear History" immediately destroys data with no confirmation, risking accidental data loss | `src/entrypoints/popup/App.tsx:154-173` | Add a `confirm()` or custom confirmation dialog before executing the destructive operation |
| 4 | URL exact-match fragility: `pageExtractions` and `saveExtraction` use `===` string equality. Trailing slashes, query params, protocol differences cause duplicate storage entries and broken lookups | `src/entrypoints/popup/App.tsx:74`, `src/lib/storage.ts:110` | Normalize URLs (strip hash, trailing slashes, tracking params) before compare and before saving |
| 5 | `allEmailAddresses` not memoized: Recomputed on every render even when emails haven't changed, causing unnecessary re-renders of export dropdown and footer | `src/entrypoints/popup/App.tsx:88` | Wrap in `useMemo` with `[filteredEmails]` dependency |
| 6 | MutationObserver over-observes entire DOM: Watches `document.body` with `{ childList: true, subtree: true }`, triggering re-extraction on any mutation (chat widgets, ads, live counters) | `src/entrypoints/email-extractor.content.ts:142` | Narrow scope to specific containers, or throttle callback with `requestAnimationFrame` before calling `debouncedExtract` |
| 7 | `popstate`/`hashchange` listeners never removed: Added in `setupSpaObserver` but never cleaned up, persisting for the lifetime of the content script | `src/entrypoints/email-extractor.content.ts:151-157` | Store listener references and call `removeEventListener` on observer cleanup; or tie cleanup to `window.onunload` |
| 8 | Storage quota error shows generic toast: `saveExtraction` throws a specific `"Storage quota exceeded"` message, but `runExtraction` catches it and shows `"Failed to extract emails. Try again."` | `src/entrypoints/email-extractor.content.ts:69-75`, `src/lib/storage.ts:114-118` | Preserve the original error message: `err instanceof Error ? err.message : "Failed to extract..."` |
| 9 | Popup mid-write race condition: `saveExtraction` is not atomic (read -> compute -> write). If the popup reads storage between read and write, it gets stale data | `src/lib/storage.ts:93-113` | Add a version/timestamp field for optimistic locking, or have the popup explicitly message the content script and await completion before reading |
| 10 | `window.open` blocked silent fail: The "Upgrade" button uses `window.open` but ignores the return value. Popup blockers cause a silent no-op | `src/entrypoints/popup/App.tsx:150-152` | Check return value; if `null`, show error: "Popup blocked. Please allow popups for this extension." |
| 11 | Clipboard denied silent fail: `CopyButton` only sets `copied = true` on success. If `copyToClipboard` returns `false`, the user gets no feedback | `src/components/CopyButton.tsx:15-23` | Show a temporary error state or toast when `success === false` |
| 12 | Regex performance on large pages: `EMAIL_REGEX` runs on unrestricted `document.body.innerText`. Massive pages (Wikipedia, large SPAs) can hang the content script | `src/lib/extraction-engine.ts:11` | Cap input text length before matching (e.g., `MAX_TEXT_LENGTH = 500_000`) |
| 13 | Error banners persist forever: Once `error` state is set, it renders permanently until the popup is closed and reopened. No timeout or dismiss button | `src/entrypoints/popup/App.tsx:219-222` | Add auto-dismiss timeout (e.g., 5s) or a dismiss (X) button |

## Low Priority
| # | Issue | File | Fix |
|---|-------|------|-----|
| 1 | No loading state for email list: Initial load shows "No emails on this page." before data finishes loading because `loading` only gates the Refresh button spin state | `src/entrypoints/popup/App.tsx:218-230` | Add skeleton or loading placeholder that gates the list render until data is fetched |
| 2 | `handleClearHistory` uses raw `chrome.storage.local.set`: Bypasses the `setStorageItems` helper that checks `chrome.runtime.lastError`, risking silent failures | `src/entrypoints/popup/App.tsx:163` | Use the existing `setStorageItems` wrapper or a dedicated storage helper |
| 3 | Alarm creation swallows errors: `void chrome.alarms.create(...)` discards errors. Missing `alarms` permission means cleanup never schedules with no feedback | `src/entrypoints/background.ts:35-38` | Add `.catch(console.error)` or handle the error explicitly |
| 4 | Cleanup write quota unhandled: If cleanup filters out only a small portion, writing the remaining large array back can still exceed quota. Error is caught and ignored | `src/entrypoints/background.ts:69-86` | Catch quota errors and aggressively truncate oldest entries until the write succeeds |
| 5 | Observer setup delayed by `await`: `main()` awaits `runExtraction(false)` before attaching SPA listeners. Navigation events during extraction are missed | `src/entrypoints/email-extractor.content.ts:21-27` | Set up `popstate`/`hashchange` and `MutationObserver` immediately, before awaiting extraction |
| 6 | Blob export can throw unhandled: `URL.createObjectURL` and `link.click()` in `ExportButton` are not wrapped in try/catch | `src/components/ExportButton.tsx:48-56` | Wrap export logic in try/catch and show an error message on failure |
| 7 | `parseMailtoHref` misleading regex: `url.pathname.replace(/^mailto:/, "")` is a no-op because `pathname` never includes the protocol. Also ignores percent-encoding and `body`/`subject` params that may contain emails | `src/lib/extraction-engine.ts:111` | Remove misleading replace; add `decodeURIComponent`; consider scanning `searchParams` for additional emails |
| 8 | Object recreation in filter chain: `parseEmailToExtracted` creates new objects on every `filteredEmails` recompute even when data is unchanged | `src/entrypoints/popup/App.tsx:81` | Normalize storage data once on load instead of re-parsing on every filter change |
| 9 | Redundant storage read on clear: `handleClearHistory` reads storage again, filters, writes back, then re-reads via message | `src/entrypoints/popup/App.tsx:161` | Move filter-and-write to the background via a dedicated message type; return updated list in one round-trip |
| 10 | Build size unverified: Cannot verify exact bundle size or tree-shaking without build artifacts | N/A | Run `npm run build` and analyze with `rollup-plugin-visualizer`; verify `lucide-react` tree-shakes correctly |
| 11 | `handleCopyAll` false-positive feedback: Sets `copiedAll = true` unconditionally without checking if the copy actually succeeded | `src/components/EmailList.tsx:16-22` | Check `copyToClipboard` return value before setting `copiedAll` |
| 12 | Settings panel has no outside-click handler: `exportOpen` has an overlay click-to-close, but `settingsOpen` does not | `src/entrypoints/popup/App.tsx` | Add an overlay div or `useEffect` document listener to close settings on outside click |
| 13 | `chrome.tabs.query` throws silently swallowed: Empty catch block means popup continues loading with no user feedback | `src/entrypoints/popup/App.tsx:62-64` | Set `error` state with the caught message |
| 14 | Tab switch while popup open shows stale data: No listener for `chrome.tabs.onActivated` or `onUpdated`. User must manually click Refresh | `src/entrypoints/popup/App.tsx:55-67` | Add `chrome.tabs.onActivated` listener to auto-refresh when tab changes |

## Performance Issues
| # | Issue | Impact | Fix |
|---|-------|--------|-----|
| 1 | No list virtualization for 1000+ emails | Critical jank, layout thrashing, potential popup crash in Chrome | Implement `react-window` or `react-virtuoso` |
| 2 | Cleanup reads/writes entire storage blob | High memory/IO cost; approaches 5MB quota; corruption risk | Keyed storage or IndexedDB migration |
| 3 | Toast `<style>` tag leaked on every extraction | DOM bloat over browsing session; memory leak | Inject style once, or use inline transitions |
| 4 | MutationObserver over-observes entire DOM | Unnecessary re-extractions on chat widgets, ads, counters | Narrow scope or add RAF throttle |
| 5 | `allEmailAddresses` not memoized | Unnecessary re-renders of export/footer on unrelated state changes | `useMemo` with `[filteredEmails]` |
| 6 | Regex performance on very large pages | Content script hang on massive DOM text | Cap text length at 500K chars before matching |
| 7 | Object recreation in filter chain | Shallow prop stability lost for downstream deep comparisons | Cache parsed results or normalize on load |

## Positive Findings
- Build output is a valid MV3 extension with all required files (`manifest.json`, `background.js`, content scripts, popup, icons, privacy policy)
- `EMAIL_REGEX` is correctly cached as a module-level constant (no recompilation penalty)
- Export is correctly disabled when 0 emails are present (no dead-end or crash)
- Free tier banner logic is correct for boundary cases (exactly 5 shows no banner, exactly 6 shows 1 hidden)
- MV3 service worker message handling correctly returns `true` to keep the worker alive during async operations
- CSP-related failures (`innerText`, `querySelectorAll`) are handled with graceful fallbacks to empty arrays
- `MutationObserver` guards against `document.body === null` before attaching
- Content script is stateless (no persistent in-memory data besides the transient toast)
- Rapid refresh clicks are blocked by `disabled={loading}`
- `type="email"` input provides basic browser validation for blocked email entries

## Recommendation
**Delay ship.** There are 4 critical issues that undermine the business model (free tier bypass, trivial Pro bypass) and threaten stability (popup crash on corrupted data, no virtualization). The free tier bypass and Pro bypass alone are ship-blockers because they make monetization and tiering meaningless. Fix Critical and High priority issues, then re-audit before release.
