/**
 * eBay adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a eBay product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'ebay', name: 'eBay', template: true, couponMode: 'field',
    idPattern: /\/itm\/(?:[^/]+\/)?(\d{9,})/,
    verifiedRegex: null,
    selectors: {
      title: ['h1.x-item-title__mainTitle span', 'h1'],
      price: ['.x-price-primary span.ux-textspans', '#prcIsum'],
      originalPrice: ['.x-additional-info .ux-textspans--STRIKETHROUGH', '.x-price-original .ux-textspans'],
      image: ['.ux-image-carousel-item img', '#icImg'],
      rating: ['.x-star-rating .clipped'], reviewCount: ['.reviews-header .ux-textspans'],
      reviewItem: ['.fdbk-container', '.ebay-review-section'], reviewText: ['.fdbk-container__details__comment', '.review-item-content'],
      reviewRating: ['.star-rating'], reviewDate: ['.fdbk-container__details__info__divide + span'], reviewAuthor: ['.fdbk-container__details__info__username'],
      addToCart: ['a[data-testid="ux-call-to-action"]', '#atcBtn_btn_1'],
      wishlistAnchor: ['.x-atc-action', '#atcBtn_btn_1'],
      cartItem: ['[data-test-id="cart-bucket"] .cart-bucket-lineitem', '.cart-bucket-lineitem'],
      cartTitle: ['.item-title', 'a[data-test-id="cart-item-link"]'], cartPrice: ['.item-price', '.val-col .text-display'],
      cartTotal: ['[data-test-id="SUBTOTAL"] .text-display', '.cart-summary-line-item .text-display'],
      checkoutMarker: ['[data-test-id="checkout-container"]'], orderMarker: ['[data-test-id="order-confirmation"]'],
      orderTotal: ['[data-test-id="TOTAL"] .text-display', '.order-total'],
      couponInput: ['input[id*="coupon" i]', 'input[name*="coupon" i]'], couponApply: ['button[data-test-id="apply-coupon"]', 'button[aria-label*="Apply" i]'],
      searchItem: ['li.s-item', 'li.s-card'], searchTitle: ['.s-item__title', '.s-card__title'], searchPrice: ['.s-item__price', '.s-card__price'], searchLink: ['a.s-item__link', 'a.su-link'],
    },
  });
})();
