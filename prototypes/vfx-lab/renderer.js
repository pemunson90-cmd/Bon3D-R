(function (root) {
  'use strict';

  const C = root.VFXCore;
  const TAU = Math.PI * 2;
  const INK = '#081411';
  const PAPER = '#fff0d1';
  const MINT = '#b8e6cb';
  const ALERT = '#ffae80';
  const GOLD = '#ffce77';
  const RANGES = [100, 115, 95, 95, 95];
  const NAMES = ['BUMPER', 'POKE TARGET', 'SIGNAL LEVER', 'DANGER ZONE', 'LAB SEAL'];
  const ROUTE = [[91,170],[185,170],[425,170],[710,170],[710,255],[610,311],[610,380],[735,428],[830,400]];
  const RELAY_CUES = ['lateDodge','nearMiss'];
  const CUE_LANES = [['danger','dangerActive','safe','hurt'],['poke','thrust','miss','blocked'],['reward']];

  function path(ctx, points, fill, stroke, width = 1, closed = true) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x,y] of points.slice(1)) ctx.lineTo(x,y);
    if (closed) ctx.closePath();
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }

  function line(ctx, points, color, width = 1) {
    path(ctx,points,null,color,width,false);
  }

  function oval(ctx,x,y,rx,ry,fill,stroke,width=1) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,TAU);
    if (fill) { ctx.fillStyle=fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=width; ctx.stroke(); }
  }

  function arc(ctx,x,y,r,start,end,color,width=1) {
    ctx.beginPath();
    ctx.arc(x,y,r,start,end);
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
  }

  function box(ctx,x,y,width,height,r,fill,stroke) {
    ctx.beginPath();
    ctx.roundRect(x,y,width,height,r);
    ctx.fillStyle=fill;
    ctx.fill();
    if (stroke) { ctx.strokeStyle=stroke; ctx.lineWidth=1; ctx.stroke(); }
  }

  function wording(ctx,value,x,y,size=16,color=PAPER,align='center',weight=800) {
    ctx.font=weight+' '+size+'px system-ui, sans-serif';
    ctx.textAlign=align;
    ctx.textBaseline='middle';
    ctx.fillStyle=color;
    ctx.fillText(value,x,y);
  }

  function pointsOfStar(n, outer, inner, angle = -Math.PI / 2) {
    return Array.from({length:n*2},(_,i)=>{
      const a=angle+i*Math.PI/n, r=i%2===0?outer:inner;
      return [Math.cos(a)*r,Math.sin(a)*r];
    });
  }

  function hash(number) {
    const value=Math.sin(number*91.834+17.716)*43758.5453;
    return value-Math.floor(value);
  }

  function brackets(ctx,r,color,width=3) {
    for (const x of [-1,1]) for (const y of [-1,1]) {
      line(ctx,[[x*(r-10),y*r],[x*r,y*r],[x*r,y*(r-10)]],color,width);
    }
  }

  function check(ctx,color,width=4) {
    line(ctx,[[-13,0],[-4,9],[14,-10]],color,width);
  }

  function hatch(ctx,shape,color,step=5) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...shape[0]);
    for (const point of shape.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.clip();
    for(let i=-68;i<70;i+=step) line(ctx,[[i+36,-36],[i-36,36]],color,1);
    ctx.restore();
  }

  function seal(ctx,color,face=INK) {
    path(ctx,[[0,-27],[21,-5],[0,21],[-21,-5]],face,color,2.5);
    path(ctx,[[0,-21],[15,-5],[0,14],[-15,-5]],null,color,1);
    ctx.save();
    ctx.translate(0,-5);
    path(ctx,pointsOfStar(5,9,4),color);
    ctx.restore();
  }

  function warning(ctx,color,active=false) {
    const triangle=[[0,-24],[26,21],[-26,21]];
    path(ctx,triangle,INK,color,2.5);
    hatch(ctx,triangle,'#704438',5);
    path(ctx,[[0,-16],[19,17],[-19,17]],active?'#b2492e':'#432a24',color,1);
    line(ctx,[[0,-8],[0,4]],PAPER,3);
    oval(ctx,0,11,1.8,1.8,PAPER);
  }

  function cueColor(kind,ink) {
    if (kind==='dangerActive' || kind==='hurt') return '#ffbd9d';
    if (kind==='danger' || kind==='blocked' || kind==='early' || kind==='tooFar') return ALERT;
    if (kind==='nearMiss') return '#91e8ee';
    if (kind==='lateDodge') return '#ffde92';
    if (kind==='safe' || kind==='interact' || kind==='ready') return MINT;
    if (kind==='reward') return GOLD;
    if (kind==='miss' || kind==='cooling') return '#afc1b6';
    return ink;
  }

  function direction(event) {
    return Math.atan2(event.dy || 0,event.dx ?? 1);
  }

  function lateDodge(ctx,color,style) {
    const face=style==='woodcut'?[[-11,-24],[6,-22],[18,-9],[16,9],[4,23],[-15,22],[-27,10],[-27,-10]]:null;
    if (face) {
      path(ctx,face,INK,color,2.5);
      hatch(ctx,face,'#765649',4);
    } else {
      oval(ctx,-5,0,22,23,INK,color,style==='marrow'?4:2);
      if (style==='spectral') oval(ctx,-5,0,17,18,null,color,1);
    }
    for (const [x,y] of [[-5,-17],[-21,0],[-5,17]]) oval(ctx,x,y,1.4,1.4,color);
    line(ctx,[[-5,-11],[-5,0],[0,5]],PAPER,2.8);
    path(ctx,[[6,-5],[20,-5],[20,-12],[34,0],[20,12],[20,5],[6,5],[11,0]],style==='spectral'?INK:color,color,1.5);
    if (style==='spectral') line(ctx,[[13,0],[26,0]],color,1.2);
  }

  function nearMiss(ctx,color,style) {
    if (style==='woodcut') {
      for (const side of [-1,1]) {
        const cut=[[side*7,-21],[side*27,-10],[side*30,2],[side*22,14],[side*8,21],[side*16,6],[side*16,-5]];
        path(ctx,cut,INK,color,2.5);
        hatch(ctx,cut,'#55736b',3);
      }
    } else {
      const width=style==='marrow'?5:2.2;
      arc(ctx,7,0,22,-.98,.98,color,width);
      arc(ctx,-7,0,22,Math.PI-.98,Math.PI+.98,color,width);
      if (style==='spectral') {
        arc(ctx,7,0,16,-.93,.93,color,1.2);
        arc(ctx,-7,0,16,Math.PI-.93,Math.PI+.93,color,1.2);
      }
    }
    line(ctx,[[-13,0],[13,0]],PAPER,2);
    for (const side of [-1,1]) line(ctx,[[side*13,-5],[side*13,5]],PAPER,2);
    path(ctx,[[0,-13],[4,-6],[0,-3],[-4,-6]],color);
  }

  function stamp(ctx,event,color,dialect) {
    const kind=event.kind;
    if (kind==='bonk') {
      if (dialect==='spectral') {
        oval(ctx,0,0,23,23,null,color,2);
        path(ctx,pointsOfStar(4,24,7),color,INK,1);
      } else {
        const burst=pointsOfStar(dialect==='woodcut'?8:6,29,16);
        path(ctx,burst,color,INK,2);
        if (dialect==='woodcut') hatch(ctx,burst,'#784f42',4);
        oval(ctx,0,0,6,6,INK);
      }
    } else if (kind==='poke' || kind==='miss') {
      ctx.rotate(direction(event));
      if (kind==='miss') {
        for (let i=0;i<5;i++) oval(ctx,-30+i*11,5-Math.sin(i*Math.PI/4)*10,2,2,color);
        return;
      }
      const blade=[[-56,-7],[-16,-5],[-16,-13],[8,0],[-16,13],[-16,5],[-56,7],[-41,0]];
      path(ctx,blade,dialect==='spectral'?INK:color,color,1.5);
      if (dialect==='woodcut') hatch(ctx,blade,'#765143');
      if (dialect==='spectral') line(ctx,[[-50,0],[-21,0]],color,1.5);
      path(ctx,[[11,-14],[15,-4],[25,0],[15,4],[11,14],[7,4],[-3,0],[7,-4]],color,INK,1);
    } else if (kind==='thrust') {
      ctx.rotate(direction(event));
      const blade=[[20,-6],[50,-6],[50,-13],[75,0],[50,13],[50,6],[20,6],[30,0]];
      path(ctx,blade,dialect==='marrow'?color:INK,color,2);
      if (dialect==='woodcut') {
        ctx.translate(47,0);
        hatch(ctx,blade.map(([x,y])=>[x-47,y]),'#8a5e4e');
      } else if (dialect==='spectral') {
        line(ctx,[[34,0],[59,0]],color,1.5);
      }
    } else if (kind==='blocked') {
      ctx.rotate(direction(event));
      path(ctx,[[10,-26],[25,-17],[22,9],[10,24],[-3,9],[-7,-17]],'#49382d',color,2.5);
      line(ctx,[[10,-17],[10,14]],color,6);
      line(ctx,[[-44,0],[-13,0],[-24,-12],[-34,-12]],color,2.5);
      line(ctx,[[-13,0],[-24,12],[-34,12]],color,2.5);
    } else if (kind==='ready') {
      brackets(ctx,23,color);
      oval(ctx,0,0,13,13,INK,color,1.5);
      line(ctx,[[0,-5],[0,2]],color,2);
      oval(ctx,0,7,1.5,1.5,color);
    } else if (kind==='interact' || kind==='safe') {
      if (kind==='safe') {
        path(ctx,[[0,-24],[19,-16],[18,8],[0,23],[-18,8],[-19,-16]],INK,color,2.5);
      } else {
        box(ctx,-21,-21,42,42,7,INK,color);
        brackets(ctx,24,color,2);
      }
      check(ctx,color);
    } else if (kind==='danger' || kind==='dangerActive') {
      warning(ctx,color,kind==='dangerActive');
    } else if (kind==='hurt') {
      path(ctx,[[-10,-22],[10,-22],[22,-10],[22,10],[10,22],[-10,22],[-22,10],[-22,-10]],'#492d27',color,2.5);
      line(ctx,[[-8,-8],[8,8]],color,4);
      line(ctx,[[-8,8],[8,-8]],color,4);
    } else if (kind==='reward') {
      seal(ctx,color);
    } else if (kind==='lateDodge' || kind==='early') {
      lateDodge(ctx,color,dialect);
    } else if (kind==='nearMiss' || kind==='tooFar') {
      nearMiss(ctx,color,dialect);
    } else {
      oval(ctx,0,0,20,20,INK,color,2);
      line(ctx,[[0,-13],[0,1],[8,7]],color,3);
    }
  }

  function bone(ctx,color,size) {
    box(ctx,-size,-size*.21,size*2,size*.42,size*.2,color);
    for (const x of [-1,1]) for (const y of [-1,1]) {
      oval(ctx,x*size*.84,y*size*.2,size*.28,size*.28,color);
    }
  }

  function marrow(ctx,event,p,color,t) {
    const r=25+42*t;
    ctx.save();
    ctx.globalAlpha*=.5*(1-t);
    path(ctx,pointsOfStar(9,r,r*.74),null,color,2);
    ctx.restore();
    for (let i=0;i<p.particles;i++) {
      const seed=i+(event.id || 1)*37;
      const angle=i*TAU/p.particles+hash(seed)*.31;
      const radius=27+(22+34*hash(seed+2))*t;
      const size=(2+5*hash(seed+4))*(1-.55*t);
      ctx.save();
      ctx.translate(Math.cos(angle)*radius,Math.sin(angle)*radius);
      ctx.rotate(angle+t*(i%2===0?2:-2));
      ctx.globalAlpha*=1-t;
      const ink=i%3===0?PAPER:color;
      if (i%3===0) bone(ctx,ink,size);
      else if (i%3===1) path(ctx,pointsOfStar(4,size,size*.4),ink);
      else box(ctx,-size*.45,-size,size*.9,size*2,1,ink);
      ctx.restore();
    }
  }

  function spectral(ctx,event,p,color,t) {
    const angle=direction(event), radius=27+41*t;
    ctx.save();
    ctx.globalAlpha*=.55*(1-t);
    oval(ctx,0,0,radius,radius,null,color,1);
    oval(ctx,0,0,radius*.72,radius*.72,null,color,1);
    for (let i=0;i<4;i++) {
      const a=angle+i*TAU/4+t*.65;
      arc(ctx,0,0,radius+5,a-.19,a+.19,color,2);
      line(ctx,[[Math.cos(a)*(radius+8),Math.sin(a)*(radius+8)],[Math.cos(a)*(radius+14),Math.sin(a)*(radius+14)]],color);
    }
    ctx.restore();
    for (let i=0;i<p.particles;i++) {
      const a=i*TAU/p.particles+hash(i+(event.id || 1))*0.55;
      const r=29+t*(19+hash(i+11)*48);
      ctx.save();
      ctx.globalAlpha*=1-t;
      ctx.translate(Math.cos(a)*r,Math.sin(a)*r);
      ctx.rotate(a);
      arc(ctx,-3,0,7,-.9,.9,color,1.5);
      oval(ctx,6,0,1.7,1.7,PAPER);
      ctx.restore();
    }
  }

  function woodcut(ctx,event,p,color,t) {
    const radius=30+36*t;
    ctx.save();
    ctx.globalAlpha*=.65*(1-t);
    path(ctx,pointsOfStar(8,radius,radius*.81,0),null,color,2);
    path(ctx,pointsOfStar(8,radius+7,radius*.90,0),null,color,1);
    ctx.restore();
    for (let i=0;i<p.particles;i++) {
      const seed=i+(event.id || 1)*19;
      const a=(i+.32)*TAU/p.particles;
      const r=28+(20+35*hash(seed))*t;
      const length=(6+11*hash(seed+2))*(1-.35*t);
      ctx.save();
      ctx.globalAlpha*=1-t;
      ctx.translate(Math.cos(a)*r,Math.sin(a)*r);
      ctx.rotate(a+hash(seed+5)*.75);
      const chip=[[-length*.68,3],[length,-4],[length*.38,4],[-length*.2,6]];
      path(ctx,chip,color);
      hatch(ctx,chip,'#6b4539',3);
      ctx.restore();
    }
  }

  function impression(ctx,kind,color,style) {
    if (kind==='miss' || kind==='cooling' || kind==='thrust' || RELAY_CUES.includes(kind)) return;
    ctx.save();
    ctx.globalAlpha*=.67;
    if (style==='spectral') {
      for (const r of [32,37]) {
        for (let i=0;i<4;i++) arc(ctx,0,0,r,i*TAU/4+.15,(i+1)*TAU/4-.15,color);
      }
    } else if (style==='woodcut') {
      path(ctx,pointsOfStar(8,37,32,0),null,color,1.5);
    } else {
      for (let i=0;i<4;i++) {
        ctx.save();
        ctx.rotate(i*TAU/4+Math.PI/4);
        ctx.translate(37,0);
        path(ctx,pointsOfStar(4,5,2),color);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function relayDecoration(ctx,kind,p,color,t) {
    const style=p.style;
    const detail=C.clamp(p.particles/({marrow:12,spectral:8,woodcut:7}[style]),.5,1.5);
    ctx.save();
    if (kind==='lateDodge') {
      const elapsed=C.clamp(t/({marrow:.42,spectral:.63,woodcut:.31}[style]),0,1);
      ctx.globalAlpha*=(1-elapsed)*Math.min(1,.67*detail);
      if (style==='spectral') {
        arc(ctx,-5,0,31,-Math.PI/2,-Math.PI/2+TAU*elapsed,color,2);
        arc(ctx,-5,0,35,-Math.PI/2,-Math.PI/2+TAU*elapsed,color,1);
      } else {
        for (const y of [-13,0,13]) {
          const x=36+elapsed*24*detail-Math.abs(y)*.45;
          path(ctx,[[x,y-4],[x+13,y],[x,y+4],[x+3,y]],color);
        }
      }
    } else {
      const elapsed=C.clamp(t/({marrow:.65,spectral:.8,woodcut:.48}[style]),0,1);
      ctx.globalAlpha*=(1-elapsed)*Math.min(1,.67*detail);
      if (style==='woodcut') {
        for (const side of [-1,1]) {
          const x=side*(29+elapsed*16*detail);
          path(ctx,[[x-5,13],[x+3,-21],[x+6,16]],color);
        }
      } else {
        const radius=26+elapsed*16*detail;
        arc(ctx,7,0,radius,-.64,.64,color,style==='marrow'?3:1.2);
        arc(ctx,-7,0,radius,Math.PI-.64,Math.PI+.64,color,style==='marrow'?3:1.2);
      }
    }
    ctx.restore();
  }

  function decoration(ctx,event,p,color,t) {
    if (event.kind==='miss' || event.kind==='cooling' || event.kind==='thrust') return;
    if (RELAY_CUES.includes(event.kind)) {
      relayDecoration(ctx,event.kind,p,color,t);
      return;
    }
    ctx.save();
    if (event.kind==='poke') {
      ctx.rotate(direction(event));
      ctx.scale(1,.58);
      ctx.translate(7,0);
    }
    if (p.style==='spectral') spectral(ctx,event,p,color,t);
    else if (p.style==='woodcut') woodcut(ctx,event,p,color,t);
    else marrow(ctx,event,p,color,t);
    ctx.restore();
  }

  function effect(ctx,event,age,style,reduced,intensity=1) {
    if (event.kind==='simultaneous') {
      composition(ctx,event,age,style,reduced,intensity,8,8,304,194);
      return;
    }
    const p=C.effectPlan(event.kind,style,reduced,intensity), t=age/p.duration;
    if (t<0 || t>=1) return;
    const color=cueColor(event.kind,p.color);
    ctx.save();
    ctx.translate(event.x,event.y);
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if (!reduced) decoration(ctx,event,p,p.color,t);
    ctx.globalAlpha=reduced?1:Math.min(1,(1-t)*9);
    impression(ctx,event.kind,p.color,p.style);
    ctx.save();
    if (!reduced && (event.kind==='bonk' || event.kind==='reward')) {
      const pop=1+.24*Math.sin(Math.min(t*4,1)*Math.PI)*(1-t);
      ctx.scale(pop,pop);
    }
    stamp(ctx,event,color,p.style);
    ctx.restore();
    const label=event.label || p.label;
    ctx.font='800 17px system-ui, sans-serif';
    const width=ctx.measureText(label).width+22;
    const labelX=event.labelBounds?C.clamp(event.x,width/2+10,950-width/2)-event.x:0;
    const labelY=event.labelBounds?C.clamp(event.y-52,27,485)-event.y:-52;
    box(ctx,labelX-width/2,labelY-14,width,28,5,INK,color);
    wording(ctx,label,labelX,labelY,17,PAPER);
    ctx.restore();
  }

  function composition(ctx,event,age,style,reduced,intensity,x,y,width,height) {
    const plan=C.effectPlan('simultaneous',style,reduced,intensity);
    if (age<0 || age>=plan.duration) return;
    const rowHeight=(height-37)/3;
    box(ctx,x,y,width,height,6,'#101d23','#789c9b');
    wording(ctx,event.label || plan.label,x+width/2,y+17,15,PAPER);
    CUE_LANES.forEach((kinds,index)=>{
      const cue=event.events.find(item=>kinds.includes(item.kind));
      if (!cue) return;
      const cuePlan=C.effectPlan(cue.kind,style,reduced,intensity);
      const color=cueColor(cue.kind,cuePlan.color);
      const progress=C.clamp(age/cuePlan.duration,0,1);
      const top=y+32+index*rowHeight;
      const labelOn=age<plan.duration;
      const active=progress<1;
      box(ctx,x+8,top,width-16,rowHeight-3,4,'#192c32',labelOn?color:'#496066');
      if (labelOn) {
        ctx.save();
        ctx.globalAlpha*=reduced||active?1:.5;
        ctx.translate(x+44,top+(rowHeight-3)/2);
        const settle=reduced?0:.08*Math.sin(Math.min(progress*4,1)*Math.PI);
        ctx.scale(.53+settle,.53+settle);
        const icon=cue.kind==='poke'?{...cue,dx:1,dy:0}:cue;
        stamp(ctx,icon,color,cuePlan.style);
        ctx.restore();
      }
      if (labelOn) wording(ctx,cue.label || cuePlan.label,x+80,top+(rowHeight-7)/2,13,PAPER,'left');
      const railX=x+width-82;
      for (let cell=0;cell<4;cell++) {
        box(ctx,railX+cell*15,top+(rowHeight-3)/2-3,11,6,2,cell<(1-progress)*4?color:'#41545a');
      }
    });
  }

  function floor(ctx) {
    const base=ctx.createLinearGradient(0,0,0,560);
    base.addColorStop(0,'#1e3932');
    base.addColorStop(.61,'#152d29');
    base.addColorStop(1,'#102522');
    ctx.fillStyle=base;
    ctx.fillRect(0,0,960,560);
    box(ctx,15,15,930,484,12,'#203a34','#526c59');
    box(ctx,21,21,918,472,8,'#19332e','#101f1b');
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(22,22,916,470,7);
    ctx.clip();
    const wash=ctx.createRadialGradient(437,114,23,437,114,620);
    wash.addColorStop(0,'#2a483e');
    wash.addColorStop(1,'#142b28');
    ctx.fillStyle=wash;
    ctx.fillRect(22,22,916,470);
    for (let x=31;x<940;x+=47) line(ctx,[[x,23],[x,492]],'#3b57504e');
    for (let y=41;y<493;y+=32) line(ctx,[[22,y],[938,y]],'#3b57504e');
    for (let x=31;x<940;x+=47) for (let y=41;y<493;y+=64) {
      const offset=hash(x+y)*13;
      oval(ctx,x+offset,y+3,1,1,'#6d807740');
    }
    ctx.restore();
    for (const x of [29,931]) for (const y of [29,485]) {
      oval(ctx,x,y,4,4,'#121f19','#8a9474',1);
      line(ctx,[[x-2,y+1],[x+2,y-1]],'#8a9474',1);
    }
  }

  function courseLine(ctx) {
    line(ctx,ROUTE,'#142a26',12);
    line(ctx,ROUTE,'#587166',8);
    line(ctx,ROUTE,'#1b332d',6);
    ctx.setLineDash([9,10]);
    line(ctx,ROUTE,'#8b9d7c',1.5);
    ctx.setLineDash([]);
    for (const [x,y,angle] of [[299,170,0],[572,170,0],[706,241,Math.PI/2],[660,283,2.65],[747,423,-.28]]) {
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle);
      path(ctx,[[-5,-5],[4,0],[-5,5],[-2,0]],'#b9c29b');
      ctx.restore();
    }
  }

  function plinth(ctx,width,height,color) {
    oval(ctx,0,12,width*.61,height*.40,'#0e201c');
    box(ctx,-width/2,-3,width,height,6,'#20312a','#0c1a16');
    box(ctx,-width/2,-8,width,height-3,6,color,'#0c1a16');
    line(ctx,[[-width*.36,-5],[width*.36,-5]],'#a4ab796e',1);
    for (const x of [-width*.4,width*.4]) oval(ctx,x,height-8,2,2,'#141e19','#a5a77b',1);
  }

  function bumper(ctx) {
    plinth(ctx,68,26,'#51624b');
    box(ctx,-39,-28,78,45,13,'#442c29','#111b17');
    box(ctx,-39,-34,78,43,13,'#9c5e45','#1b2018');
    box(ctx,-33,-29,66,32,9,'#d29667','#ffe0a066');
    for (const x of [-22,-11,0,11,22]) {
      line(ctx,[[x-4,-22],[x+1,-9]],'#714b35',2);
    }
    line(ctx,[[-25,-26],[24,-26]],'#f2bc83',2);
    oval(ctx,-29,-11,3,3,'#382e20','#f2c78f',1);
    oval(ctx,29,-11,3,3,'#382e20','#f2c78f',1);
  }

  function target(ctx,blocked) {
    plinth(ctx,62,24,'#4d6150');
    box(ctx,-7,-25,14,35,3,'#9c8761','#202c22');
    oval(ctx,2,-19,27,23,'#102722','#080f0b',2);
    oval(ctx,0,-22,25,22,'#c79563','#141c15',2);
    oval(ctx,0,-22,19,16,'#374b40','#f0d0a1',1.5);
    oval(ctx,0,-22,10,9,'#d8ac74','#192d21',2);
    oval(ctx,0,-22,3,3,'#442e21');
    if (blocked) {
      const guard=[[-23,-41],[23,-41],[19,-17],[0,-7],[-19,-17]];
      path(ctx,guard,'#524337',ALERT,2);
      hatch(ctx,guard,'#8d6148',6);
      line(ctx,[[-12,-31],[12,-31]],ALERT,3);
      wording(ctx,'GUARDED',0,68,14,ALERT);
    }
  }

  function lever(ctx,active) {
    plinth(ctx,66,24,'#516950');
    box(ctx,-31,-12,62,24,5,'#293d31','#0b1912');
    box(ctx,-25,-9,50,11,4,'#131e17','#717e58');
    const x=active?17:-17;
    line(ctx,[[0,-5],[x,-29]],'#111d17',8);
    line(ctx,[[0,-6],[x,-29]],'#bec69a',4);
    oval(ctx,x,-30,7,7,active?MINT:'#d78d63','#1d2a1d',2);
    oval(ctx,active?24:-24,6,3,3,active?MINT:'#c7966e');
    if (active) {
      ctx.save();
      ctx.translate(-19,4);
      ctx.scale(.42,.42);
      check(ctx,MINT,5);
      ctx.restore();
    }
  }

  function reward(ctx,collected) {
    plinth(ctx,68,26,'#69644a');
    oval(ctx,0,-4,27,12,'#1a2d25','#b9a472',1.5);
    if (collected) {
      ctx.save();
      ctx.translate(0,-4);
      ctx.scale(.72,.72);
      check(ctx,MINT,4);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(0,-15);
      ctx.scale(.8,.8);
      seal(ctx,GOLD,'#4d412c');
      ctx.restore();
    }
  }

  function hazard(ctx,s) {
    const r=RANGES[3];
    const warningOn=s.hazard==='warning';
    const active=s.hazard==='resolve';
    const available=!s.route || s.step===3;
    const color=active?'#ffbd9d':(warningOn?ALERT:(available?'#b58c67':'#796f59'));
    oval(ctx,0,0,r,r,active?'#6c392d':(warningOn?'#543e2e':'#26352b'));
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,r,0,TAU);
    ctx.arc(0,0,r-11,0,TAU,true);
    ctx.clip('evenodd');
    ctx.fillStyle=active?'#7b3926':(available?'#443e2e':'#30382e');
    ctx.fillRect(-r,-r,r*2,r*2);
    const stripe=active?'#ffad89':(warningOn?'#df996b':(available?'#8e785d':'#5d5947'));
    for(let x=-r*2;x<r*2;x+=14) line(ctx,[[x,-r],[x+r*2,r]],stripe,5);
    ctx.restore();
    oval(ctx,0,0,r,r,null,color,2);
    oval(ctx,0,0,r-11,r-11,null,color,1);
    if (!warningOn && !active) {
      let label=s.step>3?'CLEARED':'WAITING';
      if (available) label=!s.hazardArmed?'STEP OUT TO RESET':s.hazardRetry>0?'RESETTING':'ENTER TO TEST';
      ctx.save();
      ctx.translate(0,-7);
      ctx.scale(.82,.82);
      warning(ctx,color);
      ctx.restore();
      wording(ctx,label,0,34,13,PAPER);
      return;
    }
    const duration=active?C.DURATIONS.dangerActive:C.DURATIONS.danger;
    const elapsed=C.clamp(1-s.hazardT/duration,0,1);
    // Fixed segments and a numeric readout communicate real state without motion.
    for (let i=0;i<12;i++) {
      const a=TAU*i/12-Math.PI/2;
      arc(ctx,0,0,r-16,a+.045,a+TAU/12-.045,i<elapsed*12?color:'#917354',3);
    }
    const seconds=(Math.ceil(Math.max(0,s.hazardT)*10)/10).toFixed(1);
    box(ctx,-73,32,146,29,5,'#221b16',color);
    wording(ctx,(active?'ACTIVE':'LEAVE')+'  /  '+seconds+' s',0,46,15,PAPER);
  }

  function readyBadge(ctx,color,label) {
    brackets(ctx,40,color,3);
    box(ctx,-81,-66,162,24,5,INK,color);
    wording(ctx,label,0,-54,13,color);
  }

  function plaque(ctx,index,active,done) {
    const text=NAMES[index];
    ctx.font='800 15px system-ui, sans-serif';
    const width=ctx.measureText(text).width+49;
    const y=index===3?100:29;
    const color=active?GOLD:(done?MINT:'#778e76');
    box(ctx,-width/2,y,width,26,4,'#10241d',color);
    box(ctx,-width/2+4,y+4,26,18,3,active?'#55452e':'#2b4437');
    wording(ctx,done?'✓':String(index+1).padStart(2,'0'),-width/2+17,y+13,12,color);
    wording(ctx,text,-width/2+36,y+13,15,PAPER,'left');
  }

  function player(ctx,p) {
    ctx.save();
    ctx.translate(p.x,p.y);
    oval(ctx,0,6,24,21,'#0c1d17');
    oval(ctx,0,0,22,22,'#314f41','#e4d7ad',2);
    oval(ctx,0,0,17,17,null,'#648b72',1);
    const shoulder=[[-10,-8],[-6,-12],[6,-12],[10,-8],[9,6],[5,12],[-5,12],[-9,6]];
    path(ctx,shoulder,'#172d23','#d9bb88',1.4);
    line(ctx,[[0,-10],[0,10]],'#f9dfaa',2.3);
    for (const y of [-6,-1,4]) {
      line(ctx,[[-7,y],[0,y+2],[7,y]],'#fae8ba',2);
    }
    ctx.rotate(Math.atan2(p.fy,p.fx));
    path(ctx,[[24,-5],[34,0],[24,5],[26,0]],GOLD,'#241e10',1);
    ctx.restore();
  }

  function status(ctx,s) {
    box(ctx,15,516,930,32,6,'#0c1d18','#536c56');
    const next=s.route&&!s.completed?C.getRoute(s)[s.step]:null;
    const title=s.completed?'ROUTE COMPLETE':(next?'NEXT  /  '+next.name:'FREE PRACTICE');
    wording(ctx,title,30,532,15,next?GOLD:MINT,'left');
    if (s.trial || (s.room==='annex'&&!next&&!s.completed)) wording(ctx,C.trialReadout(s),297,532,15,PAPER,'left',600);
    else if (next) wording(ctx,next.instruction,297,532,15,PAPER,'left',600);
    else if (s.completed) wording(ctx,s.elapsed.toFixed(1)+' s  /  '+s.mistakes+' retries',297,532,15,PAPER,'left',600);
    else wording(ctx,'Dashed outlines show each station’s action range.',297,532,15,PAPER,'left',600);
  }

  function annexFloor(ctx) {
    const wash=ctx.createLinearGradient(0,0,0,560);
    wash.addColorStop(0,'#18232c');
    wash.addColorStop(1,'#0c1920');
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,960,560);
    box(ctx,15,15,930,484,11,'#10242c','#768785');
    box(ctx,24,24,912,467,7,'#18323b','#0a1b21');
    for (let x=48;x<930;x+=45) line(ctx,[[x,25],[x,490]],'#536b722b');
    for (let y=51;y<490;y+=36) line(ctx,[[25,y],[935,y]],'#536b722b');
    for (const x of [31,929]) for (const y of [31,484]) {
      oval(ctx,x,y,4,4,'#15262c','#9eaca1');
      line(ctx,[[x-2,y+1],[x+2,y-1]],'#9eaca1');
    }
    const conduits=[[210,190],[323,190],[323,133],[576,133],[576,190],[690,190],[690,275],[420,275],[420,390],[658,390],[658,420],[830,420]];
    line(ctx,conduits,'#0d2229',12);
    line(ctx,conduits,'#af8b59',4);
    line(ctx,conduits,'#453f37',2);
    for (const [x,y] of [[323,190],[323,133],[576,133],[576,190],[690,275],[420,275],[658,390],[658,420]]) {
      oval(ctx,x,y,5,5,'#1b3139','#97845f',1.5);
    }
    box(ctx,37,40,185,27,4,'#13272d','#79928d');
    wording(ctx,'FEEDBACK RELAY ANNEX',129,53,13,PAPER);
  }

  function annexPlaque(ctx,name,y,active,done) {
    ctx.font='800 15px system-ui, sans-serif';
    const width=ctx.measureText(name).width+37;
    const color=active?GOLD:done?MINT:'#8aa8a6';
    box(ctx,-width/2,y,width,24,4,'#0d2026',color);
    if (done) wording(ctx,'✓',-width/2+12,y+12,13,color);
    else if (active) oval(ctx,-width/2+12,y+12,3,3,color);
    wording(ctx,name,-width/2+23,y+12,15,PAPER,'left');
  }

  function annexField(ctx,station,s,selected,done) {
    const settings=C.TRIALS[station.id];
    const r=settings.radius;
    const nearBand=settings.nearBand || 0;
    const trial=s.trial?.id===station.id?s.trial:null;
    const available=(!s.route||selected)&&!s.trial;
    const active=trial?.phase==='active';
    const color=active?'#ffbc9f':trial?ALERT:done?MINT:selected?GOLD:'#839f9f';
    if (nearBand) {
      oval(ctx,0,0,r+nearBand,r+nearBand,'#23444d');
      ctx.setLineDash([5,5]);
      oval(ctx,0,0,r+nearBand,r+nearBand,null,'#89d5dc',1.5);
      ctx.setLineDash([]);
    }
    oval(ctx,0,0,r,r,active?'#64392f':trial?'#513c2f':'#263b40');
    ctx.save();
    ctx.beginPath();
    ctx.arc(0,0,r,0,TAU);
    ctx.arc(0,0,r-8,0,TAU,true);
    ctx.clip('evenodd');
    for(let x=-r*2;x<r*2;x+=13) line(ctx,[[x,-r],[x+r*2,r]],color,4);
    ctx.restore();
    oval(ctx,0,0,r,r,null,color,1.6);
    if (trial) {
      const duration=active?trial.activeDuration:trial.duration;
      const elapsed=C.clamp(1-trial.remaining/duration,0,1);
      for (let segment=0;segment<12;segment++) {
        const start=TAU*segment/12-Math.PI/2;
        const segmentColor=segment<elapsed*12?color:'#627477';
        arc(ctx,0,0,r-14,start+.05,start+TAU/12-.05,segmentColor,2);
      }
    }
    ctx.save();
    ctx.translate(station.id==='overlap'?-14:0,-15);
    ctx.scale(.69,.69);
    if (station.id==='late') lateDodge(ctx,color,'marrow');
    else if (station.id==='near') nearMiss(ctx,color,'spectral');
    else warning(ctx,color,active);
    ctx.restore();
    annexPlaque(ctx,station.name,-r-nearBand-28,selected,done);

    let cue=done?'CLEARED':available?'MOVE INTO RANGE':'WAITING';
    if (s.readyTarget===station.id) cue='E / ARM TRIAL';
    if (trial) {
      const seconds=Math.max(0,trial.remaining).toFixed(2);
      let action=active?'STAY OUT':station.id==='overlap'?'TO SAFE PAD':'GET READY';
      if (station.id==='late'&&!active) action=trial.remaining<=settings.lateWindow?'EXIT NOW':'WAIT INSIDE';
      if (station.id==='near') action=active?'HOLD IN BAND':'MOVE TO BAND';
      if (station.id==='overlap'&&active) action=trial.pokeHit?'HIT / HOLD OUT':'J / POKE NOW';
      if (trial.caught) action='CAUGHT';
      cue=action+'  '+seconds+' s';
    }
    box(ctx,-74,20,148,22,4,'#122329',color);
    wording(ctx,cue,0,31,13,PAPER);
    if (nearBand) wording(ctx,'NEAR MISS BAND',0,r+nearBand+12,12,'#b7ebee');
    if (station.id==='late'&&available&&!done&&!s.ready) wording(ctx,'STEP INSIDE TO ARM',0,r+12,12,PAPER);
  }

  function annexMixer(ctx) {
    const x=540,y=390,r=20;
    oval(ctx,x,y,r,r,'#2c4a40',MINT,1.6);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(.52,.52);
    check(ctx,MINT,4);
    ctx.restore();
    wording(ctx,'SAFE PAD',x,y+33,12,MINT);
    ctx.setLineDash([4,4]);
    line(ctx,[[516,390],[478,390]],'#d0cc9e',1.5);
    ctx.setLineDash([]);
    path(ctx,[[484,386],[476,390],[484,394]],GOLD);
    oval(ctx,460,390,12,12,'#272b23',GOLD,2);
    oval(ctx,460,390,6,6,null,'#f1ead1',1.5);
    oval(ctx,460,390,2,2,GOLD);
    wording(ctx,'POKE',460,371,12,PAPER);
  }

  function annex(ctx,s,style,reduced,intensity) {
    annexFloor(ctx);
    const next=s.route&&!s.completed?C.getRoute(s)[s.step]:null;
    C.ANNEX.forEach(station=>{
      const selected=next?.id===station.id;
      ctx.save();
      ctx.translate(station.x,station.y);
      if (station.id==='finale') {
        const unlocked=Object.values(s.annexDone).every(Boolean);
        if (unlocked&&!s.annexCollected) {
          ctx.setLineDash([5,6]);
          oval(ctx,0,0,RANGES[4],RANGES[4],null,'#a7966c',1.3);
          ctx.setLineDash([]);
        }
        reward(ctx,s.annexCollected);
        annexPlaque(ctx,station.name,31,selected,s.annexCollected);
        if (s.annexCollected) wording(ctx,'COLLECTED',0,-47,14,MINT);
        else if (s.readyTarget===station.id) readyBadge(ctx,MINT,'E / COLLECT');
        else if (!unlocked) wording(ctx,'COMPLETE ALL THREE',0,-47,12,PAPER);
      } else {
        annexField(ctx,station,s,selected,s.annexDone[station.id]);
      }
      ctx.restore();
    });
    annexMixer(ctx);
    player(ctx,s.player);
    const batchEvents=[];
    for (const event of s.events) {
      if (event.batch) {
        batchEvents.push(event);
      } else if (event.kind!=='ready' && event.kind!=='danger' && event.kind!=='dangerActive') {
        if (event.kind==='thrust' && s.attack<=0.0001) continue;
        effect(ctx,{...event,labelBounds:true},s.time-event.start,style,reduced,intensity);
      }
    }
    const latest=C.composeCue(batchEvents);
    if (latest?.kind==='simultaneous') {
      composition(ctx,latest,s.time-latest.start,style,reduced,intensity,329,42,266,132);
    }
  }

  function world(ctx,s,options={}) {
    const {style='marrow',reduced=false,intensity=1}=options;
    ctx.save();
    ctx.lineCap='round';
    ctx.lineJoin='round';
    if (s.room==='annex') {
      annex(ctx,s,style,reduced,intensity);
      status(ctx,s);
      ctx.restore();
      return;
    }
    const transfer=s.routeKind==='extended'&&s.step===C.STATIONS.length;
    floor(ctx);
    courseLine(ctx);
    C.STATIONS.forEach((station,index)=>{
      const active=s.route&&!s.completed&&s.step===index;
      const done=s.route&&s.step>index;
      ctx.save();
      ctx.translate(station.x,station.y);
      if (index!==3) {
        ctx.setLineDash([5,6]);
        oval(ctx,0,0,RANGES[index],RANGES[index],null,active?'#cfa975':'#69826d',active?1.7:1);
        ctx.setLineDash([]);
      }
      if (index===0) bumper(ctx);
      else if (index===1) target(ctx,s.targetBlocked);
      else if (index===2) {
        lever(ctx,s.lever);
        if (s.readyTarget!=='ready') wording(ctx,s.lever?'ON':'OFF',0,-53,14,s.lever?MINT:PAPER);
      } else if (index===3) hazard(ctx,s);
      else {
        reward(ctx,s.collected);
        if (transfer) {
          if (s.readyTarget==='transfer') readyBadge(ctx,MINT,'E / NEXT BAY');
          else wording(ctx,'06 RELAY ANNEX',0,-47,14,GOLD);
        } else if (s.collected) wording(ctx,'COLLECTED',0,-47,14,MINT);
      }
      plaque(ctx,index,active,done);
      if (s.readyTarget===station.id) readyBadge(ctx,MINT,'E / INTERACT READY');
      ctx.restore();
    });
    player(ctx,s.player);
    for (const event of s.events) {
      if (event.kind==='ready') continue;
      if (event.kind==='danger' && s.hazard!=='warning') continue;
      if (event.kind==='dangerActive' && (s.hazard!=='resolve' || s.lastDangerCaught)) continue;
      if (event.kind==='thrust' && (s.attack<=0.0001 || s.time-event.start>=C.DURATIONS.thrust)) continue;
      const targetContact=event.kind==='poke' || event.kind==='blocked';
      const y=targetContact?event.y-20:event.y;
      effect(ctx,{...event,y,labelBounds:true},s.time-event.start,style,reduced,intensity);
    }
    status(ctx,s);
    ctx.restore();
  }

  function sample(ctx,event,age,style,reduced,intensity) {
    ctx.save();
    const color=C.effectPlan(event.kind,style,reduced,intensity).color;
    const base=ctx.createRadialGradient(160,113,12,160,113,170);
    base.addColorStop(0,'#29443b');
    base.addColorStop(1,'#142620');
    ctx.fillStyle=base;
    ctx.fillRect(0,0,320,210);
    for (let x=18;x<320;x+=22) line(ctx,[[x,0],[x,210]],'#7a918221');
    for (let y=17;y<210;y+=22) line(ctx,[[0,y],[320,y]],'#7a918221');
    box(ctx,7,7,306,196,5,'#172b2410','#587061');
    if (event.kind!=='simultaneous') {
      oval(ctx,160,167,112,23,'#192f27','#435d50');
      oval(ctx,160,161,74,15,null,'#597263',1);
      oval(ctx,160,161,40,8,null,'#6b8270',1);
    }
    line(ctx,[[14,25],[14,14],[25,14]],color);
    line(ctx,[[295,196],[306,196],[306,185]],color);
    effect(ctx,{...event,x:160,y:111},age,style,reduced,intensity);
    ctx.restore();
  }

  root.VFXRender={world,sample,effect};
})(globalThis);
