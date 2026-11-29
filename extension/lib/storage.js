/** Thin promise wrapper over chrome.storage.local. All data stays on the device. */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  let queue = Promise.resolve(); // serialises read-modify-write within one context

  SC.storage = {
    async get(key, def) { const r = await chrome.storage.local.get(key); return r[key] === undefined ? def : r[key]; },
    async set(key, value) { await chrome.storage.local.set({ [key]: value }); return value; },
    /** update(key, fn, default): fn receives the current value and returns the new one. */
    update(key, fn, def) {
      const run = queue.then(async () => {
        const cur = await SC.storage.get(key, def);
        const next = fn(cur);
        const val = next === undefined ? cur : next;
        await SC.storage.set(key, val);
        return val;
      });
      queue = run.catch(() => {});
      return run;
    },
  };
})();
