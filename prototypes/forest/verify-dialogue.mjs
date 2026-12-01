// Bounded selector/simulation consistency check. Fixtures isolate dialogue transitions.
// This does not prove the travel route, aerial challenge, browser focus or device input.
import assert from 'node:assert/strict';
import { createState, step, getPrompt, chooseLore, serialize, restore } from './sim.mjs';
import { GROVE, terrainHeight, surfacesAt, GROVE_RETURN_PATH } from './layout.mjs';
import { getGroveDialogue } from './grove-content.mjs';

const s = createState();
const observations = [];
function open(state = s) {
  // Declared near-NPC fixture: only the real interact and choose functions mutate dialogue.
  Object.assign(state.player, {
    x: GROVE.npc.x, z: GROVE.npc.z, y: terrainHeight(GROVE.npc.x, GROVE.npc.z),
    vx: 0, vy: 0, vz: 0, grounded: true, surface: 'ground',
  });
  assert.equal(getPrompt(state)?.id, 'grove-talk');
  step(state, { interact: true });
  assert.equal(state.grove.dialogue, true);
  return getGroveDialogue(state);
}
function pick(id, state = s) {
  const page = getGroveDialogue(state);
  assert(page.choices.some(choice => choice.id === id), `${page.id} must expose ${id}`);
  assert.equal(chooseLore(state, id), true, `${id} must be accepted by simulation`);
  observations.push({ page: page.id, action: id, reward: state.grove.choice, reconsidering: !!state.grove.reconsidering });
}
function bridgePresent(state = s) {
  const p = GROVE_RETURN_PATH[1];
  return surfacesAt(p.x, p.z, state).some(surface => surface.id === 'grove-bridge');
}

assert.equal(open().id, 'grove-intro');
pick('leave');
assert.equal(s.flags.groveAccepted, false, 'declining does not accept the request');
assert.equal(s.grove.dialogue, false);
assert.equal(open().id, 'grove-intro');
pick('accept');
assert.equal(s.flags.groveAccepted, true);
assert.equal(s.grove.dialogue, false);
assert.equal(open().id, 'grove-accepted');
assert.equal(chooseLore(s, 'bridge'), false, 'reward choice is blocked before echo recovery');
pick('leave');

// Declared failed-attempt fixture checks guidance without rerunning the aerial route evidence.
s.grove.attempts = 1;
assert.equal(open().id, 'grove-retry');
pick('retry');
assert.equal(s.grove.dialogue, false);
assert.equal(s.flags.groveComplete, false);

// Declared completed-quest fixture isolates the choice lifecycle from the traversal proof.
s.flags.groveComplete = true;
s.grove.ring = 3;
assert.equal(open().id, 'grove-echo');
pick('leave');
assert.equal(s.grove.choice, 'none', 'deferring the decision selects no reward');
assert.equal(s.flags.groveComplete, true, 'deferring keeps the recovered echo');
assert.equal(open().id, 'grove-echo');
pick('bridge');
assert.equal(bridgePresent(), true, 'bridge choice has a real walking surface');
assert.equal(open().id, 'grove-bridge');
pick('rechoose');
assert.equal(s.grove.choice, 'bridge', 'browsing leaves the chosen bridge active');
assert.equal(bridgePresent(), true);
assert.equal(getGroveDialogue(s).id, 'grove-echo', 'reconsidering exposes the decision page');
pick('leave');
assert.equal(!!s.grove.reconsidering, false, 'cancel closes transient reconsideration');
assert.equal(bridgePresent(), true, 'cancel preserves the bridge');
assert.equal(open().id, 'grove-bridge', 'reopening after cancel returns to bridge revisit');
pick('rechoose');

const resumed = restore(serialize(s));
assert.equal(resumed.grove.choice, 'bridge');
assert.equal(!!resumed.grove.reconsidering, false, 'save/restore does not retain a decision menu');
assert.equal(resumed.grove.dialogue, false);
assert.equal(bridgePresent(resumed), true);

pick('memorial');
assert.equal(s.grove.choice, 'memorial');
assert.equal(bridgePresent(), false, 'the selected effects remain exclusive');
assert.equal(open().id, 'grove-memorial');
pick('rechoose');
assert.equal(s.grove.choice, 'memorial', 'browsing preserves the memorial selection');
assert.equal(getGroveDialogue(s).id, 'grove-echo');
pick('leave');
assert.equal(s.grove.choice, 'memorial');
assert.equal(open().id, 'grove-memorial');
pick('rechoose');
pick('bridge');
assert.equal(bridgePresent(), true, 'either reward can be selected again');
assert.equal(s.flags.groveComplete, true);

console.log(JSON.stringify({
  result: 'PASS', scope: 'Grove dialogue selector and real simulation choice lifecycle',
  fixtureDisclosure: 'Near-NPC placement, failed-attempt state and recovered-echo state are fixtures. This is not traversal or browser evidence.',
  transitions: observations,
}, null, 2));
