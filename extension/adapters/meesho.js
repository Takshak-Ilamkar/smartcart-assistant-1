/**
 * Meesho adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a Meesho product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'meesho', name: 'Meesho', template: true, couponMode: 'offers-only',
    idPattern: /\/p\/(\w+)/,
    selectors: {
      title: ['span[class*="ProductDescription"]', 'h1'], price: ['h4[class*="Price"]', 'h5[class*="Price"]'], originalPrice: ['p[class*="StrikeThrough"]'],
      image: ['div[class*="ProductImage"] img', 'img[alt]'], rating: ['span[class*="Rating"]'], reviewCount: ['span[class*="RatingCount"]'],
      reviewItem: ['div[class*="ReviewCard"]'], reviewText: ['p[class*="ReviewText"]'], reviewRating: ['span[class*="Rating"]'], reviewDate: ['span[class*="Date"]'], reviewAuthor: ['span[class*="Name"]'],
      addToCart: ['button[class*="AddToCart"]', 'button'], wishlistAnchor: ['button[class*="AddToCart"]'],
      cartItem: ['div[class*="CartItem"]'], cartTitle: ['p[class*="Title"]'], cartPrice: ['h5[class*="Price"]'], cartTotal: ['h4[class*="Total"]'],
      checkoutMarker: ['div[class*="Checkout"]'], orderMarker: ['div[class*="OrderSuccess"]'], orderTotal: ['h4[class*="Total"]'],
      searchItem: ['div[class*="ProductList"] a'], searchTitle: ['p'], searchPrice: ['h5'], searchLink: ['a'],
    },
  });
})();
