/** Monthly + per-category budget, purchase recording and threshold alerts (80% / 100%). Currency is assumed single per user. */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Groceries', 'Beauty', 'Books', 'Other'];
  const KEYWORDS = {
    Electronics: /phone|laptop|\btv\b|camera|headphone|charger|tablet|watch|speaker|monitor|earbuds/i,
    Fashion: /shirt|shoe|dress|jeans|saree|kurta|jacket|sneaker|handbag|tshirt|t-shirt/i,
    'Home & Kitchen': /kitchen|furniture|mattress|cookware|sofa|lamp|bottle|bedsheet/i,
    Groceries: /grocery|snack|coffee|\btea\b|rice|cooking oil|biscuit/i,
    Beauty: /beauty|cream|shampoo|makeup|perfume|lipstick/i,
    Books: /\bbook\b|novel|paperback|hardcover/i,
  };

  SC.budget = {
    CATEGORIES,
    async get() { return { monthly: 0, categories: {}, purchases: [], alerts: {}, ...(await SC.storage.get('budget', {})) }; },
    categoryOf(title) { return (Object.keys(KEYWORDS).find((c) => KEYWORDS[c].test(title || '')) || 'Other'); },

    summary(b, month = SC.utils.monthKey()) {
      const byCat = {}; let total = 0;
      b.purchases.filter((p) => SC.utils.monthKey(p.date) === month).forEach((p) => { total += p.amount; byCat[p.category] = (byCat[p.category] || 0) + p.amount; });
      return { total, byCat, pct: b.monthly ? (total / b.monthly) * 100 : 0, remaining: b.monthly ? b.monthly - total : null };
    },

    async addPurchase(p) {
      const b = await this.get();
      if (p.ref && b.purchases.some((x) => x.ref === p.ref)) return { duplicate: true };
      b.purchases.push({ id: SC.utils.uid(), date: p.date || Date.now(), amount: p.amount, currency: p.currency || null, category: p.category || 'Other', title: p.title || '', site: p.site || 'manual', source: p.source || 'manual', ref: p.ref || null });
      await SC.storage.set('budget', b);
      await this.checkThresholds(p.category);
      return { ok: true };
    },

    async removePurchase(id) { const b = await this.get(); b.purchases = b.purchases.filter((p) => p.id !== id); await SC.storage.set('budget', b); },

    async checkThresholds(category) {
      const b = await this.get();
      const m = SC.utils.monthKey(), s = this.summary(b);
      b.alerts[m] = b.alerts[m] || {};
      const msgs = [];
      if (b.monthly) {
        const level = s.pct >= 100 ? 100 : s.pct >= 80 ? 80 : 0;
        if (level && !b.alerts[m][level]) { b.alerts[m][level] = true; if (level === 100) b.alerts[m][80] = true; msgs.push(level === 100 ? 'You have reached 100% of this month’s shopping budget.' : 'You have used 80% of this month’s shopping budget.'); }
      }
      const cap = b.categories[category];
      if (cap && (s.byCat[category] || 0) >= cap && !b.alerts[m]['cat:' + category]) { b.alerts[m]['cat:' + category] = true; msgs.push(`${category} budget reached.`); }
      if (msgs.length) { await SC.storage.set('budget', b); msgs.forEach((t) => SC.notify('SmartCart budget alert', t)); }
    },

    /** Returns a warning string if adding this product would cross 80%/100%, else null. */
    async guardAddToCart(product) {
      const b = await this.get();
      if (!b.monthly || !product) return null;
      const spent = this.summary(b).total, after = spent + product.price;
      if (after > b.monthly) return `Adding this would put you over your monthly budget by ${SC.utils.formatMoney(after - b.monthly, product.currency)}.`;
      if (after / b.monthly >= 0.8 && spent / b.monthly < 0.8) return 'Adding this would take you past 80% of your monthly budget.';
      return null;
    },

    /** One capture-phase listener; reads SC.active so it follows SPA navigation. */
    attachCartGuard() {
      if (SC.budget._guard) return;
      SC.budget._guard = true;
      document.addEventListener('click', async (e) => {
        const act = SC.active; if (!act || !act.product) return;
        const sel = act.adapter.getAddToCartSelector();
        if (!sel || !e.target.closest || !e.target.closest(sel)) return;
        const warn = await this.guardAddToCart(act.product);
        if (warn && SC.ui) SC.ui.toast(warn, 'bad');
      }, true);
    },

    /** Order-confirmation page: record the order total once. */
    async captureOrder(adapter, siteId) {
      const total = await SC.utils.waitFor(() => adapter.getOrderTotal(), 6000, 500);
      if (!total) return { ok: false };
      const ref = siteId + ':' + (adapter.getOrderId() || location.pathname + '|' + total.value + '|' + SC.utils.monthKey());
      const r = await this.addPurchase({ amount: total.value, currency: total.currency, category: this.categoryOf(document.title), title: document.title.slice(0, 80), site: siteId, source: 'auto', ref });
      return { ok: true, total, ...r };
    },
  };
})();
