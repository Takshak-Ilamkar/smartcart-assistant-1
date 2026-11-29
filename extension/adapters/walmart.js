/**
 * Walmart adapter — TEMPLATE. Selectors are best-effort starting points, not verified against the live site.
 * Open DevTools on a Walmart product / cart / order page, fix each selector, then delete `template: true`.
 * See docs/ADDING_A_SITE.md.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'walmart', name: 'Walmart', template: true, couponMode: 'field',
    idPattern: /\/ip\/(?:[^/]+\/)?(\d+)/,
    selectors: {
      title: ['h1[itemprop="name"]', 'h1'],
      price: ['span[itemprop="price"]', '[data-testid="price-wrap"] span'],
      originalPrice: ['[data-testid="was-price"]', 's.strike'],
      image: ['[data-testid="hero-image-container"] img', 'img[data-testid="hero-image"]'],
      rating: ['[data-testid="reviews-and-ratings"] .w_iUH7'], reviewCount: ['a[itemprop="ratingCount"]', '[data-testid="item-review-section-link"]'],
      reviewItem: ['[data-testid="enhanced-review-content"]', 'div.review-item'], reviewText: ['.review-text', 'span.tl-m'],
      reviewRating: ['.w_iUH7', '[class*="star"]'], reviewDate: ['.review-date'], reviewAuthor: ['.review-author'],
      addToCart: ['button[data-automation-id="atc"]', 'button[data-testid="add-to-cart-section"]'],
      wishlistAnchor: ['[data-testid="add-to-cart-section"]'],
      cartItem: ['[data-testid="cart-item"]'], cartTitle: ['[data-testid="product-name"]'], cartPrice: ['[data-testid="line-price"]'],
      cartTotal: ['[data-testid="cart-subtotal"]', '[data-testid="order-total"]'],
      checkoutMarker: ['[data-testid="checkout-container"]'], orderMarker: ['[data-testid="order-confirmation"]'], orderTotal: ['[data-testid="order-total"]'],
      couponInput: ['input[name*="promo" i]'], couponApply: ['button[data-testid="apply-promo"]'],
      searchItem: ['[data-item-id]'], searchTitle: ['[data-automation-id="product-title"]', 'span.lh-title'], searchPrice: ['[data-automation-id="product-price"]'], searchLink: ['a[link-identifier]', 'a'],
    },
  });
})();
