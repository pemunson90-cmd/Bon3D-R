// Package this lane without replacing the original preview artifact.
// Run after npm run build. Uses only local dist assets, like single-file.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

let html = readFileSync('dist/index.html', 'utf8');
let inlined = 0;
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, href) => {
  inlined++;
  return `<style>\n${readFileSync(`dist/${href}`, 'utf8')}\n</style>`;
});
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  inlined++;
  const js = readFileSync(`dist/${src}`, 'utf8').replace(/<\/script/gi, '<\\/script');
  return `<script type="module">\n${js}\n</script>`;
});
if (inlined !== 2 || /(src|href)="\.\/assets\//.test(html) || !html.includes('v0.2B preview 1 + rail polish')) {
  throw new Error('Expected the built rail candidate with both assets fully inlined.');
}
const output = 'build/Bon3D-R-railpolish-20261201.html';
writeFileSync(output, html);
console.log(JSON.stringify({ output, bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex') }, null, 2));
