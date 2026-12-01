import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { BUILD_ID } from './src/identity.mjs';

const root = dirname(fileURLToPath(import.meta.url));
await build({
  configFile: false, root, base: './',
  build: { outDir: 'dist', emptyOutDir: false, target: 'es2022', cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } } },
});
let html = readFileSync(join(root, 'dist/index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, src) => `<style>${readFileSync(join(root, 'dist', src), 'utf8')}</style>`);
html = html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, src) => `<script type="module">${readFileSync(join(root, 'dist', src), 'utf8').replace(/<\/script/gi, '<\\/script')}</script>`);
if (/<(?:script|link)[^>]+(?:src|href)="\.\/assets\//.test(html)) throw new Error('Unpacked asset reference');
mkdirSync(join(root, 'playable'), { recursive: true });
const artifact = join(root, 'playable/Necropolis.html');
writeFileSync(artifact, html);
const sha256 = createHash('sha256').update(html).digest('hex');
const manifest = { build: BUILD_ID, date: new Date().toISOString(), bytes: Buffer.byteLength(html), sha256, file: 'playable/Necropolis.html', sourceFiles: readdirSync(join(root, 'src')).sort() };
writeFileSync(join(root, 'playable/build.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest, null, 2));
