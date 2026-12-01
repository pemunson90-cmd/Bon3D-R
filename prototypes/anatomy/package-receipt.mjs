// Static package validation only. It parses the script but never executes a browser.
import {readFile,writeFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const base=new URL('./',import.meta.url);
const text=await readFile(new URL('Bon3D-R-Anatomy-Lab.html',base),'utf8');
const scripts=[...text.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==1)throw Error('Expected one inline script');
try{new vm.Script(scripts[0][1],{filename:'Anatomy-Lab-inline.js'});}catch(error){console.error('Inline package syntax failed: '+error.message);process.exit(1);}
if(/<(?:script|link|img|audio|video)[^>]+(?:src|href)=["'][^"']+/i.test(text))throw Error('External HTML asset reference');
if(text.includes('<!--STYLE-->')||text.includes('<!--SCRIPT-->'))throw Error('Unfilled pack placeholders');
const shell=await readFile(new URL('shell.html',base),'utf8');
const ids=new Set([...shell.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const app=await readFile(new URL('app.mjs',base),'utf8');
for(const m of app.matchAll(/\$\('([^']+)'\)/g))if(!ids.has(m[1]))throw Error('Missing app element '+m[1]);
const files={};
for(const name of (await readdir(base)).filter(f=>/\.(mjs|html|css|md)$/.test(f)).sort()){
  const content=await readFile(new URL(name,base));
  if(name!=='Bon3D-R-Anatomy-Lab.html'&&content.toString().includes('\u2014'))throw Error('New em dash in '+name);
  files[name]={bytes:content.length,sha256:createHash('sha256').update(content).digest('hex')};
}
const receipt={at:new Date().toISOString(),checks:['One inline script parsed without execution','No external HTML asset references','No unfilled placeholders','App DOM IDs present in shell','No em dashes in new authored top-level files'],scope:'Static package checks only. No browser, WebGL, audio or device was exercised.',files};
await writeFile(new URL('evidence/package.json',base),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({checks:receipt.checks,artifact:files['Bon3D-R-Anatomy-Lab.html']},null,2));
