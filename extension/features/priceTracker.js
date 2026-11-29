/** Price history, deal verdict and target-price alerts. History is keyed by "<site>:<productId>". */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const HOUR = 3600e3;

  SC.priceTracker = {
    key: (p) => `${p.site}:${p.id}`,

    /** Store a data point (at most one per hour unless the price changed). Returns the history record. */
    async record(p) {
      const k = this.key(p), now = Date.now();
      let rec;
      await SC.storage.update('history', (all) => {
        rec = all[k] || { key: k, site: p.site, id: p.id, points: [], target: null, notifiedAt: null };
        Object.assign(rec, { title: p.title, image: p.image, url: p.url, currency: p.currency });
        const last = rec.points[rec.points.length - 1];
        if (!last || last.p !== p.price || now - last.t >= HOUR) rec.points.push({ t: now, p: p.price, o: p.originalPrice || null });
        if (rec.points.length > 365) rec.points.splice(0, rec.points.length - 365);
        all[k] = rec;
        return all;
      }, {});
      return rec;
    },

    stats(rec) {
      const ps = (rec && rec.points || []).map((x) => x.p);
      if (!ps.length) return null;
      return { min: Math.min(...ps), max: Math.max(...ps), avg: ps.reduce((a, b) => a + b, 0) / ps.length, current: ps[ps.length - 1], count: ps.length };
    },

    /** Compare the advertised discount with what the product actually cost on previous visits. */
    verdict(rec, current, original) {
      const past = (rec ? rec.points : []).map((x) => x.p);
      if (past.length < 2) return { label: 'Not enough history', cls: 'info', reason: 'Visit this product again after at least an hour (or when its price changes) to build price history.' };
      const min = Math.min(...past), avg = past.reduce((a, b) => a + b, 0) / past.length;
      const claimed = original && original > current ? (original - current) / original : 0;
      if (current <= min * 1.02 && current < avg * 0.97) return { label: 'Genuine deal', cls: 'good', reason: 'At or near the lowest price we have recorded, and below the usual price.' };
      if (claimed >= 0.15 && current >= avg * 0.97) return { label: 'Inflated discount', cls: 'bad', reason: `Advertised ${Math.round(claimed * 100)}% off, but it has usually cost about this much.` };
      return { label: 'Average price', cls: 'avg', reason: 'Close to its usual price.' };
    },

    async setTarget(key, target) {
      await SC.storage.update('history', (all) => { if (all[key]) { all[key].target = target || null; all[key].notifiedAt = null; } return all; }, {});
    },

    /** Notify once when price <= target; re-arm when the price rises above it again. */
    async checkTarget(rec, price) {
      if (!rec || !rec.target) return false;
      if (price <= rec.target && !rec.notifiedAt) {
        SC.notify('Target price reached', `${rec.title.slice(0, 80)} is now ${SC.utils.formatMoney(price, rec.currency)} (target ${SC.utils.formatMoney(rec.target, rec.currency)})`, rec.url);
        await SC.storage.update('history', (all) => { if (all[rec.key]) all[rec.key].notifiedAt = Date.now(); return all; }, {});
        return true;
      }
      if (price > rec.target && rec.notifiedAt) {
        await SC.storage.update('history', (all) => { if (all[rec.key]) all[rec.key].notifiedAt = null; return all; }, {});
      }
      return false;
    },
  };
})();
