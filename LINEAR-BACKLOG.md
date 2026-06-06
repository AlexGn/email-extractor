# Linear Backlog: Chrome Extension Holding Company
## Team: ALE | Ready to paste into Linear

---

## Project Setup (Create This First)

**Project Name:** `Chrome Extension Holding Company`
**Status:** `In Progress`
**Target Date:** August 25, 2026 (12 weeks)
**Icon:** 💰

**Lead:** @alexgn

---

## Labels (Create These)

| Label | Color | Purpose |
|-------|-------|---------|
| `extension` | #E5E7EB | Extension builds |
| `infrastructure` | #FCD34D | Shared code, CI/CD |
| `growth` | #34D399 | Distribution, SEO, launch |
| `blocker` | #EF4444 | Must resolve before ship |
| `kill-candidate` | #F97316 | Over scope/time, consider killing |
| `P0` | #DC2626 | Ship this week |
| `P1` | #F59E0B | Ship next week |
| `P2` | #6B7280 | Nice to have |

---

## Cycle 1: June 2 — June 15
**Goal:** Email Extractor submitted to CWS. Extension #2 scoped.

---

### Issue 1: P0 — Email Extractor — CWS Submit
```
Title: Email Extractor — Submit to Chrome Web Store
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension, blocker
Assignee: @alexgn
Estimate: 2 days

## Description
Submit Email Extractor to Chrome Web Store for review. Extension is built and validated; missing operational steps only.

## Checklist
- [ ] Create Stripe Payment Link ($4.99/mo recurring)
- [ ] Pay $5 CWS Developer registration fee
- [ ] Host privacy policy at live URL
- [ ] Take 3–5 screenshots (1280×800) showing popup, extraction results, export dropdown
- [ ] Write CWS listing: title, description, detailed description
- [ ] Upload to CWS Developer Dashboard
- [ ] Submit for review
- [ ] Git tag: v1.0.0

## Blockers
- Stripe Payment Link (external dependency)
- CWS Developer account (external dependency)

## Kill Criteria
- If CWS rejects >2 times for policy violations → pivot to Edge Add-ons
```

---

### Issue 2: P0 — Email Extractor — Landing Page + SEO
```
Title: Email Extractor — Landing Page + 50 SEO Pages
Project: Chrome Extension Holding Company
Priority: P0
Labels: growth
Assignee: @alexgn
Estimate: 1 day

## Description
Deploy landing page and programmatic SEO to drive organic installs.

## Checklist
- [ ] Deploy `email-extractor` landing page to Vercel/Netlify
- [ ] Write hero: "Extract emails from any website in one click"
- [ ] Include CWS install badge
- [ ] Generate 50 long-tail pages:
  - "extract emails from LinkedIn"
  - "export emails from website to CSV"
  - "find email addresses on any page"
  - "email extractor Chrome extension 2026"
- [ ] Set up Plausible analytics
- [ ] Connect domain: `email-extractor.yourdomain.com`

## RICE Score
Reach: 2,000/mo (search volume) × Impact: $200/mo (1% conv × $4.99) × Confidence: 80% / Effort: 1 day = 320
```

---

### Issue 3: P1 — Email Extractor — Reddit + Product Hunt Launch
```
Title: Email Extractor — Community Launch
Project: Chrome Extension Holding Company
Priority: P1
Labels: growth
Assignee: @alexgn
Estimate: 4 hours

## Description
Drive first 100 installs via Reddit and Product Hunt.

## Checklist
- [ ] Reddit post: r/webdev — "I built a free email extractor for lead gen"
- [ ] Reddit post: r/SideProject — story about building in 1 day with AI
- [ ] Reddit post: r/SEO — "How to find competitor emails at scale"
- [ ] Product Hunt launch: write tagline, maker comment, first 5 hunter invites
- [ ] Indie Hackers post: "Building a $500/mo Chrome extension in 48 hours"

## Target
- 100 installs in Week 1
- 5+ reviews on CWS
```

---

### Issue 4: P0 — Extension #2 — Shopify Bestseller Spy — Discovery
```
Title: Extension #2 — Shopify Bestseller Spy — Discovery + Scope
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension
Assignee: @alexgn + Claude Code
Estimate: 4 hours

## Description
Build Shopify Bestseller Spy using the Email Extractor factory template. Lowest-risk extension after Email Extractor.

## Technical Spec
- Match: `*://*/collections/*`
- Detect: `div[class*="product"]` + JSON-LD `Product` schema
- Extract: title, price, image, URL, bestseller badge
- Storage: `chrome.storage.local` (products array)
- Popup: Product grid with bestseller chips, CSV export
- Pro gate: Free = 5 products, Pro = unlimited ($4.99/mo)

## Checklist
- [ ] Clone email-extractor template
- [ ] Rewrite content script for Shopify DOM
- [ ] Rewrite popup for product grid
- [ ] Generate Shopify-themed icon
- [ ] `npm run validate` passes
- [ ] `npm run build` passes
- [ ] Git commit + tag v1.0.0

## Kill Criteria
- Build >2 days → kill
- Shopify blocks scraping → kill
- No competitor data visible → kill

## RICE Score
Reach: 5,000/mo (Shopify store owners searching tools) × Impact: $500/mo × Confidence: 90% / Effort: 1 day = 450
```

---

### Issue 5: P2 — Infrastructure — Shared WXT Factory Template
```
Title: Infrastructure — Extract Shared Factory Template from Email Extractor
Project: Chrome Extension Holding Company
Priority: P2
Labels: infrastructure
Assignee: Claude Code
Estimate: 2 hours

## Description
Turn Email Extractor into a reusable template so Extension #2–#4 build in <4 hours each.

## Extract Into `extension-factory/`:
- `tsconfig.json`, `wxt.config.ts`, `eslint.config.ts`
- `src/lib/types.ts`, `constants.ts`, `utils.ts`, `validation.ts`, `storage.ts` (generic)
- `src/entrypoints/popup/index.html`, `main.tsx`, `style.css`
- `src/components/CopyButton.tsx`, `ExportButton.tsx`
- `.github/workflows/ci.yml`, `ship.yml`
- `scripts/generate-icons.js`, `validate-manifest.js`
- `public/privacy-policy.html` (generic template)

## Checklist
- [ ] Remove all email-specific code
- [ ] Rename generic components (e.g., `DataList` instead of `EmailList`)
- [ ] Create `README-FACTORY.md` with build instructions
- [ ] Test: clone factory, build blank extension in 30 min
```

---

### Issue 6: P2 — Infrastructure — Stripe + Domain Setup
```
Title: Infrastructure — Stripe Account + Domain Strategy
Project: Chrome Extension Holding Company
Priority: P2
Labels: infrastructure
Assignee: @alexgn
Estimate: 2 hours

## Description
Set up operational backbone for all 4 extensions.

## Checklist
- [ ] Stripe account: create 4 Payment Links ($4.99/mo each)
- [ ] Domain strategy: subdomain per extension (`ext1.yourdomain.com`, `ext2.yourdomain.com`)
- [ ] Plausible account: one site per extension
- [ ] Email forwarder: `support@yourdomain.com` → your inbox
- [ ] CWS Developer account: pay $5 fee
```

---

## Cycle 2: June 16 — June 29
**Goal:** Extension #2 shipped. Email Extractor hits 500 installs.

---

### Issue 7: P0 — Extension #2 — Shopify Spy — CWS Submit
```
Title: Extension #2 — Shopify Bestseller Spy — CWS Submit
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension, blocker
Assignee: @alexgn
Estimate: 1 day

## Description
Submit Shopify Spy to CWS. Same operational steps as Email Extractor.

## Checklist
- [ ] Screenshots (1280×800)
- [ ] CWS listing copy
- [ ] Privacy policy hosted
- [ ] Stripe Payment Link connected
- [ ] Submit for review
- [ ] Git tag: v1.0.0
```

---

### Issue 8: P1 — Extension #2 — Landing + Distribution
```
Title: Extension #2 — Shopify Spy — Landing Page + Distribution
Project: Chrome Extension Holding Company
Priority: P1
Labels: growth
Assignee: @alexgn
Estimate: 1 day

## Description
Drive installs for Shopify Spy. Target: dropshippers, e-commerce operators.

## Checklist
- [ ] Deploy landing page
- [ ] 50 SEO pages (Shopify-specific long-tail)
- [ ] Reddit: r/dropship, r/ecommerce, r/shopify
- [ ] Product Hunt launch
- [ ] Indie Hackers post

## Target
- 200 installs in Week 1
- 10+ CWS reviews
```

---

### Issue 9: P1 — Extension #3 — Discovery + Scope
```
Title: Extension #3 — [Discovery Result] — Scope + Build
Project: Chrome Extension Holding Company
Priority: P1
Labels: extension
Assignee: @alexgn + Claude Code
Estimate: 1 day

## Description
Build Extension #3 using factory template. TBD based on discovery agent results.

## Candidates (rank by RICE):
1. YouTube Transcript Export (medium risk, YouTube CSP)
2. SaaS Pricing Tracker (medium risk, heuristic parsing)
3. Amazon Review Export (medium risk, anti-bot)

## Kill Criteria
- Same as all extensions: >2 days = kill
```

---

## Cycle 3: June 30 — July 13
**Goal:** Extension #3 shipped. Combined MRR tracked.

---

### Issue 10: P0 — Extension #3 — CWS Submit
```
Title: Extension #3 — [Name] — CWS Submit
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension, blocker
Assignee: @alexgn
Estimate: 1 day
```

---

### Issue 11: P1 — Metrics Dashboard — Track Revenue
```
Title: Infrastructure — Metrics Dashboard (MRR, Installs, Conversion)
Project: Chrome Extension Holding Company
Priority: P1
Labels: infrastructure
Assignee: @alexgn
Estimate: 4 hours

## Description
Track the only metric that matters: revenue.

## Checklist
- [ ] Spreadsheet or Notion database
- [ ] Columns: Extension, Installs, Free Users, Paid Users, MRR, Churn, CWS Rating
- [ ] Update weekly (Fridays)
- [ ] Kill any extension with <2% conversion after 30 days

## Target
- Combined MRR: $500 by end of Cycle 3
```

---

## Cycle 4: July 14 — July 27
**Goal:** Extension #4 shipped. 4-extension portfolio live.

---

### Issue 12: P0 — Extension #4 — Build + Submit
```
Title: Extension #4 — [Name] — Build + CWS Submit
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension
Assignee: @alexgn + Claude Code
Estimate: 2 days
```

---

### Issue 13: P1 — Portfolio Review — Kill or Scale
```
Title: Portfolio Review — Kill Underperformers, Scale Winners
Project: Chrome Extension Holding Company
Priority: P1
Labels: growth
Assignee: @alexgn
Estimate: 4 hours

## Description
After 4 extensions shipped, review metrics and decide: double down or kill.

## Decision Matrix
| Extension | Installs | MRR | Conversion | Action |
|-----------|----------|-----|------------|--------|
| Email Extractor | ___ | ___ | ___% | Scale / Kill |
| Shopify Spy | ___ | ___ | ___% | Scale / Kill |
| Extension #3 | ___ | ___ | ___% | Scale / Kill |
| Extension #4 | ___ | ___ | ___% | Scale / Kill |

## Scale = Add:
- Team plan ($19/mo)
- Side panel UI
- Advanced filters
- Enterprise upsell

## Kill = Sunset:
- Remove from CWS (or leave free only)
- Redirect landing page to winner
- Stop SEO spend
```

---

## Cycle 5: July 28 — August 10
**Goal:** Scale winner. Hermes audit upsell.

---

### Issue 14: P0 — Scale Winner — Team Plan + Enterprise
```
Title: Scale Winner — Team Plan + Enterprise Upsell
Project: Chrome Extension Holding Company
Priority: P0
Labels: extension
Assignee: @alexgn + Claude Code
Estimate: 3 days

## Description
Add team/enterprise tiers to the top-performing extension.

## Checklist
- [ ] Team plan: shared workspace, admin controls ($19/mo for 5 seats)
- [ ] Enterprise: SSO, audit logs, dedicated support ($49/seat/mo)
- [ ] Hermes audit upsell: $1,497 one-time audit for enterprise inquiries
- [ ] Update landing page with team/enterprise pricing
```

---

## Cycle 6: August 11 — August 24
**Goal:** $2,000+ combined MRR. 12-week retrospective.

---

### Issue 15: P1 — 12-Week Retrospective + Next Quarter Plan
```
Title: 12-Week Retrospective — What Worked, What Didn't
Project: Chrome Extension Holding Company
Priority: P1
Labels: growth
Assignee: @alexgn
Estimate: 2 hours

## Questions
1. Which extension had the highest RICE score? Did it match reality?
2. How many extensions were killed? Why?
3. What was the actual build time per extension? (Target: 1 day)
4. What was the actual MRR? (Target: $2,000)
5. What slowed us down? (gstack? CWS review? Stripe?)
6. What should we do differently next quarter?

## Output
- Write-up posted to Indie Hackers / Twitter
- Q3 plan: 4 more extensions or double down on winner?
```

---

## How to Use This in Linear

### Step 1: Create Project
1. Linear → Projects → New Project
2. Name: `Chrome Extension Holding Company`
3. Set status: `In Progress`
4. Target date: August 25, 2026
5. Add team: ALE

### Step 2: Create Labels
Go to Team Settings → Labels → Add all labels from table above.

### Step 3: Create Issues
Copy-paste each issue title + description into Linear.
Set:
- Priority (P0/P1/P2)
- Labels
- Cycle (assign to correct 2-week cycle)
- Estimate (if using estimates)

### Step 4: Set Up Views
Create these custom views:
1. **This Week (P0 Only)** — Filter: Priority = P0, State = In Progress
2. **Ready to Ship** — Filter: State = In Review
3. **The Graveyard** — Filter: State = Canceled
4. **Revenue Tracker** — Filter: State = Done, Label = extension

### Step 5: Weekly Ritual
**Monday 9am:**
- Review "This Week" view. Max 3 items.
- Kill anything In Progress >3 days.

**Friday 5pm:**
- "Ready to Ship" must be empty.
- Update Revenue Tracker.
- Celebrate ships.

---

*Generated for alexgn / Team ALE*
*Last updated: June 2, 2026*
