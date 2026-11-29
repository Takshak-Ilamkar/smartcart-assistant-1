# Adding a store

1. **Registry** – add an entry to `extension/config/siteRegistry.js` (`domains`, `pages` URL patterns, `search` URLs per region).
2. **Manifest** – add `*://*.example.com/*` to `host_permissions` **and** `content_scripts[0].matches`; add `adapters/example.js` to the `js` list *before* `lib/detect.js`.
3. **Adapter** – copy a template (e.g. `adapters/snapdeal.js`) and call `SC.createAdapter({ id, name, idPattern, selectors, couponMode })`.
4. **Fill selectors** – on a real product, cart and order page, use DevTools to find stable selectors (prefer `data-*`, `itemprop`, ids over generated class names). Put the most stable first.
5. **Check** – reload the extension, open the pages; the popup should say `Detected: <Store> · <Page type>`. In DevTools → Console, switch the context dropdown from "top" to "SmartCart Assistant", then run `SC.adapters.example.getProduct()`.
6. Remove `template: true` once verified, add a fixture test in `tests/adapters.test.js`, and add coupon data to `extension/data/coupons.json`.
