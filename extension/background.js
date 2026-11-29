/** Background event handlers: notifications, cross-store fetches, coupon data, and alarms. */
const SC = globalThis.SC;

const DEFAULT_CHECK_HOURS = 6;

async function scheduleAlarms() {
  const hours = await SC.storage.get('checkIntervalHours', DEFAULT_CHECK_HOURS);
  chrome.alarms.create('priceCheck', { delayInMinutes: 5, periodInMinutes: Math.max(1, hours) * 60 });
}
chrome.runtime.onInstalled.addListener(scheduleAlarms);
chrome.runtime.onStartup.addListener(scheduleAlarms);
chrome.storage.onChanged.addListener((c) => { if (c.checkIntervalHours) scheduleAlarms(); });

/** Best-effort price extraction from raw HTML (no DOMParser in service workers): JSON-LD, then product meta tags. */
function extractPrice(html, host) {
  const patterns = [/"price"\s*:\s*"?([0-9][0-9.,]*)"?/i, /property=["']product:price:amount["'][^>]*content=["']([0-9.,]+)["']/i, /itemprop=["']price["'][^>]*content=["']([0-9.,]+)["']/i];
  for (const re of patterns) { const m = html.match(re); if (m) { const p = SC.utils.parsePrice(m[1], host); if (p) return p.value; } }
  return null;
}

async function checkTrackedPrices() {
  const all = await SC.storage.get('history', {});
  for (const rec of Object.values(all)) {
    if (!rec.target || !rec.url) continue;
    try {
      const host = new URL(rec.url).hostname;
      if (!SC.registry.isSupportedHost(host)) continue;
      const res = await fetch(rec.url, { credentials: 'omit' });
      if (!res.ok) continue;
      const price = extractPrice((await res.text()).slice(0, 2_000_000), host);
      if (!price) continue;
      const updated = await SC.priceTracker.record({ site: rec.site, id: rec.id, title: rec.title, image: rec.image, url: rec.url, currency: rec.currency, price });
      await SC.priceTracker.checkTarget(updated, price);
    } catch (e) { console.warn('[SmartCart] price check failed', rec.key, e); }
  }
}

async function wishlistReminder(id) {
  const items = await SC.storage.get('wishlist', []);
  const it = items.find((i) => i.id === id);
  if (!it) return;
  SC.notify('Wishlist reminder', it.title.slice(0, 90), it.url);
  await SC.storage.set('wishlist', items.map((i) => (i.id === id ? { ...i, remindAt: null } : i)));
}

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === 'priceCheck') checkTrackedPrices();
  else if (a.name.startsWith('reminder:')) wishlistReminder(a.name.slice(9));
});

chrome.notifications.onClicked.addListener((id) => {
  const url = id.slice(id.indexOf('|') + 1);
  if (/^https?:\/\//.test(url)) chrome.tabs.create({ url });
});

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (!msg) return false;
  if (msg.type === 'NOTIFY') { SC.notify(msg.title, msg.message, msg.url); return false; }

  if (msg.type === 'FETCH_HTML') {
    (async () => {
      try {
        const host = new URL(msg.url).hostname;
        if (!SC.registry.isSupportedHost(host)) return send({ ok: false, error: 'unsupported host' });
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 10000);
        const res = await fetch(msg.url, { credentials: 'omit', signal: ctl.signal, headers: { Accept: 'text/html' } });
        clearTimeout(t);
        if (!res.ok) return send({ ok: false, status: res.status });
        send({ ok: true, html: (await res.text()).slice(0, 2_000_000) });
      } catch (e) { send({ ok: false, error: String(e) }); }
    })();
    return true;
  }

  if (msg.type === 'GET_COUPONS') {
    (async () => {
      try { const json = await (await fetch(chrome.runtime.getURL('data/coupons.json'))).json(); send({ data: json.sites[msg.siteId] || null }); }
      catch (e) { send({ data: null, error: String(e) }); }
    })();
    return true;
  }
  return false;
});
