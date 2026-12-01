import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { labRoot, labPath, localDependencies } from './paths.mjs';

const dependencies = localDependencies();
const { rolldown } = await import(pathToFileURL(join(dependencies, 'rolldown', 'dist', 'index.mjs')).href);
const [template, style, labPackage, threePackage, rolldownPackage, threeLicense] = await Promise.all([
  readFile(labPath('index.html'), 'utf8'),
  readFile(labPath('style.css'), 'utf8'),
  readFile(labPath('package.json'), 'utf8').then(JSON.parse),
  readFile(join(dependencies, 'three', 'package.json'), 'utf8').then(JSON.parse),
  readFile(join(dependencies, 'rolldown', 'package.json'), 'utf8').then(JSON.parse),
  readFile(join(dependencies, 'three', 'LICENSE'), 'utf8'),
]);
for (const marker of ['<!-- FRAME_LAB_STYLE -->', '<!-- FRAME_LAB_SCRIPT -->']) {
  if (template.split(marker).length !== 2) throw new Error(`index.html must contain exactly one ${marker}`);
}
const aliases = {
  three: join(dependencies, 'three', 'build', 'three.module.js'),
  'three/webgpu': join(dependencies, 'three', 'build', 'three.webgpu.js'),
  'three/tsl': join(dependencies, 'three', 'build', 'three.tsl.js'),
};
const build = await rolldown({
  input: labPath('app.mjs'),
  platform: 'browser',
  plugins: [{
    name: 'existing-local-three-only',
    resolveId(source) {
      if (Object.hasOwn(aliases, source)) return aliases[source];
      if (/^(https?:|\/\/)/i.test(source)) throw new Error(`Remote import is prohibited: ${source}`);
      if (source.startsWith('three/addons/')) return join(dependencies, 'three', 'examples', 'jsm', source.slice('three/addons/'.length));
      return null;
    },
  }],
  onwarn(warning) {
    if (warning.code === 'UNRESOLVED_IMPORT') throw new Error(warning.message);
    console.warn(`[bundle] ${warning.message}`);
  },
});
let chunks;
try {
  const generated = await build.generate({ format: 'iife', name: 'Bon3DFrameLab', inlineDynamicImports: true, sourcemap: false, minify: true });
  chunks = generated.output;
} finally {
  await build.close();
}
if (chunks.length !== 1 || chunks[0].type !== 'chunk' || chunks[0].imports.length || chunks[0].dynamicImports.length) {
  throw new Error('Offline artifact must contain one fully bundled script without external imports or assets.');
}
const script = `/*\nBundled Three.js license:\n${threeLicense.replace(/\*\//g, '* /')}\n*/\n${chunks[0].code}`;
new Script(script, { filename: 'frame-lab.js' });
const html = template
  .replace('<!-- FRAME_LAB_STYLE -->', () => `<style>\n${style.replace(/<\/style/gi, '<\\/style')}\n</style>`)
  .replace('<!-- FRAME_LAB_SCRIPT -->', () => `<script>\n${script.replace(/<\/script/gi, '<\\/script')}\n</script>`);
if (/<(?:script|link|img|iframe|audio|video)\b[^>]*(?:src|href)\s*=\s*["'](?:https?:|\/\/)/i.test(html)) {
  throw new Error('Artifact contains an external page asset.');
}
const sha256 = value => createHash('sha256').update(value).digest('hex');
const sourceFiles = [];
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'checkpoints' || entry.name === 'evidence') continue;
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) await collect(absolute);
    else if (entry.isFile()) sourceFiles.push({ path: relative(labRoot, absolute).replaceAll('\\', '/'), sha256: sha256(await readFile(absolute)) });
  }
}
await collect(labRoot);
sourceFiles.sort((a, b) => a.path.localeCompare(b.path));
const manifest = {
  artifact: 'frame-lab.html',
  version: labPackage.version,
  builtAt: new Date().toISOString(),
  node: process.version,
  dependencies: { three: threePackage.version, rolldown: rolldownPackage.version },
  dependencyPolicy: 'Existing local dependency files were read only. No install or network operation.',
  files: [
    { path: 'frame-lab.html', bytes: Buffer.byteLength(html), sha256: sha256(html) },
    { path: 'frame-lab.js', bytes: Buffer.byteLength(script), sha256: sha256(script) },
  ],
  sourceFiles,
  verification: { bundleSyntax: 'passed in Node vm.Script', externalBundleImports: 0, externalPageAssets: 0, browserExecution: 'not performed' },
};
await mkdir(labPath('dist'), { recursive: true });
await writeFile(labPath('dist', 'frame-lab.js'), script);
await writeFile(labPath('dist', 'frame-lab.html'), html);
await writeFile(labPath('dist', 'build-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ artifact: labPath('dist', 'frame-lab.html'), bytes: Buffer.byteLength(html), sha256: sha256(html), dependencies: manifest.dependencies, browserObserved: false }, null, 2));
