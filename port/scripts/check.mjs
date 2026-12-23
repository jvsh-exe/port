import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const read = name => readFile(resolve(root, name), 'utf8');
const html = (await read('index.html')).replace(/<!--[\s\S]*?-->/g, '');
const css = await read('styles.css');
assert.ok(html.includes('<main'), 'No homepage found');
assert.match(html, /data-mode="portable"/, 'This version uses the existing portfolio inbox');

const assets = new Set();
const targets = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]));
function checkLink(url) {
  if (!url || /^(?:[a-z]+:|\/\/)/i.test(url)) return;
  if (url.startsWith('#')) {
    if (url !== '#') assert.ok(targets.has(url.slice(1)), 'Missing page target ' + url);
    return;
  }
  const local = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\//, '');
  assert(!local.includes('\\'), 'Use forward slashes in ' + url);
  assets.add(local);
}
for (const m of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)) checkLink(m[1]);
for (const m of css.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) checkLink(m[1]);
for (const name of assets) {
  const path = resolve(root, name);
  assert(!relative(root, path).startsWith('..'), 'Unexpected path ' + name);
  const file = await stat(path);
  assert(file.isFile() && file.size > 0, 'Missing or empty file ' + name);
}
console.log('Checked the homepage, page links and ' + assets.size + ' local file paths.');
