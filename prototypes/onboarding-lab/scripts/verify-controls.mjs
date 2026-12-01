// Node-only input dispatch checks. These stubs do not render or launch a browser.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Controls } from '../src/controls.mjs';
const listeners = new Map(), elements = new Map(), results = [];
function element(id) {
  if(elements.has(id))return elements.get(id);
  const e={ id, style:{}, dataset:{}, classList:{add(){},remove(){}}, disabled:false,
    setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:100,height:100};},
    querySelector(){return element(id+'-knob');},querySelectorAll(){return e.buttons||[];},
    focus(){document.activeElement=e;},click(){e.onclick?.();} };
  elements.set(id,e);return e;
}
let mode='title',pad=null;
const actions=['charge','attack','jump','form','interact'].map(a=>{const e=element(a);e.dataset.act=a;return e;});
globalThis.window={addEventListener:(id,fn)=>listeners.set(id,fn)};
globalThis.document={body:{classList:{add(){}}},activeElement:null,hidden:false,
  addEventListener:(id,fn)=>listeners.set(id,fn),getElementById:element,querySelectorAll:()=>actions};
globalThis.matchMedia=()=>({matches:false});
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>pad?[pad]:[]}});
const controls=new Controls({mode:()=>mode,start(){},pause(){mode=mode==='play'?'menu':'play';controls.release();},camera(){},gesture(){}});
const key=(code,up=false)=>listeners.get(up?'keyup':'keydown')({code,repeat:false,preventDefault(){}});
const pointer=(id,x=90,y=50)=>({pointerId:id,clientX:x,clientY:y,preventDefault(){}});
function check(name,fn){try{fn();results.push({name,result:'pass'});}catch(e){results.push({name,result:'fail',error:e.message});}}
check('Keyboard actions are edges; movement and held jump coexist',()=>{
  mode='play';key('KeyD');key('Space');key('KeyF');let i=controls.read(0);
  assert.ok(i.mx===1&&i.jump&&i.jumpHeld&&i.attack);
  i=controls.read(0);assert.ok(i.mx===1&&!i.jump&&i.jumpHeld&&!i.attack);
  key('KeyD',true);key('Space',true);key('KeyF',true);i=controls.read(0);assert.ok(i.mx===0&&!i.jumpHeld);
});
check('Independent touch pointers release safely and blur clears the stick',()=>{
  const charge=element('charge'),stick=element('stick');
  charge.onpointerdown(pointer(1));charge.onpointerdown(pointer(2));charge.onpointerup(pointer(1));assert.ok(controls.read(0).charge);
  charge.onpointercancel(pointer(2));assert.equal(controls.read(0).charge,false);
  stick.onpointerdown(pointer(3));assert.ok(controls.read(0).mx>.9);
  listeners.get('blur')();assert.equal(mode,'menu');assert.equal(controls.read(0).mx,0);
  mode='play';stick.onpointerdown(pointer(4,10));assert.ok(controls.read(0).mx<-.9);
  stick.onlostpointercapture(pointer(4));assert.equal(controls.read(0).mx,0);
});
check('Gamepad starts, pauses, resumes, and requires neutral before gameplay',()=>{
  const start=element('start'),resume=element('resume');element('cover').buttons=[start];element('menu').buttons=[resume];
  start.onclick=()=>{mode='play';controls.release();};resume.onclick=start.onclick;
  mode='title';pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  const button=(n,on)=>{pad.buttons[n]={pressed:on,value:on?1:0};controls.poll();};
  controls.poll();button(0,true);assert.equal(mode,'play');assert.equal(controls.read(0).jump,false);
  button(0,false);pad.axes[0]=1;controls.poll();assert.equal(controls.read(0).mx,1);
  button(9,true);assert.equal(mode,'menu');button(9,false);pad.axes[0]=0;controls.poll();
  button(0,true);assert.equal(mode,'play');assert.equal(controls.read(0).jump,false);
  button(0,false);button(0,true);assert.equal(controls.read(0).jump,true);
  pad=null;controls.poll();assert.equal(controls.read(0).mx,0);assert.equal(controls.read(0).jumpHeld,false);
});
writeFileSync(new URL('../evidence/input-results.json',import.meta.url),JSON.stringify({scope:'Node event stubs only. No browser, real DOM, physical input, rendering, or accessibility observation.',results},null,2)+'\n');
results.forEach(r=>console.log(`${r.result.toUpperCase()} ${r.name}${r.error?' | '+r.error:''}`));
if(results.some(r=>r.result==='fail'))process.exitCode=1;
