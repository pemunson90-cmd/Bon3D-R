// Packs dist/ into one self-contained local assembly; prior candidates remain intact.
// Usage: npm run single   (runs a build first)
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
let html = readFileSync(join(root, 'dist', 'index.html'), 'utf8');
let inlined = 0;
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, href) => {
  inlined++;
  return `<style>\n${readFileSync(join(root, 'dist', href), 'utf8')}\n</style>`;
});
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  inlined++;
  const js = readFileSync(join(root, 'dist', src), 'utf8').replace(/<\/script/gi, '<\\/script');   // a literal closing tag inside the code would end the inline script early
  return `<script type="module">\n${js}\n</script>`;
});
if (inlined < 2 || /(src|href)="\.\/assets\//.test(html)) throw new Error('single-file packing failed: an asset reference was left behind');
mkdirSync(join(root, 'build'), { recursive: true });
const out = join(root, 'build', 'Bon3D-R-Connected-Campaign-03-20261204.html');
if (existsSync(out) && readFileSync(out, 'utf8') !== html) {
  throw new Error('This candidate already exists with different bytes. Assign a new build identity, save profile and output filename before packaging.');
}
writeFileSync(out, html);
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} kB, ${inlined} assets inlined).`);
