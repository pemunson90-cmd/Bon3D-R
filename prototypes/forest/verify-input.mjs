// Bounded event-handler simulation. This does not exercise a browser or physical device.
import assert from 'node:assert/strict';
import {ForestInput} from './input.mjs';
class Element {
  constructor(){this.handlers={};this.style={};this.dataset={};this.hidden=false;this.disabled=false;}
  addEventListener(name,fn){(this.handlers[name]??=[]).push(fn);}
  emit(name,event={}){for(const fn of this.handlers[name]||[])fn(event);}
  setPointerCapture(){}
  getBoundingClientRect(){return{left:0,top:0,width:132,height:132};}
  querySelectorAll(){return[];}
}
const win=new Element(),doc=new Element(),canvas=new Element(),stick=new Element(),knob=new Element(),recenter=new Element();
const jump=new Element(),form=new Element(),use=new Element();jump.dataset.action='jump';form.dataset.action='form';use.dataset.action='interact';
const elements={'#stick':stick,'#stick-knob':knob,'#touch-camera':recenter};
doc.querySelector=id=>elements[id];doc.querySelectorAll=selector=>selector==='[data-action]'?[jump,form,use]:[];doc.hidden=false;
globalThis.window=win;globalThis.document=doc;globalThis.HTMLInputElement=class {};
let pads=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>pads},configurable:true});
let paused=true,blurCalls=0,recenterCalls=0;
const input=new ForestInput(canvas,{isModal:()=>paused,pause:()=>paused=!paused,blur:()=>{blurCalls++;},recenter:()=>recenterCalls++});
const key=code=>({code,repeat:false,target:canvas,prevented:false,preventDefault(){this.prevented=true;}});
const tab=key('Tab');win.emit('keydown',tab);assert(!tab.prevented,'native Tab navigation survives in menus');
const space=key('Space');win.emit('keydown',space);assert(!space.prevented,'native Space button activation survives in menus');
paused=false;win.emit('keydown',key('KeyW'));win.emit('keydown',key('Space'));
let action=input.consume(0);assert.equal(action.mz,-1);assert(action.jump&&action.jumpHeld);assert(!input.consume(0).jump,'jump edge consumed once');
action=input.consume(Math.PI/2);assert(Math.abs(action.mx+1)<1e-8,'movement rotates with camera');
win.emit('keyup',key('KeyW'));win.emit('keyup',key('Space'));
const pointer=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}});
stick.emit('pointerdown',pointer(1,108,66));jump.emit('pointerdown',pointer(2,0,0));use.emit('pointerdown',pointer(3,0,0));
canvas.emit('pointerdown',pointer(4,50,50));canvas.emit('pointermove',pointer(4,70,55));
action=input.consume(0);assert(action.mx>.9&&action.jump&&action.jumpHeld&&action.interact,'move/look/jump/use coexist across four pointers');
assert(input.consumeLook().x>0,'camera pointer stays independent');
jump.emit('pointercancel',pointer(2,0,0));stick.emit('lostpointercapture',pointer(1,0,0));
action=input.consume(0);assert(!action.jumpHeld&&action.mx===0,'canceled touch releases held input');
const pad={connected:true,mapping:'standard',axes:[0,-1,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};pads=[pad];
pad.buttons[0].pressed=true;pad.buttons[1].pressed=true;pad.buttons[4].pressed=true;input.poll(1/60,false);action=input.consume(0);
assert(action.jump&&action.jumpHeld&&action.interact&&action.form&&action.mz===-1,'standard gamepad maps the actual simulation vocabulary');
input.poll(1/60,false);action=input.consume(0);assert(!action.jump&&!action.interact&&!action.form,'held gamepad buttons do not repeat action edges');
pad.buttons[11].pressed=true;input.poll(1/60,false);assert.equal(recenterCalls,1);
win.emit('blur');assert.equal(blurCalls,1);assert.equal(input.consume(0).mz,0);
pads=[];input.poll(1/60,false);assert(!input.consume(0).jumpHeld,'disconnect releases gamepad jump');
console.log(JSON.stringify({evidence:'Mocked native event handlers only; no browser, GPU, touch device or physical controller was accessed.',questionsAnswered:['Keyboard menus retain native Tab and Space','Movement is camera relative','Jump/action edges consume once','Independent touch pointers can move/look/jump/use together','Canceled pointers and blur release input','Standard gamepad maps to same simulation actions','Gamepad disconnect releases held state'],result:'passed'},null,2));
