// Local installed Vite only. Never touches the main preview or production output.
import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
const root=fileURLToPath(new URL('.',import.meta.url));
await build({configFile:false,root,base:'./',build:{outDir:join(root,'dist'),emptyOutDir:false,target:'es2022',chunkSizeWarningLimit:3500,assetsInlineLimit:10000000,rollupOptions:{output:{inlineDynamicImports:true}}}});
let html=readFileSync(join(root,'dist/index.html'),'utf8');let inlined=0;
html=html.replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,(_m,src)=>{inlined++;return `<script type="module">\n${readFileSync(resolve(root,'dist',src),'utf8').replace(/<\/script/gi,'<\\/script')}\n</script>`;});
html=html.replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_m,src)=>{inlined++;return `<style>\n${readFileSync(resolve(root,'dist',src),'utf8')}\n</style>`;});
if(inlined!==2||/(?:src|href)="\.\/assets\//.test(html))throw new Error('Offline asset packing incomplete.');
const threeLicense=readFileSync(resolve(root,'../../node_modules/three/LICENSE'),'utf8');
html=html.replace('</body>',`<!-- Bundled Three.js 0.187.0 license:\n${threeLicense.replace(/-->/g,'-- >')}\n-->\n</body>`);
mkdirSync(join(root,'build'),{recursive:true});
const out=join(root,'build/Bon3D-R-Atlas35.html');writeFileSync(out,html);
const bytes=Buffer.byteLength(html),sha256=createHash('sha256').update(html).digest('hex');
const receipt={identity:'atlas35.3',date:'2026-12-01',artifact:'build/Bon3D-R-Atlas35.html',bytes,sha256,sourceScope:'prototypes/atlas35 only',worlds:[3,4,5],externalAssets:0};
writeFileSync(join(root,'build/receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
