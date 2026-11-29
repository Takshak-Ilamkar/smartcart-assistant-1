/* SmartCart popup (vanilla JS). Talks to the content script for page state; reads/writes chrome.storage.local directly for lists. */
(() => {
  const SC = globalThis.SC;
  const { esc, formatMoney: money } = SC.utils;
  const $ = (id) => document.getElementById(id);
  let tab = null, state = null;

  /* ---------- tab / content-script plumbing ---------- */
  async function activeTab() { return (await chrome.tabs.query({ active: true, currentWindow: true }))[0]; }
  async function send(msg) { try { return await chrome.tabs.sendMessage(tab.id, msg); } catch (_) { return null; } }
  async function ensureContent() {
    if (await send({ type: 'SC_PING' })) return true;
    try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: chrome.runtime.getManifest().content_scripts[0].js }); await SC.utils.sleep(300); return true; }
    catch (_) { return false; }
  }
  async function loadState() {
    for (let i = 0; i < 8; i++) { state = await send({ type: 'SC_GET_STATE' }); if (state && !state.loading) break; await SC.utils.sleep(800); }
  }

  /* ---------- header: detection badge, selector fallback ---------- */
  const PAGE = { product: 'Product page', cart: 'Cart', checkout: 'Checkout', order: 'Order confirmation', other: 'Browsing' };
  function renderHeader(injected) {
    const badge = $('badge'), notice = $('notice'), sel = $('selector'), tools = $('siteTools');
    [badge, notice, sel, tools].forEach((e) => (e.hidden = true));
    $('resetSite').hidden = true;
    if (!injected || !state) { notice.hidden = false; notice.textContent = 'SmartCart can’t run on this page.'; return 'none'; }
    if (state.siteId) {
      badge.hidden = false; badge.textContent = `Detected: ${state.siteName} · ${PAGE[state.pageType] || 'Browsing'}`;
      tools.hidden = false; $('resetSite').hidden = state.source !== 'manual';
      $('changeSite').hidden = state.source === 'auto' ? true : false;
      if (state.source === 'manual') badge.textContent = `Selected: ${state.siteName} · ${PAGE[state.pageType] || 'Browsing'}`;
      if (state.layoutWarning) { notice.hidden = false; notice.className = 'notice warn'; notice.textContent = 'This layout doesn’t seem to match the selected site. Some features may not work.'; }
      else if (state.template) { notice.hidden = false; notice.className = 'notice warn'; notice.textContent = `${state.siteName} support is a template and may be incomplete.`; }
      return 'ok';
    }
    if (!state.shopping) { notice.hidden = false; notice.className = 'notice'; notice.textContent = 'No shopping activity detected on this page.'; return 'none'; }
    sel.hidden = false;
    $('siteButtons').innerHTML = SC.siteRegistry.map((s) => `<button class="btn sec" data-site="${s.id}">${esc(s.name)}</button>`).join('');
    return 'select';
  }
  async function chooseSite(id) {
    const o = (await SC.storage.get('siteOverrides', {})); o[state.hostname] = id; await SC.storage.set('siteOverrides', o);
    await send({ type: 'SC_REFRESH' }); await loadState(); await render(true);
  }
  async function resetSite() {
    const o = await SC.storage.get('siteOverrides', {}); delete o[state.hostname]; await SC.storage.set('siteOverrides', o);
    await send({ type: 'SC_REFRESH' }); await loadState(); await render(true);
  }

  /* ---------- Deal tab ---------- */
  function chart(points, target, cur) {
    if (!points.length) return '<p class="mut">Price history will appear after a visit to this product.</p>';
    const W = 340, H = 110, P = 8, xs = points.map((p) => p.t), ys = points.map((p) => p.p).concat(target ? [target] : []);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) * 0.98, y1 = Math.max(...ys) * 1.02;
    const X = (t) => x1 === x0 ? W / 2 : P + ((t - x0) / (x1 - x0)) * (W - 2 * P), Y = (v) => H - P - ((v - y0) / (y1 - y0 || 1)) * (H - 2 * P);
    const line = points.map((p) => `${X(p.t).toFixed(1)},${Y(p.p).toFixed(1)}`).join(' ');
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Price history chart">
      <title>Price history for this product</title>
      ${target ? `<line x1="${P}" x2="${W - P}" y1="${Y(target)}" y2="${Y(target)}" stroke="currentColor" stroke-dasharray="4 3" opacity=".5"/><text x="${W - P}" y="${Y(target) - 3}" font-size="9" text-anchor="end" fill="currentColor">target</text>` : ''}
      <polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2"/>
      ${points.map((p) => `<circle cx="${X(p.t)}" cy="${Y(p.p)}" r="3" fill="var(--accent)"><title>${new Date(p.t).toLocaleDateString()} · ${esc(money(p.p, cur))}</title></circle>`).join('')}</svg>`;
  }

  async function renderDeal() {
    const el = $('tab-deal'), p = state && state.product;
    if (!state || !state.siteId) { el.innerHTML = '<p class="empty">Open a product page on a supported store.</p>'; return; }
    if (state.pageType !== 'product' || !p) { el.innerHTML = `<p class="empty">${state.pageType === 'product' ? 'Reading the product…' : 'Open a product page to see price history, reviews and comparisons.'}</p>`; return; }
    const key = SC.priceTracker.key(p), hist = (await SC.storage.get('history', {}))[key], st = SC.priceTracker.stats(hist), v = state.verdict, r = state.review;
    const site = SC.registry.byId(p.site), tracker = site && site.priceHistory;
    el.innerHTML = `
      <div class="card"><div class="prod">${p.image ? `<img src="${esc(p.image)}" alt="">` : ''}<div><div class="t">${esc(p.title)}</div>
        <div><span class="price">${money(p.price, p.currency)}</span>${p.originalPrice ? `<span class="strike">${money(p.originalPrice, p.currency)}</span>` : ''}</div></div></div>
        ${v ? `<p><span class="verdict ${v.cls}">${esc(v.label)}</span> <span class="mut">${esc(v.reason)}</span></p>` : ''}
        ${st ? `<div class="stats"><div><span class="mut">Lowest</span><b>${money(st.min, p.currency)}</b></div><div><span class="mut">Highest</span><b>${money(st.max, p.currency)}</b></div><div><span class="mut">Average</span><b>${money(st.avg, p.currency)}</b></div><div><span class="mut">Now</span><b>${money(st.current, p.currency)}</b></div></div>${chart(hist.points, hist.target, p.currency)}` : ''}
        ${tracker ? `<p><a class="link" href="${esc(tracker.url(p))}" target="_blank" rel="noopener noreferrer">${tracker.needsLookup ? `Search on ${esc(tracker.provider)}` : `View history on ${esc(tracker.provider)}`}</a></p>${tracker.needsLookup ? '<p class="mut">The tracker may ask you to paste this product link or search for its name.</p>' : ''}` : ''}
      </div>
      <h3>Target price alert</h3>
      <div class="row"><input id="target" type="number" min="0" step="any" placeholder="Notify me at or below…" value="${hist && hist.target ? hist.target : ''}"><button class="btn" id="setTarget">Set</button></div>
      <div class="row" style="margin-top:10px"><button class="btn sec" id="saveWl">Save to wishlist</button><button class="btn sec" id="compare">Compare prices</button></div>
      <div id="compareOut"></div>
      <h3>Review check</h3>
      ${r && r.ok ? `<div class="card"><b class="${r.cls}">${esc(r.label)} · ${r.score}/100</b><div class="mut">${r.n} reviews analyzed (${r.confidence} confidence). Rating ${r.avgRating ? r.avgRating.toFixed(1) : '—'}★ → adjusted ${r.adjustedRating ? r.adjustedRating.toFixed(1) : '—'}★</div>${r.flags.length ? `<ul>${r.flags.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}</div>` : `<p class="mut">${esc((r && r.message) || 'No reviews found on this page yet. Scroll to the reviews section.')}</p>`}`;
    $('setTarget').onclick = async () => { await SC.priceTracker.setTarget(key, parseFloat($('target').value) || null); $('setTarget').textContent = 'Saved'; };
    $('saveWl').onclick = async () => { await SC.wishlist.add(p); $('saveWl').textContent = 'Saved ✓'; };
    $('compare').onclick = runCompare;
    if (state.compare) showCompare(state.compare, p);
  }
  async function runCompare() {
    $('compare').disabled = true; $('compareOut').innerHTML = '<p class="mut">Checking other stores…</p>';
    const res = await send({ type: 'SC_RUN_COMPARE' }); $('compare').disabled = false;
    if (!res || res.error) { $('compareOut').innerHTML = '<p class="bad">Couldn’t compare prices on this page.</p>'; return; }
    showCompare(res, state.product);
  }
  function showCompare(c, p) {
    const rows = c.rows.map((r) => {
      const best = c.lowest && r.siteId === c.lowest.siteId && r.price;
      const price = r.price ? (r.currency === p.currency ? money(r.price, r.currency) : `${money(r.price, r.currency)} <span class="mut">(other currency)</span>`) : `<span class="mut">${r.status === 'blocked' ? 'Blocked' : 'Not found'}</span>`;
      return `<tr class="${best ? 'best' : ''}"><td>${esc(r.name)}</td><td>${price}</td><td class="mut">${esc(r.shipping)}</td><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${r.status === 'ok' || r.status === 'current' ? 'Open' : 'Search'}</a></td></tr>`;
    }).join('');
    $('compareOut').innerHTML = `<h3>Price comparison</h3><table><tr><th>Store</th><th>Price</th><th>Shipping</th><th></th></tr>${rows}</table>` +
      (c.savings > 0 ? `<p class="good"><b>Save ${money(c.savings, p.currency)}</b> on ${esc(c.lowest.name)}.</p>` : '<p class="mut">No cheaper match found on the stores we could read.</p>');
  }

  /* ---------- Wishlist tab ---------- */
  const wl = { q: '', sort: 'new', folder: 'all', edit: null };
  async function renderWishlist() {
    const el = $('tab-wishlist'); let items = await SC.wishlist.list();
    const hist = await SC.storage.get('history', {});
    const cur = (i) => { const h = hist[i.key]; return h && h.points.length ? h.points[h.points.length - 1].p : i.price; };
    const folders = [...new Set(items.map((i) => i.folder || 'Default'))];
    const q = wl.q.toLowerCase();
    items = items.filter((i) => (wl.folder === 'all' || i.folder === wl.folder) && (!q || [i.title, i.notes, (i.tags || []).join(' '), i.site].join(' ').toLowerCase().includes(q)));
    const sorters = { new: (a, b) => b.addedAt - a.addedAt, low: (a, b) => cur(a) - cur(b), high: (a, b) => cur(b) - cur(a), drop: (a, b) => (cur(a) - a.priceAtAdd) - (cur(b) - b.priceAtAdd) };
    items.sort(sorters[wl.sort]);
    el.innerHTML = `<div class="row"><input id="wq" type="search" placeholder="Search saved items" value="${esc(wl.q)}">
      <select id="ws"><option value="new">Newest</option><option value="low">Price ↑</option><option value="high">Price ↓</option><option value="drop">Biggest drop</option></select>
      <select id="wf"><option value="all">All folders</option>${folders.map((f) => `<option>${esc(f)}</option>`).join('')}</select></div><div style="margin-top:10px">` +
      (items.length ? items.map((i) => {
        const now = cur(i), drop = now < i.priceAtAdd;
        return `<div class="card"><div class="item"><img src="${esc(i.image || '')}" alt=""><div class="body"><div class="t"><a href="${esc(i.url)}" target="_blank" rel="noopener">${esc(i.title)}</a></div>
          <div>${money(now, i.currency)} ${drop ? `<span class="good">▼ ${money(i.priceAtAdd - now, i.currency)} since saved</span>` : ''}</div>
          <div class="mut">${esc((SC.registry.byId(i.site) || {}).name || i.site)} · ${new Date(i.addedAt).toLocaleDateString()} · ${esc(i.folder || 'Default')}</div>
          <div>${(i.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join('')}</div>${i.notes ? `<div class="mut">${esc(i.notes)}</div>` : ''}
          ${i.remindAt ? `<div class="info">⏰ ${new Date(i.remindAt).toLocaleString()}</div>` : ''}</div></div>
          <div class="row"><button class="btn sec" data-edit="${esc(i.key)}">Edit</button><button class="btn danger" data-del="${esc(i.key)}">Remove</button></div>
          ${wl.edit === i.key ? `<div class="edit"><input id="e-notes" placeholder="Notes" value="${esc(i.notes)}"><input id="e-tags" placeholder="Tags (comma separated)" value="${esc((i.tags || []).join(', '))}"><input id="e-folder" placeholder="Folder" value="${esc(i.folder || 'Default')}">
          <label class="mut">Remind me <input id="e-remind" type="datetime-local" value="${i.remindAt ? new Date(i.remindAt - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''}"></label><button class="btn" data-save="${esc(i.key)}">Save changes</button></div>` : ''}</div>`;
      }).join('') : '<p class="empty">Nothing saved yet. Use “Save to wishlist” on a product page.</p>') + '</div>';
    $('ws').value = wl.sort; $('wf').value = wl.folder;
  }

  /* ---------- Budget tab ---------- */
  async function renderBudget() {
    const el = $('tab-budget'), b = await SC.budget.get(), s = SC.budget.summary(b);
    const cls = s.pct >= 100 ? 'over' : s.pct >= 80 ? 'warn' : '';
    const cats = SC.budget.CATEGORIES.filter((c) => s.byCat[c] || b.categories[c]);
    const recent = b.purchases.filter((p) => SC.utils.monthKey(p.date) === SC.utils.monthKey()).sort((a, c) => c.date - a.date).slice(0, 6);
    el.innerHTML = `<div class="card"><div class="row"><input id="monthly" type="number" min="0" step="any" placeholder="Monthly budget" value="${b.monthly || ''}"><button class="btn" id="saveBudget">Save</button></div>
      ${b.monthly ? `<div class="bar ${cls}"><i style="width:${Math.min(100, s.pct)}%"></i></div><div><b>${money(s.total)}</b> of ${money(b.monthly)} · <span class="${s.remaining < 0 ? 'bad' : 'good'}">${s.remaining < 0 ? money(-s.remaining) + ' over' : money(s.remaining) + ' left'}</span></div>` : '<p class="mut">Set a monthly budget to track spending and get 80% / 100% alerts.</p>'}</div>
      ${cats.length ? '<h3>By category</h3>' + cats.map((c) => { const sp = s.byCat[c] || 0, cap = b.categories[c]; return `<div>${esc(c)} <span class="mut">${money(sp)}${cap ? ' / ' + money(cap) : ''}</span>${cap ? `<div class="bar ${sp >= cap ? 'over' : ''}"><i style="width:${Math.min(100, (sp / cap) * 100)}%"></i></div>` : ''}</div>`; }).join('') : ''}
      <h3>Add a purchase</h3><div class="row"><input id="pa" type="number" min="0" step="any" placeholder="Amount"><select id="pc">${SC.budget.CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join('')}</select><button class="btn" id="addP">Add</button></div>
      <h3>This month</h3>${recent.length ? recent.map((p) => `<div class="row"><span style="flex:1">${esc(p.title || p.site)} <span class="mut">· ${esc(p.category)}</span></span><b>${money(p.amount, p.currency)}</b><button class="link" data-delp="${p.id}">Delete</button></div>`).join('') : '<p class="mut">No purchases recorded yet. Orders are captured on confirmation pages automatically.</p>'}`;
  }

  /* ---------- Coupons tab ---------- */
  function renderCoupons() {
    const el = $('tab-coupons'), c = state && state.couponInfo;
    if (!state || !state.siteId) { el.innerHTML = '<p class="empty">Open a cart or checkout page on a supported store.</p>'; return; }
    if (!c) { el.innerHTML = '<p class="empty">Open your cart or checkout page to see coupons.</p>'; return; }
    if (c.mode === 'offers-only') { el.innerHTML = `<div class="card"><b>No coupon field on ${esc(state.siteName)}</b><p class="mut">${esc(c.note || 'Offers apply at payment.')}</p><ul>${c.offers.map((o) => `<li>${esc(o.description)} <span class="mut">· verified ${esc(o.lastVerified || '—')}</span></li>`).join('')}</ul></div>`; return; }
    el.innerHTML = `<ul>${c.coupons.map((x) => `<li><b>${esc(x.code)}</b> — ${esc(x.description)}<br><span class="mut">${Math.round((x.successRate || 0) * 100)}% success · last verified ${esc(x.lastVerified || '—')}</span></li>`).join('')}</ul>
      <button class="btn" id="tryAll" ${c.hasField ? '' : 'disabled'}>Try all coupons</button><div id="couponOut"></div>${c.hasField ? '' : '<p class="mut">Open the step with the promo-code box to try codes.</p>'}`;
    const b = $('tryAll'); if (b) b.onclick = async () => {
      b.disabled = true; $('couponOut').innerHTML = '<p class="mut">Trying codes on the page… keep this tab open.</p>';
      const r = await send({ type: 'SC_TRY_COUPONS' }); b.disabled = false;
      $('couponOut').innerHTML = !r || r.error ? '<p class="bad">Couldn’t find the coupon box or cart total.</p>' : r.best ? `<p class="good"><b>${esc(r.best.code)}</b> saves ${money(r.best.saved, r.currency)}.</p>` : '<p class="mut">No working codes found.</p>';
    };
  }

  /* ---------- wiring ---------- */
  async function render(rebuildHeader) {
    if (rebuildHeader) renderHeader(true);
    await Promise.all([renderDeal(), renderWishlist(), renderBudget()]); renderCoupons();
  }
  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.tab) { document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b === t)); ['deal', 'wishlist', 'budget', 'coupons'].forEach((n) => ($('tab-' + n).hidden = n !== t.dataset.tab)); }
    else if (t.dataset.site) chooseSite(t.dataset.site);
    else if (t.id === 'changeSite') { $('selector').hidden = false; $('siteButtons').innerHTML = SC.siteRegistry.map((s) => `<button class="btn sec" data-site="${s.id}">${esc(s.name)}</button>`).join(''); }
    else if (t.id === 'resetSite') resetSite();
    else if (t.id === 'openOptions') { e.preventDefault(); chrome.runtime.openOptionsPage(); }
    else if (t.dataset.del) { await SC.wishlist.remove(t.dataset.del); renderWishlist(); }
    else if (t.dataset.edit) { wl.edit = wl.edit === t.dataset.edit ? null : t.dataset.edit; renderWishlist(); }
    else if (t.dataset.save) {
      const key = t.dataset.save, remind = $('e-remind').value ? new Date($('e-remind').value).getTime() : null;
      await SC.wishlist.update(key, { notes: $('e-notes').value.trim(), folder: $('e-folder').value.trim() || 'Default', tags: $('e-tags').value.split(',').map((x) => x.trim()).filter(Boolean), remindAt: remind });
      const id = (await SC.wishlist.list()).find((i) => i.key === key).id;
      if (remind && remind > Date.now()) chrome.alarms.create('reminder:' + id, { when: remind }); else chrome.alarms.clear('reminder:' + id);
      wl.edit = null; renderWishlist();
    }
    else if (t.id === 'saveBudget') { const b = await SC.budget.get(); b.monthly = parseFloat($('monthly').value) || 0; await SC.storage.set('budget', b); renderBudget(); }
    else if (t.id === 'addP') { const a = parseFloat($('pa').value); if (a > 0) { await SC.budget.addPurchase({ amount: a, category: $('pc').value, source: 'manual', title: 'Manual entry' }); renderBudget(); } }
    else if (t.dataset.delp) { await SC.budget.removePurchase(t.dataset.delp); renderBudget(); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'wq') { wl.q = e.target.value; renderWishlist().then(() => { const i = $('wq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'ws') { wl.sort = e.target.value; renderWishlist(); } if (e.target.id === 'wf') { wl.folder = e.target.value; renderWishlist(); } });

  (async function init() {
    tab = await activeTab();
    const ok = tab && tab.id && (await ensureContent());
    if (ok) await loadState();
    const mode = renderHeader(ok);
    await Promise.all([renderDeal(), renderWishlist(), renderBudget()]); renderCoupons();
    if (mode === 'none') $('tabs').querySelector('[data-tab="wishlist"]').click();
  })();
})();
