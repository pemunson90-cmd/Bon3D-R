// Explicit candidate-only verification. No hooks and no existing preview suites.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const date=new Date().toISOString(),folder=`check-${date.replace(/[:.]/g,'-')}`;
const evidence=join(root,'evidence',folder);mkdirSync(evidence,{recursive:true});
const checks=[['interaction',['evidence/interaction-probe.mjs']],['quays',['evidence/quays-probe.mjs']],['ui',['--experimental-vm-modules','evidence/ui-probe.mjs']],['scene',['evidence/scene-probe.mjs']]];
const results=[];
for(const [name,args] of checks){
  const result=spawnSync(process.execPath,args,{cwd:root,encoding:'utf8'});
  const output=(result.stdout||'')+(result.stderr||'')+(result.error?String(result.error):'');
  writeFileSync(join(evidence,`${name}.txt`),output);
  results.push({name,exitCode:result.status,passed:result.status===0,output:`evidence/${folder}/${name}.txt`});
  console.log(`${name}: ${result.status===0?'PASS':'FAIL'}\n${output}`);
}
const hashes=Object.fromEntries(readdirSync(join(root,'src')).sort().map(name=>[name,createHash('sha256').update(readFileSync(join(root,'src',name))).digest('hex')]));
const report={date,node:process.version,scope:'Explicit Necropolis-only interaction, UI logic and CPU scene checks. No browser/GPU/audio/device observation.',results,sourceHashes:hashes};
writeFileSync(join(root,'evidence/latest-verification.json'),JSON.stringify(report,null,2)+'\n');
process.exitCode=results.every(r=>r.passed)?0:1;
