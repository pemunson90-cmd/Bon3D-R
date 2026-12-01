import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.dirname(fileURLToPath(import.meta.url));
const files = (await readdir(path.join(root, 'data'))).filter(f => f.endsWith('.json')).sort();
const bank = { npcs: [], scenes: [] };
for (const file of files) { const part = JSON.parse(await readFile(path.join(root, 'data', file), 'utf8')); bank.npcs.push(...part.npcs); bank.scenes.push(...part.scenes); }
const read = name => readFile(path.join(root, name), 'utf8');
let html = await read('shell.html');
for (const [key, value] of Object.entries({ CSS: await read('style.css'), DATA: `globalThis.DIALOGUE_BANK=${JSON.stringify(bank).replaceAll('<','\\u003c')};`, ENGINE: await read('engine.js'), UI: await read('ui.js') })) html = html.replace(`@@${key}@@`, () => value);
await writeFile(path.join(root, 'fieldbook.html'), html);
await mkdir(path.join(root, 'evidence'), { recursive: true });
const receipt = { artifact: 'fieldbook.html', bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex'), npcs: bank.npcs.length, scenes: bank.scenes.length, barks: bank.npcs.reduce((n, a) => n + a.barks.length, 0), files };
await writeFile(path.join(root, 'evidence', 'build.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
