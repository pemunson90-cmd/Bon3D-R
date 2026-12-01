import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root = new URL('./',import.meta.url);
let html = await readFile(new URL('index.html',root),'utf8');
const css = await readFile(new URL('style.css',root),'utf8');
html = html.replace('<link rel="stylesheet" href="style.css">',()=>`<style>${css}</style>`);
for (const name of ['core.js','app.js']) {
  const source = await readFile(new URL(name,root),'utf8');
  if (/<\/script/i.test(source)) throw new Error('Inline script terminator in source.');
  html = html.replace(`<script src="${name}"></script>`,()=>`<script>${source}</script>`);
}
if (/<(?:script|link)[^>]+(?:src|href)=/.test(html)) throw new Error('External source remains.');
await mkdir(new URL('output/',root),{recursive:true});
const out = new URL('output/Quest-Lab.html',root);
await writeFile(out,html);
const hash = createHash('sha256').update(html).digest('hex');
await writeFile(new URL('output/SHA256SUMS.txt',root),`${hash}  Quest-Lab.html\n`);
console.log(JSON.stringify({output:fileURLToPath(out),bytes:Buffer.byteLength(html),sha256:hash},null,2));
