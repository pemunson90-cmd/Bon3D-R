import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Read an already installed local toolchain only. Never install or contact a registry.
const toolchain = process.env.BON3D_LOCAL_MODULES || resolve(root, '../../..', 'Bon3D-R-astra-world-20261201/node_modules');
const vitePath = resolve(toolchain, 'vite/dist/node/index.js');
if (!existsSync(vitePath)) throw new Error('Set BON3D_LOCAL_MODULES to an existing local node_modules containing Vite 8.4.0. No download is performed.');
for (const name of ['math', 'terrain', 'colliders', 'combat', 'player', 'rail']) {
  const raw = readFileSync(resolve(root, `vendor/sim/${name}.ts`), 'utf8');
  const typed = raw.replace(/import \{([^}]+)\}/g, (_m, names) => 'import {' + names.replace(/\b(Collider|Contact|V3)\b/g, 'type $1') + '}');
  const js = stripTypeScriptTypes(typed).replace(/from '(\.\/[^']+)'/g, "from '$1.mjs'");
  writeFileSync(resolve(root, `vendor/sim/${name}.mjs`), js);
}
const { build } = await import(pathToFileURL(vitePath).href);
await build({ root, configFile: false, base: './', cacheDir: resolve(root, '.cache'),
  resolve: { alias: { 'three/webgpu': resolve(root, 'vendor/three/three.webgpu.js') } },
  build: { outDir: resolve(root, 'dist'), emptyOutDir: false, modulePreload: false,
    target: 'es2022', assetsInlineLimit: 10000000, cssCodeSplit: false, minify: true,
    rolldownOptions: { output: { codeSplitting: false } } } });
let html = readFileSync(resolve(root, 'dist/index.html'), 'utf8');
html = html.replace(/<script\b[^>]*src="\.\/([^\"]+)"[^>]*><\/script>/g, (_m, path) =>
  '<script type="module">\n' + readFileSync(resolve(root, 'dist', path), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
html = html.replace(/<link\b[^>]*href="\.\/([^\"]+\.css)"[^>]*>/g, (_m, path) => '<style>' + readFileSync(resolve(root, 'dist', path), 'utf8') + '</style>');
if (/<(?:script|link)[^>]*(?:src|href)="\.\//.test(html)) throw new Error('Unpacked asset');
mkdirSync(resolve(root, 'build'), { recursive: true });
const dest = resolve(root, 'build/Bon3D-R-Onboarding.html');
writeFileSync(dest, html);
const sha256 = createHash('sha256').update(html).digest('hex');
const receipt = { artifact: 'build/Bon3D-R-Onboarding.html', bytes: Buffer.byteLength(html), sha256, builtAt: new Date().toISOString(), toolchain: 'Local Vite 8.4.0; Node ' + process.version };
writeFileSync(resolve(root, 'evidence/build.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
