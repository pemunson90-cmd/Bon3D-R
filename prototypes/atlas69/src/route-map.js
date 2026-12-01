// A schematic from the same geometry as collision. No invented navigable paths.
export function createRouteMap(canvas) {
  const ctx=canvas.getContext('2d');
  const background=document.createElement('canvas');
  background.width=canvas.width=400;background.height=canvas.height=360;
  const base=background.getContext('2d');
  let current=null, flags=-1, project;
  function rebuild(state) {
    const w=state.world,b=w.bounds,width=b.maxX-b.minX,depth=b.maxZ-b.minZ;
    const scale=Math.min(350/width,300/depth),ox=200-width*scale/2,oz=195-depth*scale/2;
    project=(x,z)=>[ox+(x-b.minX)*scale,oz+(z-b.minZ)*scale];
    base.clearRect(0,0,400,360);base.fillStyle='#10191df5';base.fillRect(0,0,400,360);
    base.font='bold 15px system-ui';base.fillStyle=w.palette.accent;base.fillText('FIELD MAP',18,25);
    base.font='11px system-ui';base.fillStyle='#bbcacc';base.fillText('N ↑  /  world-aligned movement',18,43);
    for(const s of w.surfaces){
      const [x,z]=project(s.x-s.w/2,s.z-s.d/2),locked=s.requires&&!state.flags.has(s.requires);
      base.fillStyle=locked?'#303740':s.kind==='sand'?'#8a673a':s.kind==='belt'?'#597b80':s.kind==='butter'?'#ccb356':s.kind==='steam'?'#7cb39b':s.kind==='dough'?'#af875d':s.color||w.palette.ground;
      base.globalAlpha=locked?.3:.85;base.fillRect(x,z,s.w*scale,s.d*scale);base.globalAlpha=1;
      base.strokeStyle=locked?'#5d6874':'#e5ece933';base.setLineDash(locked?[2,3]:[]);base.strokeRect(x,z,s.w*scale,s.d*scale);base.setLineDash([]);
    }
    current=w;flags=state.flags.size;
  }
  return { draw(state) {
    if(current!==state.world||flags!==state.flags.size)rebuild(state);
    ctx.clearRect(0,0,400,360);ctx.drawImage(background,0,0);
    for(const token of state.world.pickups){
      if(state.collected.has(token.id))continue;
      const [x,z]=project(token.x,token.z),locked=token.requires&&!state.flags.has(token.requires);
      ctx.fillStyle=locked?'#77818a':token.quest?'#ffcc8b':token.optional?'#b1aae6':'#f0f6db';
      ctx.beginPath();ctx.arc(x,z,token.quest?4:3,0,Math.PI*2);ctx.fill();
    }
    for(const marker of state.world.interactables){
      if(!['goal','quest','return','switch'].includes(marker.kind))continue;
      const [x,z]=project(marker.x,marker.z);
      ctx.strokeStyle=marker.kind==='return'?'#80dfc7':marker.kind==='quest'?'#ffb677':marker.kind==='goal'?'#f5ecaf':'#b0becf';
      ctx.lineWidth=1.5;ctx.strokeRect(x-4,z-4,8,8);
    }
    const [px,pz]=project(state.player.x,state.player.z);
    ctx.fillStyle='#ffffff';ctx.strokeStyle='#18252e';ctx.lineWidth=2;
    ctx.save();ctx.translate(px,pz);ctx.rotate(-state.player.yaw);
    ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-5,-5);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    ctx.font='11px system-ui';ctx.fillStyle='#e6eddd';ctx.fillText('● Items   □ Use / return   ▲ You',18,345);
  }};
}
