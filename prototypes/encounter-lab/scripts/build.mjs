import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { root, vite, aliases } from './local-tools.mjs';

const { build } = await vite();
const tag = process.argv[2] || 'candidate';
if (!/^[a-z0-9-]+$/.test(tag)) throw new Error('Use a simple lowercase checkpoint name.');
const files = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)]);
const sourceManifest = [...files(join(root, 'src')), join(root, 'index.html')].sort().map(path => ({ path: relative(root, path).replaceAll('\\', '/'), sha256: createHash('sha256').update(readFileSync(path)).digest('hex') }));
const sourceSha256 = createHash('sha256').update(JSON.stringify(sourceManifest)).digest('hex');
const outDir = join(root, 'output', tag);
await build({ configFile: false, root, base: './', cacheDir: join(root, '.vite'), resolve: { alias: aliases },
  build: { outDir, emptyOutDir: false, target: 'es2022', chunkSizeWarningLimit: 3000, assetsInlineLimit: 10000000,
    rolldownOptions: { output: { codeSplitting: false } } } });
let html = readFileSync(join(outDir, 'index.html'), 'utf8');
let inlined = 0;
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"\s]+)"[^>]*>/g, (_, p) => {
  inlined++; return `<style>${readFileSync(join(outDir, p), 'utf8')}</style>`;
});
html = html.replace(/<script type="module"[^>]*src="\.\/([^"\s]+)"[^>]*><\/script>/g, (_, p) => {
  inlined++; return `<script type="module">${readFileSync(join(outDir, p), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`;
});
if (inlined !== 2 || /(?:src|href)="\.\/assets\//.test(html)) throw new Error('Offline packing did not inline exactly the JS and CSS.');
mkdirSync(join(root, 'build'), { recursive: true });
const destination = join(root, 'build', 'Bon3D-R-Encounter-Lab.html');
writeFileSync(destination, html);
writeFileSync(join(outDir, 'Bon3D-R-Encounter-Lab.html'), html);
const sha256 = createHash('sha256').update(html).digest('hex');
writeFileSync(join(outDir, 'source-manifest.json'), JSON.stringify(sourceManifest, null, 2) + '\n');
writeFileSync(join(outDir, 'artifact.json'), JSON.stringify({ candidate: true, tag, bytes: Buffer.byteLength(html), sha256, sourceSha256, externalRuntimeAssets: 0, browserObserved: false }, null, 2) + '\n');
console.log(JSON.stringify({ artifact: destination, tag, bytes: Buffer.byteLength(html), sha256 }));
