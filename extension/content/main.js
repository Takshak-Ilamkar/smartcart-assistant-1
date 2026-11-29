/** Content-script orchestrator: detect site -> resolve adapter -> run the features for the current page type. */
(function () {
  if (window.__SC_LOADED) return;
  window.__SC_LOADED = true;
  const SC = globalThis.SC;
  const { esc, formatMoney } = SC.utils;
  const S = { ctx: null, loading: false, product: null, history: null, verdict: null, review: null, compare: null, couponInfo: null, token: 0 };
  SC.active = null;

  const signature = () => {
    const a = SC.active && SC.active.adapter;
    let extra = '';
    if (a) { try { const p = a.getProduct(); extra = (p ? p.price : '') + '|' + a.helpers.all(a.selectors.reviewItem).length + '|' + a.helpers.all(a.selectors.cartItem).length; } catch (_) { /* ignore */ } }
    return location.href + '|' + extra;
  };
  let lastSig = '';

  async function refresh() {
    const token = ++S.token;
    S.loading = true;
    SC.ui.clear(); SC.wishlist.removeButton();
    Object.assign(S, { product: null, history: null, verdict: null, review: null, compare: null, couponInfo: null });
    const ctx = (S.ctx = await SC.adapterManager.resolve());
    SC.active = ctx.adapter ? { adapter: ctx.adapter, product: null } : null;
    try {
      if (ctx.adapter) {
        if (ctx.pageType === 'product') await runProduct(ctx, token);
        else if (ctx.pageType === 'cart' || ctx.pageType === 'checkout') await runCart(ctx, token);
        else if (ctx.pageType === 'order') await SC.budget.captureOrder(ctx.adapter, ctx.siteId).then((r) => r.ok && !r.duplicate && SC.ui.toast('Order recorded in your SmartCart budget.', 'good'));
        if (ctx.layoutWarning) SC.ui.toast('This layout doesn’t seem to match the selected site. Some features may not work.', 'avg');
      }
    } catch (e) { console.warn('[SmartCart]', e); }
    if (token === S.token) { S.loading = false; lastSig = signature(); }
  }

  async function runProduct(ctx, token) {
    const a = ctx.adapter;
    const p = await SC.utils.waitFor(() => a.getProduct(), 6000, 500);
    if (!p || token !== S.token) return;
    S.product = p; SC.active.product = p;
    S.history = await SC.priceTracker.record(p);
    S.verdict = SC.priceTracker.verdict(S.history, p.price, p.originalPrice);
    await SC.priceTracker.checkTarget(S.history, p.price);
    const st = SC.priceTracker.stats(S.history);
    SC.ui.setChip('deal', { label: S.verdict.label, cls: S.verdict.cls, detail:
      `<h4>${esc(S.verdict.label)}</h4><p>${esc(S.verdict.reason)}</p><p class="mut">Now ${formatMoney(p.price, p.currency)}` + (st && st.count > 1 ? ` · low ${formatMoney(st.min, p.currency)} · high ${formatMoney(st.max, p.currency)} · avg ${formatMoney(st.avg, p.currency)}` : '') + '</p>' });
    SC.wishlist.injectButton(a, p);
    SC.budget.attachCartGuard();
    await runReviews(a, token);
  }

  async function runReviews(a, token) {
    const reviews = a.getReviews();
    if (!reviews.length) return;
    const r = (S.review = await SC.reviewAnalyzer.analyze(reviews, { site: a.id }));
    if (token !== S.token || !r.ok) return;
    const fmt = (x) => (x == null ? '—' : x.toFixed(1) + '★');
    SC.ui.setChip('reviews', { label: `Trust ${r.score}/100`, cls: r.cls, detail:
      `<h4>${esc(r.label)} (${r.score}/100)</h4><p class="mut">Based on ${r.n} visible reviews · ${r.confidence} confidence</p><p>Rating ${fmt(r.avgRating)} → adjusted ${fmt(r.adjustedRating)}</p>` +
      (r.flags.length ? `<ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : '<p>No red flags found.</p>') });
  }

  async function runCart(ctx, token) {
    const a = ctx.adapter;
    const data = await SC.coupons.load(ctx.siteId);
    if (token !== S.token || !data) return;
    const field = a.getCouponField();
    const mode = a.couponMode === 'offers-only' || data.mode === 'offers-only' ? 'offers-only' : 'field';
    S.couponInfo = { mode, coupons: data.coupons || [], offers: data.offers || [], note: data.note || '', hasField: !!field, stats: await SC.coupons.stats() };
    renderCouponChip();
  }

  function couponHtml() {
    const c = S.couponInfo;
    if (c.mode === 'offers-only') return `<h4>Offers</h4><p>${esc(c.note || 'This site has no coupon field; offers apply at payment.')}</p><ul>${c.offers.map((o) => `<li>${esc(o.description)} <span class="mut">(verified ${esc(o.lastVerified || '—')})</span></li>`).join('')}</ul>`;
    const rows = c.coupons.map((x) => { const st = c.stats[S.ctx.siteId + ':' + x.code]; return `<li><b>${esc(x.code)}</b> ${esc(x.description)}<br><span class="mut">${Math.round((x.successRate || 0) * 100)}% success · verified ${esc(x.lastVerified || '—')}${st ? ` · you: ${st.wins}/${st.tries}` : ''}</span></li>`; }).join('');
    return `<h4>Coupons for ${esc(S.ctx.siteName)}</h4><ul>${rows}</ul>` + (c.hasField ? '<button class="btn" data-action="tryCoupons">Try all coupons</button>' : '<p class="mut">Open the checkout step with the promo-code box to try codes.</p>');
  }
  function renderCouponChip(extraHtml) {
    const c = S.couponInfo;
    SC.ui.setChip('coupons', { label: c.mode === 'offers-only' ? 'Offers' : `Coupons (${c.coupons.length})`, cls: 'info', detail: (extraHtml || '') + couponHtml() });
  }

  async function runCoupons() {
    if (!S.couponInfo || S.couponInfo.mode !== 'field') return { error: 'offers-only' };
    SC.ui.toast('Trying coupons… keep this tab open.', 'info', 30000);
    const res = await SC.coupons.tryAll(S.ctx.adapter, S.ctx.siteId, S.couponInfo.coupons);
    S.couponInfo.stats = await SC.coupons.stats();
    const msg = res.error ? 'Couldn’t find the coupon box or cart total on this page.' : res.best ? `Best code: ${res.best.code} — you save ${formatMoney(res.best.saved, res.currency)}.` : 'No working codes found right now.';
    SC.ui.toast(msg, res.best ? 'good' : 'avg');
    renderCouponChip(`<p><b>${esc(msg)}</b></p>`);
    return res;
  }
  SC.ui.actions.tryCoupons = () => runCoupons();

  async function runCompare() {
    if (!S.product) return { error: 'no-product' };
    SC.ui.toast('Comparing prices across stores…', 'info', 15000);
    S.compare = await SC.priceCompare.run(S.product, S.ctx.siteId);
    const c = S.compare;
    SC.ui.toast(c.savings > 0 ? `Cheaper on ${c.lowest.name}: save ${formatMoney(c.savings, S.product.currency)}.` : 'No cheaper price found on the other stores we could read.', c.savings > 0 ? 'good' : 'info');
    return c;
  }

  function publicState() {
    const c = S.ctx || {};
    return {
      loading: S.loading, hostname: location.hostname, source: c.source || 'none', siteId: c.siteId || null, siteName: c.siteName || null, pageType: c.pageType || null,
      confidence: c.confidence || 0, shopping: !!c.shopping, layoutWarning: !!c.layoutWarning, template: !!(c.adapter && c.adapter.template),
      product: S.product, verdict: S.verdict, review: S.review, couponInfo: S.couponInfo, compare: S.compare,
    };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, send) => {
    (async () => {
      switch (msg && msg.type) {
        case 'SC_PING': return send({ ok: true });
        case 'SC_GET_STATE': return send(publicState());
        case 'SC_REFRESH': await refresh(); return send(publicState());
        case 'SC_RUN_COMPARE': return send(await runCompare());
        case 'SC_TRY_COUPONS': return send(await runCoupons());
        default: return send(null);
      }
    })().catch((e) => send({ error: String(e) }));
    return true; // async response
  });

  // SPA support: URL polling + debounced MutationObserver; refresh only when the page signature actually changed.
  const check = SC.utils.debounce(() => { if (signature() !== lastSig && !S.loading) refresh(); }, 700);
  setInterval(() => { if (location.href.split('#')[0] !== lastSig.split('|')[0].split('#')[0]) check(); }, 1000);
  new MutationObserver(check).observe(document.documentElement, { childList: true, subtree: true });

  refresh();
})();
