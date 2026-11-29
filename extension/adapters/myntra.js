/**
 * Myntra adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a Myntra product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'myntra', name: 'Myntra', template: true, couponMode: 'field',
    idPattern: /\/(\d+)\/buy/,
    selectors: {
      title: ['h1.pdp-title', 'h1.pdp-name'], brand: ['h1.pdp-title'],
      price: ['span.pdp-price strong', '.pdp-price'], originalPrice: ['span.pdp-mrp s', '.pdp-mrp'],
      image: ['.image-grid-image', '.image-grid-container img'], rating: ['.index-overallRating div'], reviewCount: ['.index-ratingsCount'],
      reviewItem: ['.user-review-main'], reviewText: ['.user-review-reviewTextWrapper'], reviewRating: ['.user-review-starRating'], reviewDate: ['.user-review-left span:last-child'], reviewAuthor: ['.user-review-left span:first-child'],
      addToCart: ['.pdp-add-to-bag', 'div.pdp-add-to-bag'], wishlistAnchor: ['.pdp-action-container', '.pdp-add-to-bag'],
      cartItem: ['.itemContainer-base-itemMargin', '[class*="itemContainer-base-item"]'], cartTitle: ['.itemContainer-base-brand', '.itemComponents-base-product'], cartPrice: ['.itemComponents-base-price'],
      cartTotal: ['.priceDetail-base-total span:last-child', '.priceDetail-base-total'],
      checkoutMarker: ['.checkout-base-container'], orderMarker: ['.confirmation-base-container'], orderTotal: ['.orderSummary-base-total', '.priceDetail-base-total'],
      couponInput: ['input.couponCode-base-input', 'input[placeholder*="coupon" i]'], couponApply: ['.couponCode-base-apply', 'button[class*="coupon"]'],
      searchItem: ['li.product-base'], searchTitle: ['.product-product', 'h4.product-product'], searchPrice: ['.product-discountedPrice', '.product-price'], searchLink: ['a[data-refreshpage]', 'a'],
    },
  });
})();
