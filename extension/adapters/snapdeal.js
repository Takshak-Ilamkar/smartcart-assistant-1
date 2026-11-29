/**
 * Snapdeal adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a Snapdeal product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'snapdeal', name: 'Snapdeal', template: true, couponMode: 'field',
    idPattern: /\/(\d{9,})/,
    selectors: {
      title: ['h1.pdp-e-i-head', 'h1[itemprop="name"]'], price: ['span.payBlkBig', 'span[itemprop="price"]'], originalPrice: ['span.pdpCutPrice', '.pdpCutPrice'],
      image: ['img.cloudzoom', '#bx-slider-left-image-panel img'], rating: ['span.avrg-rating'], reviewCount: ['span.numbr-review'],
      reviewItem: ['div.user-review'], reviewText: ['p'], reviewRating: ['div.rating span'], reviewDate: ['div.date'], reviewAuthor: ['div._reviewUserName'],
      addToCart: ['#add-cart-button-id', '#buy-button-id'], wishlistAnchor: ['#add-cart-button-id'],
      cartItem: ['div.cart-item', 'div.product-info'], cartTitle: ['a.product-name'], cartPrice: ['span.price'], cartTotal: ['span.total-price', '#cartTotalPayable'],
      checkoutMarker: ['#checkout-container'], orderMarker: ['.order-confirm'], orderTotal: ['.order-total'],
      couponInput: ['input#promoCode', 'input[name="promoCode"]'], couponApply: ['#applyPromo', 'button.apply-promo'],
      searchItem: ['div.product-tuple-listing'], searchTitle: ['p.product-title'], searchPrice: ['span.product-price'], searchLink: ['a.dp-widget-link'],
    },
  });
})();
