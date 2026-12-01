// Local integration smoke check. DOM and GL below are API doubles, not a browser or GPU.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const base=fileURLToPath(new URL('.',import.meta.url));
const html=readFileSync(base+'Camera-Lab.html','utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const results=[];
function test(name,action){try{const detail=action();results.push({name,pass:true,detail});console.log('PASS '+name);}catch(error){results.push({name,pass:false,error:error.message});console.error('FAIL '+name+': '+error.message);}}

class SyntheticEvent {
  constructor(type,props={}){Object.assign(this,{type,defaultPrevented:false,repeat:false,ctrlKey:false,altKey:false,metaKey:false,button:0,pointerType:'mouse'},props);}
  preventDefault(){this.defaultPrevented=true;}
  stopPropagation(){}
}
class EventSurface {
  constructor(){this.listeners=new Map();}
  addEventListener(type,fn){if(!this.listeners.has(type))this.listeners.set(type,[]);this.listeners.get(type).push(fn);}
  removeEventListener(type,fn){this.listeners.set(type,(this.listeners.get(type)||[]).filter(f=>f!==fn));}
  dispatchEvent(e){e.target??=this;e.currentTarget=this;for(const fn of this.listeners.get(e.type)||[])fn(e);return !e.defaultPrevented;}
}
let document;
class Element extends EventSurface {
  constructor(tag,attrs={}){super();this.tagName=tag.toUpperCase();this.attrs={};this.children=[];this.dataset={};this.style={};this.parentNode=null;this._text='';this._value=undefined;this.checked=false;this.disabled=false;this.hidden=false;this.width=300;this.height=150;this.clientWidth=1100;this.clientHeight=620;
    this.classes=new Set();this.classList={add:(...names)=>names.forEach(n=>this.classes.add(n)),remove:(...names)=>names.forEach(n=>this.classes.delete(n)),contains:name=>this.classes.has(name),toggle:(name,force)=>{const active=force??!this.classes.has(name);if(active)this.classes.add(name);else this.classes.delete(name);return active;}};
    for(const [k,v] of Object.entries(attrs))this.setAttribute(k,v);
  }
  setAttribute(k,v){this.attrs[k]=String(v);if(k==='id')this.id=String(v);if(k==='class')this.className=String(v);if(k==='value')this._value=String(v);if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,s)=>s.toUpperCase())]=String(v);if(['checked','disabled','hidden'].includes(k))this[k]=true;if(k==='width'||k==='height')this[k]=Number(v);}
  getAttribute(k){return this.attrs[k]??null;}
  removeAttribute(k){delete this.attrs[k];if(['checked','disabled','hidden'].includes(k))this[k]=false;}
  set className(value){this.classes=new Set(value.split(/\s+/).filter(Boolean));}
  get className(){return [...this.classes].join(' ');}
  set textContent(value){this._text=String(value);this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  set innerHTML(value){this._text=String(value);this.children=[];}
  get innerHTML(){return this._text;}
  set value(value){this._value=String(value);}
  get value(){if(this._value!==undefined)return this._value;if(this.tagName==='SELECT')return this.children.find(c=>c.tagName==='OPTION')?.value||'';return '';}
  appendChild(child){child.parentNode=this;this.children.push(child);return child;}
  append(...children){for(const child of children)this.appendChild(child);}
  replaceChildren(...children){this.children=[];this._text='';this.append(...children);}
  remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);}
  focus(){document.activeElement=this;}
  blur(){if(document.activeElement===this)document.activeElement=document.body;}
  click(){if(!this.disabled)this.dispatchEvent(new SyntheticEvent('click'));}
  setPointerCapture(id){this.pointerId=id;}
  releasePointerCapture(){this.pointerId=undefined;}
  getBoundingClientRect(){return {x:0,y:0,left:0,top:0,width:this.clientWidth,height:this.clientHeight,right:this.clientWidth,bottom:this.clientHeight};}
  matches(selector){if(selector.startsWith('#'))return this.id===selector.slice(1);if(selector.startsWith('.'))return this.classes.has(selector.slice(1));const m=selector.match(/^\[([^=\]]+)(?:=["']?([^"'\]]+)["']?)?\]$/);if(m)return this.getAttribute(m[1])!==null&&(m[2]===undefined||this.getAttribute(m[1])===m[2]);return this.tagName.toLowerCase()===selector.toLowerCase();}
  querySelectorAll(selector){const selectors=selector.split(',').map(s=>s.trim()),result=[];const visit=e=>{for(const child of e.children){if(selectors.some(s=>child.matches(s)))result.push(child);visit(child);}};visit(this);return result;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  getContext(type){if(this.id==='scene'&&type==='webgl')return gl;if(type==='2d')return map;throw new Error('Unexpected canvas context '+type);}
}
document=new EventSurface();
const root=new Element('root'),stack=[root];
const markup=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<!--[\s\S]*?-->/g,'');
for(const token of markup.matchAll(/<\/?[a-zA-Z][^>]*>|[^<]+/g)){
  const text=token[0];
  if(text.startsWith('</')){const tag=text.slice(2,-1).trim().toUpperCase();while(stack.length>1){const item=stack.pop();if(item.tagName===tag)break;}}
  else if(text.startsWith('<')){const tag=text.match(/^<([\w-]+)/)[1],attrs={};const rest=text.slice(tag.length+1,-1);for(const a of rest.matchAll(/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[a[1]]=a[2]??a[3]??a[4]??'';const el=new Element(tag,attrs);stack.at(-1).appendChild(el);if(!/^(meta|input|br|hr|link|img|area|base|embed|param|source|track|wbr)$/i.test(tag)&&!text.endsWith('/>'))stack.push(el);}
  else stack.at(-1)._text+=text;
}
document.body=root.querySelector('body');document.documentElement=root.querySelector('html');document.activeElement=document.body;document.hidden=false;
document.querySelectorAll=s=>root.querySelectorAll(s);document.querySelector=s=>root.querySelector(s);document.getElementById=id=>root.querySelector('#'+id);document.createElement=tag=>new Element(tag);
const window=new EventSurface();window.document=document;window.innerWidth=1500;window.innerHeight=900;window.devicePixelRatio=1;
const map={playerPoint:null,clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},fillText(){},closePath(){},save(){},restore(){},translate(){},rotate(){},arc(x,y,r){if(r===3)this.playerPoint={x:(135-x)/2.5,z:(160-y)/2.5};}};
const glStats={drawCalls:0,uploadedVertices:0,shaderSources:[],frameViewports:[],dynamic:null,matrices:[],buffers:0};
const constants=['VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','DEPTH_TEST','LEQUAL','CULL_FACE','ARRAY_BUFFER','FLOAT','STATIC_DRAW','DYNAMIC_DRAW','SCISSOR_TEST','TRIANGLES','COLOR_BUFFER_BIT','DEPTH_BUFFER_BIT'];
const gl={};constants.forEach((name,i)=>gl[name]=i+1);
let handle=0,boundBuffer=null;
Object.assign(gl,{
  createShader:()=>({id:++handle}),shaderSource(shader,source){assert(source.includes('void main'));glStats.shaderSources.push(source);},compileShader(){},getShaderParameter:()=>true,getShaderInfoLog:()=>'',
  createProgram:()=>({id:++handle}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,getProgramInfoLog:()=>'',useProgram(){},getAttribLocation:(_,name)=>['aPosition','aNormal','aColor'].indexOf(name),getUniformLocation:(_,name)=>name,
  createBuffer:()=>({id:++handle}),bindBuffer(_,buffer){boundBuffer=buffer;},bufferData(_,data,usage){assert(boundBuffer);assert.equal(data.length%9,0);assert(data.every(Number.isFinite),'Non-finite uploaded mesh data');glStats.uploadedVertices+=data.length/9;glStats.buffers++;if(usage===gl.DYNAMIC_DRAW)glStats.dynamic=data;},
  enable(){},disable(){},depthFunc(){},uniform3fv(){},uniform3f(){},enableVertexAttribArray(){},vertexAttribPointer(){},clearColor(){},clear(){},scissor(){},
  viewport(x,y,width,height){assert(width>0&&height>0);glStats.frameViewports.push({x,y,width,height});},uniformMatrix4fv(_,transpose,data){assert.equal(transpose,false);assert.equal(data.length,16);assert(data.every(Number.isFinite));glStats.matrices.push(Array.from(data));},drawArrays(mode,first,count){assert.equal(mode,gl.TRIANGLES);assert.equal(first,0);assert(count>0&&count%3===0);glStats.drawCalls++;},
  deleteBuffer(){},deleteProgram(){},deleteShader(){}
});
let now=0,rafId=0,raf=[],pads=[],downloads=[];const forbiddenCalls=[];
const forbidden=name=>(...args)=>{forbiddenCalls.push(name);throw new Error('Forbidden runtime call '+name);};
const storage=new Proxy({}, {get(_,name){return forbidden('storage.'+String(name));}});
const context=vm.createContext({console,document,window,Event:SyntheticEvent,performance:{now:()=>now},navigator:{getGamepads:()=>pads},devicePixelRatio:1,
  matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:fn=>{raf.push({id:++rafId,fn});return rafId;},cancelAnimationFrame:id=>{raf=raf.filter(r=>r.id!==id);},
  setTimeout:fn=>{fn();return 0;},clearTimeout(){},Blob:class{constructor(parts,options){this.parts=parts;this.type=options?.type;}},URL:{createObjectURL(blob){downloads.push(blob);return 'blob:synthetic-local-download';},revokeObjectURL(){}},
  fetch:forbidden('fetch'),XMLHttpRequest:forbidden('XMLHttpRequest'),WebSocket:forbidden('WebSocket'),Worker:forbidden('Worker'),localStorage:storage,sessionStorage:storage,indexedDB:storage,
});
window.window=window;window.performance=context.performance;window.navigator=context.navigator;window.matchMedia=context.matchMedia;
const $=id=>{const element=document.getElementById(id);assert(element,'Missing DOM id '+id);return element;};
function event(target,type,props){const e=new SyntheticEvent(type,props);target.dispatchEvent(e);return e;}
function advance(ms=1000/60){now+=ms;const queued=raf;raf=[];glStats.frameViewports=[];assert.equal(queued.length,1,'Expected exactly one animation callback');queued[0].fn(now);}
function frames(count=12,ms=1000/60){for(let i=0;i<count;i++)advance(ms);}
function key(code,down=true){return event(window,down?'keydown':'keyup',{code});}
const position=()=>{assert(map.playerPoint,'Map did not expose its shared player point');return {...map.playerPoint};};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function reset(){document.activeElement=document.body;const button=document.querySelector('[data-action="reset"]');assert(button);button.click();frames(14);}
function pause(value){const active=!$('pause-overlay').hidden;if(active!==value){document.activeElement=document.body;$('pause').click();frames(2);}}

test('Packed artifact is self-contained and matches its build manifest',()=>{
  assert.equal(scripts.length,1);assert(!/(?:src|href)=["'](?:https?:|\/\/)/i.test(html));assert(!/\bimport\s*(?:\(|[\s{*])/m.test(scripts[0]));assert(html.includes("connect-src 'none'"));
  const manifest=JSON.parse(readFileSync(base+'evidence/build.json','utf8')),sha=createHash('sha256').update(html).digest('hex');assert.equal(sha,manifest.sha256);assert.equal(Buffer.byteLength(html),manifest.bytes);
  const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size,'Duplicate DOM ids');
  return {bytes:manifest.bytes,sha256:sha,inlineScripts:scripts.length,externalDependencies:0,uniqueElementIds:ids.length};
});
test('Packed script starts and draws a shared scene into two equal views',()=>{
  new vm.Script(scripts[0],{filename:'Camera-Lab.html:inline'}).runInContext(context,{timeout:5000});frames(15);
  assert($('fatal').hidden);assert.match($('build-id').textContent,/Camera Lab/);assert.equal($('station').children.length,6);assert.equal(glStats.shaderSources.length,2);assert(glStats.drawCalls>=60);
  const v=glStats.frameViewports;assert.equal(v.length,2);assert.equal(v[0].x,0);assert.equal(v[0].width,550);assert.equal(v[1].x,550);assert.equal(v[1].width,550);assert.equal(v[0].height,620);
  assert.match($('metric-a').innerHTML,/A \/ /);assert.match($('metric-b').innerHTML,/B \/ /);assert.equal($('lock-button').getAttribute('aria-pressed'),'false');
  return {frames:15,drawCalls:glStats.drawCalls,viewports:v,lockAtLaunch:false,shaderCompilation:'stubbed, not observed'};
});

if(raf.length){
  test('View, help and comfort controls update their wired state',()=>{
    $('help').click();assert(!$('instructions').hidden);assert.equal($('help').getAttribute('aria-expanded'),'true');$('help').click();
    for(const mode of ['classic','recovery','split']){const tab=document.querySelectorAll('[data-view]').find(e=>e.dataset.view===mode);tab.click();frames(2);assert.equal(tab.getAttribute('aria-pressed'),'true');assert.equal(glStats.frameViewports.length,mode==='split'?2:1);if(mode!=='split')assert.equal(glStats.frameViewports[0].width,1100);}
    $('distance').value='6.7';event($('distance'),'input');assert.equal($('distance-out').textContent,'6.7 m');$('distance').value='5.4';event($('distance'),'input');
    $('preset').value='manual';event($('preset'),'change');assert.equal(Number($('recovery').value),0);assert(!$('auto-follow').checked);$('preset').value='balanced';event($('preset'),'change');
    $('invert-x').checked=true;event($('invert-x'),'change');$('invert-x').checked=false;event($('invert-x'),'change');
    return {viewModes:3,helpExpanded:true,distanceInput:'6.7 m',manualPresetSideRecovery:0};
  });
  test('Keyboard movement and jump reach the shared player simulation',()=>{
    reset();const before=position();const movement=key('KeyW');assert(movement.defaultPrevented);frames(20);key('KeyW',false);frames(10);const after=position();assert(distance(before,after)>.75);
    reset();const baseY=glStats.dynamic[1];key('Space');advance();key('Space',false);frames(12);const jumpY=glStats.dynamic[1];assert(jumpY>baseY+.3);frames(70);
    return {distanceMoved:distance(before,after),meshHeightIncrease:jumpY-baseY};
  });
  test('Focused comfort control does not also move the character',()=>{
    reset();const before=position();$('distance').focus();const movement=key('KeyW');assert(!movement.defaultPrevented);frames(20);key('KeyW',false);$('distance').blur();frames(10);assert(distance(before,position())<.001);
    return {focusTag:'INPUT',unexpectedMovement:distance(before,position())};
  });
  test('Blur pauses, clears held input and prevents low-rate catch-up',()=>{
    reset();key('KeyW');frames(10);event(window,'blur');assert(!$('pause-overlay').hidden);frames(8);const before=position(),timer=$('timer').textContent;advance(5000);frames(8);assert(distance(before,position())<.001);assert.equal($('timer').textContent,timer);
    pause(false);frames(40);const resting=position();frames(30);assert(distance(resting,position())<.001);
    return {backgroundIntervalMs:5000,pausedMovement:distance(before,before),heldInputCleared:true};
  });
  test('Landmark lock is opt-in and manual camera input releases it',()=>{
    reset();key('KeyL');advance();key('KeyL',false);frames(12);assert.equal($('lock-button').getAttribute('aria-pressed'),'true');assert.match($('lock-status').textContent,/locked/i);
    event($('scene'),'pointerdown',{pointerId:10,clientX:150,clientY:120});event($('scene'),'pointermove',{pointerId:10,clientX:200,clientY:120});frames(12);assert.equal($('lock-button').getAttribute('aria-pressed'),'false');assert.match($('lock-status').textContent,/look|free/i);
    event($('scene'),'pointercancel',{pointerId:10});const heading=$('heading-text').textContent;event($('scene'),'pointermove',{pointerId:10,clientX:700,clientY:120});frames(12);assert.equal($('heading-text').textContent,heading);
    return {lockedOnRequest:true,releasedByLook:true,cancelledLookStayedStill:true};
  });
  test('Mock controller moves, switches view and clears on disconnect',()=>{
    reset();const before=position();const pad={connected:true,axes:[0,-1,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};pads=[pad];frames(20);assert.equal($('device').textContent,'Controller');assert(distance(before,position())>.6);
    pad.axes=[0,0,0,0];pad.buttons[3]={pressed:true,value:1};advance();pad.buttons[3]={pressed:false,value:0};frames(2);assert.equal(glStats.frameViewports.length,1);
    pads=[];frames(40);const stopped=position();frames(20);assert(distance(stopped,position())<.001);document.querySelectorAll('[data-view]').find(e=>e.dataset.view==='split').click();
    return {mockMovement:true,viewButton:true,disconnectReleased:true,physicalControllerObserved:false};
  });
  test('Touch pad cancellation clears movement and capture styling',()=>{
    reset();$('touch-toggle').checked=true;event($('touch-toggle'),'change');assert(document.body.classList.contains('touch'));const pad=$('move-pad'),before=position();
    event(pad,'pointerdown',{pointerId:22,pointerType:'touch',clientX:80,clientY:100});event(pad,'pointermove',{pointerId:22,pointerType:'touch',clientX:80,clientY:55});frames(20);assert(distance(before,position())>.5);assert(pad.classList.contains('held'));
    event(pad,'pointercancel',{pointerId:22,pointerType:'touch'});assert(!pad.classList.contains('held'));frames(40);const stopped=position();event(pad,'pointermove',{pointerId:22,pointerType:'touch',clientX:80,clientY:0});frames(20);assert(distance(stopped,position())<.001);
    return {cancelledMovement:true,cancelledStyle:true,physicalTouchObserved:false};
  });
  test('Practice controls change the player station and reset recovers course start',()=>{
    $('station').value='2';event($('station'),'change');assert.match($('station-hint').textContent,/roof/i);$('visit').click();frames(15);const p=position();assert(Math.abs(p.x-3.1)<.05&&Math.abs(p.z-16)<.05);assert.match($('objective').textContent,/Practice/);reset();const start=position();assert(Math.hypot(start.x,start.z)<.01);
    return {roofStation:p,resetPosition:start};
  });
  test('A jump edge survives animation frames shorter than a simulation tick',()=>{
    reset();$('record').click();const baseY=glStats.dynamic[1];key('Space');advance(1);key('Space',false);advance(1);const beforeTickY=glStats.dynamic[1];assert(Math.abs(beforeTickY-baseY)<.001);advance(7);const afterTickY=glStats.dynamic[1];assert(afterTickY>baseY+.03);$('record').click();frames(65);
    return {substepFramesMs:[1,1,7],meshRiseBeforeTick:beforeTickY-baseY,meshRiseAfterTick:afterTickY-baseY};
  });
  test('Record, paused replay and export preserve the shared route and settings',()=>{
    reset();assert(!$('compare-panel').hidden);$('record').click();assert.equal($('record').textContent,'Stop recording');assert($('replay').disabled);
    key('KeyW');frames(16);key('KeyW',false);key('Space');advance();key('Space',false);frames(16);
    event($('scene'),'pointerdown',{pointerId:31,clientX:150,clientY:120});event($('scene'),'pointermove',{pointerId:31,clientX:168,clientY:127});advance();event($('scene'),'pointerup',{pointerId:31});
    $('distance').value='6.2';event($('distance'),'input');frames(60);$('record').click();assert(!$('replay').disabled);assert.match($('record-status').textContent,/Recorded/);
    $('export').click();assert(downloads.length);const before=JSON.parse(downloads.at(-1).parts.join(''));assert(before.frames>100);assert.equal(before.sharedPlayerAndInput,true);assert.equal(before.cameras.length,2);
    pause(true);$('replay').click();assert($('pause-overlay').hidden,'Replay did not resume from pause');assert($('distance').disabled);assert($('record').disabled);frames(6);
    pause(true);frames(8);const pausedPoint=position();advance(3000);frames(8);assert(distance(pausedPoint,position())<.001);pause(false);
    // Live movement/look is ignored during playback and released when playback stops.
    key('KeyD');event($('scene'),'pointerdown',{pointerId:32,clientX:30,clientY:30});event($('scene'),'pointermove',{pointerId:32,clientX:200,clientY:80});event($('scene'),'pointerup',{pointerId:32});
    let count=0;while(!/Replay complete/.test($('record-status').textContent)&&count++<200)advance();key('KeyD',false);
    assert(count<200,'Replay did not finish');assert.match($('record-status').textContent,/End position error 0\.000000 m/);assert(!$('distance').disabled);assert(!$('record').disabled);assert.equal($('distance').value,'6.2');
    $('export').click();const after=JSON.parse(downloads.at(-1).parts.join(''));assert.equal(after.frames,before.frames);assert(after.lastReplay.completed);assert(after.lastReplay.positionError<1e-9);assert(after.lastReplay.gateMatches);assert(after.lastReplay.fallsMatch);assert.equal(after.cameras[0].frames,after.cameras[1].frames);
    $('distance').value='5.4';event($('distance'),'input');
    return {recordedFrames:after.frames,playbackFrames:after.lastReplay.frames,positionError:after.lastReplay.positionError,exportedCameraSummaries:after.cameras.length,replayFromPause:true,playbackPause:true,liveInputIgnored:true,recordedSettingRestored:true};
  });
  test('Runtime never requests network or game storage',()=>{assert.deepEqual(forbiddenCalls,[]);return {forbiddenCalls,glApiCallsObserved:glStats.drawCalls,nonFiniteGeometry:false};});
}
const report={kind:'Packed artifact API smoke check',artifact:'prototypes/camera-lab/Camera-Lab.html',sha256:createHash('sha256').update(html).digest('hex'),environment:'Node VM with minimal DOM/WebGL API doubles; no browser, real GPU or network',passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length,results,limits:['API doubles do not enforce every DOM/WebGL rule.','Shader compilation/linking return success in the double; real shader execution is unverified.','No pixels, frame rate, actual keyboard/controller/touch, audio or human comfort are observed.','Offline file launch remains unobserved because browser permission was denied.']};
mkdirSync(base+'evidence',{recursive:true});writeFileSync(base+'evidence/artifact-verification.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:report.passed,failed:report.failed,sha256:report.sha256}));
if(report.failed)process.exitCode=1;
