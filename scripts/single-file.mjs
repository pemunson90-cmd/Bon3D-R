// Packs dist/ into one self-contained HTML file (build/Bon3D-R.html): JS and CSS inlined, no other files.
// Usage: npm run single   (runs a build first)
// B3 isolated candidate: npm run single -- --activities (keeps the original artifact).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const activities = process.argv.includes('--activities');
let html = readFileSync(join(root, 'dist', 'index.html'), 'utf8');
if (activities) html = html.replace('<html ', '<html data-b3-prototype="1" ');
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
const out = join(root, 'build', activities ? 'Bon3D-R-B3-candidate.html' : 'Bon3D-R.html');
writeFileSync(out, html);
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} kB, ${inlined} assets inlined).`);
