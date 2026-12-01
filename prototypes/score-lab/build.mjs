import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
const root = dirname(fileURLToPath(import.meta.url));
const names = ['motifs.mjs', 'arrangement.mjs', 'transport.mjs', 'synth.mjs', 'app.mjs'];
let code = '';
for (const name of names) {
  let source = await readFile(join(root, name), 'utf8');
  source = source.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '').replace(/^export\s+(?=(?:const|let|class|function|async function)\b)/gm, '');
  code += '\n// Module: ' + name + '\n' + source + '\n';
}
new vm.Script('(function(){\n' + code + '\n})()', { filename: 'score-lab-packed.js' });
const template = await readFile(join(root, 'index.html'), 'utf8');
const css = await readFile(join(root, 'style.css'), 'utf8');
const packed = template.replace('<!-- INLINE_STYLE -->', '<style>\n' + css + '\n</style>').replace('<!-- INLINE_SCRIPT -->', '<script>\n(() => {\n' + code.replace(/<\/script/gi, '<\\/script') + '\n})();\n</script>');
if (/\b(?:src|href)=["']https?:|\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/i.test(packed)) throw new Error('Offline artifact contains a network reference.');
await writeFile(join(root, 'score-lab.html'), packed);
await mkdir(join(root, 'evidence'), { recursive: true });
const receipt = { artifact: 'score-lab.html', bytes: Buffer.byteLength(packed), sha256: createHash('sha256').update(packed).digest('hex'), modules: names, offline: true, syntax: 'pass', browserObserved: false };
await writeFile(join(root, 'evidence/build.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
