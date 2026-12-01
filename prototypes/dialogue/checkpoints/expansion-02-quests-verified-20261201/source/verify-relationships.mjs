// Verify relationship aftermath using the quest board's recorded conversation paths.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { loadBank } from './bank-loader.mjs';
import './engine.js';

const { Runner, matches, questView, get } = globalThis.DialogueCore;
const { bank, files } = await loadBank();
const read = name => readFile(new URL(name, import.meta.url), 'utf8');
const outcomesText = await read('./evidence/quest-outcome-paths.json');
const branchesText = await read('./evidence/quest-branch-witnesses.json');
const outcomes = JSON.parse(outcomesText);
const branches = JSON.parse(branchesText);
const quests = new Map(bank.quests.map(q => [q.id, q]));
const flagInfo = new Map(bank.quests.flatMap(q => q.flags.map(f => ['flags.' + f.id, { ...f, quest: q.id }])));
const extensions = [];
for (const file of files) {
  const { npcExtensions = [] } = JSON.parse(await read('./data/' + file));
  for (const resident of npcExtensions) {
    for (const bark of resident.barks) {
      const relationshipRules = (bark.when || []).filter(rule => flagInfo.get(rule.path)?.kind === 'relationship');
      assert.ok(relationshipRules.length, bark.id + ' extension lacks a declared relationship prerequisite');
      const linked = new Set(relationshipRules.map(rule => flagInfo.get(rule.path).quest));
      assert.equal(linked.size, 1, bark.id + ' needs evidence across multiple quests');
      extensions.push({ npc: resident.id, bark, quest: [...linked][0] });
    }
  }
}
assert.ok(extensions.length, 'No relationship extensions found');

const states = new Map(bank.quests.map(q => [q.id, []]));
const seenStates = new Set();
const decisions = new Map();
let replayed = 0;

function recordState(run, path, count) {
  const key = JSON.stringify([path.quest, run.state]);
  if (seenStates.has(key)) return;
  seenStates.add(key);
  states.get(path.quest).push({
    save: run.save(), path: path.outcome || path.edge, count,
    outcome: questView(quests.get(path.quest), run.state).outcome?.id
  });
}

function recordChoices(run, path, stepNumber) {
  for (const choice of run.choices()) {
    const rules = choice.when || [];
    const bonds = rules.filter(rule => flagInfo.get(rule.path)?.kind === 'relationship');
    if (!bonds.length) continue;
    if (!matches(run.state, rules.filter(rule => !bonds.includes(rule)))) continue;
    // This comparison is for facts committed before the current conversation.
    if (bonds.some(rule => get(run.state, rule.path) !== get(run.active.snapshot, rule.path))) continue;
    const key = run.scene().id + ':' + run.active.nodeId + ':' + choice.index;
    const example = decisions.get(key) || {
      quest: path.quest, scene: run.scene().id, node: run.active.nodeId, choice: choice.text,
      requires: bonds, available: undefined, unavailable: undefined
    };
    const side = choice.available ? 'available' : 'unavailable';
    example[side] ||= {
      witness: path.outcome || path.edge, stepNumber,
      facts: Object.fromEntries(bonds.map(rule => [rule.path, get(run.state, rule.path)]))
    };
    decisions.set(key, example);
  }
}

function replay(path) {
  const run = new Runner(bank);
  const s = path.situation;
  assert.deepEqual(s.flags, {}, 'Witness must start without staged facts');
  run.configure({
    form: s.form, wing: s.wing, heart: s.heart, companion: s.companion,
    'jank.enabled': s.jank.enabled, 'jank.closeHeroPop': s.jank.closeHeroPop,
    'jank.looseCartWheels': s.jank.looseCartWheels
  });
  recordState(run, path, 0);
  for (const [i, step] of path.steps.entries()) {
    assert.ok(run.start(step.scene), 'Witness cannot begin ' + step.scene);
    assert.equal(run.scene().quest, path.quest);
    assert.equal(run.active.npc, step.npc);
    for (const index of step.choices) {
      recordChoices(run, path, i + 1);
      assert.ok(run.choose(index), step.scene + ' witness contains a blocked choice');
    }
    assert.ok(run.finish(), step.scene + ' witness did not reach an ending');
    recordState(run, path, i + 1);
  }
  if (path.outcome) assert.equal(questView(quests.get(path.quest), run.state).outcome.id, path.outcome);
  replayed++;
}

for (const path of outcomes) replay(path);
function lacksBarkState({ bark, quest }) {
  return !states.get(quest).some(s => matches(s.save.state, bark.when));
}

// Only replay branch routes that witness an authored relationship gate or help
// locate a missing bark state. The quest verifier owns full graph traversal.
const missingQuests = new Set(extensions.filter(lacksBarkState).map(e => e.quest));
const gatedScenes = new Set(bank.scenes.filter(s => s.quest && Object.values(s.nodes).some(node =>
  node.choices?.some(c => c.when?.some(w => flagInfo.get(w.path)?.kind === 'relationship'))
)).map(s => s.id));
const distinctBranches = new Set();
for (const path of branches) {
  if (!missingQuests.has(path.quest) && !gatedScenes.has(path.steps.at(-1).scene)) continue;
  const key = JSON.stringify([path.quest, path.situation, path.steps]);
  if (!distinctBranches.has(key)) {
    replay(path);
    distinctBranches.add(key);
  }
}

const rotationCache = new Map();
let selectorCalls = 0;
function rotation(npcId, save) {
  const key = JSON.stringify([npcId, save.state]);
  if (rotationCache.has(key)) return rotationCache.get(key);
  const run = new Runner(bank);
  run.restore(save);
  // Keep the actual committed notebook, cast, bark history, conditions and
  // Runner.talk selector. Remove only ordinary scene offers from this probe.
  run.bank = { ...bank, scenes: [] };
  const npc = bank.npcs.find(n => n.id === npcId);
  const eligible = npc.barks.filter(bark => matches(run.state, bark.when));
  assert.ok(eligible.length > 1, npcId + ' needs at least two remarks to check rotation');
  assert.equal((run.barkHistory[npcId] || []).length, 0, 'Quest board route unexpectedly consumed a remark');
  const sequence = [];
  for (let i = 0; i < eligible.length + 1; i++) {
    assert.ok(run.talk(npcId), npcId + ' did not speak');
    const bark = eligible.find(b => b.id === run.active.bark);
    assert.ok(bark, npcId + ' emitted an ineligible remark');
    assert.equal(run.node().text, bark.text);
    assert.notEqual(bark.id, sequence.at(-1), npcId + ' repeated a remark immediately');
    sequence.push(bark.id);
    assert.ok(run.finish());
    selectorCalls++;
  }
  assert.equal(new Set(sequence.slice(0, eligible.length)).size, eligible.length, npcId + ' skipped an eligible remark');
  rotationCache.set(key, sequence);
  return sequence;
}

const barks = [];
for (const { npc, bark, quest } of extensions) {
  const reached = states.get(quest);
  const after = reached.find(s => s.outcome && matches(s.save.state, bark.when))
    || reached.find(s => matches(s.save.state, bark.when));
  assert.ok(after, 'No conversation-earned state for ' + bark.id);
  const fresh = reached.find(s => !s.count);
  assert.equal(matches(fresh.save.state, bark.when), false, bark.id + ' is exposed on arrival');
  const before = reached.filter(s => !matches(s.save.state, bark.when) && s.path === after.path && s.count < after.count)
    .sort((a, b) => b.count - a.count)[0] || fresh;
  assert.ok(!rotation(npc, fresh.save).includes(bark.id), bark.id + ' was heard on arrival');
  assert.ok(!rotation(npc, before.save).includes(bark.id), bark.id + ' was heard before the facts');
  const position = rotation(npc, after.save).indexOf(bark.id);
  assert.ok(position >= 0, bark.id + ' was never selected after its prerequisites');
  barks.push({
    quest, npc, bark: bark.id, before: { witness: before.path, stepsCompleted: before.count },
    after: { witness: after.path, stepsCompleted: after.count, outcome: after.outcome || null },
    hearingInRotation: position + 1
  });
}

const consequences = [];
for (const quest of bank.quests) {
  const reached = states.get(quest.id).filter(s => s.outcome);
  const spoken = extensions.filter(b => b.quest === quest.id);
  const outcomesSeen = [];
  for (const ending of quest.outcomes) {
    const result = reached.find(s => s.outcome === ending.id);
    assert.ok(result, 'Missing outcome witness for ' + ending.id);
    let counterexample;
    for (const alternate of reached.filter(s => s.outcome !== ending.id)) {
      const response = spoken.find(({ bark }) => matches(result.save.state, bark.when) && !matches(alternate.save.state, bark.when));
      if (!response) continue;
      assert.ok(rotation(response.npc, result.save).includes(response.bark.id));
      assert.ok(!rotation(response.npc, alternate.save).includes(response.bark.id));
      counterexample = {
        outcome: ending.id, otherOutcome: alternate.outcome, npc: response.npc,
        acknowledgement: response.bark.id, line: response.bark.text,
        relationshipFacts: (response.bark.when || []).filter(w => flagInfo.get(w.path)?.kind === 'relationship')
          .map(w => ({ path: w.path, here: get(result.save.state, w.path), elsewhere: get(alternate.save.state, w.path) }))
      };
      break;
    }
    if (counterexample?.relationshipFacts.some(f => f.here !== f.elsewhere)) outcomesSeen.push(counterexample);
  }
  consequences.push({ quest: quest.id, outcomes: outcomesSeen });
}

const pairedDecisions = [...decisions.values()].filter(item => item.available && item.unavailable);
assert.ok(pairedDecisions.length || consequences.some(q => q.outcomes.length),
  'No later choice or acknowledgement differed on two earned relationship paths');
const digest = value => createHash('sha256').update(value).digest('hex');
const report = {
  status: 'PASS', scope: 'Conversation-earned relationship gates and NPC remarks in the actual Runner selector.',
  isolation: 'Ordinary scenes were removed only for rotation probes after restoring the played notebook. This checks bark selection independently of pending scene priority; it is not observed UI or player behavior.',
  bankSha256: digest(JSON.stringify(bank)), engineSha256: digest(await read('./engine.js')),
  witnessSha256: { outcomes: digest(outcomesText), branches: digest(branchesText) },
  quests: consequences.length, outcomeAcknowledgements: consequences.reduce((count, q) => count + q.outcomes.length, 0),
  extensionBarks: barks.length, pathsReplayed: replayed, selectorCalls, rotations: rotationCache.size,
  pairedLaterChoices: pairedDecisions.length, choiceExamples: pairedDecisions, consequences, barks
};
await writeFile(new URL('./evidence/relationship-verification.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, quests: report.quests, outcomes: report.outcomeAcknowledgements,
  barks: barks.length, pairedLaterChoices: pairedDecisions.length, pathsReplayed: replayed, selectorCalls }));
