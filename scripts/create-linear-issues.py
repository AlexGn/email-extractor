#!/usr/bin/env python3
"""Create Linear issues for Chrome Extension Holding Company."""
import json
import os
import sys
import urllib.request

API_KEY = os.environ.get("LINEAR_API_KEY")
if not API_KEY:
    print("ERROR: LINEAR_API_KEY not set", file=sys.stderr)
    sys.exit(1)

TEAM_ID = "fe1f91a3-f4ed-40ff-a6fa-4d85f10e870f"
PROJECT_ID = "721cffce-dbf2-477e-9384-d303fc376ea7"

GRAPHQL_URL = "https://api.linear.app/graphql"


def graphql(query: str):
    req = urllib.request.Request(
        GRAPHQL_URL,
        data=json.dumps({"query": query}).encode("utf-8"),
        headers={
            "Authorization": API_KEY,
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read().decode("utf-8"))


issues = [
    {
        "title": "[P0] Email Extractor — CWS Submit",
        "description": """Submit Email Extractor to Chrome Web Store for review. Extension is built and validated; missing operational steps only.

## Checklist
- [ ] Create Stripe Payment Link ($4.99/mo recurring)
- [ ] Pay $5 CWS Developer registration fee
- [ ] Host privacy policy at live URL
- [ ] Take 3-5 screenshots (1280x800)
- [ ] Write CWS listing copy
- [ ] Upload to CWS Developer Dashboard
- [ ] Submit for review
- [ ] Git tag: v1.0.0

## Blockers
- Stripe Payment Link (external dependency)
- CWS Developer account (external dependency)

## Kill Criteria
If CWS rejects >2 times for policy violations → pivot to Edge Add-ons""",
        "estimate": 2,
    },
    {
        "title": "[P0] Extension #2 — Shopify Bestseller Spy — Build",
        "description": """Build Shopify Bestseller Spy using the Email Extractor factory template. Lowest-risk extension after Email Extractor.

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
Reach: 5,000/mo × Impact: $500/mo × Confidence: 90% / Effort: 1 day = 450""",
        "estimate": 1,
    },
    {
        "title": "[P1] Email Extractor — Landing Page + 50 SEO Pages",
        "description": """Deploy landing page and programmatic SEO to drive organic installs.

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
Reach: 2,000/mo × Impact: $200/mo × Confidence: 80% / Effort: 1 day = 320""",
        "estimate": 1,
    },
    {
        "title": "[P1] Email Extractor — Community Launch (Reddit + PH)",
        "description": """Drive first 100 installs via Reddit and Product Hunt.

## Checklist
- [ ] Reddit post: r/webdev — "I built a free email extractor for lead gen"
- [ ] Reddit post: r/SideProject — story about building in 1 day with AI
- [ ] Reddit post: r/SEO — "How to find competitor emails at scale"
- [ ] Product Hunt launch: write tagline, maker comment, first 5 hunter invites
- [ ] Indie Hackers post: "Building a $500/mo Chrome extension in 48 hours"

## Target
- 100 installs in Week 1
- 5+ reviews on CWS""",
        "estimate": 1,
    },
    {
        "title": "[P2] Infrastructure — Shared WXT Factory Template",
        "description": """Turn Email Extractor into a reusable template so Extensions #2–#4 build in <4 hours each.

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
- [ ] Test: clone factory, build blank extension in 30 min""",
        "estimate": 1,
    },
    {
        "title": "[P2] Infrastructure — Stripe + Domain Strategy",
        "description": """Set up operational backbone for all 4 extensions.

## Checklist
- [ ] Stripe account: create 4 Payment Links ($4.99/mo each)
- [ ] Domain strategy: subdomain per extension (`ext1.yourdomain.com`, `ext2.yourdomain.com`)
- [ ] Plausible account: one site per extension
- [ ] Email forwarder: `support@yourdomain.com` → your inbox
- [ ] CWS Developer account: pay $5 fee""",
        "estimate": 1,
    },
]

for issue in issues:
    query = f"""
    mutation {{
      issueCreate(input: {{
        title: {json.dumps(issue["title"])},
        teamId: {json.dumps(TEAM_ID)},
        projectId: {json.dumps(PROJECT_ID)},
        description: {json.dumps(issue["description"])},
        estimate: {issue["estimate"]}
      }}) {{
        success
        issue {{
          id
          identifier
          title
        }}
      }}
    }}
    """
    result = graphql(query)
    if result.get("errors"):
        print(f"ERROR creating '{issue['title']}': {result['errors']}", file=sys.stderr)
    else:
        issue_data = result["data"]["issueCreate"]["issue"]
        print(f"✅ Created {issue_data['identifier']}: {issue_data['title']}")

print("\n🎉 All issues created!")
