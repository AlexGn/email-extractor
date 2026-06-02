# Email Extractor

Extract emails from any webpage in one click. A fast, privacy-first browser extension built with WXT, React 19, and TypeScript.

## Install

```bash
npm install
npm run dev       # Start WXT dev server
npm run test      # Run unit tests (Vitest)
npm run test:e2e  # Run E2E tests (Playwright)
```

## Architecture

The extension follows a standard three-part flow:

1. **Content Script** (`src/content.ts`) — Runs on every page. Scans the DOM for `mailto:` links and regex-matches email addresses in visible text.
2. **Background Service Worker** (`src/background.ts`) — Receives extraction results from the content script. Applies tier limits, persists data to `chrome.storage.local`, and handles cleanup of entries older than 30 days.
3. **Popup** (`src/popup/`) — React 19 UI rendered when the user clicks the toolbar icon. Reads from storage and displays the deduplicated email list with copy/export actions.

## Tech Stack

| Layer        | Technology                                      |
|--------------|-------------------------------------------------|
| Framework    | [WXT](https://wxt.dev)                          |
| UI           | React 19, Tailwind CSS v4                       |
| Language     | TypeScript (strict mode, no `any`)              |
| Unit Tests   | Vitest (with jsdom)                             |
| E2E Tests    | Playwright                                      |
| Linting      | ESLint 9 + TypeScript ESLint                    |
| Formatting   | Prettier                                        |

## Shipping

The `ship` workflow bundles and zips the extension for distribution.

```bash
npm run ship
```

This runs compilation, linting, formatting checks, unit tests, build, and finally `wxt zip`.

### GitHub Actions

- **CI** (`.github/workflows/ci.yml`) — Runs on every PR and push to `main`. Validates code quality and tests.
- **Ship** (`.github/workflows/ship.yml`) — Triggered on version tags (`v*`) or manually. Produces release artifacts and optionally publishes to the Chrome Web Store.

## Contributing

- **Test-Driven Development (TDD) is required.** Every feature and bugfix must include tests that fail before the fix and pass after.
- **No `any`.** The codebase uses strict TypeScript. Use explicit types and contracts.
- **Tests must pass.** PRs with failing CI will not be merged.
- Follow the existing code style (enforced by ESLint and Prettier).

## License

MIT
