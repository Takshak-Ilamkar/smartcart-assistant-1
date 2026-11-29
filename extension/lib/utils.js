/** Shared, DOM-free utilities (also loaded by the service worker and popup). */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const SYMBOLS = { 'US$': 'USD', '₹': 'INR', 'Rs': 'INR', '£': 'GBP', '€': 'EUR', '¥': 'JPY', USD: 'USD', INR: 'INR', EUR: 'EUR', GBP: 'GBP', CAD: 'CAD', AUD: 'AUD', $: '$' };

  function hostCurrency(host) {
    host = (host || '').toLowerCase();
    if (/\.in$|flipkart|myntra|meesho|snapdeal/.test(host)) return 'INR';
    if (/\.co\.uk$/.test(host)) return 'GBP';
    if (/\.(de|fr|it|es|nl|ie)$/.test(host)) return 'EUR';
    if (/\.com\.au$/.test(host)) return 'AUD';
    if (/\.ca$/.test(host)) return 'CAD';
    if (/\.co\.jp$/.test(host)) return 'JPY';
    if (/(^|\.)amazon\.com$/.test(host)) return 'USD';
    return 'INR';
  }

  /** "₹1,29,999.00" -> {value:129999, currency:'INR'}; handles 1.299,00 € style too. */
  function parsePrice(raw, host) {
    if (raw == null) return null;
    const s = String(raw).replace(/\u00a0/g, ' ');
    const m = s.match(/[0-9][0-9.,]*/);
    if (!m) return null;
    let n = m[0].replace(/[.,]+$/, '');
    const dot = n.lastIndexOf('.'), comma = n.lastIndexOf(',');
    if (dot > -1 && comma > -1) {
      n = dot > comma ? n.replace(/,/g, '') : n.replace(/\./g, '').replace(',', '.');
    } else if (comma > -1) {
      n = n.split(',').length === 2 && /,\d{2}$/.test(n) ? n.replace(',', '.') : n.replace(/,/g, '');
    } else if (dot > -1 && n.split('.').length > 2) {
      n = n.replace(/\./g, '');
    }
    const value = parseFloat(n);
    if (!isFinite(value)) return null;
    const sym = s.match(/US\$|₹|Rs\.?|£|€|¥|\b(?:USD|INR|EUR|GBP|CAD|AUD)\b|\$/);
    let currency = sym ? SYMBOLS[sym[0].replace(/\.$/, '')] : null;
    const hc = hostCurrency(host || (globalThis.location && location.hostname));
    if (!currency || currency === '$') currency = hc;
    return { value, currency };
  }

  function formatMoney(value, currency) {
    if (value == null || isNaN(value)) return '—';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'INR', maximumFractionDigits: 2 }).format(value); }
    catch (_) { return (currency || '') + ' ' + Number(value).toFixed(2); }
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  async function waitFor(fn, timeout = 5000, interval = 400) {
    const end = Date.now() + timeout;
    for (;;) {
      let v = null;
      try { v = fn(); } catch (_) { /* selector not ready */ }
      if (v) return v;
      if (Date.now() >= end) return null;
      await sleep(interval);
    }
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const tokens = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 1);
  function jaccard(a, b) {
    const A = new Set(a), B = new Set(b);
    if (!A.size || !B.size) return 0;
    let i = 0; A.forEach((x) => B.has(x) && i++);
    return i / (A.size + B.size - i);
  }
  /** Share of query tokens that appear in text. */
  function coverage(query, text) {
    const q = [...new Set(tokens(query))], t = new Set(tokens(text));
    return q.length ? q.filter((w) => t.has(w)).length / q.length : 0;
  }
  const monthKey = (d = Date.now()) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); };
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }

  SC.utils = { hostCurrency, parsePrice, formatMoney, sleep, debounce, waitFor, esc, tokens, jaccard, coverage, monthKey, uid, hash };

  /** Show a desktop notification from any context (content scripts relay to the service worker). */
  SC.notify = (title, message, url) => {
    if (globalThis.chrome && chrome.notifications && chrome.notifications.create) {
      chrome.notifications.create(Date.now() + '|' + (url || ''), { type: 'basic', iconUrl: chrome.runtime.getURL('icons/icon128.png'), title, message });
    } else if (globalThis.chrome && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'NOTIFY', title, message, url });
    }
  };
})();
