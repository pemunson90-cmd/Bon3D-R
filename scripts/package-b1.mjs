// Candidate-only packaging. Run after: npm run build -- --outDir dist/b1 --emptyOutDir false
// Keeps the baseline build/Bon3D-R.html intact.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = process.cwd(), site = join(root, 'dist/b1');
let html = readFileSync(join(site, 'index.html'), 'utf8').replace('<html ', '<html data-b1="true" ');
let inlined = 0;
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_match, href) => {
  inlined++; return `<style>\n${readFileSync(join(site, href), 'utf8')}\n</style>`;
});
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_match, src) => {
  inlined++; return `<script type="module">\n${readFileSync(join(site, src), 'utf8').replace(/<\/script/gi, '<\\/script')}\n</script>`;
});
if (inlined !== 2 || /(src|href)="\.\/assets\//.test(html)) throw new Error('Candidate packing left an external asset');
mkdirSync(join(root, 'build'), { recursive: true });
const out = join(root, 'build/Bon3D-R-B1.html');
writeFileSync(out, html);
console.log(JSON.stringify({ file: 'build/Bon3D-R-B1.html', bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex'), optIn: 'data-b1=true', inlined }, null, 2));
