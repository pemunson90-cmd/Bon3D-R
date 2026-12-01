// Bounded input-adapter check with synthetic events, not a browser/device claim.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { createInput } from '../src/input.js';
class Target {
  listeners = new Map(); style = {}; dataset = {}; tagName = 'CANVAS'; hidden = false;
  classes = new Set(); classList = { add: x => this.classes.add(x), remove: x => this.classes.delete(x) };
  addEventListener(name, fn) { this.listeners.set(name,[...(this.listeners.get(name)||[]),fn]); }
  fire(name, data={}) { const e={target:this,preventDefault(){this.prevented=true;},...data};for(const fn of this.listeners.get(name)||[])fn(e);return e; }
  setPointerCapture() {}
  getBoundingClientRect(){return {x:0,y:0,width:126,height:126};}
}
const win=new Target(),doc=new Target(),canvas=new Target(),root=new Target(),stick=new Target(),knob=new Target();
const buttons=['jump','form','ability','brake','interact'].map(action=>{const b=new Target();b.tagName='BUTTON';b.dataset.action=action;return b;});
root.querySelector=()=>stick;root.querySelectorAll=()=>buttons;stick.querySelector=()=>knob;doc.querySelector=()=>({hidden:false});
globalThis.window=win;globalThis.document=doc;
let pads=[];Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>pads}});
const input=createInput(canvas,root), results=[];
win.fire('keydown',{code:'KeyW',target:canvas});win.fire('keydown',{code:'Space',target:canvas});
let a=input.read(1/60);assert.equal(a.z,-1);assert.equal(a.jump,true);assert.equal(input.read(1/60).jump,undefined);
win.fire('keyup',{code:'KeyW',target:canvas});assert.equal(input.read(1/60).z,0);
const buttonEvent=win.fire('keydown',{code:'Space',target:buttons[0]});assert.equal(buttonEvent.prevented,undefined);
assert.equal(input.read(1/60).jump,undefined);results.push('Keyboard movement, edge-triggered jump, and native button Space activation');
stick.fire('pointerdown',{pointerId:1,clientX:63,clientY:19});buttons[0].fire('pointerdown',{pointerId:2});
a=input.read(1/60);assert.equal(a.z,-1);assert.equal(a.jump,true);assert.equal(a.mode,'touch');
buttons[0].fire('pointercancel',{pointerId:2});assert.equal(input.read(1/60).z,-1);
buttons[3].fire('pointerdown',{pointerId:3});assert.equal(input.read(1/60).brake,true);
win.fire('blur');a=input.read(1/60);assert.equal(a.z,0);assert.equal(a.brake,false);assert.equal(buttons[3].classes.has('pressed'),false);
results.push('Independent touch move/jump pointers, cancellation, held brake, blur release');
pads=[{connected:true,axes:[.7,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))}];
pads[0].buttons[0].pressed=true;pads[0].buttons[3].pressed=true;
a=input.read(1/60);assert.ok(a.x>.6);assert.equal(a.jump,true);assert.equal(a.ability,true);assert.equal(a.mode,'controller');
assert.equal(input.read(1/60).jump,undefined);
pads[0].axes[0]=0;pads[0].buttons.forEach(b=>b.pressed=false);input.read(1/60);
pads[0].buttons[14].pressed=true;pads[0].buttons[2].pressed=true;
a=input.read(1/60);assert.equal(a.x,-1);assert.equal(a.recover,true);
pads=[];a=input.read(1/60);assert.equal(a.x,0);assert.equal(a.recover,undefined);
results.push('Controller stick dead zone, button edges, D-pad, X recovery, disconnect release');
canvas.fire('pointerdown',{pointerId:4,clientX:20,clientY:20});canvas.fire('pointermove',{pointerId:4,clientX:40,clientY:30});
a=input.read(1/60);assert.ok(a.camera.yaw<0);assert.ok(a.camera.pitch>0);assert.equal(input.read(1/60).camera.yaw,0);
results.push('Camera drag deltas consumed once');
navigator.getGamepads=()=>{throw new Error('Gamepad policy denied');};
win.fire('keydown',{code:'KeyD',target:canvas});assert.equal(input.read(1/60).x,1);input.release();
results.push('Denied gamepad API leaves keyboard input usable');
const receipt={generatedAt:new Date().toISOString(),passed:true,checks:results,method:'Node synthetic input events against production prototype adapter',notObserved:['DOM layout','GPU rendering','physical controller','real touch screen','audio']};
writeFileSync(new URL('./input-check.json',import.meta.url),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
