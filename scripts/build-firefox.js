// Creates an unpacked Firefox build in dist/firefox without changing the Chrome extension.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const source = path.join(root, 'extension');
const output = path.join(root, 'dist', 'firefox');
const firefoxManifest = JSON.parse(fs.readFileSync(path.join(source, 'manifest.firefox.json'), 'utf8'));

function copyDirectory(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.name === 'manifest.firefox.json') continue;
    const src = path.join(from, entry.name), dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDirectory(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

copyDirectory(source, output);
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(firefoxManifest, null, 2) + '\n');
console.log('Built unpacked Firefox extension in', output);
