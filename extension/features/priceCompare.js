/**
 * Cross-store price comparison. The service worker fetches each store's search page (host permissions allow it),
 * the content script parses the HTML with the *target* store's adapter. Stores that block bots or render client-side
 * return no price — those rows still link to the store's search page.
 */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});

  SC.priceCompare = {
    query(p) { return p.title.split(/[,|(\[]| - | – /)[0].split(/\s+/).slice(0, 8).join(' '); },

    async run(product, currentSiteId) {
      const region = SC.registry.regionOf(location.hostname);
      const q = this.query(product);
      const targets = SC.siteRegistry.filter((s) => s.id !== currentSiteId && s.search && s.search[region]);

      const rows = await Promise.all(targets.map(async (s) => {
        const searchUrl = s.search[region].replace('{q}', encodeURIComponent(q));
        const row = { siteId: s.id, name: s.name, price: null, currency: null, title: null, url: searchUrl, searchUrl, shipping: 'Check on store', status: 'not-found' };
        try {
          const res = await chrome.runtime.sendMessage({ type: 'FETCH_HTML', url: searchUrl });
          if (!res || !res.ok) { row.status = 'blocked'; return row; }
          const doc = new DOMParser().parseFromString(res.html, 'text/html');
          const results = SC.adapters[s.adapter].parseSearchResults(doc, searchUrl)
            .map((r) => ({ ...r, match: SC.utils.coverage(q, r.title) })).sort((a, b) => b.match - a.match);
          const best = results[0];
          if (best && best.match >= 0.5) Object.assign(row, { price: best.price, currency: best.currency, title: best.title, url: best.url || searchUrl, status: 'ok' });
        } catch (_) { row.status = 'error'; }
        return row;
      }));

      const current = SC.registry.byId(currentSiteId);
      rows.unshift({ siteId: currentSiteId, name: current ? current.name : 'This site', price: product.price, currency: product.currency, title: product.title, url: location.href, shipping: 'See page', status: 'current' });
      const comparable = rows.filter((r) => r.price && r.currency === product.currency);
      const lowest = comparable.reduce((a, b) => (!a || b.price < a.price ? b : a), null);
      const savings = lowest && lowest.siteId !== currentSiteId ? product.price - lowest.price : 0;
      return { query: q, rows, lowest, savings: savings > 0 ? savings : 0 };
    },
  };
})();
