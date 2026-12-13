import type { Bit } from '../data/funny-bones';
import { smooth } from '../sim/math';
import type { PlayerView } from './characters';

// The ribcage has to carry the joke by itself. Hands, head and hips join in
// as Bon recovers them. The planted feet and the collision body never move.
export function actOut(view:PlayerView, id:Bit|'upgrade_rib', time:number, weight:number, standing:boolean) {
  const arc=(t:number,d:number)=>{
    const u=(time-t)/d;
    return u<=0 || u>=1 ? 0 : Math.sin(Math.PI*u)**2;
  };
  const hold=(a:number,b:number,c:number,d:number)=>smooth((time-a)/(b-a))*smooth((d-time)/(d-c));
  const flutter=(rate:number)=>Math.sin(time*rate*Math.PI*2);
  let bend=0, tilt=0, turn=0, stretch=0, look=0, left=0, right=0, spread=0;
  switch(id) {
    case 'funny_ledge': {
      const peer=hold(0,.72,1.2,1.43), reel=arc(1.23,.56);
      bend=.52*peer-.34*reel; tilt=.23*peer; spread=1.21*reel+.34*peer;
      look=.43*peer; stretch=-.08*reel;
      break;
    }
    case 'funny_vault':
      left=arc(.09,.53); right=arc(.58,.53);
      turn=.58*(left-right); bend=.24*(left+right);
      spread=1.05*arc(1.09,.91); stretch=.09*spread;
      break;
    case 'funny_rail':
      tilt=.48*arc(.01,.92)-.54*arc(.63,.85)+.16*arc(1.3,.41);
      turn=-tilt; spread=Math.abs(tilt)*1.85; bend=.26*arc(1.49,.42);
      break;
    case 'ac_funny_store':
      right=2.45*hold(0,.64,1.28,1.54)+.35*arc(.73,.38);
      stretch=.065*right-.1*arc(1.3,.39); tilt=.138*right;
      turn=.9*arc(.61,.87); look=-.19*right;
      break;
    case 'ac_funny_phipps': {
      const rap=arc(.07,.23)+arc(.31,.22)+arc(.55,.23);
      bend=.29*rap-.29*arc(1.21,.26); look=.25*rap;
      turn=.94*hold(1.24,1.45,1.77,2.14); right=rap;
      break;
    }
    case 'ac_funny_rootward':
      bend=.34*hold(.01,.23,1.3,1.44)-.23*(arc(.26,.32)+arc(.79,.31))-.51*arc(1.27,.62);
      left=right=.82*hold(.02,.24,1.3,1.61)+bend;
      spread=1.13*arc(1.38,.55);
      break;
    case 'civic_parcel_depot_undeliverable':
      turn=.71*arc(.1,.79)-1.16*hold(.72,1.18,1.53,2.18);
      right=1.64*arc(.09,.91); left=-.87*arc(.7,.88)+1.61*arc(1.3,.88);
      tilt=.22*turn; look=.32*arc(1.61,.52);
      break;
    case 'ck_annex_scale_funny':
      bend=.38*(arc(.04,.62)+arc(1.25,.71)); look=bend;
      stretch=.18*hold(.57,.96,1.37,1.89); spread=stretch*4;
      break;
    case 'ck_hotel_tip':
      bend=.31*arc(.02,.56)+.88*hold(.98,1.43,1.57,2.14);
      look=-.45*bend; right=.93*hold(.23,.49,1.89,2.27); left=-bend;
      break;
    case 'ck_galley_funny':
      left=right=2.23*arc(.18,.91)+1.22*arc(1.26,.82);
      bend=.28*arc(.05,.43)-.32*arc(.44,.84)+.47*arc(1.53,.53);
      look=-.68*hold(.39,.69,1.29,1.65)+.59*arc(1.48,.6);
      break;
    case 'ck_pantry_funny':
      stretch=.07*arc(.21,.24)+.2*arc(1.27,.46)-.087*arc(1.58,.41);
      bend=-1.97*stretch; spread=Math.max(0,stretch)*5;
      right=1.35*hold(.44,.67,1.2,1.47);
      break;
    case 'ck_cold_funny': {
      const chill=hold(.08,.5,1.46,2.17);
      tilt=.106*chill*flutter(6); bend=.25*chill; turn=.23*flutter(4)*chill;
      left=right=chill; stretch=-.075*chill;
      break;
    }
    case 'ck_wreck_funny':
      tilt=.39*flutter(.92)*arc(0,1.83); stretch=-.13*arc(1.51,.52);
      spread=.7*arc(0,1.77); bend=.7*arc(1.44,.59);
      break;
    case 'hn_funny_dry_ledge':
      tilt=(hold(.02,.31,.73,.93)-hold(.91,1.19,1.71,2.08))*(.45+.096*flutter(5));
      look=-.28*Math.abs(tilt); left=Math.max(0,tilt)*3; right=Math.max(0,-tilt)*3;
      break;
    case 'si_funny_inspection':
      turn=.91*(hold(.1,.26,.63,.78)-hold(.78,.95,1.72,1.98))+.18*arc(1.33,.23);
      spread=1.31*hold(0,.25,1.31,1.57); tilt=.27*arc(1.73,.43);
      break;
    case 'gb_funny_oven':
      left=1.77*(arc(.03,.58)+arc(.96,.56)); right=1.83*(arc(.5,.6)+arc(1.42,.55));
      tilt=.19*(right-left); look=.39*arc(1.75,.44); bend=look;
      break;
    case 'upgrade_rib':
      // Squeeze the brass repair. Let it ring against the other ribs.
      bend=.29*hold(.03,.43,1.13,1.31); left=right=3*bend;
      stretch=.096*flutter(3)*arc(1.07,.91)-.28*bend;
      view.spareRib.rotation.z+=weight*(.25*arc(.63,.65)+1.72*stretch);
      break;
  }
  const k=weight*(standing ? 1 : .78);
  view.torso.rotation.x+=k*bend; view.torso.rotation.y+=k*turn; view.torso.rotation.z+=k*tilt;
  view.torso.position.x-=.18*k*tilt;
  view.torso.scale.y+=k*stretch; view.torso.scale.x-=k*.79*stretch;
  view.pelvis.rotation.z-=.35*k*tilt; view.pelvis.rotation.y-=.23*k*turn;
  view.skull.rotation.x+=k*look; view.skull.rotation.z+=k*.44*tilt;
  for(const arm of view.arms) {
    const lift=arm.side>0 ? right : left;
    if(standing) {
      arm.shoulder.rotation.x-=lift*k;
      arm.elbow.rotation.x-=.53*k*lift;
      arm.hand.rotation.x+=k*.29*lift;
    }
    arm.shoulder.rotation.z+=k*arm.side*(spread+(standing ? .19 : .26)*lift);
  }
}
