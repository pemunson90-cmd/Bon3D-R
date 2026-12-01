import {readdir,readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.dirname(fileURLToPath(import.meta.url));
const milestone=process.argv[2];
if(!/^milestone-[1-9][0-9]*(?:-recovery)?$/.test(milestone||''))throw new Error('Supply milestone-N. Existing checkpoints are never overwritten.');
const dir=path.join(root,'checkpoints');await mkdir(dir,{recursive:true});
const existing=await readdir(dir);if(existing.some(n=>n.startsWith(milestone+'-')))throw new Error('Checkpoint name already exists; choose a new milestone.');
const files=[];
async function walk(folder,prefix=''){for(const entry of await readdir(folder,{withFileTypes:true})){if(!prefix&&entry.name==='checkpoints')continue;const rel=prefix+entry.name;if(entry.isDirectory())await walk(path.join(folder,entry.name),rel+'/');else if(entry.isFile())files.push(rel);}}
await walk(root);files.sort();
const manifest={milestone,files:[]},entries=[],central=[];let offset=0;
function crc32(bytes){let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;}
for(const file of files){
  const bytes=await readFile(path.join(root,file)),name=Buffer.from(file),crc=crc32(bytes);
  manifest.files.push({path:'prototypes/worldkit/'+file,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  // Stored ZIP entries use fixed DOS timestamps and preserve the subtree's relative directories.
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50);local.writeUInt16LE(20,4);local.writeUInt16LE(0x800,6);local.writeUInt16LE(33,12);local.writeUInt32LE(crc,14);local.writeUInt32LE(bytes.length,18);local.writeUInt32LE(bytes.length,22);local.writeUInt16LE(name.length,26);
  const record=Buffer.alloc(46);record.writeUInt32LE(0x02014b50);record.writeUInt16LE(20,4);record.writeUInt16LE(20,6);record.writeUInt16LE(0x800,8);record.writeUInt16LE(33,14);record.writeUInt32LE(crc,16);record.writeUInt32LE(bytes.length,20);record.writeUInt32LE(bytes.length,24);record.writeUInt16LE(name.length,28);record.writeUInt32LE(offset,42);
  entries.push(local,name,bytes);central.push(record,name);offset+=local.length+name.length+bytes.length;
}
const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16);
const archive=path.join(dir,milestone+'-source.zip');
await writeFile(archive,Buffer.concat([...entries,directory,end]),{flag:'wx'});
await writeFile(path.join(dir,milestone+'-sha256.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log('Preserved '+files.length+' files in '+path.relative(path.dirname(root),archive));
