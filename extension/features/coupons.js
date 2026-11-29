/**
 * Coupon finder. Data comes from data/coupons.json via the service worker (swap GET_COUPONS for an API call later).
 * "Try all" applies each code through the adapter's coupon field, reads the cart total, keeps the best code.
 */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});

  function setValue(input, v) {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, v);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function submit(field) {
    if (field.button) field.button.click();
    else if (field.input.form && field.input.form.requestSubmit) field.input.form.requestSubmit();
  }
  async function totalAfterChange(adapter, before, timeout) {
    const end = Date.now() + timeout; let t = adapter.getCartTotal();
    while (Date.now() < end) { await SC.utils.sleep(400); t = adapter.getCartTotal(); if (t && Math.abs(t.value - before) > 0.009) break; }
    return t;
  }

  SC.coupons = {
    async load(siteId) { const r = await chrome.runtime.sendMessage({ type: 'GET_COUPONS', siteId }); return r && r.data; },

    async stats() { return SC.storage.get('couponStats', {}); },

    async tryAll(adapter, siteId, coupons) {
      const first = adapter.getCouponField();
      if (!first) return { error: 'no-field' };
      const base = adapter.getCartTotal();
      if (!base) return { error: 'no-total' };
      const results = []; let best = null;
      for (const c of coupons) {
        const f = adapter.getCouponField() || first;
        setValue(f.input, c.code); submit(f);
        const after = await totalAfterChange(adapter, base.value, 4000);
        const saved = after ? Math.max(0, base.value - after.value) : 0;
        results.push({ code: c.code, saved, worked: saved > 0.009 });
        if (saved > 0.009 && (!best || saved > best.saved)) best = { code: c.code, saved };
        await SC.storage.update('couponStats', (s) => { const k = siteId + ':' + c.code; const e = s[k] || { tries: 0, wins: 0 }; e.tries++; if (saved > 0.009) e.wins++; e.last = Date.now(); s[k] = e; return s; }, {});
        if (adapter.removeCoupon) { await adapter.removeCoupon(); await SC.utils.sleep(800); }
      }
      if (best) { const f = adapter.getCouponField() || first; setValue(f.input, best.code); submit(f); }
      return { base: base.value, currency: base.currency, best, results };
    },
  };
})();
