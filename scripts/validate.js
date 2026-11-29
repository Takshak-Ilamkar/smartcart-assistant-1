// Checks that manifest.json parses, every referenced file exists, and (with --syntax) every JS file parses.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ext = path.join(__dirname, '..', 'extension');
const manifests = [
  { file: 'manifest.json', browser: 'Chrome' },
  { file: 'manifest.firefox.json', browser: 'Firefox' },
].map(({ file, browser }) => ({
  browser,
  manifest: JSON.parse(fs.readFileSync(path.join(ext, file), 'utf8')),
}));
let refCount = 0;
for (const { browser, manifest } of manifests) {
  const background = manifest.background.service_worker || manifest.background.scripts || [];
  const refs = [
    ...[].concat(background),
    manifest.action.default_popup, manifest.options_page,
    ...Object.values(manifest.icons), ...manifest.content_scripts.flatMap((c) => c.js),
  ];
  const missing = refs.filter((f) => !fs.existsSync(path.join(ext, f)));
  if (missing.length) { console.error(`${browser} manifest references missing files:`, missing); process.exit(1); }
  if (!manifest.host_permissions.every((p) => /^\*:\/\/\*\.[a-z.]+\/\*$/.test(p))) { console.error(`Unexpected ${browser} host permission pattern`); process.exit(1); }
  if (browser === 'Firefox' && (!manifest.browser_specific_settings.gecko.id || manifest.background.service_worker)) {
    console.error('Firefox manifest must define a Gecko ID and use background scripts');
    process.exit(1);
  }
  refCount += refs.length;
}
if (process.argv.includes('--syntax')) {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  walk(ext).filter((f) => f.endsWith('.js')).forEach((f) => execFileSync(process.execPath, ['--check', f]));
}
console.log(`manifests OK (${manifests.length} browsers, ${refCount} referenced files)`);
