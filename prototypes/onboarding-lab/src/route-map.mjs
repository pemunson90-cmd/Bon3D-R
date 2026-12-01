import { TRAILS, ROUTE_COLORS, REV_MARKERS } from './routes.mjs';

// A plan diagram derived from the actual lab geometry. It is not a rendered play screenshot.
export function routeMap(lab, showPlayer=true) {
  const colors={ground:'#284b49',stone:'#70827f',shelf:'#bcaa79',roof:'#a99a7d',platform:'#596c68',bramble:'#d69b76',gate:'#bfb4e1'};
  const rects=lab.cols.filter(c=>c.on&&!c.hidden&&c.c.z>=-18&&c.id!=='east'&&c.id!=='west').map(c=>
    `<rect x="${c.c.x-c.h.x}" y="${c.c.z-c.h.z}" width="${c.h.x*2}" height="${c.h.z*2}" fill="${colors[c.mat]||'#586b69'}" opacity="${c.mat==='roof'?.55:1}"/>`).join('');
  const lines=TRAILS.map(p=>`<polyline points="${p.points.map(x=>x.join(',')).join(' ')}" fill="none" stroke="${ROUTE_COLORS[p.id]}" stroke-width=".9" ${p.id==='inner'?'stroke-dasharray="2 1"':p.id==='return'?'stroke-dasharray=".6 1.3"':''}/>`).join('');
  const pins=[[-4,7,'START'],[14,6,'HOME / BRAKE'],[5,24,'REV START'],[31,66,'REV FINISH'],[51,48,'LEGS'],[54,54,'RELAY START'],[71,48,'LOW CUT'],[85,48,'HIGH TARGET'],[44,24,'RETURN LATCH'],[59,0,'STATION'],[84,77,'OUTER LOOP'],[23,33,'INNER WALK']];
  const labels=pins.map(([x,z,name])=>`<g><circle cx="${x}" cy="${z}" r="1" fill="#f4e5bf"/><text x="${x+1.5}" y="${z-1.5}" font-size="2.2" fill="#fff4d5" stroke="#18352f" stroke-width=".6" paint-order="stroke">${name}</text></g>`).join('');
  const rev=REV_MARKERS.map(([x,z])=>`<path d="M${x} ${z-1.4}l1.4 1.4 -1.4 1.4 -1.4 -1.4z" fill="none" stroke="${ROUTE_COLORS.advanced}" stroke-width=".6"/>`).join('');
  const player=showPlayer&&lab.player.pos.z>=-18?`<circle cx="${lab.player.pos.x}" cy="${lab.player.pos.z}" r="1.6" fill="#fff" stroke="#18352f" stroke-width=".7"/>`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-16 -22 128 116" role="img" aria-label="Plan of the practice loop. Solid amber outer route and dashed mint inner route meet at legs and transit. Dotted purple return leads back to the starting bay."><title>Bon3D/R practice loop plan</title><rect x="-16" y="-22" width="128" height="116" rx="2" fill="#152c33"/>${rects}${lines}${rev}${labels}${player}</svg>`;
}
