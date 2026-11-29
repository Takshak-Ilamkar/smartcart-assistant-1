/**
 * Site registry — the single place to add or edit supported stores.
 * To add a site: add an entry here, add a host pattern to manifest.json, and create adapters/<adapter>.js.
 *  - domains : regexes tested against location.hostname
 *  - pages   : regexes tested against pathname+search, per page type
 *  - search  : price-comparison search URL per region ({q} = encoded query). Omit a region to skip it.
 */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});

  SC.siteRegistry = [
    {
      id: 'amazon', name: 'Amazon', adapter: 'amazon',
      domains: [/(^|\.)amazon\.in$/],
      pages: {
        product: [/\/(dp|gp\/product)\/[A-Z0-9]{10}/i],
        cart: [/\/(gp\/)?cart(\/|$|\?)/i],
        checkout: [/\/gp\/buy\/(?!thankyou)/i, /\/checkout\//i],
        order: [/\/gp\/buy\/thankyou/i, /\/thankyou/i, /order-confirmation/i],
      },
      search: { in: 'https://www.amazon.in/s?k={q}' },
      priceHistory: {
        provider: 'Keepa',
        url: (p) => `https://keepa.com/#!product/10-${encodeURIComponent(p.id)}`,
      },
    },
    {
      id: 'flipkart', name: 'Flipkart', adapter: 'flipkart',
      domains: [/(^|\.)flipkart\.com$/],
      pages: {
        product: [/\/p\/itm/i, /[?&]pid=/i],
        cart: [/\/viewcart/i],
        checkout: [/\/checkout/i],
        order: [/order_confirmation|orderresponse|\/order\/success/i],
      },
      search: { in: 'https://www.flipkart.com/search?q={q}' },
      priceHistory: {
        provider: 'Price History',
        url: () => 'https://pricehistory.app/flipkart-price-tracker',
        needsLookup: true,
      },
    },
    {
      id: 'myntra', name: 'Myntra', adapter: 'myntra',
      domains: [/(^|\.)myntra\.com$/],
      pages: {
        product: [/\/\d+\/buy/i], cart: [/\/checkout\/cart/i], checkout: [/\/checkout\/(address|payment)/i], order: [/\/checkout\/confirm|order-?confirm/i],
      },
      search: { in: 'https://www.myntra.com/{q}' },
      priceHistory: {
        provider: 'PriceHistoryApp',
        url: () => 'https://pricehistoryapp.com/myntra-price-history',
        needsLookup: true,
      },
    },
    {
      id: 'meesho', name: 'Meesho', adapter: 'meesho',
      domains: [/(^|\.)meesho\.com$/],
      pages: { product: [/\/p\/\w+/i], cart: [/^\/cart/i], checkout: [/\/checkout/i], order: [/order-?success|order-?confirm/i] },
      search: { in: 'https://www.meesho.com/search?q={q}' },
      priceHistory: {
        provider: 'Buyhatke',
        url: () => 'https://buyhatke.com/',
        needsLookup: true,
      },
    },
    {
      id: 'snapdeal', name: 'Snapdeal', adapter: 'snapdeal',
      domains: [/(^|\.)snapdeal\.com$/],
      pages: { product: [/\/product\//i], cart: [/\/viewcart|\/cart/i], checkout: [/\/checkout/i], order: [/order-?confirm|paymentsuccess/i] },
      search: { in: 'https://www.snapdeal.com/search?keyword={q}' },
      priceHistory: {
        provider: 'PriceBefore',
        url: (p) => `https://www.pricebefore.com/search/?category=all&q=${encodeURIComponent(p.title)}`,
        needsLookup: true,
      },
    },
  ];

  SC.registry = {
    byId: (id) => SC.siteRegistry.find((s) => s.id === id) || null,
    matchHost: (host) => SC.siteRegistry.find((s) => s.domains.some((r) => r.test(host || ''))) || null,
    isSupportedHost: (host) => !!SC.registry.matchHost(host),
    regionOf: (host) => (/\.in$|flipkart|myntra|meesho|snapdeal/i.test(host || '') ? 'in' : 'global'),
  };
})();
