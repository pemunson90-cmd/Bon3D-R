import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { buildCueScore } from './transport.mjs';
import { renderWav } from './synth.mjs';

// Run from any directory. Every generated file remains inside this prototype.
const destination = new URL('./evidence/', import.meta.url);
const score = buildCueScore({ bpm: 104, transpose: 0, density: 1 });
const wav = renderWav(score.events, { bpm: score.bpm, sampleRate: 22050, maxSeconds: 180 });
const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
let peak = 0;
let squared = 0;
let clippedSamples = 0;
for (let offset = 44; offset < wav.length; offset += 2) {
  const sample = view.getInt16(offset, true) / 32768;
  peak = Math.max(peak, Math.abs(sample));
  squared += sample * sample;
  if (Math.abs(sample) >= 32767 / 32768) clippedSamples++;
}
const frameCount = (wav.length - 44) / 2;
const report = {
  artifact: 'atlas-tour.wav',
  format: 'Mono 16-bit PCM WAV',
  sampleRate: 22050,
  durationSeconds: frameCount / 22050,
  scoreBars: score.bars,
  bpm: score.bpm,
  events: score.events.length,
  peak,
  rms: Math.sqrt(squared / frameCount),
  clippedSamples,
  sha256: createHash('sha256').update(wav).digest('hex'),
  evidence: 'Synthetic PCM measurement. No real-time browser playback or listening acceptance claimed.',
};
await mkdir(destination, { recursive: true });
await writeFile(new URL('atlas-tour.wav', destination), wav);
await writeFile(new URL('atlas-tour-audio.json', destination), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
