import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { parseImport } from '../src/core.mjs';
import { OFFLINE_POLICY } from '../src/launcher.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = file => readFile(path.join(root, file), 'utf8');
const catalog = JSON.parse(await read('fixtures/catalog.json'));
const demo = { format: 'bon3d-gallery-bundle', version: 1, candidates: [] };
for (const { file, ...metadata } of catalog) {
  if (!/^[a-z0-9-]+\.html$/.test(file)) throw new Error('Fixture filenames must stay in fixtures/.');
  const html = await read('fixtures/' + file);
  demo.candidates.push({ ...metadata, html, expectedSha256: createHash('sha256').update(html).digest('hex') });
}
parseImport({ name: 'demo.json', text: JSON.stringify(demo) });
const [core, launcher, app, css, shell] = await Promise.all(['src/core.mjs', 'src/launcher.mjs', 'src/app.mjs', 'src/style.css', 'src/shell.html'].map(read));
function wrap(code, name) {
  const exports = [...code.matchAll(/^export (?:async )?(?:function|const|let|class) (\w+)/gm)].map(match => match[1]);
  return 'const ' + name + ' = (() => {\n' + code.replace(/^export /gm, '') + '\nreturn {' + exports.join(',') + '};\n})();\n';
}
const buildId = createHash('sha256').update(JSON.stringify({ core, launcher, app, css, shell, demo })).digest('hex');
const script = '"use strict";\nconst BUILD_ID = ' + JSON.stringify(buildId.slice(0, 16)) + ';\n' + wrap(core, 'Core') + wrap(launcher, 'Launcher') + app.replace(/^import \{([^}]+)\} from '\.\/core\.mjs';/m, 'const {$1} = Core;').replace(/^import \{([^}]+)\} from '\.\/launcher\.mjs';/m, 'const {$1} = Launcher;');
new Script(script, { filename: 'gallery-inline.js' });
const html = shell.replace('__POLICY__', OFFLINE_POLICY).replace('__STYLE__', () => css).replace('__DEMO__', () => JSON.stringify(demo).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')).replace('__SCRIPT__', () => script.replace(/<\/script/gi, '<\\/script'));
if (/__(?:STYLE|DEMO|SCRIPT|POLICY)__/.test(html)) throw new Error('An artifact placeholder was left unresolved.');
await mkdir(path.join(root, 'dist'), { recursive: true });
await writeFile(path.join(root, 'dist/Bon3DR-Playtest-Gallery.html'), html, 'utf8');
await writeFile(path.join(root, 'dist/representative-fixtures.bon3d-gallery.json'), JSON.stringify(demo, null, 2) + '\n', 'utf8');
const metadata = { format: 'bon3d-gallery-build', version: 1, galleryVersion: '0.1.0', sourceFingerprint: buildId, artifact: 'Bon3DR-Playtest-Gallery.html', bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex'), candidates: demo.candidates.map(item => ({ id: item.id, title: item.title, sha256: item.expectedSha256 })) };
await writeFile(path.join(root, 'dist/build-metadata.json'), JSON.stringify(metadata, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(metadata, null, 2));
