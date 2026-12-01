// Compare accepted candidate source ancestry, not only a version label.
// This is data/packaging inspection, not browser or device observation.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const baseline='4fc8e8204f396ee8ffe7292b256a0613dcb1576f';
const worlds=[];
for(const id of ['denile','industrial','appetit','beyond']){
  const source=execFileSync('git',['show',`${baseline}:prototypes/atlas69/src/worlds/${id}.js`],{encoding:'utf8'});
  const before=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
  const after=(await import(new URL(`../src/worlds/${id}.js`,import.meta.url))).default;
  for(const key of ['surfaces','pickups','interactables'])for(const old of before[key])assert.deepEqual(after[key].find(item=>item.id===old.id),old,`${id}: preserve original ${key} ${old.id}`);
  assert.deepEqual(after.spawn,before.spawn);
  const b=before.bounds,a=after.bounds;
  assert.ok(a.minX<=b.minX&&a.minZ<=b.minZ&&a.maxX>=b.maxX&&a.maxZ>=b.maxZ,'Expanded bounds contain original area');
  const unknown=[];const flags=new Set(['core-clear',...after.surfaces.filter(s=>s.kind==='metal').map(s=>s.id),...after.interactables.filter(i=>i.flag).map(i=>i.flag)]);
  for(const shape of [...after.surfaces,...after.pickups])if(shape.requires&&!flags.has(shape.requires))unknown.push(shape.requires);
  assert.deepEqual(unknown,[],'No geometry or pickup with an unproducible flag');
  worlds.push({id,originalSurfaces:before.surfaces.length,currentSurfaces:after.surfaces.length,originalItems:before.pickups.length,currentItems:after.pickups.length,originalBounds:before.bounds,currentBounds:after.bounds,originalGameplayDescriptorsPreserved:true});
}
const path=new URL('../checkpoints/atlas69-before-second-legs-20261201/Atlas69.html',import.meta.url);
const hash=createHash('sha256').update(readFileSync(path)).digest('hex');
assert.equal(hash,'cc730e2e29ab4d0332fef51f2de268ecb63410798c214a2168b2abceb0c80799','Named baseline HTML untouched');
const report={at:new Date().toISOString(),pass:true,baseline,baselineArtifactHash:hash,worlds,method:'Original authored data compared to candidate commit; no runtime rendering'};
writeFileSync(new URL('./preservation-check.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
