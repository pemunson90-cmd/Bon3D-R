import { freshInput } from './lab.mjs';

const binding = { Space: 'jump', KeyF: 'attack', KeyC: 'form', KeyE: 'interact', ShiftLeft: 'charge', ShiftRight: 'charge' };
export class Controls {
  constructor({ mode, start, pause, camera, gesture }) {
    this.mode = mode; this.start = start; this.pause = pause; this.camera = camera; this.gesture = gesture;
    this.keys = new Set(); this.pressed = new Set(); this.touch = new Map(); this.padPrev = [];
    this.stick = { x: 0, y: 0 }; this.pad = null; this.device = 'keyboard'; this.menuIndex = 0; this.padBlocked = false; this.stickPointer = null;
    window.addEventListener('keydown', e => {
      if (e.repeat) return;
      this.device = 'keyboard'; this.gesture();
      if (this.mode() !== 'play') {
        if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); this.pause(); }
        return;
      }
      if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
      this.keys.add(e.code); if (binding[e.code]) this.pressed.add(binding[e.code]);
      if (e.code === 'Escape' || e.code === 'KeyP') this.pause();
      if (e.code === 'KeyV') this.camera();
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.release(); if (this.mode() === 'play') this.pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.release(); if (this.mode() === 'play') this.pause(); } });
    window.addEventListener('orientationchange', () => this.release());
    window.addEventListener('pointerdown', e => { this.gesture(); if (e.pointerType === 'touch') { this.device = 'touch'; document.body.classList.add('touch'); } });
    if (matchMedia('(pointer:coarse)').matches) { this.device = 'touch'; document.body.classList.add('touch'); }
    const el = document.getElementById('stick');
    const move = e => { const r=el.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.4),y=(e.clientY-r.top-r.height/2)/(r.height*.4),length=Math.max(1,Math.hypot(x,y));
      this.stick={x:x/length,y:y/length};el.querySelector('i').style.transform=`translate(${this.stick.x*35}px,${this.stick.y*35}px)`; };
    el.onpointerdown = e => { if(this.stickPointer!==null)return;this.stickPointer=e.pointerId;el.setPointerCapture(this.stickPointer);move(e); };
    el.onpointermove = e => { if(e.pointerId===this.stickPointer)move(e); };
    el.onpointerup = el.onpointercancel = el.onlostpointercapture = e => { if(e.pointerId!==this.stickPointer)return;this.stickPointer=null;this.stick={x:0,y:0};el.querySelector('i').style.transform=''; };
    for(const b of document.querySelectorAll('[data-act]')) {
      const action=b.dataset.act;
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!this.touch.has(action))this.touch.set(action,new Set());this.touch.get(action).add(e.pointerId);this.pressed.add(action);b.classList.add('held');};
      b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{this.touch.get(action)?.delete(e.pointerId);if(!this.touch.get(action)?.size)b.classList.remove('held');};
    }
  }
  release() {
    this.keys.clear();this.pressed.clear();this.touch.clear();this.stick={x:0,y:0};this.stickPointer=null;this.padBlocked=true;
    document.getElementById('stick').querySelector('i').style.transform='';
    document.querySelectorAll('[data-act]').forEach(b=>b.classList.remove('held'));
  }
  held(n) { return !!this.pad?.buttons[n]?.pressed || (this.pad?.buttons[n]?.value || 0) > .4; }
  poll() {
    this.pad=Array.from(navigator.getGamepads?.() || []).find(p=>p?.connected) || null;
    if(!this.pad){this.padPrev=[];return;}
    const was=this.mode(), fresh=n=>this.held(n)&&!this.padPrev[n];
    const active=this.pad.buttons.some(b=>b.pressed)||this.pad.axes.some(a=>Math.abs(a)>.2);
    if(!active)this.padBlocked=false;
    if(active){this.device='pad';this.gesture();}
    if(was==='play'&&!this.padBlocked) {
      for(const [n,a] of [[0,'jump'],[1,'interact'],[2,'attack'],[4,'form']])if(fresh(n))this.pressed.add(a);
      if(fresh(9))this.pause();if(fresh(11))this.camera();
    } else if(was!=='play') {
      const menu=document.getElementById(was==='title'?'cover':was==='sign'?'sign':'menu');
      const buttons=Array.from(menu.querySelectorAll('button:not(:disabled)'));
      if(fresh(13)||fresh(15)){this.menuIndex=(this.menuIndex+1)%Math.max(1,buttons.length);buttons[this.menuIndex]?.focus();}
      if(fresh(12)||fresh(14)){this.menuIndex=(this.menuIndex+buttons.length-1)%Math.max(1,buttons.length);buttons[this.menuIndex]?.focus();}
      if(fresh(0)){const focus=buttons.includes(document.activeElement)?document.activeElement:buttons[this.menuIndex%buttons.length];focus?.click();}
      if(fresh(1)||fresh(9))this.pause();
    }
    this.padPrev=this.pad.buttons.map(b=>b.pressed||b.value>.4);
  }
  read(orbit) {
    const i=freshInput(),k=c=>this.keys.has(c),dead=v=>Math.abs(v)>.2?Math.sign(v)*(Math.abs(v)-.2)/.8:0;
    const held=n=>!this.padBlocked&&this.held(n),pad=this.padBlocked?null:this.pad;
    const x=(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0)+this.stick.x+dead(pad?.axes[0]||0)+(held(15)?1:0)-(held(14)?1:0);
    const z=(k('KeyS')||k('ArrowDown')?1:0)-(k('KeyW')||k('ArrowUp')?1:0)+this.stick.y+dead(pad?.axes[1]||0)+(held(13)?1:0)-(held(12)?1:0);
    const angle=orbit*Math.PI/2;
    i.mx=x*Math.cos(angle)+z*Math.sin(angle);i.mz=-x*Math.sin(angle)+z*Math.cos(angle);i.railX=x;
    for(const a of ['attack','interact','form','jump'])i[a]=this.pressed.has(a);
    i.jumpHeld=k('Space')||!!this.touch.get('jump')?.size||held(0);
    i.charge=k('ShiftLeft')||k('ShiftRight')||!!this.touch.get('charge')?.size||held(7);
    this.pressed.clear();return i;
  }
}
