import { build } from 'vite';
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = fileURLToPath(new URL('../', import.meta.url));
await build({ configFile: root + 'vite.config.mjs' });
let html = await readFile(root + 'dist/index.html', 'utf8');
const license = await readFile(root + 'LICENSE.three.txt', 'utf8');
html = html.replace('</head>', () => '<!-- Bundled Three.js license\n' + license + '\n-->\n</head>');
for (const match of [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)]) {
  const js = await readFile(root + 'dist/' + match[1], 'utf8');
  html = html.replace(match[0], () => '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>');
}
for (const match of [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)]) {
  const css = await readFile(root + 'dist/' + match[1], 'utf8');
  html = html.replace(match[0], () => '<style>' + css + '</style>');
}
if (/<(?:script|link)\b[^>]*(?:src|href)="(?:\.\/)?assets\//.test(html)) throw Error('Unpacked asset');
await mkdir(root + 'build', { recursive: true });
await writeFile(root + 'build/RegionEngine.html', html);
const sourcePaths = ['index.html', 'vite.config.mjs', 'tsconfig.json', 'LICENSE.three.txt', 'scripts/build.mjs', ...(await readdir(root + 'src')).map(name => 'src/' + name)].sort();
const sources = {};
for (const path of sourcePaths) sources[path] = createHash('sha256').update(await readFile(root + path)).digest('hex');
const artifact = { file: 'build/RegionEngine.html', bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex'), builtAt: new Date().toISOString(), sourceDigest: createHash('sha256').update(JSON.stringify(sources)).digest('hex'), sources };
await writeFile(root + 'build/artifact.json', JSON.stringify(artifact, null, 2) + '\n');
console.log(JSON.stringify(artifact, null, 2));
