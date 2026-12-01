import type { Game } from '../sim/game';
import type { Input } from '../input/input';
import type { UI, Item } from '../ui/ui';
import { FieldGuide, compass, relativeNote } from './guide';
import type { Landmark } from './landmarks';
import './style.css';

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function sketch(g: Game, places: Landmark[], selected?: string): string {
  const visible = selected ? places.filter(l => l.id === selected) : places;
  const p = g.player.pos, points = [p, ...visible.map(l => l.pos)];
  const minX = Math.min(...points.map(p => p.x)), maxX = Math.max(...points.map(p => p.x));
  const minZ = Math.min(...points.map(p => p.z)), maxZ = Math.max(...points.map(p => p.z));
  const span = Math.max(28, maxX - minX, (maxZ - minZ) * 2.15);
  const scale = 360 / span, cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  const xy = (pos: { x: number; z: number }) => ({ x: 230 + (pos.x - cx) * scale, y: 126 + (pos.z - cz) * scale });
  const here = xy(p);
  const dots = places.map((l, i) => {
    if (selected && selected !== l.id) return '';
    const dot = xy(l.pos);
    return `<g class="${selected === l.id ? 'guide-selected' : ''}"><title>${esc(l.name)}</title><circle cx="${dot.x}" cy="${dot.y}" r="11"/><text x="${dot.x}" y="${dot.y + 4}">${i + 1}</text></g>`;
  }).join('');
  const bar = span > 90 ? 20 : 5;
  return `<svg class="guide-sketch" viewBox="0 0 460 280" role="img" aria-label="North-up sketch of visited landmarks. Numbered places are listed below. Your position is the double ring.">
    <rect class="guide-paper" x="1" y="1" width="458" height="278" rx="10"/>
    <text class="guide-compass" x="230" y="23">NORTH</text><text class="guide-compass" x="28" y="140">W</text><text class="guide-compass" x="430" y="140">E</text>
    ${dots}<circle class="guide-you" cx="${here.x}" cy="${here.y}" r="16"/><circle class="guide-you" cx="${here.x}" cy="${here.y}" r="3"/>
    <text class="guide-you-label" x="${here.x}" y="${here.y + 30}">YOU</text>
    <path class="guide-scale" d="M20 255 h${bar * scale}"/><text class="guide-compass" x="${20 + bar * scale / 2}" y="272">${bar} m</text>
    <text class="guide-compass" x="395" y="265">SOUTH</text></svg>`;
}

export function openGuide(ui: UI, g: Game, guide: FieldGuide, input: Input) {
  const foot = () => input.device === 'pad' ? 'D-pad / left stick: browse · A: open · B / Menu: back' : input.device === 'touch'
    ? 'Tap a row to open · Swipe to read · Back returns to pause' : 'Up / Down: browse · Enter: open · Esc: back';
  const back: Item = { kind: 'btn', label: 'Back', act: () => ui.pop() };
  const render = () => {
    const places = guide.discovered;
    const items: Item[] = [];
    if (!guide.enabled && !places.length) {
      items.push({ kind: 'text', label: '', html: '<div class="field-guide"><p>A pocket sketch of places you have reached. Recording starts when you choose it; no destinations or hidden places are marked.</p><p>The guide lives here in the pause menu. You can turn recording off and keep your notes.</p></div>' });
      items.push({ kind: 'btn', label: places.length ? 'Resume recording landmarks' : 'Start recording landmarks', act: () => { guide.setEnabled(true); ui.pop(); render(); } });
    } else {
      const facing = compass(Math.sin(g.player.yaw), Math.cos(g.player.yaw));
      items.push({ kind: 'text', label: '', html: `<div class="field-guide"><p class="guide-kicker">FIELD NOTES / RECORDING ${guide.enabled ? 'ON' : 'OFF'}</p><p>North stays up. You face <b>${facing}</b>.</p>${sketch(g, places)}<p>Double ring: you. Numbers: visited landmarks.<br>Blank space is uncharted. This sketch does not show paths or safe crossings. Open a note for a closer sketch.</p>${!places.length ? '<p>No landmarks recorded yet. Explore on foot, then check back here.</p>' : ''}</div>` });
      places.forEach((l, i) => items.push({ kind: 'btn', label: `${i + 1}. ${l.name}`, act: () => {
        ui.showPage({ title: l.name, cls: 'field-guide-menu', wide: true, top: true, focus: 1, back: () => ui.pop(), foot, items: [
          { kind: 'text', label: '', html: `<div class="field-guide">${sketch(g, places, l.id)}<p><b>${esc(relativeNote(g.player.pos, g.player.pos.y - g.player.r, l))}</b></p><p>${esc(l.note)}</p><p>Distances are straight across the sketch. Look for the landmark in the world; the sketch does not confirm a walkable route.</p></div>` }, back,
        ] });
      } }));
      items.push({ kind: 'btn', label: guide.enabled ? 'Stop recording (keep notes)' : 'Resume recording landmarks', act: () => { guide.setEnabled(!guide.enabled); ui.pop(); render(); } });
    }
    items.push(back);
    ui.showPage({ title: 'Field guide', cls: 'field-guide-menu', wide: true, top: true, focus: 1, back: () => ui.pop(), items, foot });
  };
  render();
}
