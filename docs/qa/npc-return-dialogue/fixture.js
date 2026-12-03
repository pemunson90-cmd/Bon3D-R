// Review-only controls, not shipped in the candidate. All progress is disposable.
const frame = document.querySelector('#candidate');
const resident = document.querySelector('#resident');
const flagsFor = {
  tapster: ['pub_shift_done'], barb: ['pub_shift_done', 'cellar_open'],
  mortimer: ['rail_unlocked'], gourdon: ['rail_unlocked', 'civic_permit'],
  lodger: ['attic_inventory_done', 'civic_permit'],
};
const approaches = {
  tapster: [342.4, 0, 352.75], lodger: [413.35, 0, 354.8],
  barb: [38, 0, -6.8], mortimer: [34.5, 0, 4], gourdon: [51.3, 0, 3.4],
};
let setup = 'No fixture applied';
function approach() {
  const api = frame.contentWindow.__bon3dr;
  if (!api || api.state !== 'play') return;
  const [x, y, z] = approaches[resident.value];
  api.tp(x, y + api.game.player.r + 0.02, z, resident.value === 'tapster' ? 2.7 : 0, 0.25);
  api.input.clearPresses();
}
function prepare(after) {
  const api = frame.contentWindow.__bon3dr;
  if (!api) return;
  const g = api.game;
  g.newGame();
  g.flags.add('gong_arena');
  if (after) for (const flag of flagsFor[resident.value]) g.flags.add(flag);
  const cp = resident.value === 'tapster' ? 'cp_pub' : resident.value === 'lodger' ? 'cp_attic' : 'cp_town';
  g.activateCheckpoint(cp, false);
  api.app.continueGame();
  setup = `Synthetic ${after ? 'after' : 'before'} fixture for ${resident.value}`;
  approach();
}
document.querySelector('#before').onclick = () => prepare(false);
document.querySelector('#return').onclick = () => prepare(true);
document.querySelector('#place').onclick = approach;
document.querySelector('#reload').onclick = () => frame.contentWindow.location.reload();
document.querySelector('#compact').onclick = () => {
  frame.style.width = frame.style.width ? '' : '812px';
  frame.style.height = frame.style.width ? '375px' : '720px';
};
setInterval(() => {
  const api = frame.contentWindow.__bon3dr;
  if (!api) return;
  const g = api.game;
  const resources = frame.contentWindow.performance.getEntriesByType('resource');
  const foreignRequests = resources.filter(r => !r.name.startsWith(location.origin) && !r.name.startsWith('data:')).map(r => r.name);
  document.querySelector('#evidence').textContent = JSON.stringify({
    setup, backend: api.gfx.info, mode: g.mode, flags: [...g.flags],
    prompt: g.prompt?.label, conversation: g.dialogue?.lines,
    line: g.dialogue?.i, foreignRequests,
  }, null, 2);
}, 300);
