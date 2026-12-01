import { Player, emptyInput, TUNE } from '../vendor/sim/player.mjs';
import { makeBox } from '../vendor/sim/colliders.mjs';
import { assistedThrustYaw, clearThrustPath } from '../vendor/sim/combat.mjs';
import { buildRail, railPos } from '../vendor/sim/rail.mjs';
import { EXPANSION_BOXES, REV_MARKERS, passageCrossings } from './routes.mjs';

export const BUILD = 'Onboarding Lab 0.3 | 2026-12-01';
export const dt = 1 / 60;
export const RINGS = [[3, 6], [9, 1], [4, -5], [-2, 0]];
export const LESSONS = ['Movement', 'Poke', 'Body swap', 'Shortcut', 'Transit'];
export const freshInput = emptyInput;
const near = (p, x, z, r) => Math.hypot(p.x - x, p.z - z) < r;

export class Lab {
  constructor() {
    this.player = new Player();
    this.player.caps.add('thrust'); this.player.caps.add('charge');
    this.player.teleport(-4, 0.5, 7, Math.PI / 2);
    this.cols = [];
    const box = (id, x, y, z, hx, hy, hz, mat) => {
      const c = makeBox(id, x, y, z, hx, hy, hz, mat); this.cols.push(c); return c;
    };
    box('ground', 27, -1, 0, 39, 1, 18, 'ground');
    box('north', 27, 1.4, -18, 39, 1.4, .4, 'stone');
    box('south_west', -1, 1.4, 18, 11, 1.4, .4, 'stone');
    box('south_middle', 36, 1.4, 18, 18, 1.4, .4, 'stone');
    box('south_east', 64, 1.4, 18, 2, 1.4, .4, 'stone');
    box('west', -12, 1.4, 0, .4, 1.4, 18, 'stone');
    box('east', 66, 1.4, 8, .4, 1.4, 10, 'stone');
    box('poke_wall_n', 20, 2, -7.5, .7, 2, 10.5, 'stone');
    box('poke_wall_s', 20, 2, 13.5, .7, 2, 4.5, 'stone');
    this.bramble = box('bramble', 20, 1.2, 6, .5, 1.2, 3, 'bramble');
    box('legs_stand', 26, .15, 6, .7, .15, .7, 'platform');
    box('shelf_n', 35, 2.8, -7.5, 1, 2.8, 10.5, 'stone');
    box('shelf_s', 35, 2.8, 13.5, 1, 2.8, 4.5, 'stone');
    box('shelf', 35, .65, 6, 2.5, .65, 3, 'shelf');
    box('cut_n', 49, 2.5, -4, 2.5, 2.5, 8, 'stone');
    box('cut_s', 49, 2.5, 13, 2.5, 2.5, 5, 'stone');
    box('cut_roof', 49, 2.4, 6, 2.5, 1.14, 2, 'roof'); // underside 1.26, existing pipe clearance
    this.cutGate = box('cut_grate', 46.1, .6, 6, .15, .6, 2, 'gate');
    this.cutGate.on = false;
    box('station_ground', 61, -.15, -2, 4.5, .15, 5, 'platform');
    box('belfry_ground', 18, 13.5, -47.5, 7, 1, 6, 'platform');
    this.parkedCart = box('parked_cart', 61, 1.25, 0, .9, .5, 1, 'platform'); this.parkedCart.hidden = true;
    for(const args of EXPANSION_BOXES)box(...args);
    this.barriers=[{col:this.bramble,x:20,z:6},...['inner','outer'].map(id=>({col:this.cols.find(c=>c.id===id+'_bramble'),x:40,z:id==='inner'?40:66}))];
    this.returnGate=this.cols.find(c=>c.id==='return_grate');
    this.passageTracking=new Map();this.passages=new Set();this.approaches=new Set();
    this.returned=false;this.returnOpen=false;this.loopClosed=false;this.loopFinishedAt=null;
    this.revRun=null;this.revBest=null;this.revCompleted=0;this.bodyRun=null;this.bodyBest=null;this.bodyCompleted=0;
    this.rail = buildRail();
    this.hopBars = [.3, .52, .72].map((f, index) => ({ id: `hop_${index}`, s: this.rail.segs.seg_scenic.length * f }));
    this.railBest = 0; this.lastHops = 0; this.parkedAt = 'A';
    this.ring = 0; this.moved = 0; this.braked = false; this.poked = false;
    this.movementDone = false; this.loopStarted = 0; this.loopBest = null; this.loops = 0;
    this.legs = false; this.swapped = false; this.shelf = false;
    this.tunnelEntry = false; this.shortcut = false; this.arrived = false;
    this.cart = null; this.choice = 'seg_direct'; this.ridden = new Set();
    this.events = []; this.history = []; this.time = 0; this.resets = 0;
    this.assist = true; this.signRead = false; this.pokeCount = 0;
    this.checkpoint = { x: -4, y: .5, z: 7 }; this.finishedAt = null;
    this.targets = [{ id: 'bell_a', x: 12, y: .7, z: -6, hit: false }, { id: 'bell_b', x: 16, y: .7, z: -6, hit: false }, {id:'relay_target',x:88,y:2,z:48,hit:false}];
  }
  emit(id, text = '') { this.events.push({ id, text, t: this.time }); this.history.push({ id, text, t: +this.time.toFixed(2) }); }
  drain() { return this.events.splice(0); }
  get done() { return [this.movementDone, this.poked, this.swapped && this.shelf, this.shortcut, this.arrived]; }
  get complete() { return this.done.every(Boolean); }
  get context() {
    const p = this.player.pos;
    if (this.cart) return '';
    if (near(p,5,24,2.5))return 'START REV CIRCUIT';
    if (near(p,54,54,2.5))return this.legs?'START BODY RELAY':'BODY RELAY / LEGS NEEDED';
    if (near(p,44,24,2.8))return this.returnOpen?'RETURN CUT OPEN':this.returned?'OPEN RETURN CUT':'RETURN CUT / RIDE AND RETURN';
    if (near(p, 26, 6, 2.5)||near(p,51,48,2.5)) return this.legs ? 'LEGS EQUIPPED' : 'BORROW LEGS';
    if (this.braked && near(p, 14, 6, 2.5) && (!this.returned||this.loopClosed)) return 'RETRY MOVEMENT LOOP';
    if (near(p, 44, 9, 2.8) || near(p, 54, 9, 2.8)||near(p,66,51,2.5)||near(p,78,51,2.5)) return 'READ SHORTCUT SIGN';
    if (near(p, 59, 0, 3) && p.y < 3) return 'RIDE TO BELFRY';
    if (near(p, 18, -47, 4) && p.y > 12) return 'RETURN TO DEAD END';
    return '';
  }
  resetPosition() {
    this.player.resetTransient(); this.player.teleport(this.checkpoint.x, this.checkpoint.y, this.checkpoint.z, Math.PI / 2);
    this.cart = null; this.passageTracking.clear();this.revRun=null;this.bodyRun=null;this.park(this.checkpoint.y>12); this.resets++; this.emit('recover', 'Back on safe ground. Practice progress kept.');
  }
  step(input = emptyInput()) {
    this.time += dt;
    const p = this.player;
    if (this.cart) { this.stepCart(input); return; }
    if (input.form) {
      if (!this.legs) this.emit('blocked', 'Legs are on the marked stands beyond either bramble route.');
      else if (p.setForm(p.form === 'torso' ? 'upright' : 'torso', this.cols)) {
        this.swapped = true; this.emit('swap', p.form === 'torso' ? 'Torso: low and quick.' : 'Legs: a higher jump.');
      } else this.emit('blocked', 'The low roof leaves no room to stand.');
    }
    if (input.interact) {
      if (this.context === 'BORROW LEGS') {
        this.legs = true; p.caps.add('legs'); p.setForm('upright', this.cols);
        this.emit('legs', 'Practice legs borrowed. Swap them freely.'); this.checkpoint = near(p.pos,51,48,3)?{x:51,y:.5,z:45}:{x:26,y:.5,z:6};
      } else if(this.context==='START REV CIRCUIT'){
        this.revRun={marker:0,started:this.time,boosted:false};this.emit('practice','Rev circuit: release a charge, pass five diamonds, brake in the last bay.');
      } else if(this.context==='START BODY RELAY'){
        this.bodyRun={stage:0,started:this.time};this.emit('practice','Body relay: high step, low cut, reassemble, high target.');
      } else if(this.context==='OPEN RETURN CUT'){
        this.returnOpen=true;this.returnGate.on=false;this.emit('return_cut','Return cut open. Follow squares to the starting bay.');
      } else if (this.context === 'RETRY MOVEMENT LOOP') {
        this.ring = 0; this.braked = false; this.loopStarted = this.time; this.emit('retry', 'Loop restarted. Your completed lesson stays complete.');
      } else if (this.context === 'RIDE TO BELFRY') { this.board(false); return; }
      else if (this.context === 'RETURN TO DEAD END') { this.board(true); return; }
      else if (this.context === 'READ SHORTCUT SIGN') { this.signRead = true; this.emit('sign', 'Low cut: torso only. Long way: either form, around the north wall. Both reach the station.'); }
    }
    const from = { x: p.pos.x, y: p.pos.y + (p.form === 'torso' ? .1 : .5), z: p.pos.z };
    const targets = [...this.barriers.filter(b=>b.col.on).map(b=>({pos:{x:b.x,y:.7,z:b.z},colliderId:b.col.id})),
      ...this.targets.map(t => ({ pos: { x: t.x, y: t.y, z: t.z } }))];
    p.step(dt, input, this.cols, id => { if (id === 'thrust') this.pokeCount++; this.emit(id); }, yaw => this.assist ? assistedThrustYaw(from, yaw, targets, this.cols) : undefined);
    this.moved += Math.hypot(p.pos.x - p.prev.x, p.pos.z - p.prev.z);
    if (this.ring < RINGS.length && near(p.pos, ...RINGS[this.ring], 1.35)) { this.ring++; this.emit('ring', `${this.ring} / 4 movement markers`); }
    if (!this.braked && this.ring === 4 && input.charge && near(p.pos, 14, 6, 2) && p.speedH() < .8 && p.grounded) {
      this.braked = true; this.movementDone = true; this.loops++;
      const elapsed = this.time - this.loopStarted;
      this.loopBest = this.loopBest === null ? elapsed : Math.min(this.loopBest, elapsed);
      this.emit('brake', 'Stopped in the bay. Movement loop complete.');
    }
    if (p.thrustT > 0) {
      const origin = { x: p.pos.x, y: p.pos.y + (p.form === 'torso' ? .1 : .5), z: p.pos.z };
      const strike = { x: origin.x + Math.sin(p.yaw) * 1.15, y: origin.y, z: origin.z + Math.cos(p.yaw) * 1.15 };
      const hit = (target, id) => Math.hypot(strike.x - target.x, strike.y - target.y, strike.z - target.z) < 1.5
        && !p.thrustHit.has(id) && clearThrustPath(this.cols, origin, target, id);
      for(const b of this.barriers)if(b.col.on&&hit({x:b.x,y:.7,z:b.z},b.col.id)){
        b.col.on=false;this.poked=true;p.thrustHit.add(b.col.id);this.emit('cut','Poke cut the brambles. The route is open.');
      }
      for (const t of this.targets) if (hit(t, t.id)) {
        p.thrustHit.add(t.id); t.hit = true; this.emit('bell', 'Clean hit.');
        if(t.id==='relay_target'&&this.bodyRun?.stage===2&&p.form==='upright'&&p.grounded&&p.pos.y-p.r>1.2){
          const elapsed=this.time-this.bodyRun.started;this.bodyBest=Math.min(this.bodyBest??Infinity,elapsed);this.bodyRun=null;this.bodyCompleted++;this.emit('body_complete','Body relay complete. The high target records your time.');
        }
      }
    }
    const newShelf=p.pos.x>59&&p.pos.x<64&&Math.abs(p.pos.z-48)<3&&p.pos.y-p.r>1.2&&p.grounded;
    if (!this.shelf && ((p.pos.x>33&&p.pos.x<38&&Math.abs(p.pos.z-6)<3&&p.pos.y-p.r>1.2&&p.grounded)||newShelf)) {
      this.shelf=true;this.emit('shelf','High ledge reached.');this.checkpoint=newShelf?{x:66,y:.5,z:48}:{x:40,y:.5,z:6};
    }
    if(this.bodyRun?.stage===0&&newShelf){this.bodyRun.stage=1;this.emit('practice','High step complete. Collapse for the low cut.');}
    for(const passage of passageCrossings(p,this.passageTracking)){
      this.passages.add(passage.id);this.tunnelEntry=true;
      if(!this.shortcut){this.shortcut=true;this.emit('shortcut','Low cut crossed. It also works in reverse.');this.checkpoint={x:p.pos.x,y:.5,z:p.pos.z};}
      this.emit('passage',passage.id+' crossed from '+passage.from);
      if(passage.id==='practice'&&this.bodyRun?.stage===1){this.bodyRun.stage=2;this.emit('practice','Low cut complete. Reassemble for the high target.');}
    }
    if(near(p.pos,35,66,4))this.approaches.add('outer');
    if(near(p.pos,35,40,4))this.approaches.add('inner');
    if(this.revRun){
      if(p.boostT>0)this.revRun.boosted=true;
      const next=REV_MARKERS[this.revRun.marker];
      if(next&&near(p.pos,...next,1.7)&&p.form==='torso'){this.revRun.marker++;this.emit('rev_marker','Rev marker '+this.revRun.marker+' / 5');}
      if(this.revRun.marker===5&&this.revRun.boosted&&near(p.pos,32,66,2)&&p.grounded&&p.form==='torso'&&input.charge&&p.speedH()<.8){
        const elapsed=this.time-this.revRun.started;this.revBest=Math.min(this.revBest??Infinity,elapsed);this.revCompleted++;this.revRun=null;this.emit('rev_complete','Rev circuit complete. Time recorded at the start post.');
      }
    }
    if(this.returned&&!this.loopClosed&&this.complete&&near(p.pos,14,6,2)&&input.charge&&p.speedH()<.8&&p.grounded){
      this.loopClosed=true;this.loopFinishedAt=this.time;this.emit('loop_complete','First-visit loop closed. Both approaches and advanced practice remain open.');
    }
    if (p.pos.y < -10) this.resetPosition();
    this.finish();
  }
  finish() { if (this.complete && this.finishedAt === null) { this.finishedAt = this.time; this.emit('complete', 'Five actions connected. Keep exploring or return for another route.'); } }
  board(reverse) {
    this.cart = { seg: reverse ? 'seg_b' : 'seg_a', s: reverse ? this.rail.segs.seg_b.length : 0, reverse, speed: 0, hop: 0, vy: 0, hitBars: new Set(), cleared: 0 };
    this.parkedCart.on = false; this.player.health=4;
    this.choice = 'seg_direct'; this.player.resetTransient(); this.emit('board', reverse ? 'Returning to Dead End.' : 'Franken Line connected. Choose a branch with left or right.');
  }
  park(atB) {
    this.parkedAt=atB?'B':'A';this.parkedCart.on=true;
    this.parkedCart.c={x:atB?18:61,y:atB?15.25:1.25,z:atB?-50:0};
  }
  get railProgress() { return this.cart ? this.cart.s / this.rail.segs[this.cart.seg].length : 0; }
  stepCart(input) {
    const c = this.cart;
    if (!c.reverse && c.seg === 'seg_a') {
      if (input.railX < -.5) this.choice = 'seg_direct';
      if (input.railX > .5) this.choice = 'seg_scenic';
    }
    if (input.jump && c.hop <= 0) { c.vy = 7; this.emit('jump'); }
    c.hop = Math.max(0, c.hop + c.vy * dt); c.vy -= 22 * dt; if (c.hop === 0 && c.vy < 0) c.vy = 0;
    let seg = this.rail.segs[c.seg];
    c.speed = Math.min(seg.speed, c.speed + 4 * dt);
    c.s += (c.reverse ? -1 : 1) * c.speed * dt;
    if (c.s > seg.length || c.s < 0) {
      let next;
      if (!c.reverse) next = c.seg === 'seg_a' ? this.choice : c.seg === 'seg_b' ? null : 'seg_b';
      else next = c.seg === 'seg_b' ? 'seg_direct' : c.seg === 'seg_direct' ? 'seg_a' : null;
      if (!next) {
        const reverse = c.reverse; this.cart = null;
        this.park(!reverse);this.lastHops=c.cleared;
        this.railBest=Math.max(this.railBest,c.cleared);
        this.player.teleport(reverse ? 58.2 : 18, reverse ? .5 : 15, reverse ? 0 : -46, Math.PI / 2);
        this.checkpoint = { ...this.player.pos };
        if (!reverse) { this.arrived = true; this.emit('arrive', 'Belfry Works reached. The platform connects back to Dead End.'); }
        else {this.returned=true;this.emit('arrive', 'Dead End. Follow squares to open the return cut and close the loop.');}
        this.finish(); return;
      }
      c.seg = next; seg = this.rail.segs[next]; c.s = c.reverse ? seg.length : 0;
      if (!c.reverse && (next === 'seg_direct' || next === 'seg_scenic')) { this.ridden.add(next); this.emit('branch', seg.label); }
    }
    const tan = { x: 0, y: 0, z: 0 };
    railPos(seg, c.s, this.player.pos, tan);
    this.player.pos.y += 1.0 + c.hop;
    this.player.yaw = Math.atan2(tan.x * (c.reverse ? -1 : 1), tan.z * (c.reverse ? -1 : 1));
    if(c.seg==='seg_scenic')for(const bar of this.hopBars) {
      if(!c.hitBars.has(bar.id)&&Math.abs(c.s-bar.s)<.7){
        c.hitBars.add(bar.id);
        if(c.hop>=.75){c.cleared++;this.emit('hop_clear','Clean cart hop.');}
        else{this.player.health--;this.emit('hop_miss','Bar clipped. The practice cart keeps going.');}
      }
    }
  }
}
