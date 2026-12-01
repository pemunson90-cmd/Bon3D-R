import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { REGIONS, MOTIFS, STATES } from './motifs.mjs';
import { BUILD_ID, buildCueScore, encodeMidi } from './transport.mjs';

const directory = new URL('./exports/', import.meta.url);
await mkdir(directory, { recursive: true });
const score = buildCueScore();
const json = value => JSON.stringify(value, null, 2) + '\n';
const csv = value => '"' + String(value).replaceAll('"', '""') + '"';
const cues = [['cue', 'start_bar', 'bars', 'start_seconds', 'region', 'state', 'label', 'reason']];
let bar = 0;
score.cues.forEach((cue, index) => {
  cues.push([index + 1, bar + 1, cue.bars, (bar * 240 / score.bpm).toFixed(3), cue.regionId, cue.stateId, cue.label, cue.reason]);
  bar += cue.bars;
});
const files = new Map([
  ['atlas-score.json', json(score)],
  ['motif-library.json', json({ build: BUILD_ID, provenance: 'Original score-lab proposals. No new story canon or game integration.', regions: REGIONS, motifs: MOTIFS, states: STATES })],
  ['atlas-tour.mid', encodeMidi(score)],
  ['cue-sheet.csv', cues.map(row => row.map(csv).join(',')).join('\n') + '\n'],
]);
const receipt = [];
for (const [name, data] of files) {
  await writeFile(new URL(name, directory), data);
  receipt.push({ file: name, bytes: Buffer.byteLength(data), sha256: createHash('sha256').update(data).digest('hex') });
}
await writeFile(new URL('./evidence/exports.json', import.meta.url), json(receipt));
console.log(json(receipt));
