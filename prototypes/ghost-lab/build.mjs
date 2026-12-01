import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

export const lab = dirname(fileURLToPath(import.meta.url));
const root = resolve(lab, '../..');
const candidates = [process.env.GHOST_LAB_MODULES, join(root, 'node_modules'), resolve(root, '../Bon3D-R-astra-world-20261201/node_modules')].filter(Boolean);
export const modules = candidates.find(p => existsSync(join(p, 'rolldown/package.json')));
if (!modules) throw new Error('No local toolchain found. Set GHOST_LAB_MODULES to an existing node_modules with rolldown, TypeScript and three. Nothing is downloaded.');
const require = createRequire(join(modules, '_ghost_lab.cjs'));
export async function bundle(input, options = {}) {
  const { rolldown } = await import(pathToFileURL(require.resolve('rolldown')).href);
  const job = await rolldown({ input, resolve: { alias: { 'three/webgpu': join(modules, 'three/build/three.webgpu.js'), 'three': join(modules, 'three/build/three.module.js') } }, ...options });
  const result = await job.generate({ format: 'iife', codeSplitting: false, minify: true });
  await job.close(); return result.output[0].code;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const js = await bundle(join(lab, 'app.ts'));
  const css = readFileSync(join(lab, 'style.css'), 'utf8');
  const identity = readFileSync(join(lab, 'core.ts'), 'utf8').match(/^export const BUILD = '([^']+)';/m)?.[1];
  if (!identity) throw new Error('Missing build identity.');
  let html = readFileSync(join(lab, 'index.html'), 'utf8');
  const license = readFileSync(join(modules, 'three/LICENSE'), 'utf8');
  html = html.replace('<!-- STYLE -->', () => `<style>${css}</style>`).replace('<!-- SCRIPT -->', () => `<!-- Bundled three.js license\n${license}\n-->\n<script>${js.replace(/<\/script/gi, '<\\/script')}</script>`);
  const output = join(lab, 'build'); mkdirSync(output, { recursive: true });
  writeFileSync(join(output, 'Ghost-Lab.html'), html);
  const hash = createHash('sha256').update(html).digest('hex');
  writeFileSync(join(output, 'SHA256SUMS.txt'), `${hash}  Ghost-Lab.html\n`);
  writeFileSync(join(output, 'build-info.json'), JSON.stringify({ build: identity, bytes: Buffer.byteLength(html), sha256: hash, source: ['core.ts', 'routes.ts', 'app.ts', 'input.ts', 'render.ts', 'style.css', 'index.html', '../../src/sim/player.ts', '../../src/sim/colliders.ts', '../../src/sim/math.ts', '../../src/sim/terrain.ts'].map(name => ({ name, sha256: createHash('sha256').update(readFileSync(join(lab, name))).digest('hex') })) }, null, 2) + '\n');
  console.log(`Built offline Ghost-Lab.html: ${Buffer.byteLength(html)} bytes, SHA256 ${hash}`);
}
