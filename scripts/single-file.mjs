// Packs dist/ into a new self-contained HTML file. Choose BON3D_ARTIFACT for each new candidate.
// Usage: npm run single   (runs a build first)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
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
const out = join(root, 'build', process.env.BON3D_ARTIFACT || 'Bon3D-R-Industrial-20261202-final.html');
writeFileSync(out, html, {flag:'wx'});
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} kB, ${inlined} assets inlined).`);
