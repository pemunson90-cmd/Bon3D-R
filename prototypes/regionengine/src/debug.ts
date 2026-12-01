import { CHUNK_SIZE } from './contracts.ts';
import { REGIONS, chunkCoords } from './regions.ts';
import { RESIDENT_LIMIT } from './engine.ts';

export interface DebugSnapshot {
  tick: number; region: string;
  profile: { buildsPerTick: number; serviceInterval: number };
  queue: { key: string; region: string; cx: number; cz: number; priority: number; ageTicks: number }[];
  residents: { key: string; region: string; cx: number; cz: number }[];
  transition: null | { target: string; age: number };
  history: { tick: number; queued: number; residents: number; built: number; waitTicks: number }[];
  journal: { tick: number; text: string }[];
  stats: Record<string, number>;
}
export interface TimingSummary { count: number; p50: number; p95: number; p99: number; max: number }
type TimingKind = 'step' | 'render' | 'raf';

// Fixed-capacity observational samples. Timing never changes deterministic simulation decisions.
export class RollingTimings {
  private samples: Record<TimingKind, number[]> = { step: [], render: [], raf: [] };
  private cursors: Record<TimingKind, number> = { step: 0, render: 0, raf: 0 };
  readonly capacity = 240;
  record(kind: TimingKind, milliseconds: number) {
    if (!Number.isFinite(milliseconds) || milliseconds < 0) return;
    const samples = this.samples[kind];
    if (samples.length < this.capacity) samples.push(milliseconds);
    else { samples[this.cursors[kind]] = milliseconds; this.cursors[kind] = (this.cursors[kind] + 1) % this.capacity; }
  }
  summary(kind: TimingKind): TimingSummary {
    const sorted = [...this.samples[kind]].sort((a, b) => a - b);
    const at = (p: number) => sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] ?? 0;
    return { count: sorted.length, p50: at(.5), p95: at(.95), p99: at(.99), max: at(1) };
  }
  reset() { this.samples = { step: [], render: [], raf: [] }; this.cursors = { step: 0, render: 0, raf: 0 }; }
}

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const colors = { empty: '#182831', resident: '#5aa88c', queued: '#ffc66c', target: '#bd9aff', player: '#ffffff' };
const ms = (value: number) => value.toFixed(2);

export function paintDebug(snapshot: DebugSnapshot, player: { x: number; z: number }, timings: RollingTimings, tourStatus: string, policy: string) {
  if (el('debug-panel').hidden) return;
  el('debug-summary').textContent = `${snapshot.region} | tick ${snapshot.tick.toLocaleString()} | ${snapshot.residents.length} resident / ${policy === 'eager' ? 'eager total' : RESIDENT_LIMIT} | ${snapshot.queue.length} queued`;
  el('debug-profile').textContent = policy === 'eager'
    ? 'Eager mode: all chunks already exist. Queue service controls become meaningful in streamed mode.'
    : snapshot.profile.buildsPerTick === 0 ? 'Stalled: no new chunk construction. Walk to a missing edge or attempt travel, then select Responsive to recover.'
      : `${snapshot.profile.buildsPerTick} build${snapshot.profile.buildsPerTick === 1 ? '' : 's'} every ${snapshot.profile.serviceInterval} simulation tick${snapshot.profile.serviceInterval === 1 ? '' : 's'}.`;
  el('debug-transition').textContent = snapshot.transition
    ? `Preparing ${snapshot.transition.target}: ${snapshot.transition.age} ticks. The source remains committed until the landing exists.`
    : 'No pending transition. White marks the player; violet outlines the committed region and pending destination.';
  el('debug-tour-status').textContent = tourStatus;
  drawRegions(el<HTMLCanvasElement>('debug-regions'), snapshot, player);
  drawHistory(el<HTMLCanvasElement>('debug-history'), snapshot);

  const queueRows = snapshot.queue.map(job => {
    const row = document.createElement('tr');
    for (const value of [job.key, `${job.priority}`, `${job.ageTicks} ticks`, `${(job.ageTicks / 60).toFixed(2)} s`]) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
    }
    return row;
  });
  if (!queueRows.length) {
    const row = document.createElement('tr'), cell = document.createElement('td');
    cell.colSpan = 4; cell.textContent = 'Queue empty. Move across a chunk edge or enter a portal to generate work.'; row.append(cell); queueRows.push(row);
  }
  el('debug-queue').replaceChildren(...queueRows);
  el('debug-journal').replaceChildren(...snapshot.journal.slice(-12).reverse().map(event => {
    const li = document.createElement('li'); li.textContent = `${event.tick.toLocaleString()}: ${event.text}`; return li;
  }));
  const summaries: [string, TimingSummary][] = [['Simulation CPU', timings.summary('step')], ['Render submission CPU', timings.summary('render')], ['Visible RAF interval', timings.summary('raf')]];
  el('debug-timings').replaceChildren(...summaries.map(([label, summary]) => {
    const row = document.createElement('tr');
    for (const value of [label, `${summary.count}`, ms(summary.p50), ms(summary.p95), ms(summary.p99), ms(summary.max)]) {
      const cell = document.createElement('td'); cell.textContent = value; row.append(cell);
    }
    return row;
  }));
}

function drawRegions(canvas: HTMLCanvasElement, snapshot: DebugSnapshot, player: { x: number; z: number }) {
  const width = Math.max(280, Math.floor(canvas.clientWidth || 900));
  const columns = Math.max(1, Math.min(4, Math.floor(width / 205))), gap = 12, cardWidth = (width - gap * (columns - 1)) / columns;
  const cardHeight = 198, height = Math.ceil(REGIONS.length / columns) * (cardHeight + gap) - gap;
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  const residents = new Set(snapshot.residents.map(r => r.key)), queued = new Set(snapshot.queue.map(r => r.key));
  const playerChunk = chunkCoords(player.x, player.z);
  REGIONS.forEach((region, index) => {
    const x = index % columns * (cardWidth + gap), y = Math.floor(index / columns) * (cardHeight + gap);
    const isActive = region.id === snapshot.region, isDestination = region.id === snapshot.transition?.target;
    ctx.fillStyle = '#101d26'; ctx.fillRect(x, y, cardWidth, cardHeight);
    ctx.strokeStyle = isActive ? '#d7c0ff' : isDestination ? colors.target : '#344b59'; ctx.lineWidth = isActive || isDestination ? 2 : 1;
    ctx.strokeRect(x + 1, y + 1, cardWidth - 2, cardHeight - 2);
    ctx.fillStyle = '#f4ead4'; ctx.font = '600 12px system-ui'; ctx.fillText(region.name, x + 9, y + 18, cardWidth - 18);
    const localResidents = snapshot.residents.filter(r => r.region === region.id).length;
    const localQueue = snapshot.queue.filter(r => r.region === region.id).length;
    ctx.fillStyle = '#a9c6c8'; ctx.font = '10px system-ui'; ctx.fillText(`${localResidents} loaded / ${localQueue} queued${isDestination ? ' / arriving' : ''}`, x + 9, y + 34, cardWidth - 18);
    const cells = region.radius * 2 + 1, size = Math.min(132, cardWidth - 22), cellSize = size / cells;
    const left = x + (cardWidth - size) / 2, top = y + 45;
    for (let cz = -region.radius; cz <= region.radius; cz++) for (let cx = -region.radius; cx <= region.radius; cx++) {
      const key = `${region.id}/${cx}/${cz}`, px = left + (cx + region.radius) * cellSize, pz = top + (cz + region.radius) * cellSize;
      ctx.fillStyle = queued.has(key) ? colors.queued : residents.has(key) ? colors.resident : colors.empty;
      ctx.fillRect(px + 1, pz + 1, cellSize - 2, cellSize - 2);
      if (isActive && cx === playerChunk.cx && cz === playerChunk.cz) {
        ctx.fillStyle = colors.player; ctx.beginPath(); ctx.arc(px + cellSize / 2, pz + cellSize / 2, Math.max(2.5, cellSize * .18), 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#9bb3bd'; ctx.font = '10px system-ui'; ctx.fillText(`${cells} × ${cells} chunks / ${cells * CHUNK_SIZE} m square`, x + 9, y + 188, cardWidth - 18);
  });
}

function drawHistory(canvas: HTMLCanvasElement, snapshot: DebugSnapshot) {
  const width = Math.max(280, Math.floor(canvas.clientWidth || 900)), height = 132;
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  const ctx = canvas.getContext('2d'); if (!ctx) return;
  ctx.clearRect(0, 0, width, height); ctx.fillStyle = '#101d26'; ctx.fillRect(0, 0, width, height);
  const history = snapshot.history, top = 23, bottom = height - 22, left = 30, right = width - 12;
  const max = Math.max(10, ...history.map(h => Math.max(h.queued, h.residents)));
  ctx.font = '10px system-ui'; ctx.fillStyle = '#a9c6c8'; ctx.fillText(`${max}`, 4, top + 5); ctx.fillText('0', 15, bottom);
  ctx.strokeStyle = '#314651'; ctx.lineWidth = 1;
  for (const y of [top, (top + bottom) / 2, bottom]) { ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke(); }
  for (const [key, color] of [['residents', colors.resident], ['queued', colors.queued], ['built', '#91c9ff']] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath();
    history.forEach((point, index) => {
      const x = left + index / Math.max(1, history.length - 1) * (right - left), y = bottom - point[key] / max * (bottom - top);
      if (index) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }); ctx.stroke();
  }
  const first = history[0]?.tick ?? snapshot.tick, last = history.at(-1)?.tick ?? snapshot.tick;
  ctx.fillStyle = '#a9c6c8'; ctx.fillText(`Ticks ${first} to ${last} | bounded recent history`, left, height - 5);
}
