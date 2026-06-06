# Email Extractor — Ship Checklist
## Everything done vs. everything remaining

---

## ✅ DONE (No further action needed)

| # | Task | Evidence |
|---|------|----------|
| 1 | Extension code built | `src/` — 20+ files, zero `any` |
| 2 | Unit tests | 61 tests passing across 6 files (extraction, stress, storage, validation, utils, free-tier) |
| 3 | TypeScript validation | `tsc --noEmit` passes |
| 4 | Lint | `eslint src` passes |
| 5 | Format | `prettier --check` passes |
| 6 | Build | `wxt build` → 824 KB output |
| 7 | Icons | 16/32/48/128 PNG generated from SVG |
| 8 | Privacy policy HTML | `public/privacy-policy.html` |
| 9 | Git commit | `d147642` — MVP with full history |
| 10 | Git tag | `v1.0.0` created |
| 11 | CWS listing copy | `CWS-LISTING.md` — title, description, keywords |
| 12 | Manifest V3 compliant | `manifest_version: 3`, CSP strict, no remote code |
| 13 | CI/CD pipeline | `.github/workflows/ship.yml` ready |
| 14 | **Screenshots** | 4 captured at 1280×800 retina via Playwright → `public/screenshots/` (June 4, 2026) |
| 15 | **Host privacy policy** | Live at `https://melodic-entremet-810595.netlify.app/privacy-policy.html` — linked in `manifest.json` via `homepage_url` (June 4, 2026) |
| 16 | **Architecture fix** | Auto-inject content script, removed `EXTRACT_NOW` double-extraction bug, added SPA observer, wrote ADR |
| 17 | **E2E tests** | 29 E2E tests across 10 spec files (export, settings, empty-state, pro-banner, refresh, tab-switch, dark-mode) |
| 18 | **Edge case hardening** | Clipboard fallback, CSP guards, storage corruption recovery, document.body null checks |

---

## 🟡 READY (Needs your action but no coding)

*None remaining — all non-coding tasks complete.*

---

## 🔴 BLOCKERS (External dependencies)

| # | Task | Why it's blocking | Action |
|---|------|-----------------|--------|
| 16 | **Stripe Payment Link** | Pro upgrade button goes to placeholder | Go to [Stripe Dashboard](https://dashboard.stripe.com) → Payment Links → Create `$4.99/mo recurring` → Copy URL → Replace in `src/lib/constants.ts` → Rebuild |
| 17 | **CWS Developer Account** | Can't upload without paying | Go to [CWS Dev Console](https://chrome.google.com/webstore/devconsole) → Pay one-time `$5` fee |
| 19 | **CWS Submission** | Final step to go live | Upload `.output/email-extractor-1.0.0-chrome.zip`, fill listing from `CWS-LISTING.md`, submit for review (1–3 days) |

---

## 📸 Screenshot Guide (Do This Now)

### Step 1: Load Extension in Chrome
1. Open Chrome → `chrome://extensions/`
2. Enable **Developer Mode** (toggle top right)
3. Click **"Load unpacked"**
4. Select: `/Users/alex/Documents/Claude/directory/email-extractor/.output/chrome-mv3/`

### Step 2: Take Screenshots (1280×800)
**Screenshot 1 — Extraction Results**
- Visit: `https://www.mozilla.org/en-US/contact/`
- Click Email Extractor icon in toolbar
- Screenshot popup showing extracted emails with domain badges

**Screenshot 2 — Export Dropdown**
- Click "Export" button in popup
- Screenshot showing CSV/JSON/TXT options

**Screenshot 3 — Pro Banner**
- Visit a page with many emails (e.g., a team page with 10+ contacts)
- Screenshot showing "5 more emails found — Upgrade to Pro" banner

**Screenshot 4 — Empty State**
- Visit: `https://example.com/`
- Click Email Extractor icon
- Screenshot showing "No emails found" message

### Step 3: Save Screenshots
Save as `screenshot-1.png` through `screenshot-4.png` in `email-extractor/public/`

---

## 🌐 Privacy Policy Hosting (Do This Now)

### Option A: Netlify Drop (Fastest)
1. Go to [netlify.com/drop](https://netlify.com/drop)
2. Drag `public/privacy-policy.html` into the browser
3. Get URL like `https://abc123.netlify.app/privacy-policy.html`
4. Copy that URL into `wxt.config.ts` → manifest description reference

### Option B: Your Existing Domain
Upload `public/privacy-policy.html` to:
- `https://yourdomain.com/extensions/email-extractor/privacy`

---

## 💳 Stripe Payment Link (Do When Ready)

1. [Stripe Dashboard](https://dashboard.stripe.com) → Products → Add Product
2. Name: "Email Extractor Pro"
3. Price: `$4.99` / month
4. Create Payment Link → Copy URL
5. Edit `src/lib/constants.ts`:
```ts
export const STRIPE_PAYMENT_LINK_URL = "https://buy.stripe.com/YOUR_REAL_LINK";
```
6. Rebuild: `npm run build`

---

## 📤 CWS Submission (Final Step)

1. [CWS Dev Console](https://chrome.google.com/webstore/devconsole)
2. Click **"New Item"**
3. Upload: `.output/chrome-mv3.zip` (zip the `.output/chrome-mv3/` folder)
4. Fill fields from `CWS-LISTING.md`
5. Upload 4 screenshots
6. Submit for review (1-3 days)

---

## Linear Status

| Issue | State | What's Done |
|-------|-------|-------------|
| **ALE-11** | **Ready for Ship** | Code complete, 61 unit tests, 29 E2E tests, architecture fixed, screenshots done, privacy policy hosted, manifest updated, build clean. Blocked: Stripe + CWS fee only. |
| ALE-12 | **Backlog** | Paused. Policy: no new extension until ALE-11 ships and pipeline validates. |
| ALE-15 | **Done** | Factory template extracted and proven (used for Shopify Spy) |

---

**Next concrete action you can do right now (no money needed):**
1. Load extension in Chrome (`chrome://extensions/` → Load unpacked → select `.output/chrome-mv3/`)
2. Verify auto-extract works on a page with emails
3. Verify Refresh button reloads data without double-extraction
4. Verify Settings panel (block email, clear history)
5. Verify Export dropdown (CSV/JSON/TXT)

**Then when ready:**
6. Create Stripe Payment Link → update `src/lib/constants.ts` → `npm run ship`
7. Pay CWS $5 fee
8. Submit `.output/email-extractor-1.0.0-chrome.zip`

Ready to help with any of these steps!
