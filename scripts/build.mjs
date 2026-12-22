import { cp, mkdir, rm } from 'node:fs/promises';

const source = new URL('../web/', import.meta.url);
const output = new URL('../dist/', import.meta.url);

// Only the public frontend goes into Vercel's output directory.
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'styles.css', 'portfolio.js', 'assets']) {
  await cp(new URL(name, source), new URL(name, output), { recursive: true });
}
console.log('Built the portfolio in dist/');
