// Named local preservation only. Existing checkpoint directories are never overwritten.
import { mkdir, readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
const root = path.dirname(fileURLToPath(import.meta.url));
const name = process.argv[2];
if (!name || !/^[a-z0-9][a-z0-9-]{2,90}$/.test(name)) throw new Error('Supply a unique lowercase checkpoint name.');
const target = path.join(root, 'checkpoints', name);
await mkdir(path.join(root,'checkpoints'),{recursive:true});
await mkdir(target);
const files = [];
async function preserve(relative = '') {
  const entries = await readdir(path.join(root,relative),{withFileTypes:true});
  for(const entry of entries){
    if(entry.name==='checkpoints' || entry.name.endsWith('.zip'))continue;
    const rel=path.join(relative,entry.name),dest=path.join(target,'source',rel);
    if(entry.isDirectory()){await mkdir(dest,{recursive:true});await preserve(rel);}
    else if(entry.isFile()){
      await mkdir(path.dirname(dest),{recursive:true});await copyFile(path.join(root,rel),dest);
      const content=await readFile(dest);files.push({path:rel.replaceAll('\\','/'),bytes:content.length,sha256:createHash('sha256').update(content).digest('hex')});
    }
  }
}
await preserve();
await copyFile(path.join(root,'fieldbook.html'),path.join(target,'fieldbook.html'));
await writeFile(path.join(target,'manifest.json'),JSON.stringify({name,files},null,2)+'\n');
console.log(`Preserved ${files.length} files and standalone artifact in checkpoints/${name}`);
