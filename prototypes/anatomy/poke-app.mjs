import {Input} from '../../src/input/input.ts';
import {DT, createLane, stepLane, cooldownSeconds} from './poke-lane.mjs';
const $ = id => document.getElementById(id);
const input = new Input($('track'), $('touch'));
const touch = document.querySelector('.b-attack');
touch.setAttribute('role','button');
touch.tabIndex = 0;
touch.addEventListener('keydown', e => {
  if (!e.repeat && ['Space','Enter'].includes(e.code)) { e.preventDefault(); input.press('attack'); }
});
let lanes, last = 0, acc = 0, paused = false;
function reset() {
  const miss = $('target').value === 'wide';
  lanes = [createLane(false, miss), createLane(true, miss)];
  input.clearPresses();
  acc = 0;
  render();
}
function render() {
  for (const [i, lane] of lanes.entries()) {
    const p = lane.game.player;
    const ready = Math.max(0,p.thrustCd);
    $('meter'+i).value = 1 - ready/cooldownSeconds;
    $('state'+i).textContent = (ready ? Math.ceil(ready*1000)+' ms recovery' : 'Ready') + (lane.pending === null ? '' : ' / press queued');
    const events = lane.events.slice(-8);
    $('events'+i).textContent = events.map(e => 't'+e.tick+'  '+e.event+'  (press t'+e.pressTick+')').join('\n') || 'Waiting for first press';
    $('counts'+i).textContent = ['registered','start','hit'].map(k => k+' '+lane.events.filter(e => e.event===k).length).join('   /   ');
  }
  const ctx = $('track').getContext('2d');
  ctx.fillStyle = '#15252c'; ctx.fillRect(0,0,600,130);
  for (const [i,lane] of lanes.entries()) {
    const y = 38+i*58, p = lane.game.player;
    const x = 80;
    ctx.fillStyle = '#eedcbd'; ctx.beginPath(); ctx.arc(x,y,9,0,Math.PI*2); ctx.fill();
    if(p.thrustT>0) {ctx.fillStyle='#ffd474';ctx.fillRect(x+7,y-2,47,4);}
    if(lane.target.alive) {
      ctx.strokeStyle='#8ce3ca';const offset=(lane.target.pos.x-p.pos.x)*2.5;
      ctx.strokeRect(x+(lane.target.pos.z-p.pos.z)*34-6,y-6-offset,12,12);
    }
    ctx.fillStyle='#e0eceb';ctx.font='16px system-ui';ctx.fillText(i?'B':'A',20,y+5);
  }
}
function tick() {
  input.poll(DT,1);
  const edge = input.sim(0,1);
  for(const lane of lanes)stepLane(lane,{...edge,mx:0,mz:0,jump:false,jumpHeld:false,interact:false,form:false,charge:false,ability:false});
}
function frame(now) {
  if(!paused && !document.hidden) {
    acc += Math.min(.05, last ? (now-last)/1000 : 0);
    while(acc >= DT) {tick(); acc -= DT;}
    render();
  }
  last = now;
  requestAnimationFrame(frame);
}
function clearPending() {input.clearPresses(); for(const lane of lanes) lane.pending = null; acc=0;}
window.addEventListener('blur', clearPending);
document.addEventListener('visibilitychange', clearPending);
$('reset').onclick = reset;
$('target').onchange = reset;
reset();
// A fixed-step replay drives the registered DOM input through the same tick as manual play.
window.pokeReplay = {
  begin(){paused=true;reset();},
  tick,
  read(){return lanes.map(l=>({buffered:l.buffered,events:l.events.slice(),ticks:l.tick}));},
  end(){render();paused=false;last=0;acc=0;},
};
requestAnimationFrame(frame);
