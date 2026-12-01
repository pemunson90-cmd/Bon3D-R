import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.dirname(fileURLToPath(import.meta.url));
const read = name => readFile(path.join(root, name), 'utf8');
const [template, style, core, authoring, app, names] = await Promise.all([read('index.html'), read('style.css'), read('core.js'), read('authoring.js'), read('app.js'), readdir(path.join(root, 'samples'))]);
const samples = await Promise.all(names.filter(n => n.endsWith('.json')).sort().map(async file => ({file, layout:JSON.parse(await read('samples/' + file))})));
const safeScript = source => source.replace(/<\/script/gi, '<\\/script');
const html = template.replace('/* WORLDKIT_STYLE */', () => style)
  .replace('/* WORLDKIT_CORE */', () => safeScript(core))
  .replace('/* WORLDKIT_AUTHORING */', () => safeScript(authoring))
  .replace('/* WORLDKIT_SAMPLES */', () => 'globalThis.WorldkitSamples = ' + JSON.stringify(samples).replace(/</g, '\\u003c') + ';')
  .replace('/* WORLDKIT_APP */', () => safeScript(app));
if (/\/\* WORLDKIT_/.test(html)) throw new Error('Unfilled build placeholder');
const target = path.join(root, 'Worldkit.html');
await writeFile(target, html, 'utf8');
console.log('Built prototypes/worldkit/Worldkit.html (' + Buffer.byteLength(html) + ' bytes; ' + samples.length + ' embedded samples)');
console.log('SHA256 ' + createHash('sha256').update(html).digest('hex'));
