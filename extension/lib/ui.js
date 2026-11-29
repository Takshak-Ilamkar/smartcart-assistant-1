/** Small floating widget (Shadow DOM, so site CSS can't leak in or out) with clickable chips and a detail pane. */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const esc = (s) => SC.utils.esc(s);
  const CSS = `
  :host{all:initial}
  .w{--bg:#fff;--fg:#14202e;--mut:#5b6877;--line:#d9e0e8;--good:#1f7a4f;--avg:#9a6200;--bad:#b3261e;--info:#2a5bd7;
     font:13px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--fg);display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:320px}
  @media (prefers-color-scheme:dark){.w{--bg:#1b2330;--fg:#e8edf3;--mut:#9aa7b6;--line:#2c3848;--good:#4cc38a;--avg:#e0a63a;--bad:#ff7b72;--info:#7aa2ff}}
  .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
  .chip{all:unset;cursor:pointer;background:var(--bg);color:var(--fg);border:1.5px solid var(--line);border-radius:999px;padding:5px 11px;font-weight:600;box-shadow:0 2px 10px rgba(0,0,0,.18)}
  .chip:focus-visible{outline:2px solid var(--info);outline-offset:2px}
  .chip.good{border-color:var(--good);color:var(--good)}.chip.avg{border-color:var(--avg);color:var(--avg)}.chip.bad{border-color:var(--bad);color:var(--bad)}.chip.info{border-color:var(--info);color:var(--info)}
  .detail{background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.22);width:300px}
  .detail h4{margin:0 0 6px;font-size:13px}.detail p{margin:4px 0}.detail ul{margin:4px 0;padding-left:18px}.mut{color:var(--mut)}
  .btn{all:unset;cursor:pointer;background:var(--info);color:#fff;border-radius:6px;padding:6px 10px;font-weight:600;margin-top:6px;display:inline-block}
  .toast{background:var(--bg);border:1.5px solid var(--info);border-radius:10px;padding:9px 12px;box-shadow:0 6px 24px rgba(0,0,0,.25);width:300px}
  .toast.bad{border-color:var(--bad)}.toast.good{border-color:var(--good)}.toast.avg{border-color:var(--avg)}
  [hidden]{display:none!important}`;

  let host = null, root = null, openId = null, toastTimer = null;
  const chips = new Map();
  const actions = {};

  function ensure() {
    if (host && host.isConnected) return;
    host = document.createElement('div');
    host.id = 'smartcart-host';
    host.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div class="w"><div class="toast" hidden></div><div class="detail" hidden></div><div class="chips"></div></div>`;
    root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-action]');
      if (act) { actions[act.dataset.action] && actions[act.dataset.action](act); return; }
      const chip = e.target.closest('[data-chip]');
      if (chip) { openId = openId === chip.dataset.chip ? null : chip.dataset.chip; render(); }
    });
    (document.body || document.documentElement).appendChild(host);
  }

  function render() {
    ensure();
    root.querySelector('.chips').innerHTML = [...chips].map(([id, c]) => `<button class="chip ${c.cls || ''}" data-chip="${id}">${esc(c.label)}</button>`).join('');
    const d = root.querySelector('.detail');
    if (openId && chips.has(openId)) { d.hidden = false; d.innerHTML = chips.get(openId).detail || ''; } else { d.hidden = true; openId = null; }
  }

  SC.ui = {
    actions,
    setChip(id, chip) { chips.set(id, chip); render(); },
    removeChip(id) { chips.delete(id); if (openId === id) openId = null; render(); },
    clear() { chips.clear(); openId = null; clearTimeout(toastTimer); if (host) host.remove(); host = null; },
    toast(msg, cls = 'info', ms = 7000) {
      ensure();
      const t = root.querySelector('.toast');
      t.className = 'toast ' + cls; t.textContent = msg; t.hidden = false;
      clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms);
    },
  };
})();
