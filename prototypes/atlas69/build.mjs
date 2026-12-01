// Uses an existing local Rolldown installation. Does not install or fetch anything.
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BUILD_ID } from './src/build-info.js';
const base = dirname(fileURLToPath(import.meta.url));
const supplied = process.argv[2] || process.env.ATLAS69_ROLLDOWN;
const tool = supplied ? resolve(supplied) : resolve(base, '../../node_modules/rolldown/dist/index.mjs');
const { rolldown } = await import(pathToFileURL(tool).href);
const bundle = await rolldown({ input: join(base,'src/main.js'), treeshake: true });
const { output } = await bundle.generate({ format:'iife', name:'Atlas69', minify:true, codeSplitting:false });
const chunk = output.find(x=>x.type==='chunk');
if(!chunk || output.filter(x=>x.type==='chunk').length!==1) throw new Error('Expected one self-contained script.');
let html = await readFile(join(base,'shell.html'),'utf8');
const css = await readFile(join(base,'style.css'),'utf8');
html = html.replaceAll('{{BUILD_ID}}',BUILD_ID).replace('/* INLINE_STYLE */',()=>css).replace('/* INLINE_SCRIPT */',()=>chunk.code.replace(/<\/script/gi,'<\\/script'));
const license = await readFile(join(base,'vendor/THREE-LICENSE.txt'),'utf8');
html = html.replace('<head>',()=>`<head>\n<!-- Bundled Three.js 0.187.0 license:\n${license.replace(/-->/g,'-- >')}\n-->\n`);
if(/<(?:script|link)[^>]+(?:src|href)=/i.test(html)) throw new Error('External executable asset remains.');
await writeFile(join(base,'Atlas69.html'),html);
await mkdir(join(base,'evidence'),{recursive:true});
const hash = createHash('sha256').update(html).digest('hex');
const sourceHashes = {};
async function fingerprint(relative) {
  const entries=await readdir(join(base,relative),{withFileTypes:true});
  for(const entry of entries){const name=relative+'/'+entry.name;if(entry.isDirectory())await fingerprint(name);else sourceHashes[name]=createHash('sha256').update(await readFile(join(base,name))).digest('hex');}
}
await fingerprint('src');await fingerprint('vendor');
for(const file of ['shell.html','style.css','build.mjs'])sourceHashes[file]=createHash('sha256').update(await readFile(join(base,file))).digest('hex');
const receipt = { build:BUILD_ID, builtAt:new Date().toISOString(), bytes:Buffer.byteLength(html), sha256:hash, worlds:[6,7,8,9], legsPerWorld:2, bundler:'installed local Rolldown 1.3.4', networkDependencies:0, renderingObserved:false, sourceHashes };
await writeFile(join(base,'evidence/build.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({...receipt,sourceHashes:`${Object.keys(sourceHashes).length} source/dependency hashes in evidence/build.json`},null,2));
await bundle.close();
