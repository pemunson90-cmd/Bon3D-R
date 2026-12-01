// Offline build, using only Node built-ins. No package install, server or game build required.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const modules=['world.mjs','sim.mjs','camera.mjs','orientation.mjs','renderer.mjs','input.mjs','replay.mjs','app.mjs'];
const chunks=modules.map(name=> {
  const source=readFileSync(join(root,name),'utf8');
  const names=[...source.matchAll(/export\s+(?:function|class|const|let)\s+([\w$]+)/g)].map(m=>m[1]);
  let body=source.replace(/^import\s+\{([^}]+)\}\s+from\s+['"]\.\/([^'"]+)['"];?\s*$/gm,(_,imports,path)=>`const {${imports}} = MODULES[${JSON.stringify(path)}];`);
  body=body.replace(/\bexport\s+(?=(?:function|class|const|let)\b)/g,'');
  if(/^\s*(import|export)\s/m.test(body))throw new Error('Unsupported module syntax: '+name);
  return `MODULES[${JSON.stringify(name)}]=(()=>{\n${body}\nreturn {${names.join(',')}};\n})();`;
});
const js=`'use strict';\nconst MODULES={};\n${chunks.join('\n')}`;
// Parse before packaging. Browser APIs are only invoked when the artifact is opened.
new Function(js);
const css=readFileSync(join(root,'style.css'),'utf8');
const template=readFileSync(join(root,'index.template.html'),'utf8');
const html=template.replace('/* INLINE_STYLE */',()=>css).replace('/* INLINE_SCRIPT */',()=>js.replace(/<\/script/gi,'<\\/script'));
if(/(?:src|href)=["'](?:https?:|\/\/)/i.test(html))throw new Error('External dependency in artifact');
writeFileSync(join(root,'Camera-Lab.html'),html);
mkdirSync(join(root,'evidence'),{recursive:true});
const manifest={artifact:'prototypes/camera-lab/Camera-Lab.html',bytes:Buffer.byteLength(html),sha256:createHash('sha256').update(html).digest('hex'),sourceFiles:[...modules,'style.css','index.template.html','build.mjs']};
writeFileSync(join(root,'evidence','build.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify(manifest,null,2));
