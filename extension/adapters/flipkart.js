/**
 * Flipkart adapter. Flipkart ships obfuscated, frequently rotated class names, so each field lists several
 * known generations of selectors and falls back to JSON-LD / generic tags. Expect to refresh these periodically.
 * Flipkart has no free-text coupon field in most flows (bank/wallet offers apply automatically) -> couponMode 'offers-only'.
 */
(function () {
  globalThis.SC.createAdapter({
    id: 'flipkart', name: 'Flipkart', couponMode: 'offers-only',
    idPattern: /(?:[?&]pid=|\/p\/)([A-Za-z0-9]+)/,
    verifiedRegex: /certified buyer/i,
    selectors: {
      title: ['span.VU-ZEz', 'span.B_NuCI', 'h1 span', 'h1'],
      price: ['div.Nx9bqj.CxhGGd', 'div._30jeq3._16Jk6d', 'div.Nx9bqj', 'div._30jeq3'],
      originalPrice: ['div.yRaY8j', 'div._3I9_wc._2p6lqe', 'div._3I9_wc'],
      image: ['img.DByuf4', 'img._396cs4', 'img._2r_T1I', 'img.q6DClP'],
      rating: ['div.XQDdHH', 'div._3LWZlK'],
      reviewCount: ['span.Wphh3N', 'span._2_R_DZ'],
      reviewItem: ['div.EKFha-', 'div.col.EPCmJX', 'div._27M-vq', 'div[class*="review"] > div.col'],
      reviewText: ['div.ZmyHeo', 'div.t-ZTKy', 'div.row > div.row > div'],
      reviewTitle: ['p.z9E0IG', 'p._2-N8zT'],
      reviewRating: ['div.XQDdHH', 'div._3LWZlK'],
      reviewDate: ['p._2NsDsF', 'p._2sc7ZR'],
      reviewAuthor: ['p._2NsDsF.AwS1CA', 'p._2sc7ZR._2V5EHH'],
      addToCart: ['button._2KpZ6l._2U9uOA.ihZ75k', 'button[class*="_2KpZ6l"]', 'form button'],
      wishlistAnchor: ['button._2KpZ6l._2U9uOA.ihZ75k', 'div._3wmpwq', 'div.Nx9bqj'],
      cartItem: ['div._2Kn22P', 'div.gE5E5o', 'div[class*="cart-item"]'],
      cartTitle: ['a._2Kn22P', 'a.gBNbID', 'a[href*="/p/"]'],
      cartPrice: ['span._2-ut7f', 'span.z4Ha6o', 'span[class*="price"]'],
      cartTotal: ['div._3LxTgx span', 'div._1dqRvU span', 'div[class*="total-amount"]'],
      checkoutMarker: ['div[class*="checkout"]'],
      orderMarker: ['div[class*="order-confirm"]', 'div._2fPQeZ'],
      orderTotal: ['div._3tR2Gq span', 'div[class*="order-total"] span'],
      searchItem: ['div[data-id]'],
      searchTitle: ['div.KzDlHZ', 'a.wjcEIp', 'a.IRpwTa', 'div._4rR01T', 'a[title]'],
      searchPrice: ['div.Nx9bqj', 'div._30jeq3'],
      searchLink: ['a[href*="/p/"]'],
    },
  });
})();
