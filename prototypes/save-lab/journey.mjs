// Arranged cumulative snapshots from the actual Game serializer, not a playthrough.
// Each descriptor is executed against existing lab slots; none reseeds storage.
import { MemoryKV } from './baseline.mjs';

export const caseDefinitions = Object.freeze([
  {
    id: 'checkpoint-suspend',
    label: 'App suspended between checkpoint slot writes',
    description: 'At Belfry arrival, the app stops immediately after copying the previous main into backup. The new checkpoint never commits. Restart shows the prior safe checkpoint, then an explicit retry saves the arrival.',
  },
  {
    id: 'boss-close',
    label: 'Tab closed after victory commit, before reward',
    description: 'The Bat defeat main write lands, then the tab stops before the game grants Bone Wing. Restart reads the committed defeat and the actual Game repairs the reward. A separate write makes that repair durable.',
  },
]);

function add(set, values) { for (const value of values) set.add(value); }
function snapshot(game) { return JSON.parse(JSON.stringify(game.serialize())); }

export function buildJourney(Game, caseId) {
  if (!caseDefinitions.some(entry => entry.id === caseId)) throw new Error(`Unknown journey case: ${caseId}`);
  const game = new Game(new MemoryKV());
  game.newGame();
  const steps = [];
  const fragments = game.level.collectibles.filter(item => item.type === 'fragment');
  const collect = count => add(game.collected, fragments.slice(0, count).map(item => item.id));
  const repair = () => { game.repairDerived(); game.recomputeCaps(); };
  const write = (id, label, detail, expected, fault) => {
    const step = { id, label, detail, action: 'write', data: snapshot(game), expected };
    if (fault) step.fault = fault;
    steps.push(step);
  };
  const action = (id, label, detail, kind, expected) => steps.push({ id, label, detail, action: kind, expected });

  write('first-save', '01 / Wake at The Big Finish',
    'The first real schema-1 payload creates main. There is no earlier save to back up.',
    'cp_spawn, ribcage and pelvis; no backup yet.');

  collect(4); game.collected.add('bone_lumbar');
  add(game.tutorials, ['tut_roll', 'tut_bounce', 'tut_rev']);
  game.checkpointId = 'cp_arena'; game.playTime = 75; repair();
  write('lumbar', '02 / Recover Lumbar Support',
    'Save four ordinary fragments and the collected lumbar bone. The first main now moves into backup.',
    'Rev is usable as torso; backup retains the fresh start.');

  collect(8); game.collected.add('bone_sword'); game.flags.add('gong_arena'); game.tutorials.add('tut_thrust');
  game.checkpointId = 'cp_causeway'; game.playTime = 150; repair();
  write('sword', '03 / Open the east route',
    'The normal gong flag, sword pickup and causeway checkpoint join the existing saved progress.',
    'Poke and Rev survive; eight fragments remain collected.');

  game.bossDefeated('francis'); repair(); collect(12);
  game.collected.add('memo_lunchbox'); game.lore.add('lore_lunchbox'); game.tutorials.add('tut_form');
  game.checkpointId = 'cp_yard'; game.player.form = 'upright'; game.playTime = 240;
  write('francis', '04 / Reunite with Francis',
    'The actual boss-defeat and reward-derivation code supplies Legs, form skills, rail access and station A. This is an arranged post-reward snapshot.',
    'Francis is a friend, Legs are owned, and rail_unlocked remains saved.');

  game.checkpointId = 'cp_stationA'; game.playTime = 265;
  write('station-a', '05 / Save at Dead End Station',
    'This is the last confirmed checkpoint before the first possible interruption.',
    'Main is cp_stationA; backup retains the yard snapshot.');

  game.stations.add('stationB'); game.tutorials.add('tut_rail'); game.checkpointId = 'cp_stationB'; game.playTime = 315;
  const stationArrival = snapshot(game);
  write('station-b', '06 / Arrive at Belfry Works',
    caseId === 'checkpoint-suspend'
      ? 'Simulate process suspension immediately after atomic backup rotation. The second write, which would commit cp_stationB, never executes.'
      : 'Commit the Belfry arrival normally. The second case interrupts a later victory instead.',
    caseId === 'checkpoint-suspend'
      ? 'Power off: both valid slots still describe cp_stationA. The arrival is not claimed saved.'
      : 'Main is cp_stationB; backup is cp_stationA.',
    caseId === 'checkpoint-suspend' ? { kind: 'after', at: 1 } : undefined);

  action('restart-arrival', '07 / Restart and inspect the checkpoint',
    'Restore storage access and call the actual Game Continue path. Do not write the arrival implicitly.',
    'restart', caseId === 'checkpoint-suspend'
      ? 'Continue returns to cp_stationA with Francis, Legs, fragments and rail access intact.'
      : 'Continue returns to the committed cp_stationB.');

  steps.push({
    id: 'retry-arrival', label: '08 / Confirm the Belfry arrival', action: 'write', data: stationArrival,
    detail: caseId === 'checkpoint-suspend'
      ? 'Explicitly retry the interrupted checkpoint save after confirming the old snapshot survived.'
      : 'A normal follow-up save confirms the already reached checkpoint without resetting either slot.',
    expected: 'Both lanes now commit cp_stationB with station A and B unlocked.',
  });

  collect(20); game.flags.add('lever_tower'); add(game.tutorials, ['tut_lowpipe', 'tut_step']);
  game.checkpointId = 'cp_bat'; game.playTime = 420;
  write('belfry-door', '09 / Open the tower and reach Belfry Door',
    'Persist the normal tower lever, checkpoint and collected fragments before the Bat encounter.',
    'Main is cp_bat with twenty fragments and Francis rewards.');

  game.playTime = 455;
  game.bossDefeated('bat');
  // bossDefeated writes the defeat before its dialogue callback grants Wing.
  // Deliberately capture that real intermediate contract before repairDerived.
  write('bat-victory', '10 / Record Bat victory before Bone Wing',
    caseId === 'boss-close'
      ? 'Simulate tab closure just after the atomic main write. The defeat bytes landed, but Bone Wing has not been granted and the writer cannot confirm success while power is off.'
      : 'Record the actual intermediate victory payload before the reward callback runs. Continue will exercise existing reward repair.',
    caseId === 'boss-close'
      ? 'Power off after write 2: main contains bat in defeatedBossIds, but no wing bone or skill yet.'
      : 'Main records the Bat defeat before reward grant.',
    caseId === 'boss-close' ? { kind: 'after', at: 2 } : undefined);

  action('restart-victory', '11 / Continue and reconstruct the earned reward',
    'The actual Game Continue calls repairDerived. Display the difference between stored victory bytes and live repaired bones/skills. Loading must not silently rewrite main.',
    'restart', 'Bat remains defeated. Wing bone, wing skill and airjump/glide capabilities are present in live state; stored victory bytes still lack the reward.');

  repair();
  write('persist-repair', '12 / Save the reconstructed Wing reward',
    'Explicitly persist the state derived by the existing reward repair code. This is a separate visible repair step, not a fabricated new reward.',
    'Main now stores Wing; backup retains the intermediate Bat victory for inspection.');

  collect(24); game.tutorials.add('tut_wing'); game.checkpointId = 'cp_terrace'; game.playTime = 510;
  write('wing-school', '13 / Reach Wing School',
    'Continue the cumulative chain with Wing traversal progress and the original terrace checkpoint.',
    'Legs, Wing, both friends, both stations and twenty-four fragments remain saved.');

  game.bossDefeated('lilith'); repair(); collect(30); game.tutorials.add('tut_heart');
  game.checkpointId = 'cp_lilith'; game.playTime = 690;
  write('lilith', '14 / Reconcile with Lilith',
    'Persist all three friendships and the Kiss Mark/Heart On reward using existing Game derivation.',
    'All three friends and the Heart ability survive the next load.');

  add(game.flags, ['latch_gate_l', 'latch_gate_r', 'latch_gate', 'done:latch_gate', 'latch:plate_world']);
  game.sliceComplete = true; game.checkpointId = 'cp_threshold'; game.playTime = 773;
  write('worlds-edge', '15 / Open the World\'s Edge gate',
    'The normal Heart gate flags make the original final checkpoint accessible. Completion is stored without changing the campaign path.',
    'cp_threshold is valid with latch_gate; the opening is complete.');

  const pubActivity = game.level.activities.find(item => item.id === 'pub_shift');
  if (!pubActivity) throw new Error('Actual pub activity contract is missing');
  game.flags.add(pubActivity.flag); game.checkpointId = 'cp_pub'; game.player.form = 'torso'; game.playTime = 825;
  write('pub-favor', '16 / Finish A Short Shift',
    'A synthetic completion of the existing pub favor saves its actual shortcut flag and interior checkpoint.',
    'The Stiff Upper Lip reload retains pub_shift_done and its loading-hatch shortcut.');

  for (const item of game.level.collectibles) {
    if (item.type === 'rib') continue;
    game.collected.add(item.id);
    if (item.type === 'memo' && item.ref) game.lore.add(item.ref);
  }
  for (const activity of game.level.activities) game.flags.add(activity.flag);
  add(game.flags, ['cellar_open', 'lever_west', 'latch_chest', 'done:latch_chest']);
  repair(); game.checkpointId = 'cp_commons_crest'; game.player.form = 'upright'; game.playTime = 1000;
  write('commons-return', '17 / Finish the optional return loop',
    'Arrange the existing attic and commons favors plus remaining permanent collectibles, then save at Bone Dial Crest. No new quest or collectible ID is introduced.',
    'All four favors, 40 fragments, 3 Funny Bones, 2 memorabilia and five ribs are durable.');

  game.checkpointId = 'cp_pub'; game.player.form = 'torso'; game.playTime = 1045;
  write('final-pub', '18 / Save the return to the pub',
    'The final save changes location and form while preserving all collected progress. The previous crest snapshot remains in backup.',
    'Main is cp_pub at 1045 seconds; backup is cp_commons_crest at 1000 seconds.');

  action('rollback-crest', '19 / Roll back one save',
    'Select the previous crest snapshot. Candidate rollback records its intended target before rotating slots; baseline replays its backup through the unchanged writer.',
    'rollback', 'Main returns to cp_commons_crest; the final pub snapshot stays available for reversal.');
  action('inspect-crest', '20 / Continue from the rolled-back checkpoint',
    'Hydrate through actual Continue and inspect the older location without losing completed favors or collectibles.',
    'restart', 'Live checkpoint is cp_commons_crest with all optional progress intact.');
  action('reverse-rollback', '21 / Reverse the rollback',
    'Roll back again to the retained final pub save. This demonstrates recovery across a longer history rather than a freshly seeded pair of slots.',
    'rollback', 'Main returns to cp_pub, torso form, 1045 seconds and full retained progression.');
  action('final-continue', '22 / Continue and inspect the final state',
    'Load the final retained payload into the actual Game. Both timelines remain available for comparison and export.',
    'restart', 'cp_pub, all three friendships, all four favors, 40/3/2 collectibles and five ribs.');

  return steps;
}
