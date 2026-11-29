/** Site + page-type detection. detectSite() returns { siteId, pageType, confidence }. */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const ORDER = ['order', 'checkout', 'cart', 'product'];

  SC.detect = {
    matchHost: (host) => SC.registry.matchHost(host),

    pageTypeFromUrl(site, loc) {
      const path = (loc.pathname || '') + (loc.search || '');
      return ORDER.find((t) => (site.pages[t] || []).some((r) => r.test(path))) || null;
    },

    pageTypeFromDom(adapter) {
      try {
        if (adapter.isOrderPage()) return 'order';
        if (adapter.isCheckoutPage()) return 'checkout';
        if (adapter.isProductPage()) return 'product';
        if (adapter.isCartPage()) return 'cart';
      } catch (_) { /* selectors failed */ }
      return null;
    },

    /** URL patterns first, DOM checks as fallback/confirmation. */
    pageType(site, adapter, loc = location) {
      return this.pageTypeFromUrl(site, loc) || (adapter && this.pageTypeFromDom(adapter)) || 'other';
    },

    /** Generic "is this a shopping page at all?" test used before offering manual site selection. */
    hasShoppingSignals(doc = document) {
      const ld = [...doc.querySelectorAll('script[type="application/ld+json"]')].some((s) => /"@type"\s*:\s*"(Product|Offer)"/.test(s.textContent));
      const meta = doc.querySelector('meta[property="og:type"][content*="product" i], meta[property="product:price:amount"], [itemprop="price"]');
      const btn = [...doc.querySelectorAll('button, input[type="submit"], a[role="button"]')].some((b) => /add to (cart|bag|basket|trolley)|buy now/i.test(b.textContent || b.value || ''));
      return !!(ld || meta || btn);
    },

    detectSite(loc = location) {
      const site = this.matchHost(loc.hostname);
      if (!site) return { siteId: null, pageType: null, confidence: 0 };
      const adapter = SC.adapters[site.adapter];
      const urlType = this.pageTypeFromUrl(site, loc);
      const domType = adapter ? this.pageTypeFromDom(adapter) : null;
      return {
        siteId: site.id,
        pageType: urlType || domType || 'other',
        confidence: Math.min(1, 0.6 + (urlType ? 0.25 : 0) + (domType ? 0.15 : 0)),
      };
    },
  };
})();
