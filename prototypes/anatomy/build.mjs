// Offline packer. Reads an already installed local bundler; never installs dependencies.
import {readFile,writeFile,mkdir,access} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {dirname,resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const root=dirname(fileURLToPath(import.meta.url));
const candidates=[process.env.ANATOMY_ROLLDOWN,resolve(root,'../../node_modules/rolldown/dist/index.mjs'),resolve(root,'../../../Bon3D-R-astra-world-20261201/node_modules/rolldown/dist/index.mjs')].filter(Boolean);
let tool;for(const c of candidates){try{await access(c);tool=c;break;}catch{}}
if(!tool)throw new Error('No installed Rolldown found. Set ANATOMY_ROLLDOWN to an existing local rolldown/dist/index.mjs. Do not fetch packages. The checked-in HTML already works offline.');
const {rolldown}=await import(pathToFileURL(tool).href);
const bundle=await rolldown({input:join(root,'app.mjs'),onwarn:w=>{if(w.code!=='EVAL')console.warn(w.message);}});
const output=await bundle.generate({format:'iife',minify:true,codeSplitting:false});await bundle.close();
const js=output.output.filter(o=>o.type==='chunk').map(o=>o.code).join('\n');
if(output.output.filter(o=>o.type==='chunk').length!==1)throw new Error('Offline output must be exactly one script.');
const [shell,css,license]=await Promise.all(['shell.html','style.css','vendor/THREE-LICENSE.txt'].map(n=>readFile(join(root,n),'utf8')));
// Replacement callbacks preserve literal dollar sequences in bundled shader/regex strings.
const html=shell.replace('<!--STYLE-->',()=>`<style>${css}</style>`).replace('<!--SCRIPT-->',()=>`<!-- Three.js license: ${license.replaceAll('--','- -')} -->\n<script>${js.replace(/<\/script/gi,'<\\/script')}</script>`);
if(/<(?:script|link)[^>]+(?:src|href)=["'](?:https?:|\.\/)/i.test(html))throw new Error('Unexpected external dependency.');
const packedScripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(packedScripts.length!==1)throw new Error('Expected one inline script after packing.');
try{new vm.Script(packedScripts[0][1],{filename:'Anatomy-Lab-packed.js'});}catch(e){throw new Error('Packed script does not parse: '+e.message);}
const out=join(root,'Bon3D-R-Anatomy-Lab.html');await writeFile(out,html);
const receipt={artifact:'Bon3D-R-Anatomy-Lab.html',bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex'),builtAt:new Date().toISOString(),bundler:tool,network:false};
await mkdir(join(root,'evidence'),{recursive:true});await writeFile(join(root,'evidence/build.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
