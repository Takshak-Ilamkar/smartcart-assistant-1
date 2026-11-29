// Zips ./extension into dist/smartcart-assistant-<version>.zip (needs the `zip` CLI).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const root = path.join(__dirname, '..');
const v = JSON.parse(fs.readFileSync(path.join(root, 'extension', 'manifest.json'), 'utf8')).version;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const out = path.join(root, 'dist', `smartcart-assistant-${v}.zip`);
if (fs.existsSync(out)) fs.unlinkSync(out);
execSync(`zip -r "${out}" . -x "*.DS_Store" "manifest.firefox.json"`, { cwd: path.join(root, 'extension'), stdio: 'inherit' });
console.log('Built', out);
