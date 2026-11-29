/**
 * AliExpress adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a AliExpress product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'aliexpress', name: 'AliExpress', template: true, couponMode: 'field',
    idPattern: /\/item\/(\d+)\.html/,
    selectors: {
      title: ['h1[data-pl="product-title"]', 'h1'], price: ['span[class*="price-default--current"]', '[class*="es--wrap"]'], originalPrice: ['span[class*="price-default--original"]'],
      image: ['img[class*="magnifier--image"]', 'img[class*="slider--img"]'], rating: ['[class*="reviewer--rating"]', 'a[class*="reviewer--reviews"]'], reviewCount: ['a[class*="reviewer--reviews"]'],
      reviewItem: ['div[class*="list--itemBox"]'], reviewText: ['div[class*="list--itemReview"]'], reviewRating: ['div[class*="comet-rating"]'], reviewDate: ['div[class*="list--itemInfo"]'], reviewAuthor: ['div[class*="list--itemUser"]'],
      addToCart: ['button[class*="add-to-cart"]', 'button[data-pl="add-to-cart"]'], wishlistAnchor: ['div[class*="action--wrap"]', 'button[class*="add-to-cart"]'],
      cartItem: ['div[class*="cart-product"]'], cartTitle: ['a[class*="cart-product-name"]'], cartPrice: ['div[class*="price"]'], cartTotal: ['div[class*="total-price"]'],
      checkoutMarker: ['div[class*="place-order"]'], orderMarker: ['div[class*="order-success"]'], orderTotal: ['div[class*="order-total"]'],
      couponInput: ['input[placeholder*="code" i]'], couponApply: ['button[class*="apply"]'],
      searchItem: ['div[class*="search-item-card"]', 'a[class*="search-card-item"]'], searchTitle: ['h3', 'div[class*="title"]'], searchPrice: ['div[class*="price"]'], searchLink: ['a'],
    },
  });
})();
