/** Wishlist storage + the on-page "Save to wishlist" button (placed relative to the adapter's anchor element). */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const BTN_CSS = `:host{all:initial;display:block;margin:10px 0}
  button{all:unset;cursor:pointer;font:600 13px system-ui,sans-serif;padding:8px 14px;border:1.5px solid #2a5bd7;border-radius:8px;color:#2a5bd7;background:#fff}
  button.on{background:#2a5bd7;color:#fff}button:focus-visible{outline:2px solid #2a5bd7;outline-offset:2px}
  @media (prefers-color-scheme:dark){button{background:#1b2330;color:#7aa2ff;border-color:#7aa2ff}button.on{background:#7aa2ff;color:#14202e}}`;

  SC.wishlist = {
    list: () => SC.storage.get('wishlist', []),

    async add(p) {
      const key = SC.priceTracker.key(p);
      await SC.storage.update('wishlist', (items) => {
        if (items.some((i) => i.key === key)) return items;
        items.unshift({
          id: SC.utils.uid(), key, site: p.site, title: p.title, image: p.image, url: p.url, price: p.price, priceAtAdd: p.price,
          currency: p.currency, addedAt: Date.now(), notes: '', tags: [], folder: 'Default', remindAt: null,
        });
        return items;
      }, []);
    },
    async remove(key) { await SC.storage.update('wishlist', (items) => items.filter((i) => i.key !== key), []); },
    async has(key) { return (await this.list()).some((i) => i.key === key); },
    async update(key, patch) { await SC.storage.update('wishlist', (items) => items.map((i) => (i.key === key ? { ...i, ...patch } : i)), []); },

    removeButton() { const old = document.getElementById('smartcart-wl'); if (old) old.remove(); },

    async injectButton(adapter, product) {
      this.removeButton();
      const anchor = adapter.getWishlistAnchor();
      if (!anchor) return;
      const key = SC.priceTracker.key(product);
      const host = document.createElement('div');
      host.id = 'smartcart-wl';
      const root = host.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>${BTN_CSS}</style><button type="button"></button>`;
      const btn = root.querySelector('button');
      const paint = (saved) => { btn.className = saved ? 'on' : ''; btn.textContent = saved ? '♥ Saved to wishlist' : '♡ Save to wishlist'; };
      paint(await this.has(key));
      btn.addEventListener('click', async (e) => {
        e.preventDefault(); e.stopPropagation();
        const saved = await this.has(key);
        if (saved) await this.remove(key); else await this.add(product);
        paint(!saved);
      });
      const place = adapter.wishlistPlacement;
      if (place === 'append') anchor.appendChild(host); else anchor.insertAdjacentElement(place, host);
    },
  };
})();
