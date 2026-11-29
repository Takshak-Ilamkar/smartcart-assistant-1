# 🛒 SmartCart Assistant

![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-2a5bd7)
![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Tests](https://img.shields.io/badge/tests-npm%20test-lightgrey)

A Chrome extension that helps you shop smarter: **compare prices, check whether a discount is real, save products, spot suspicious reviews, stay on budget and find coupons.** It first identifies which store you're on, then runs every feature through that store's adapter.

**Supported stores in India:** Amazon, Flipkart, Myntra, Meesho and Snapdeal.
Amazon and Flipkart have full adapters; the others are clearly marked templates (see [Known limitations](#known-limitations)).

## Features
| Feature | What it does |
|---|---|
| **Site detection (Feature 0)** | Hostname → registry match, URL + DOM page-type check, badge like `Detected: Flipkart · Product page`. Falls back to a manual picker (fixed list only) when the site is unknown but looks like a shop. |
| **Price comparison** | Searches the other supported stores for the same product and highlights the cheapest and your savings. |
| **Price history & deal verdict** | Records prices seen on this device, draws a local chart (lowest / highest / average / now), labels the deal *Genuine*, *Average* or *Inflated*, and links to the configured external tracker for older history. |
| **Wishlist** | "Save to wishlist" button injected next to the buy box; notes, tags, folders, search, sort, price-drop indicator, reminders. |
| **Review analyzer** | Trust score 0-100, red-flag list and an adjusted rating that excludes suspicious reviews. Pluggable AI provider hook. |
| **Budget tracker** | Monthly and per-category budgets, auto-capture on order-confirmation pages, manual entries, warnings at 80% / 100% and before adding to cart. |
| **Coupon finder** | Per-site coupon dataset, success rate, last-verified date, and **Try all coupons** which applies codes and keeps the best. |

## Repository layout
```
smartcart-assistant/
├── extension/                    ← load this folder in Chrome
│   ├── manifest.json             Chrome MV3 manifest
│   ├── manifest.firefox.json     Firefox MV3 manifest
│   ├── background.js             shared background event handlers
│   ├── background.worker.js      Chrome service-worker dependency loader
│   ├── config/siteRegistry.js    ★ single config file to add/extend stores
│   ├── lib/                      utils · storage · detect · adapterManager · ui (Shadow DOM widget)
│   ├── adapters/                 base.js (factory + interface) + one file per store
│   ├── features/                 priceTracker · priceCompare · wishlist · reviewAnalyzer · budget · coupons
│   ├── content/main.js           orchestrator + SPA handling (MutationObserver + URL polling)
│   ├── popup/                    HTML · CSS · vanilla JS
│   ├── options/                  settings page
│   ├── data/coupons.json         SAMPLE coupon dataset
│   └── icons/
├── tests/                        node:test unit + jsdom adapter tests
├── scripts/                      validate.js · build.js · build-firefox.js
├── docs/                         ARCHITECTURE.md · ADDING_A_SITE.md
└── .github/                      CI workflow · issue & PR templates
```
**UI choice:** vanilla JS + CSS (no framework, no build step), and a ~40-line inline SVG chart instead of Chart.js, so there are no remote or bundled third-party scripts and the MV3 CSP is satisfied by default.

## Install (development)
1. `git clone <your-repo-url> && cd smartcart-assistant`
2. Open `chrome://extensions`, enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. Pin the SmartCart icon. After editing code, click the reload icon on the extension card.

Optional: `npm install && npm test` to run the tests; `npm run build` creates `dist/smartcart-assistant-1.0.0.zip` for the Web Store.

## Firefox
The Firefox build uses the same feature code with a Firefox-specific Manifest V3 background configuration.

**Temporary installation for testing**
1. Run `npm run build:firefox` from the repository root. This creates the unpacked extension in `dist/firefox/` and leaves the Chrome build untouched.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select `dist/firefox/manifest.json`.
4. The temporary add-on is removed when Firefox closes; rebuild and load it again after changing the source.

**Publishing**
1. Run `npm run build:firefox`.
2. Package the *contents* of `dist/firefox/` as a ZIP, or use `web-ext build --source-dir dist/firefox`.
3. Submit the ZIP to [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) for signing and publication. The Firefox manifest includes a stable Gecko ID and declares that SmartCart does not collect data outside the extension. Keep the Gecko ID unchanged after publishing.

## Testing each feature
**Automatic detection.** Open an Amazon.in product page (e.g. `amazon.in/dp/<ASIN>`). The popup badge should read `Detected: Amazon · Product page` and no site picker appears. Try a Flipkart product, an Amazon.in cart, then an unrelated page like `example.com` (expect *No shopping activity detected on this page.*).

**Manual fallback.** Open a small online shop that isn't supported (anything with an "Add to cart" button). Click the icon: you get *"We couldn't detect this shopping site…"* with the five supported stores as buttons only. Pick one: the badge becomes `Selected: <Store>`, the choice is saved for that hostname, and a layout warning appears if the selectors don't fit. Use **Reset selection** in the popup, or **Settings → Saved site selections**, to undo. (Unsupported sites aren't auto-injected: open the popup once per visit to apply the saved choice.)

**Price history & verdict.** Visit a product on several days (or edit `history` points in DevTools → Application → Extension storage to simulate). Chips on the page and the popup show the verdict. Set a target price at or above the current price and reload to trigger the notification.

**Wishlist.** Click *Save to wishlist* under the buy box; open the popup → Wishlist; edit notes/tags/folder, set a reminder, and test search and sort.

**Reviews.** Scroll to reviews on an Amazon product page; a `Trust NN/100` chip appears. Click it for the red flags.

**Budget.** Popup → Budget → set a monthly budget, add a manual purchase of ≥80% and ≥100% to see alerts. On a product page, clicking *Add to cart* shows a warning if it would cross the limit.

**Coupons.** Open an Amazon cart/checkout page with a promo box and use **Try all coupons** (codes are samples, so expect "No working codes"). On Flipkart you'll see the *offers-only* message instead.

## Permissions (why each is needed)
| Permission | Reason |
|---|---|
| `storage` | Wishlist, history, budget and selections in `chrome.storage.local`. |
| `activeTab` | When you click the icon, lets the popup inject the content script on an **unsupported** site so you can use manual selection. |
| `scripting` | Used with `activeTab` for that on-demand injection. |
| `alarms` | Periodic target-price checks and wishlist reminders. |
| `notifications` | Target price reached, budget alerts, reminders. |
| Host permissions | Only the supported store domains (regional variants included), for the content scripts and cross-store price lookups. |

## Privacy
All data stays on your device in `chrome.storage.local`. SmartCart has no server, analytics or accounts, and sends no personal data anywhere. The only network requests are page fetches to the supported stores (for price comparison and target-price checks), made without cookies (`credentials: 'omit'`). Use **Settings → Export / Delete all data** at any time.

## Known limitations
- **Selectors rot.** Stores change markup often. Amazon and Flipkart selectors were written from known layouts and **have not been verified against live pages in every region**; Flipkart in particular uses obfuscated, rotating class names (JSON-LD fallback helps). Expect to adjust selectors. The other six adapters are templates.
- **Cross-store comparison is best-effort.** Many stores render results client-side or block automated requests, so some rows show "Not found/Blocked" with a search link. Matching is by title word overlap, so it can pick a similar but different model. Prices in different currencies aren't compared. Shipping isn't scraped ("Check on store"). Scraping other sites may conflict with their terms of service; for production use, prefer official affiliate/product APIs.
- **Local price history starts when you install.** The verdict needs at least two recorded observations of the same product. External tracker links open the provider's page; apart from Keepa's Amazon product link, you may need to search for or paste the product link. Provider history is not imported into SmartCart.
- **Coupons are sample data.** `data/coupons.json` holds placeholder codes. "Try all" depends on the site's coupon box markup and may be rate-limited or trigger page reloads; success rates are static unless you supply your own data.
- **Review analysis is heuristic.** It only sees reviews rendered on the current page and can mislabel genuine reviews. Treat it as a hint.
- **Budget** assumes one currency and detects only orders on pages whose total the adapter can read.
- Manual site selection applies the chosen adapter to an unsupported site; there's no auto-injection there (no broad host permission by design).

## Recommended next steps
1. Verify and harden Amazon/Flipkart selectors on real pages; promote the remaining templates to full adapters.
2. Add a small backend for price history (shared across users), real coupon data and AI review analysis; plug it in via `registerProvider` and `GET_COUPONS`.
3. Use official price/affiliate APIs instead of scraping for comparison.
4. Add Playwright end-to-end tests against saved page fixtures.
5. Publish: icons/screenshots, privacy policy URL, single-purpose description, permission justifications, then `npm run build` and upload to the Chrome Web Store.

## License
MIT, see [LICENSE](LICENSE).
