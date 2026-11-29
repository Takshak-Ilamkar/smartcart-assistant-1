/**
 * Adapter factory. Every site adapter is built with SC.createAdapter({...}) and exposes the same interface:
 *   isProductPage() isCartPage() isCheckoutPage() isOrderPage()
 *   getProduct() getReviews() getCartItems() getCartTotal() getOrderTotal() getOrderId()
 *   getCouponField() getWishlistAnchor() getAddToCartSelector() parseSearchResults(doc, baseUrl)
 * Feature modules only call these methods and never contain site-specific selectors.
 * Selector lists are tried in order; the first match wins. JSON-LD (schema.org Product) is used as a fallback.
 */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  SC.adapters = SC.adapters || {};

  const text = (el) => (el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const first = (sels, root) => { for (const s of [].concat(sels || [])) { try { const el = (root || document).querySelector(s); if (el) return el; } catch (_) { /* bad selector */ } } return null; };
  const all = (sels, root) => { for (const s of [].concat(sels || [])) { try { const l = [...(root || document).querySelectorAll(s)]; if (l.length) return l; } catch (_) { /* bad selector */ } } return []; };
  const num = (s) => { const m = String(s || '').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };

  function parseDate(str) {
    if (!str) return null;
    const rel = str.match(/(\d+)\s*(day|week|month|year)s?\s*ago/i);
    if (rel) return Date.now() - parseInt(rel[1], 10) * { day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 }[rel[2].toLowerCase()];
    const t = Date.parse(str.replace(/^.*? on /i, ''));
    return isNaN(t) ? null : t;
  }

  function jsonLdProduct(doc) {
    for (const s of (doc || document).querySelectorAll('script[type="application/ld+json"]')) {
      let data; try { data = JSON.parse(s.textContent); } catch (_) { continue; }
      const stack = [].concat(data);
      while (stack.length) {
        const n = stack.shift();
        if (!n || typeof n !== 'object') continue;
        if (n['@graph']) stack.push(...[].concat(n['@graph']));
        if ([].concat(n['@type'] || []).includes('Product')) return n;
      }
    }
    return null;
  }

  SC.createAdapter = function (cfg) {
    const S = cfg.selectors || {};
    const host = () => location.hostname;
    const a = {
      id: cfg.id, name: cfg.name, template: !!cfg.template,
      couponMode: cfg.couponMode || 'field', // 'field' | 'offers-only'
      selectors: S, helpers: { first, all, text },

      productId() { const m = (location.pathname + location.search).match(cfg.idPattern || /$^/); return m ? m[1] || m[0] : null; },
      isProductPage() { return !!(first(S.title) && (first(S.price) || jsonLdProduct())); },
      isCartPage() { return all(S.cartItem).length > 0; },
      isCheckoutPage() { return !!first(S.checkoutMarker); },
      isOrderPage() { return !!first(S.orderMarker); },

      getProduct() {
        const ld = jsonLdProduct();
        const offer = (ld && [].concat(ld.offers || [])[0]) || {};
        const title = text(first(S.title)) || (ld && ld.name) || null;
        let price = SC.utils.parsePrice(text(first(S.price)), host());
        const ldPrice = parseFloat(offer.price || offer.lowPrice);
        if (!price && ldPrice) price = { value: ldPrice, currency: offer.priceCurrency || SC.utils.hostCurrency(host()) };
        if (!title || !price) return null;
        const orig = SC.utils.parsePrice(text(first(S.originalPrice)), host());
        const img = first(S.image);
        const ldImg = ld && [].concat(ld.image || [])[0];
        const image = (img && (img.currentSrc || img.src)) || (typeof ldImg === 'string' ? ldImg : ldImg && ldImg.url) || null;
        const id = a.productId() || (ld && (ld.sku || ld.productID)) || SC.utils.hash(location.origin + location.pathname);
        const brand = text(first(S.brand)).replace(/^(visit the|brand:)\s*/i, '').replace(/\s*store$/i, '') || (ld && ld.brand && (ld.brand.name || ld.brand)) || null;
        return {
          site: cfg.id, id: String(id), title, price: price.value, currency: price.currency,
          originalPrice: orig && orig.value > price.value ? orig.value : null,
          image, brand: typeof brand === 'string' ? brand : null,
          url: location.origin + location.pathname + (cfg.keepQuery ? location.search : ''),
          rating: num(text(first(S.rating))) || (ld && ld.aggregateRating && parseFloat(ld.aggregateRating.ratingValue)) || null,
          reviewCount: parseInt(text(first(S.reviewCount)).replace(/[^0-9]/g, ''), 10) || null,
        };
      },

      getReviews() {
        return all(S.reviewItem).map((el) => {
          const rn = first(S.reviewRating, el);
          let verified = null;
          if (S.reviewVerified) verified = !!first(S.reviewVerified, el);
          else if (cfg.verifiedRegex) verified = cfg.verifiedRegex.test(text(el));
          return {
            text: text(first(S.reviewText, el)), title: text(first(S.reviewTitle, el)),
            rating: num(rn ? rn.getAttribute('aria-label') || text(rn) : ''),
            date: parseDate(text(first(S.reviewDate, el))), author: text(first(S.reviewAuthor, el)), verified,
          };
        }).filter((r) => r.text || r.rating);
      },

      getCartItems() {
        return all(S.cartItem).map((el) => ({
          title: text(first(S.cartTitle, el)), price: SC.utils.parsePrice(text(first(S.cartPrice, el)), host()),
        })).filter((i) => i.title || i.price);
      },
      getCartTotal() { return SC.utils.parsePrice(text(first(S.cartTotal)) || text(first(S.orderTotal)), host()); },
      getOrderTotal() { return SC.utils.parsePrice(text(first(S.orderTotal)), host()); },
      getOrderId() { const m = (location.href).match(cfg.orderIdPattern || /(?:orderId|order_id|orderID)=([\w-]+)/i); return m ? m[1] : null; },
      getCouponField() { const input = first(S.couponInput); return input ? { input, button: first(S.couponApply) } : null; },
      getWishlistAnchor() { return first(S.wishlistAnchor) || first(S.addToCart) || first(S.title); },
      wishlistPlacement: cfg.wishlistPlacement || 'afterend',
      getAddToCartSelector() { return [].concat(S.addToCart || []).join(','); },

      /** Parse a search-results document (fetched HTML) into [{title, price, currency, url}]. */
      parseSearchResults(doc, base) {
        const h = new URL(base).hostname;
        return all(S.searchItem, doc).slice(0, 8).map((el) => {
          const p = SC.utils.parsePrice(text(first(S.searchPrice, el)), h);
          const l = first(S.searchLink, el);
          let url = null; try { url = l ? new URL(l.getAttribute('href'), base).href : null; } catch (_) { /* ignore */ }
          return { title: text(first(S.searchTitle, el)), price: p && p.value, currency: p && p.currency, url };
        }).filter((r) => r.title && r.price);
      },
    };
    Object.assign(a, cfg.overrides || {});
    SC.adapters[cfg.id] = a;
    return a;
  };
})();
