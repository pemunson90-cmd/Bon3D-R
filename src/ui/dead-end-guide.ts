import { deadEndWestBankSites, WEST_BANK } from '../sim/dead-end-west-bank';
import { circuitSites } from '../sim/dead-end-circuit';
import { ROADS as CIRCUIT_ROADS, SITE as WEDGE_SITES } from '../sim/dead-end-circuit-plan';
import { deadEndFreightPlaces } from '../sim/dead-end-freight-wayfinding';
import type { Level } from '../sim/level';
import { neighborhoodRoads, NEIGHBORHOOD_PLAN } from '../sim/dead-end-neighborhood';
import { RAIL_DISCOVERY_LAYOUT } from '../sim/dead-end-rail-discovery';
import { arenaAt } from '../sim/dead-end-region-origin';
import { deadEndAt } from '../sim/dead-end-region-terrain-anchors';
import { DEAD_END_STREETS } from '../sim/dead-end-region-terrain-streets';
import { CARTWRIGHT_CROSSING_PLAN, CARTWRIGHT_FLAGS } from '../sim/dead-end-cartwright';
import { SPECTATOR_PLAN } from '../sim/dead-end-region-arena-return';
import { HOUSING_PLAN } from '../sim/dead-end-housing-courts';
import { BIG_FINISH } from '../sim/dead-end-region-origin';
import { deadEndWashRoads } from '../sim/dead-end-region-arena';
import { DEAD_END_LOTS } from '../sim/dead-end-region-buildings-sites';
import { v3, type V3 } from '../sim/math';

export const DEAD_END_PLANS = {
  arena: { name: 'Arena and west gate', bounds: [-220, 63, -11, 126] },
  town: { name: 'Town and railway', bounds: [15, 244, -79, 66] },
  ridge: { name: 'Ridge and low yards', bounds: [22, 276, 30, 161] },
  freight: { name: 'Freight loop and west bank', bounds: [11, 205, -23, 148] },
} as const;
export type DeadEndPlan = keyof typeof DEAD_END_PLANS;

const places = [
  { district: 'arena', name: 'Big Finish', pos: BIG_FINISH, how: 'The sword bridge leads to the wash. Both the paved bend and the upper seats reach the west gate of town.' },
  { district: 'town', name: 'Old square', pos: deadEndAt('townSquare'), how: 'The pub and well are here. The gap between the pub and Grave Mistakes leads north to the cask yard.' },
  { district: 'town', name: 'Francis’s Yard', pos: deadEndAt('francisYard'), how: 'Go south out of the square. The road outside the east fence leads to the cartwright and the pump.' },
  { district: 'town', name: 'Booking Hall', pos: DEAD_END_LOTS.rail.origin, how: 'Take North Roof Street to the backstreet. Turn toward the booking windows for the luggage court and its two roof ramps.' },
  { district: 'town', name: 'Rail Terrace', pos: deadEndAt('eastRailTerrace'), how: 'Follow North Roof Street east. The fitting cradle stands on the apron between North Roof Street and Station Cart Street. The passenger siding opens after Francis reopens the line.' },
  { district: 'town', name: 'Bad Fit Exchange', pos: DEAD_END_LOTS.town.origin, how: 'From East Market take the kiln cart street, then turn into Exchange Lane. A public alley divides the returns hall and the measuring room.' },
  { district: 'ridge', name: 'Rain Court', pos: DEAD_END_LOTS.residential.origin, how: 'Climb through the market to the ridge houses. Two laundry ramps reach the upper walks. The rear lane descends toward the kiln.' },
  { district: 'ridge', name: 'Public Wash House', pos: v3(NEIGHBORHOOD_PLAN.basket[0], 0, NEIGHBORHOOD_PLAN.basket[1]), how: 'From Wash Yard take the stone ramp south, or follow Drain Court through the Soaking Yard. Go through the wash house to the barrow grade. Its catch yard and the north wall walk both lead back toward the weir.' },
  { district: 'town', name: 'Mislaid Luggage', pos: RAIL_DISCOVERY_LAYOUT.shelfClaim, how: 'Read the claim in the Booking Hall, then cross the luggage court to the shelf. Check the strap and the brass corners before bringing a case to the counter.' },
  { district: 'arena', name: 'Ticket sorting room', pos: arenaAt(132.57, 0, 47.16), how: 'Follow the spectator walk down toward West Wash. At the lower ticket desk, use the doorway beside the collection window. The clipped stub tells you which tray it goes in.' },
  { district: 'ridge', name: 'Lower Weir', pos: deadEndAt('lowerWeir'), how: 'The banked cart grade runs down from the crown. From River Steps, the barrow bend leads to the gauge shelter. Take its south exit to the dry rack, or follow the stone footpath uphill.' },
  { district: 'ridge', name: 'Cartwright Yard', pos: deadEndAt('cartwrightYard', -6, 0, -.35), how: 'Follow the outside fence of Francis’s Yard south. At Wheel Returns, release the wheel, match its marked spoke, seat the axle pin and pull the handcart clear of the covered crossing.' },
  { district: 'ridge', name: 'Peg Court', pos: HOUSING_PLAN.upperRoom, how: 'Turn south off Ridge Residential Street. The covered peg room opens onto a dirt bend. The west walk goes down to Mangle Court and the wash room by the low cart road.' },
  { district: 'arena', name: 'Spectator arcade', pos: SPECTATOR_PLAN.overlook, how: 'The shutter crank faces the old ring. At the upper fork, walk south around the drain or glide across to the marked shelf. The lower basin has an east walk back up.' },
  { district: 'arena', name: 'West Wash', pos: deadEndAt('westWash'), how: 'Follow the lower ticket walk west to the spectators’ entrance. Eastbound, the West Yard Link leads to the cartwright, or the Common Outer Return takes you toward Francis.' },
  { district: 'town', name: 'Market wedge shelf', pos: v3(WEDGE_SITES.marketLoad[0], 0, WEDGE_SITES.marketLoad[1]), how: 'Take the rough wedge from the East Market shelf. The cradle on Rail Terrace will mark the face that fits the lower weir.' },
  { district: 'ridge', name: 'Bank maintenance room', pos: v3(WEST_BANK.notice[0], 0, WEST_BANK.notice[1]), how: 'The bank path from West Wash and the footway from the pump meet at the maintenance room. Follow the posted detour toward Drain Court.' },
] as const;

export function deadEndGuideHtml(player: V3, zone: string, flags: ReadonlySet<string>, plan?: DeadEndPlan, level?: Level): string {
  const canvas = document.createElement('canvas');
  canvas.width = 832; canvas.height = 418;
  const ctx = canvas.getContext('2d');
  const inside = zone === 'pub' || zone === 'attic';
  const pos = inside ? deadEndAt(zone === 'pub' ? 'pubFront' : 'townLodging') : player;
  const [left, right, north, south] = plan ? DEAD_END_PLANS[plan].bounds : [-218, 282, -82, 170];
  const onPlan = (p: V3) => p.x >= left && p.x <= right && p.z >= north && p.z <= south;
  const freight = plan === 'freight';
  const entries = freight
    ? deadEndFreightPlaces(level).map((place, index) => ({ place, number: index + 1 }))
    : places.map((place, index) => ({ place, number: index + 1 }))
        .filter(({ place }) => !plan || place.district === plan);
  const scale = Math.min((canvas.width - 48) / (right - left), (canvas.height - 38) / (south - north));
  let image = '';
  if (ctx) {
    const mx = (x: number) => canvas.width / 2 + (x - (left + right) / 2) * scale;
    const mz = (z: number) => canvas.height / 2 + (z - (north + south) / 2) * scale;
    ctx.fillStyle = '#17262c'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const path = (points: readonly V3[], width: number, color: string, dashes: number[] = []) => {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dashes); ctx.beginPath();
      points.forEach((p, i) => i ? ctx.lineTo(mx(p.x), mz(p.z)) : ctx.moveTo(mx(p.x), mz(p.z)));
      ctx.stroke();
      ctx.setLineDash([]);
    };
    const outgoing = new Set(['North Roof Street', 'Station Cart Street', 'Lower Market Passage', 'Market Lift Street',
      'Ridge Residential Street', 'Downhill Cart Grade']);
    const returns = new Set(['Weir Walk Back', 'Low Yards Cart Road', 'West Wash Side Road']);
    for (const street of DEAD_END_STREETS) {
      const road = street.knots.map(([x, y, z]) => v3(x, y, z));
      path(road, freight ? 2 : street.halfWidth * .95, freight ? '#526467' : street.bank ? '#d5aa6d' : '#9caaa8');
    }
    if (freight) {
      const inlet = deadEndAt('riverSteps');
      for (const street of DEAD_END_STREETS) {
        if (!outgoing.has(street.name) && !returns.has(street.name)) continue;
        let road = street.knots.map(([x, y, z]) => v3(x, y, z));
        if (street.name === 'Downhill Cart Grade') {
          // The freight route leaves the original timed course at River Steps.
          const end = road.findIndex(p => p.x === inlet.x && p.z === inlet.z);
          if (end >= 0) road = road.slice(0, end + 1);
        }
        if (returns.has(street.name)) path(road, 3.7, '#b4e0d6', [6, 4]);
        else path(road, 3.7, '#eac181');
      }
    }
    for (const road of SPECTATOR_PLAN.roads) path(road, 3.5, freight ? '#526467' : '#e0c899');
    if (flags.has(CARTWRIGHT_FLAGS.parked)) path(CARTWRIGHT_CROSSING_PLAN, 3, '#e0c899');
    if (level) {
      for (const road of neighborhoodRoads(level)) path(road, 3.5, freight ? '#526467' : '#e0c899');
      for (const road of deadEndWestBankSites(level)?.paths ?? []) {
        path(road.center, road.width, freight ? '#b4e0d6' : '#e0c899', freight ? [6, 4] : []);
      }
      for (const road of circuitSites(level)?.profiles ?? []) {
        const width = CIRCUIT_ROADS.find(section => section.name === road.road)?.width ?? 3;
        const foot = freight && road.road === 'gauge_foot_return';
        path(road.center, width, freight ? (foot ? '#b4e0d6' : '#eac181') : '#d5aa6d', foot ? [6, 4] : []);
      }
    }
    for (const road of HOUSING_PLAN.roads) path(road, 3, freight ? '#526467' : '#e0c899');
    path([BIG_FINISH, v3(BIG_FINISH.x + 30, 0, BIG_FINISH.z)], 5, '#ced2bc');
    for (const road of deadEndWashRoads({ arenaOrigin: BIG_FINISH, causewayTown: deadEndAt('causewayTown') })) path(road, 4, '#ced2bc');
    path([deadEndAt('townSquare'), deadEndAt('francisGate'), deadEndAt('francisYard')], 4, '#9caaa8');
    ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    entries.forEach(({ place: { pos: p }, number }) => {
      const x = mx(p.x), z = mz(p.z);
      ctx.beginPath(); ctx.arc(x, z, 11, 0, 2 * Math.PI); ctx.fillStyle = '#f3dfaa'; ctx.fill();
      ctx.fillStyle = '#182329'; ctx.fillText(String(number), x, z + 1);
    });
    if (onPlan(pos)) {
      ctx.beginPath(); ctx.arc(mx(pos.x), mz(pos.z), 14, 0, 2 * Math.PI);
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#75f6df'; ctx.stroke();
    }
    ctx.fillStyle = '#edf0e6'; ctx.textAlign = 'left'; ctx.fillText('N ↑', 14, 19);
    image = '<img alt="Plan of the Dead End roads. North is up." style="display:block;width:100%;height:auto" src="' + canvas.toDataURL('image/png') + '">';
  }
  const locations: readonly { name: string; pos: V3 }[] = freight ? entries.map(({ place }) => place) : places;
  const nearest = locations.reduce((best, p) => Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z)
    < Math.hypot(best.pos.x - pos.x, best.pos.z - pos.z) ? p : best, locations[0]);
  const location = onPlan(pos) ? (inside ? 'Your street entrance' : 'Your position') + ' is marked in turquoise, near ' + nearest.name + '.' : 'Your position is outside this plan.';
  const crossingNote = flags.has(CARTWRIGHT_FLAGS.parked) && (!plan || plan === 'ridge')
    ? '<p>The handcart is in its siding. The covered crossing is open between Repair Yard Lane and the Common.</p>' : '';
  const legend = freight
    ? '<p><b style="color:#eac181">&#9473;&#9473;</b> Freight roads &nbsp; <b style="color:#b4e0d6">&#9480;&#9480;</b> Walking returns</p>' : '';
  return image + legend + crossingNote + '<p>' + location + '</p><ol>' + entries.map(({ number, place }) => '<li value="' + number + '"><b>' + place.name + '</b> ' + place.how + '</li>').join('') + '</ol>';
}
