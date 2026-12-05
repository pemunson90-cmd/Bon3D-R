import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {ROOT} from './test-applicability.mjs';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const runRoot = `.applicability-local/proof-${randomUUID()}`;
const childSource = `import {requireReviewedLaunch} from '../../../scripts/test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const [fixture,expectation,marker]=process.argv.slice(2);
writeFileSync(marker,'child entered');
assert.equal(JSON.parse(readFileSync(fixture)).value,JSON.parse(readFileSync(expectation)).equals,'current reviewed assertion');
`;
const receipts=[];
for (const scenario of ['reviewed-pass','stale-fixture','stale-source','stale-expectation','added-input','missing-setup','current-assertion-failure','direct-refusal']) {
  const folder=`${runRoot}/${scenario}`,inputs=`${folder}/inputs`;
  mkdirSync(resolve(ROOT,inputs),{recursive:true});
  writeFileSync(resolve(ROOT,folder,'probe.mjs'),childSource);
  writeFileSync(resolve(ROOT,inputs,'actual.json'),JSON.stringify({value:scenario==='current-assertion-failure'?8:7}));
  writeFileSync(resolve(ROOT,inputs,'expected.json'),JSON.stringify({equals:7}));
  const files={};
  for(const path of ['scripts/test-applicability.mjs',`${folder}/probe.mjs`,`${inputs}/actual.json`,`${inputs}/expected.json`]) files[path]=digest(readFileSync(resolve(ROOT,path)));
  const marker=`${folder}/child-launched.txt`;
  const profile={schema:1,id:scenario,status:'reviewed',node:process.versions.node,
    review:{by:'Bon3D applicability adoption synthetic proof',reason:'Owner-authorized disposable proof only; no game tests approved',expectations:['Fixture value must equal the separately bound expected value 7. The current-failure scenario deliberately supplies 8 and must remain FAIL.'],basis:[`${inputs}/expected.json`]},
    command:{entry:`${folder}/probe.mjs`,args:[`${inputs}/actual.json`,`${inputs}/expected.json`,marker]},
    coverage:['scripts/test-applicability.mjs',`${folder}/probe.mjs`,inputs],files,env:{}};
  if(scenario==='missing-setup') {profile.coverage.push(`${folder}/missing-tool.mjs`);profile.files[`${folder}/missing-tool.mjs`]=digest('declared setup absent');}
  const profilePath=`${folder}/review.json`;writeFileSync(resolve(ROOT,profilePath),JSON.stringify(profile,null,2));
  if(scenario==='stale-source')writeFileSync(resolve(ROOT,folder,'probe.mjs'),childSource+'\n// unreviewed source change\n');
  if(scenario==='stale-fixture')writeFileSync(resolve(ROOT,inputs,'actual.json'),JSON.stringify({value:8}));
  if(scenario==='stale-expectation')writeFileSync(resolve(ROOT,inputs,'expected.json'),JSON.stringify({equals:8}));
  if(scenario==='added-input')writeFileSync(resolve(ROOT,inputs,'unreviewed.json'),'{}');
  const args=scenario==='direct-refusal'?[resolve(ROOT,folder,'probe.mjs'),...profile.command.args]:[resolve(ROOT,'scripts/test-applicability.mjs'),'--profile',profilePath];
  const result=spawnSync(process.execPath,args,{cwd:ROOT,encoding:'utf8',env:{...process.env,BON3D_REVIEWED_LAUNCH:''},shell:false});
  assert.ifError(result.error);
  const lines=result.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
  const last=lines.at(-1), launched=existsSync(resolve(ROOT,marker));
  const expected=scenario==='reviewed-pass'?'PASS':scenario==='current-assertion-failure'?'FAIL':'NOT RUN';
  assert.equal(last.status,expected);assert.equal(result.status,expected==='PASS'?0:expected==='FAIL'?1:2);
  assert.equal(launched,expected!=='NOT RUN');
  if(expected==='FAIL')assert.match(result.stderr,/AssertionError/);
  receipts.push({scenario,status:last.status,exit:result.status,childMarkerExists:launched,childLaunched:last.childLaunched,reason:last.reason?.replaceAll(resolve(ROOT,runRoot),'<synthetic-run>').replaceAll(runRoot,'<synthetic-run>'),assertionError:expected==='FAIL'&&/AssertionError/.test(result.stderr),childExit:last.childExit});
}
const result={scope:'Disposable synthetic fixtures only. No application suite, build, browser, real saves or network.',node:process.versions.node,proofHarnessSha256:digest(readFileSync(resolve(ROOT,'scripts/prove-test-applicability.mjs'))),wrapperSha256:digest(readFileSync(resolve(ROOT,'scripts/test-applicability.mjs'))),receipts};
mkdirSync(resolve(ROOT,'docs/qa/test-applicability'),{recursive:true});
writeFileSync(resolve(ROOT,'docs/qa/test-applicability/synthetic-proof.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
