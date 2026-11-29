(() => {
  const SC = globalThis.SC, $ = (id) => document.getElementById(id), esc = SC.utils.esc;

  async function renderOverrides() {
    const o = await SC.storage.get('siteOverrides', {}), keys = Object.keys(o);
    $('overrides').innerHTML = keys.length
      ? keys.map((h) => `<div class="row"><span style="flex:1">${esc(h)} → <b>${esc((SC.registry.byId(o[h]) || {}).name || o[h])}</b></span><button class="link" data-rm="${esc(h)}">Remove</button></div>`).join('')
      : '<p class="mut">No saved selections.</p>';
  }
  async function renderCats() {
    const b = await SC.storage.get('budget', {});
    $('cats').value = Object.entries(b.categories || {}).map(([k, v]) => `${k} = ${v}`).join('\n');
    $('hours').value = await SC.storage.get('checkIntervalHours', 6);
  }

  document.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.dataset.rm) { const o = await SC.storage.get('siteOverrides', {}); delete o[t.dataset.rm]; await SC.storage.set('siteOverrides', o); renderOverrides(); }
    else if (t.id === 'resetAll') { await SC.storage.set('siteOverrides', {}); renderOverrides(); }
    else if (t.id === 'saveCats') {
      const cats = {};
      $('cats').value.split('\n').forEach((l) => { const [k, v] = l.split('='); const n = parseFloat(v); if (k && k.trim() && n > 0) cats[k.trim()] = n; });
      const b = await SC.storage.get('budget', {}); b.categories = cats; await SC.storage.set('budget', b); $('catMsg').textContent = 'Saved';
    }
    else if (t.id === 'saveHours') await SC.storage.set('checkIntervalHours', Math.min(72, Math.max(1, parseInt($('hours').value, 10) || 6)));
    else if (t.id === 'export') {
      const data = await chrome.storage.local.get(null);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); a.download = 'smartcart-export.json'; a.click();
    }
    else if (t.id === 'wipe' && confirm('Delete all SmartCart data (wishlist, history, budget, selections)?')) { await chrome.storage.local.clear(); $('dataMsg').textContent = 'All data deleted.'; renderOverrides(); renderCats(); }
  });
  $('import').addEventListener('change', async (e) => {
    try { const data = JSON.parse(await e.target.files[0].text()); await chrome.storage.local.set(data); $('dataMsg').textContent = 'Imported.'; renderOverrides(); renderCats(); }
    catch (_) { $('dataMsg').textContent = 'That file isn’t a valid SmartCart export.'; }
  });
  renderOverrides(); renderCats();
})();
