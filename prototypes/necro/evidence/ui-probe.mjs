// Explicit UI interaction simulation. Fake DOM/canvas and a no-op renderer.
// This does not launch a browser, execute GPU commands, render pixels or audition audio.
// Run: node --experimental-vm-modules prototypes/necro/evidence/ui-probe.mjs
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three/webgpu';
import * as simulation from '../src/sim.mjs';
import * as world from '../src/world.mjs';
import * as content from '../src/content.mjs';
import * as worldView from '../src/world-view.mjs';
import * as avatar from '../src/avatar.mjs';
import * as audio from '../src/audio.mjs';
import * as camera from '../src/camera.mjs';
import * as identity from '../src/identity.mjs';
import * as navigation from '../src/navigation.mjs';

const nodes=new Map(),listeners=new Map(),storage=new Map();
let time=0,frame,activeState,pad=null,renderCalls=0;
const noop=()=>{};
const draw=new Proxy({measureText:t=>({width:String(t).length*8})},{get:(target,key)=>target[key]??noop,set:(target,key,value)=>(target[key]=value,true)});
class Element {
  constructor(id=''){this.id=id;this.style={};this.dataset={};this.listeners=new Map();this.children=[];this.width=240;this.height=240;this.disabled=false;this._html='';this.classList={add:noop,remove:noop,toggle:noop};}
  set innerHTML(value){this._html=value;this.children=[];for(const match of value.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)){const child=new Element();child.dataset.command=/data-command="([^"]+)"/.exec(match[1])?.[1];child.disabled=/\bdisabled\b/.test(match[1]);child.parent=this;this.children.push(child);}for(const match of value.matchAll(/<canvas[^>]*id="([^"]+)"/g))nodes.set(match[1],new Element(match[1]));}
  get innerHTML(){return this._html;}
  getContext(){return draw;}
  addEventListener(name,fn){if(!this.listeners.has(name))this.listeners.set(name,[]);this.listeners.get(name).push(fn);}
  emit(name,event={}){for(const fn of this.listeners.get(name)||[])fn({target:this,preventDefault:noop,...event});}
  querySelectorAll(selector){if(selector.startsWith('button'))return this.children.filter(c=>selector.includes(':not')?!c.disabled:true);return [];}
  querySelector(selector){if(selector.startsWith('button'))return this.querySelectorAll(selector)[0];this.parts ||= new Map();if(!this.parts.has(selector))this.parts.set(selector,new Element());return this.parts.get(selector);}
  closest(selector){return selector==='[data-command]'&&this.dataset.command?this:null;}
  focus(){document.activeElement=this;}
  click(){if(!this.disabled){this.onclick?.({target:this});this.emit('click');this.parent?.emit('click',{target:this});}}
  setPointerCapture(){}
  getBoundingClientRect(){return {left:0,top:0,width:112,height:112};}
}
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
for(const m of html.matchAll(/id="([^"]+)"/g))nodes.set(m[1],new Element(m[1]));
const touchButtons=[...html.matchAll(/data-action="([^"]+)"/g)].map(m=>{const node=new Element();node.dataset.action=m[1];return node;});
const document={body:new Element('body'),activeElement:null,hidden:false,getElementById:id=>nodes.get(id),createElement:()=>new Element(),querySelectorAll:selector=>selector==='[data-action]'?touchButtons:[],addEventListener:(name,fn)=>listeners.set(`document:${name}`,fn)};
class NoRenderer {
  constructor(){this.backend={isWebGPUBackend:false};}
  async init(){}
  setPixelRatio(){}
  setSize(){}
  setAnimationLoop(fn){frame=fn;}
  render(){renderCalls++;}
}
const context=vm.createContext({console,document,navigator:{maxTouchPoints:1,getGamepads:()=>pad?[pad]:[]},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},performance:{now:()=>time},innerWidth:1280,innerHeight:800,devicePixelRatio:1,location:{search:'',href:'file:///Necropolis.html'},URL,URLSearchParams,Blob,setTimeout,clearTimeout,matchMedia:()=>({matches:true}),addEventListener:(name,fn)=>{if(!listeners.has(name))listeners.set(name,[]);listeners.get(name).push(fn);}});
const registry={
  'three/webgpu':{...THREE,WebGPURenderer:NoRenderer},
  './sim.mjs':{...simulation,createState:(...args)=>(activeState=simulation.createState(...args))},
  './world.mjs':world,'./content.mjs':content,'./world-view.mjs':worldView,'./avatar.mjs':avatar,'./audio.mjs':audio,'./camera.mjs':camera,'./identity.mjs':identity,'./navigation.mjs':navigation,'./style.css':{},
};
const mod=new vm.SourceTextModule(readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8'),{context,identifier:fileURLToPath(new URL('../src/main.mjs',import.meta.url))});
await mod.link(specifier=>{const data=registry[specifier];assert.ok(data,`Unexpected import ${specifier}`);return new vm.SyntheticModule(Object.keys(data),function(){for(const [key,value]of Object.entries(data))this.setExport(key,value);},{context});});
await mod.evaluate();await new Promise(resolve=>setImmediate(resolve));assert.equal(typeof frame,'function');
const advance=(seconds=1/60,count=1)=>{for(let i=0;i<count;i++){time+=seconds*1000;frame(time);}};
const key=(code,down=true)=>{for(const fn of listeners.get(down?'keydown':'keyup')||[])fn({code,repeat:false,preventDefault:noop});};
const command=id=>{const choice=nodes.get('panel').children.find(c=>c.dataset.command===id);assert.ok(choice,`Missing command ${id}`);choice.click();};
command('start');advance(1/60,7);
assert.equal(activeState.paused,false);assert.ok(storage.has('bon3dr.necro.prototype.v1'));
const earlyLetters=simulation.createState();earlyLetters.flags.roofMail=true;
assert.equal(navigation.taskView(earlyLetters,'postal').target.id,'canal_mail');
earlyLetters.flags.canalMail=true;
assert.equal(navigation.taskView(earlyLetters,'postal').target.id,'office_in');
// A press arriving between fixed ticks must survive multiple high-refresh frames.
key('Space');advance(1/144);key('Space',false);advance(1/144,3);assert.ok(activeState.player.vy>0,'High-refresh jump edge was lost');
console.log(JSON.stringify({check:'real main UI boot and 144 Hz input-edge retention',renderer:'no-op stub, zero GPU output'}));
advance(1/60,90);
// Declared interaction fixture: at an authored door, then counter, using actual UI key events.
Object.assign(activeState.player,{x:-26,y:0,z:3.1,vx:0,vy:0,vz:0,grounded:true});
key('KeyE');advance(1/60);key('KeyE',false);advance(1/60,30);assert.equal(activeState.scene,'office');
Object.assign(activeState.player,{x:0,y:0,z:4,vx:0,vy:0,vz:0,grounded:true});
key('KeyE');advance(1/60,8);key('KeyE',false);assert.ok(activeState.dialogue);assert.equal(activeState.flags.job,true);
key('KeyE');advance(1/60);key('KeyE',false);advance(1/60,15);assert.equal(activeState.dialogue,null);
console.log(JSON.stringify({check:'keyboard doorway, interior service, dialogue dismissal and saved job'}));
// Separate pointer owners for movement, held brake and jumping, then cancellation.
const stick=nodes.get('stick'),brake=touchButtons.find(b=>b.dataset.action==='brake'),jump=touchButtons.find(b=>b.dataset.action==='jump');
stick.emit('pointerdown',{pointerId:1,clientX:95,clientY:56});brake.emit('pointerdown',{pointerId:2});advance(1/60,25);assert.ok(Math.hypot(activeState.player.vx,activeState.player.vz)<2.5);
jump.emit('pointerdown',{pointerId:3});advance(1/60,2);assert.ok(activeState.player.vy>0);
stick.emit('pointercancel',{pointerId:1});brake.emit('pointercancel',{pointerId:2});jump.emit('pointercancel',{pointerId:3});advance(1/60,100);assert.ok(Math.hypot(activeState.player.vx,activeState.player.vz)<.01);
console.log(JSON.stringify({check:'simultaneous touch move/brake/jump and pointer cancellation'}));
// A real menu click invokes the shipping transit path. Destination gating stays authoritative.
activeState.scene='city';Object.assign(activeState.player,{x:-42,y:-4,z:40,vx:0,vy:0,vz:0,grounded:true});
key('KeyE');advance(1/60,10);key('KeyE',false);assert.equal(activeState.menu,'transit');
assert.equal(nodes.get('panel').children.find(c=>c.dataset.command==='ride:financial').disabled,true);
const padButtons=Array.from({length:17},()=>({pressed:false,value:0}));pad={axes:[0,0,0,0],buttons:padButtons};
advance(1/60);padButtons[0].pressed=true;advance(1/60);padButtons[0].pressed=false;advance(1/60,15);assert.ok(activeState.ride);assert.equal(activeState.ride.to,'undertaking');
advance(1/60,1000);assert.equal(activeState.ride,null);assert.equal(activeState.completedRides,1);
console.log(JSON.stringify({check:'transit menu locks Financial; controller A selects available destination; ride disembarks'}));
key('Escape');advance(1/60,2);assert.equal(activeState.paused,true);const before={...activeState.player};advance(1/60,15);assert.equal(activeState.player.x,before.x);command('resume');advance(1/60,2);assert.equal(activeState.paused,false);
console.log(JSON.stringify({check:'pause/resume through shipping UI'}));

// New task controls use actual click handlers. Position fixtures isolate UI from route coverage.
nodes.get('track-quays').click();advance(1/60,8);
assert.match(nodes.get('objective-title').textContent,/Quay/);
nodes.get('track-postal').click();advance(1/60,8);
assert.match(nodes.get('objective-title').textContent,/letters|letter|Office/);
nodes.get('track-quays').click();
function fixtureAt(id){const item=world.WORLD.interactions.find(i=>i.id===id);assert.ok(item);activeState.scene=item.scene;Object.assign(activeState.player,{x:item.x,y:item.y,z:item.z,vx:0,vy:0,vz:0,grounded:true});advance(1/60,35);}
function useKey(){key('KeyE');advance(1/60,8);key('KeyE',false);}
function closeDialogue(){if(activeState.dialogue){key('KeyE');advance(1/60);key('KeyE',false);advance(1/60,20);}}
fixtureAt('quay_keeper');useKey();assert.equal(activeState.flags.quayParcel,true);closeDialogue();advance(1/60,8);
assert.match(nodes.get('objective-title').textContent,/choose a route/);
assert.match(nodes.get('lead-distance').textContent,/RELAY OPTION/);
fixtureAt('quay_nurse');useKey();assert.equal(activeState.flags.quayDirect,true);closeDialogue();
fixtureAt('quay_valve');useKey();assert.equal(activeState.flags.quayRestored,true);closeDialogue();
fixtureAt('quays');useKey();assert.equal(activeState.menu,'transit');
assert.equal(nodes.get('panel').children.find(c=>c.dataset.command==='ride:financial').disabled,true);
command('ride:arrival');advance(1/60,1200);assert.equal(activeState.ride,null);assert.equal(activeState.completedRides,2);
nodes.get('map-open').click();assert.ok(nodes.get('big-map'));command('track-postal');advance(1/60,8);assert.match(nodes.get('objective-label').textContent,/POSTAL/);
console.log(JSON.stringify({check:'postal/quays task tabs, two delivery leads, keeper/nurse/valve UI, fourth-stop boarding and notebook tracking',simulationFrames:renderCalls,storageKeys:[...storage.keys()],notObserved:['browser layout','GPU pixels','physical controller','touch device','audio']}));
