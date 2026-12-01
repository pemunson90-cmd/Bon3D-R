import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { LiveSession } from '../ui/session.mjs';
import { responseState } from '../scene/visual-profile.mjs';
import { labPath } from '../scripts/paths.mjs';

const checks=[];
const session=new LiveSession({mode:'fixed30'});
session.complete(session.frame(0),.2,.2);
session.pulse(1);session.pulse(2);
const held=session.frame(1000/60);assert.equal(held.render,false);assert.equal(held.response.sequence,2);
session.pulse(20);const shown=session.frame(1000/30);assert.equal(shown.render,true);
session.complete(shown,1,1000/30+1);
assert.deepEqual(session.inputs.map(input=>input.status),['coalesced-before-tick','coalesced-before-submit','submitted']);
assert.equal(session.summary().coalescedInputs,2);assert.equal(session.summary().submittedInputs,1);
assert.equal(shown.response.sequence,3);
checks.push({question:'Do rapid latest-value inputs coalesce honestly at tick and render boundaries?',passed:true,statuses:session.inputs.map(input=>input.status),submittedSequence:shown.response.sequence});

session.pulse(35);session.setPaused(true,36);assert.equal(session.inputs.at(-1).status,'suspended');
assert.equal(session.pulse(40),null);assert.equal(session.frame(4000),null);
session.setPaused(false,5000);const resumed=session.frame(5000);assert.equal(resumed.steps,0);assert.equal(resumed.response.sequence,3);
const oldState={sequence:3,value:1,changedAt:1};
assert.equal(responseState(oldState,{sequence:3,value:-1},10),oldState);
const cleared=responseState(oldState,{sequence:0,value:0},0);assert.equal(cleared.sequence,0);assert.equal(cleared.value,0);
session.setVisible(false,5001);assert.equal(session.pulse(5002),null);session.setVisible(true,9000);assert.equal(session.frame(9000).steps,0);
checks.push({question:'Do pause/hide discard pending markers without stale response or catchup, and can the scene latch reset?',passed:true,pendingStatus:session.inputs.at(-1).status,resumeSequence:resumed.response.sequence});

const sources={};for(const path of ['ui/session.mjs','scene/visual-profile.mjs','verification/live-input.mjs'])sources[path]=createHash('sha256').update(await readFile(labPath(path))).digest('hex');
const receipt={command:'node prototypes/frame-lab/verification/live-input.mjs',node:process.version,evidence:'Pure Node state and latch checks. No DOM, browser, GPU or physical input observation.',checks,sources};
await writeFile(labPath('evidence/live-input-v04.json'),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify(receipt,null,2));
