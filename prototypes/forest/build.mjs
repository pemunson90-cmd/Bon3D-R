// Isolated offline bundler. Never reads the preview Vite config or writes its build directory.
import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, readdirSync, constants } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { SOURCE_REVISION } from './version.mjs';
const root = fileURLToPath(new URL('.', import.meta.url));
const out = join(root, 'output');
const checkpoint=process.argv[2];
if(checkpoint){
  if(!/^[a-z0-9-]+$/.test(checkpoint))throw new Error('Use a plain checkpoint name.');
  if(existsSync(join(root,'checkpoints',`${checkpoint}.html`)))throw new Error('Checkpoint exists. Choose a new name; preserved milestones are never overwritten.');
}
await build({configFile:false,root,base:'./',build:{outDir:out,emptyOutDir:false,target:'es2022',assetsInlineLimit:10000000,chunkSizeWarningLimit:5000,rollupOptions:{output:{inlineDynamicImports:true}}}});
let html = readFileSync(join(out,'index.html'),'utf8');
html = html.replace(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g,(_,src)=>`<script type="module">${readFileSync(resolve(out,src),'utf8').replace(/<\/script/gi,'<\\/script')}</script>`);
html = html.replace(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g,(_,src)=>`<style>${readFileSync(resolve(out,src),'utf8')}</style>`);
if (/<(?:script|link)\b[^>]*(?:src|href)="\.\//.test(html)) throw new Error('External asset reference remains.');
html = html.replace('</head>',`<!-- Bundled three.js 0.187.0 license\n${readFileSync(join(root,'THREE-LICENSE.txt'),'utf8').replace(/--/g,'- -')}\n-->\n</head>`);
const artifact=join(root,'Mourning-Wood.html');
writeFileSync(artifact,html);
const sha=createHash('sha256').update(html).digest('hex');
mkdirSync(join(root,'evidence'),{recursive:true});
const sourceFiles=['index.html','style.css','THREE-LICENSE.txt',...readdirSync(root).filter(name=>name.endsWith('.mjs')&&!name.startsWith('verify-'))];
const sources=Object.fromEntries(sourceFiles.map(name=>[name,createHash('sha256').update(readFileSync(join(root,name))).digest('hex')]));
writeFileSync(join(root,'evidence','build.json'),JSON.stringify({artifact:'prototypes/forest/Mourning-Wood.html',bytes:Buffer.byteLength(html),sha256:sha,builtAt:new Date().toISOString(),sourceRevision:SOURCE_REVISION,offline:true,sources},null,2)+'\n');
if (checkpoint) {mkdirSync(join(root,'checkpoints'),{recursive:true});copyFileSync(artifact,join(root,'checkpoints',`${checkpoint}.html`),constants.COPYFILE_EXCL);}
console.log(`Offline forest: ${Buffer.byteLength(html)} bytes, SHA256 ${sha}`);
