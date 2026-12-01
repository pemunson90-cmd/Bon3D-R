// Diagnostic presentation only. The model supplies exact observations, not inferred saves.
import { summarizeSlots, deriveRecovery } from './timeline.mjs';
import { LOGICAL_KEYS } from './storage.mjs';

const $ = id => document.getElementById(id);
const slotNames = ['Main', 'Backup', 'Corrupt journal', 'Journal backup'];
function element(tag, text, className = '') {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action) { const node = element('button', text); node.onclick = action; return node; }
function slotList(raw, name) {
  const summary = summarizeSlots(raw, name), list = element('dl', undefined, 'slot-list');
  for (const [index, key] of LOGICAL_KEYS.entries()) {
    list.append(element('dt', slotNames[index]), element('dd', summary[key].label, `slot-${summary[key].state}`));
  }
  return list;
}
function writes(entry) { return entry.events.filter(event => event.op === 'set'); }
function cell(entry, name) {
  const td = element('td');
  if (!entry) { td.append(element('span', 'No action in this lane', 'quiet')); return td; }
  const w = writes(entry), failed = entry.powerOff || entry.result?.ok === false;
  td.className = failed ? 'timeline-failed' : 'timeline-complete';
  td.append(element('strong', `${entry.result?.status ?? 'recorded'}${entry.powerOff ? ' / power off' : ''}`));
  td.append(element('div', `${w.length} write attempts; ${w.filter(event => event.persisted).length} landed`, 'small'));
  const slots = summarizeSlots(entry.after, name);
  td.append(element('div', `Main: ${slots[LOGICAL_KEYS[0]].label}`, 'small'));
  td.append(element('div', `Backup: ${slots[LOGICAL_KEYS[1]].label}`, 'small quiet'));
  if (entry.result?.repairs?.length) td.append(element('div', `${entry.result.repairs.length} fields reconstructed by Continue`, 'small notice'));
  return td;
}
function recoveryList(recovery, name, onAction) {
  const wrapper = element('div');
  wrapper.append(element('h3', recovery.title));
  const list = element('ol', undefined, 'recovery-steps');
  for (const step of recovery.steps) {
    const li = element('li', undefined, `recovery-${step.state}`);
    li.append(element('span', step.state === 'done' ? 'DONE' : step.state === 'blocked' ? 'BLOCKED' : 'NEXT', 'step-state'));
    li.append(element('strong', step.label), element('div', step.detail, 'small quiet'));
    if (onAction && step.state === 'needed' && step.action) {
      const label = {restart:'Restart + Continue',restore:'Restore without a new fault',prepare:'Prepare a new run',save:'Save live snapshot', 'save-live':'Persist repaired state'}[step.action];
      if (label) li.append(button(label, () => onAction(name, step.action)));
    }
    list.append(li);
  }
  wrapper.append(list);
  return wrapper;
}
function detailPanel(entry, name) {
  const panel = element('article', undefined, `timeline-detail ${name}`);
  panel.append(element('h3', name === 'baseline' ? 'Current contract' : 'Resilience candidate'));
  if (!entry) { panel.append(element('p', 'No action recorded for this lane.')); return panel; }
  panel.append(element('p', entry.result?.detail ?? entry.result?.status ?? 'Recorded operation', 'small'));
  const transitions = element('div', undefined, 'slot-transition');
  const before = element('div'); before.append(element('h4', 'Before'), slotList(entry.before, name));
  const after = element('div'); after.append(element('h4', 'After'), slotList(entry.after, name));
  transitions.append(before, after); panel.append(transitions);
  const events = element('ol', undefined, 'event-list');
  for (const event of entry.events) {
    const item = element('li', undefined, event.op === 'set' && !event.persisted ? 'warn' : '');
    const slot = slotNames[LOGICAL_KEYS.indexOf(event.key)] ?? event.key;
    item.append(element('strong', event.op === 'set' ? `Write ${event.write}: ${slot}` : `Read: ${slot}`));
    item.append(element('span', ` / ${event.outcome}${event.op === 'set' ? event.persisted ? ' / bytes landed' : ' / no bytes landed' : ''}`));
    if (event.op === 'set') {
      if (event.confirmation) item.append(element('div', event.confirmation, 'small'));
      const disclosure = element('details'); disclosure.append(element('summary', 'Exact bytes at this write'));
      disclosure.append(element('pre', JSON.stringify({before: event.beforeSlots?.[event.key] ?? null, after: event.afterSlots?.[event.key] ?? null}, null, 2)));
      item.append(disclosure);
    }
    events.append(item);
  }
  if (!entry.events.length) events.append(element('li', 'No storage calls occurred.'));
  panel.append(element('h4', 'Ordered calls'), events);
  if (entry.omittedEvents) panel.append(element('p', `${entry.omittedEvents} additional calls omitted from this diagnostic row.`, 'warn'));
  if (entry.result?.repairs?.length) {
    panel.append(element('h4', 'Actual Continue repairs'));
    for (const change of entry.result.repairs) {
      const field = element('details'); field.append(element('summary', change.field));
      field.append(element('pre', JSON.stringify({stored: change.before, resumed: change.after}, null, 2))); panel.append(field);
    }
    panel.append(element('p', 'These are changes to the live character. A separate save must commit the repaired state.', 'small notice'));
  }
  if (entry.recovery) {
    panel.append(element('h4', 'Recovery at this moment'), recoveryList(entry.recovery, name, null));
  }
  const raw = element('details'); raw.append(element('summary', 'All four slots before and after')); raw.append(element('pre', JSON.stringify({before:entry.before,after:entry.after},null,2))); panel.append(raw);
  return panel;
}

export function renderTimeline(timeline, lanes, selectedId, onSelect, onRecovery) {
  const selected = timeline.rows.find(row => row.id === selectedId) ?? timeline.rows.at(-1);
  const body = $('timeline-body');
  const focusedRow = document.activeElement?.dataset?.timelineRow;
  body.replaceChildren();
  for (const row of timeline.rows) {
    const tr = element('tr', undefined, row === selected ? 'timeline-selected' : '');
    const heading = element('th'); heading.scope = 'row';
    const select = button(`${row.index}. ${row.label}`, () => onSelect(row.id));
    select.dataset.timelineRow = row.id; select.setAttribute('aria-pressed', String(row === selected));
    heading.append(select); tr.append(heading, cell(row.lanes.baseline, 'baseline'), cell(row.lanes.candidate, 'candidate')); body.append(tr);
    if (focusedRow === row.id) select.focus({preventScroll: true});
  }
  $('timeline-count').textContent = `${timeline.rows.length} retained operations${timeline.dropped ? `; ${timeline.dropped} older rows left the 120-row view` : ''}. History is session-only; export retains these exact snapshots. URL resume restores slots, not prior history.`;
  $('timeline-selected-title').textContent = selected ? `Operation ${selected.index}: ${selected.label}` : 'No operation recorded yet';
  $('timeline-selected-detail').textContent = selected?.detail ?? 'Use a save, restart or recovery control to create the comparison.';
  $('timeline-details').replaceChildren(...(selected ? ['baseline','candidate'].map(name => detailPanel(selected.lanes[name], name)) : []));
  for (const lane of lanes) $('recovery-' + lane.name).replaceChildren(recoveryList(deriveRecovery(lane, lane.result), lane.name, onRecovery));
}
