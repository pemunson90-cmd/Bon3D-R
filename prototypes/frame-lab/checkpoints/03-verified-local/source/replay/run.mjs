import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { comparePolicies, comparisonCSV, hashText } from './replay.mjs';
import { DEVICE_PROFILES } from '../core/quality.mjs';
import { labPath } from '../scripts/paths.mjs';

const args = process.argv.slice(2);
const flags = {};
for(let i=0;i<args.length;i+=2){
  if(!args[i].startsWith('--')||args[i+1]===undefined)throw new Error('Use --scenario mixed --refresh 60 --seed 1337 --duration 30000 --profile balanced --out evidence/local-run');
  flags[args[i].slice(2)]=args[i+1];
}
for(const key of Object.keys(flags))if(!['scenario','refresh','seed','duration','profile','out','trace'].includes(key))throw new Error(`Unknown option: ${key}`);
// Input trace paths and every output are contained within this prototype.
const stored=flags.trace?JSON.parse(await readFile(labPath(flags.trace),'utf8')):null;
const trace=stored?.trace??stored??undefined;
if(flags.profile&&!Object.hasOwn(DEVICE_PROFILES,flags.profile))throw new Error('Unknown quality envelope.');
if(trace){
  const {hash,...payload}=trace;
  if(hash!==hashText(JSON.stringify(payload)))throw new Error('Stored trace hash does not match its payload.');
  if(![60,90,120].includes(trace.refreshHz)||!Array.isArray(trace.frames)||!trace.frames.length||trace.frames.length>50000)throw new Error('Invalid trace header.');
  let previous=-1;
  for(const frame of trace.frames){
    if(!Number.isFinite(frame.nowMs)||frame.nowMs<previous||frame.nowMs<0||frame.nowMs>trace.durationMs||typeof frame.hidden!=='boolean'||!Number.isFinite(frame.cpuBaseMs)||!Number.isFinite(frame.gpuBaseMs)||frame.cpuBaseMs<0||frame.gpuBaseMs<0)throw new Error('Invalid trace frame.');
    previous=frame.nowMs;
  }
}
const report=comparePolicies({
  scenario:flags.scenario??'mixed',refreshHz:Number(flags.refresh??60),seed:Number(flags.seed??1337),
  durationMs:Number(flags.duration??30000),profile:flags.profile??'balanced',trace,
});
const output=flags.out??'evidence/local-run';
const jsonPath=labPath(output+'.json'),csvPath=labPath(output+'.csv');
// A named receipt is immutable. Choose a fresh --out for another run.
await mkdir(dirname(jsonPath),{recursive:true});
await writeFile(jsonPath,JSON.stringify(report)+'\n',{flag:'wx'});
await writeFile(csvPath,comparisonCSV(report),{flag:'wx'});
console.log(JSON.stringify({json:jsonPath,csv:csvPath,trace:report.trace.hash,deterministic:report.deterministic,results:report.results.map(r=>({mode:r.mode,...r.summary}))},null,2));
