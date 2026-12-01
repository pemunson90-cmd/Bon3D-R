// Packaging validation only. Does not start a browser or execute game code.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
const base=new URL('../',import.meta.url), html=readFileSync(new URL('Atlas69.html',base),'utf8');
const receipt=JSON.parse(readFileSync(new URL('evidence/build.json',base),'utf8'));
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,'One bundled inline executable');
new Script(scripts[0][1],{filename:'Atlas69.html:inline'});
assert.equal(/<(?:script|link)[^>]+(?:src|href)=/i.test(html),false,'No external script or stylesheet');
assert.equal(/@import\s|url\(\s*["']?https?:/i.test(html),false,'No external CSS import or asset');
assert.equal(html.includes('INLINE_SCRIPT'),false);assert.equal(html.includes('INLINE_STYLE'),false);
assert.ok(html.includes('Permission is hereby granted, free of charge'),'Embedded MIT license');
assert.equal(createHash('sha256').update(html).digest('hex'),receipt.sha256,'Artifact matches build receipt');
for(const [file,hash] of Object.entries(receipt.sourceHashes))assert.equal(createHash('sha256').update(readFileSync(new URL(file,base))).digest('hex'),hash,`${file} matches packaged source`);
const modules=['denile','industrial','appetit','beyond'];
const worlds=await Promise.all(modules.map(id=>import(new URL(`src/worlds/${id}.js`,base))));
assert.deepEqual(worlds.map(w=>w.default.number),[6,7,8,9]);
for(const {default:w} of worlds){
  assert.equal(w.pickups.filter(p=>!p.optional&&!p.quest).length,3);
  assert.equal(w.pickups.filter(p=>p.quest==='leg2').length,2);
  assert.ok(w.leg2?.entryFlag&&w.leg2.completeFlag,'Second-leg state contract');
  const entry=w.interactables.find(i=>i.flag===w.leg2.entryFlag);
  const quest=w.interactables.find(i=>i.kind==='quest'&&i.flag===w.leg2.completeFlag);
  assert.ok(entry.requires.includes('core-clear'),'First errand gates the local favor');
  assert.ok(w.leg2.pickupIds.every(id=>quest.requires.includes(id)&&w.pickups.some(p=>p.id===id&&p.quest)),'Quest items actually gate outcome');
  assert.ok(w.surfaces.some(s=>s.requires===w.leg2.completeFlag),'Quest unlocks tangible return geometry');
  assert.equal(new Set(w.surfaces.map(s=>s.id)).size,w.surfaces.length);
  assert.ok(w.interactables.some(i=>i.kind==='return'));assert.ok(w.interactables.some(i=>i.kind==='goal'));
}
let authoredFiles=0;
function scan(directory){for(const entry of readdirSync(new URL(directory,base),{withFileTypes:true})){const file=directory+entry.name;if(entry.isDirectory()){if(!['vendor','checkpoints'].includes(entry.name))scan(file+'/');}else if(/\.(js|mjs|md|css)$/.test(file)){assert.equal(readFileSync(new URL(file,base),'utf8').includes(String.fromCharCode(8212)),false,`No authored em dash in ${file}`);authoredFiles++;}}}
scan('');
const result={at:new Date().toISOString(),pass:true,build:receipt.build,artifactBytes:Buffer.byteLength(html),sha256:receipt.sha256,inlineScriptSyntax:'pass',externalScriptsAndStyles:0,embeddedLicense:true,sourceHashesVerified:Object.keys(receipt.sourceHashes).length,authoredFilesChecked:authoredFiles,worldNumbers:[6,7,8,9],rendered:false};
writeFileSync(new URL('evidence/package-check-candidate2.json',base),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
