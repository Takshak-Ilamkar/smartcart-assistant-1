/** Resolves the active adapter: automatic detection first, saved manual selection second. */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});

  function layoutMatches(adapter) {
    try { return !!(adapter.getProduct() || adapter.getCartItems().length || adapter.getCouponField()); } catch (_) { return false; }
  }

  SC.adapterManager = {
    async resolve() {
      const det = SC.detect.detectSite();
      if (det.siteId) {
        const site = SC.registry.byId(det.siteId);
        return { source: 'auto', ...det, siteName: site.name, adapter: SC.adapters[site.adapter], shopping: true, layoutWarning: false };
      }
      const shopping = SC.detect.hasShoppingSignals();
      const overrides = await SC.storage.get('siteOverrides', {});
      const id = overrides[location.hostname];
      const site = id && SC.registry.byId(id);
      if (site && SC.adapters[site.adapter]) {
        const adapter = SC.adapters[site.adapter];
        return {
          source: 'manual', siteId: site.id, siteName: site.name, pageType: SC.detect.pageType(site, adapter), confidence: 1,
          adapter, shopping, layoutWarning: shopping && !layoutMatches(adapter),
        };
      }
      return { source: 'none', siteId: null, siteName: null, pageType: null, confidence: 0, adapter: null, shopping, layoutWarning: false };
    },
    async setOverride(siteId) { await SC.storage.update('siteOverrides', (o) => { o[location.hostname] = siteId; return o; }, {}); },
    async resetOverride() { await SC.storage.update('siteOverrides', (o) => { delete o[location.hostname]; return o; }, {}); },
  };
})();
