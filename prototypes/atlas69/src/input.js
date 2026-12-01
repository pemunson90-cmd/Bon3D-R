// Independent prototype input. No bindings or saves from the campaign are read.
const keys = new Map([
  ['Space','jump'], ['KeyE','interact'], ['KeyQ','ability'], ['KeyC','form'],
  ['KeyR','recover'], ['Escape','pause'], ['KeyM','overview'], ['KeyV','recenter'],
]);
export function createInput(canvas, touchRoot) {
  const held = new Set(), queued = new Set(), pointerButtons = new Map();
  let stick = { x: 0, z: 0, id: -1 }, origin = { x: 0, y: 0 }, look = null;
  let yaw = 0, pitch = 0, zoom = 0, padPrevious = [], mode = 'keyboard';
  const joystick = touchRoot.querySelector('.joystick'), knob = joystick.querySelector('span');
  const release = () => { held.clear(); queued.clear(); pointerButtons.clear(); stick = { x: 0, z: 0, id: -1 }; look = null; knob.style.transform = ''; for(const b of touchRoot.querySelectorAll('[data-action]'))b.classList.remove('pressed'); };
  window.addEventListener('keydown', e => {
    if (['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)) return;
    if (e.target.tagName === 'BUTTON' && ['Space','Enter'].includes(e.code)) return;
    mode = 'keyboard'; held.add(e.code);
    if (keys.has(e.code) && !e.repeat) queued.add(keys.get(e.code));
    if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code) && !document.querySelector('#play').hidden) e.preventDefault();
  });
  window.addEventListener('keyup', e => held.delete(e.code));
  window.addEventListener('blur', release);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
  window.addEventListener('orientationchange', release);
  for (const button of touchRoot.querySelectorAll('[data-action]')) {
    button.addEventListener('pointerdown', e => {
      e.preventDefault(); mode = 'touch'; button.setPointerCapture(e.pointerId);
      pointerButtons.set(e.pointerId, button.dataset.action); queued.add(button.dataset.action);
      button.classList.add('pressed');
    });
    const up = e => { pointerButtons.delete(e.pointerId); button.classList.remove('pressed'); };
    button.addEventListener('pointerup', up); button.addEventListener('pointercancel', up); button.addEventListener('lostpointercapture', up);
  }
  joystick.addEventListener('pointerdown', e => {
    if (stick.id >= 0) return;
    mode = 'touch'; e.preventDefault(); joystick.setPointerCapture(e.pointerId);
    const r = joystick.getBoundingClientRect(); origin = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    stick.id = e.pointerId; moveStick(e);
  });
  function moveStick(e) {
    if (e.pointerId !== stick.id) return;
    let x = (e.clientX - origin.x) / 44, z = (e.clientY - origin.y) / 44;
    const l = Math.max(1, Math.hypot(x,z)); stick.x = x/l; stick.z = z/l;
    knob.style.transform = `translate(${stick.x*38}px,${stick.z*38}px)`;
  }
  joystick.addEventListener('pointermove', moveStick);
  const endStick = e => { if (stick.id === e.pointerId) { stick = { x: 0, z: 0, id: -1 }; knob.style.transform = ''; } };
  for (const name of ['pointerup','pointercancel','lostpointercapture']) joystick.addEventListener(name,endStick);
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointermove', e => { if (look?.id === e.pointerId) { yaw -= (e.clientX-look.x)*.006; pitch += (e.clientY-look.y)*.004; look.x=e.clientX;look.y=e.clientY; } });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,e=>{if(look?.id===e.pointerId)look=null;});
  canvas.addEventListener('wheel', e=>{zoom += Math.sign(e.deltaY)*1.3;e.preventDefault();},{passive:false});
  canvas.addEventListener('contextmenu', e=>e.preventDefault());
  return {
    release,
    queue(action) { queued.add(action); },
    read(dt) {
      let x = stick.x + Number(held.has('KeyD')||held.has('ArrowRight')) - Number(held.has('KeyA')||held.has('ArrowLeft'));
      let z = stick.z + Number(held.has('KeyS')||held.has('ArrowDown')) - Number(held.has('KeyW')||held.has('ArrowUp'));
      let brake = held.has('ShiftLeft') || held.has('ShiftRight') || [...pointerButtons.values()].includes('brake');
      let connectedPads=[];
      try { connectedPads=navigator.getGamepads?.() || []; } catch { /* Keyboard and touch still work when gamepad policy denies access. */ }
      const pad = [...connectedPads].find(p=>p?.connected);
      if (pad) {
        const dead = n => Math.abs(n) < .18 ? 0 : Math.sign(n)*(Math.abs(n)-.18)/.82;
        const px=dead(pad.axes[0]||0), pz=dead(pad.axes[1]||0);
        x += px; z += pz;
        yaw -= dead(pad.axes[2]||0)*dt*2.5; pitch += dead(pad.axes[3]||0)*dt*1.5;
        const down=pad.buttons.map(b=>b.pressed);
        x += Number(!!down[15])-Number(!!down[14]); z += Number(!!down[13])-Number(!!down[12]);
        for(const [index,action] of [[0,'jump'],[1,'interact'],[2,'recover'],[3,'ability'],[4,'form'],[8,'overview'],[9,'pause'],[11,'recenter']]) if(down[index]&&!padPrevious[index])queued.add(action);
        brake ||= down[7];
        if(px||pz||down.some(Boolean))mode='controller';
        padPrevious=down;
      } else padPrevious=[];
      const result = { x,z,brake,mode,camera:{yaw,pitch,zoom,recenter:queued.has('recenter'),overview:queued.has('overview')} };
      for(const action of queued) result[action]=true;
      queued.clear(); yaw=pitch=zoom=0; return result;
    },
  };
}
