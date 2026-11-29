# Architecture

```
page load ─► content/main.js
              ├─ lib/detect.js            hostname → registry → {siteId, pageType, confidence}
              ├─ lib/adapterManager.js    auto adapter, else saved manual choice (chrome.storage.local.siteOverrides)
              └─ features/*               run per page type through the active adapter only
popup  ──── chrome.tabs.sendMessage ───► content/main.js   (SC_GET_STATE, SC_REFRESH, SC_RUN_COMPARE, SC_TRY_COUPONS)
popup  ──── chrome.scripting.executeScript (activeTab) ──► injects the same content scripts on unknown sites
content ─── runtime.sendMessage ─────────► background.js    (FETCH_HTML, GET_COUPONS, NOTIFY)
background ─ chrome.alarms ─► target-price checks, wishlist reminders
```

## Why no bundler
Content scripts are listed in both browser manifests in dependency order and share one `globalThis.SC` namespace. The same files are loaded by the popup (`<script>` tags), Chrome's service-worker loader (`background.worker.js`), and Firefox's ordered `background.scripts` list. Both browser entry points then use the shared event handlers in `background.js`, so there is one copy of the background logic. DOM-free modules (`utils`, `storage`, `priceTracker`, `budget`, `wishlist` storage) are safe to load anywhere.

`manifest.json` is the Chrome build; `manifest.firefox.json` is used by `npm run build:firefox` to create the unpacked Firefox build in `dist/firefox/`.

## Adapter interface (`adapters/base.js`)
`isProductPage, isCartPage, isCheckoutPage, isOrderPage, getProduct, getReviews, getCartItems, getCartTotal, getOrderTotal, getOrderId, getCouponField, getWishlistAnchor, getAddToCartSelector, parseSearchResults`.
Adapters are declarative: lists of CSS selectors tried in order, JSON-LD fallback, plus optional `overrides` for site-specific logic (e.g. `removeCoupon()`).

## Detection confidence
`0.6` hostname matched + `0.25` URL pattern matched + `0.15` DOM check confirmed the page type. Unknown hosts get `0`; the popup then checks generic shopping signals (JSON-LD Product, `og:type=product`, price metadata, "Add to cart" buttons) before offering the manual selector.

## Storage keys (`chrome.storage.local`)
| key | shape |
|---|---|
| `siteOverrides` | `{ hostname: siteId }` |
| `history` | `{ "site:productId": { points:[{t,p,o}], target, notifiedAt, title, url, image, currency } }` |
| `wishlist` | `[{ id, key, site, title, image, url, price, priceAtAdd, currency, addedAt, notes, tags, folder, remindAt }]` |
| `budget` | `{ monthly, categories:{name:cap}, purchases:[{id,date,amount,category,site,source,ref}], alerts }` |
| `couponStats` | `{ "site:CODE": { tries, wins, last } }` |
| `checkIntervalHours` | number |

## Plugging in AI review analysis
```js
SC.reviewAnalyzer.registerProvider(async (reviews, heuristic, ctx) => {
  // call your backend; return any subset of the result object
  return { score: 41, label: 'Suspicious', flags: [...heuristic.flags, 'Model flagged paraphrased text'] };
});
```
Remember to add the backend origin to `host_permissions` and document the data that leaves the device.

## Replacing the coupon dataset
`GET_COUPONS` in `background.js` reads `data/coupons.json`. Swap that `fetch` for your API call; keep the `{ mode, coupons|offers, note }` per-site shape.
