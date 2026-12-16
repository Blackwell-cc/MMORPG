// คัดจาก previews/warrior-play-v102b/motion.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {REST,track,solve} from '../warrior-rig-v99/skeleton.mjs';
import {clamp,ease} from '../warrior-play-v99f/ink.mjs';
import {impact as oldHit,wind as oldSwing,durationS as oldEnd,cleavePose} from '../warrior-play-v102/motion.mjs';
import {WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';

export const launch=.164,wind=.506,impact=.696,durationS=impact+oldEnd-oldHit;
export const radius=WARRIOR_SKILL1.beats[0].reach,flatten=.62;
export function area(cast,mobs){
  return [...mobs].filter(m=>m.hp>0&&m.mode!=='dead'&&
    Math.hypot(m.x-cast.x,(m.y-cast.y)/flatten)<=radius+.00001);
}
// Preserve the approved landing, blade lengths and recovery. The airborne phase
// changes the whole pelvis trajectory, solving the tucked knees against moving feet.
const gather={x:-14,y:-98,lean:18,nod:-9,arm:[82,-42,4],off:[57,-73,2],
  near:[-75,-23,0],far:[68,-23,0]};
const toe={x:-10,y:-156,lean:2,nod:-5,arm:[35,-53,-49],off:[65,-49,-4],
  near:[-65,-30,11],far:[61,-34,-7]};
const rise={x:-8,y:-160,lean:-11,nod:6,arm:[-43,-50,-108],off:[76,-49,6],
  near:[-103,-63,31],far:[65,-88,-19]};
const high={x:-16,y:-165,lean:-17,nod:9,arm:[-81,-21,-126],off:[82,-50,13],
  near:[-130,-89,41],far:[70,-117,-25]};
const swing={...high,lean:-10,arm:[-73,-9,-98],near:[-126,-83,31],far:[92,-111,-19]};
const drive={x:6,y:-143,lean:7,nod:-3,arm:[-45,-13,-78],off:[112,-19,-14],
  near:[-111,-63,26],far:[112,-65,-13]};
const drop={x:35,y:-119,lean:27,nod:-11,arm:[-11,-9,-28],off:[151,-23,-13],
  near:[-89,-42,21],far:[109,-31,-4]};
const land={x:49,y:-95,lean:36,nod:-18,arm:[20,-9,13],off:[155,-32,-27],
  near:[-83,-34,19],far:[104,-23,0]};
const keys=[[0,REST],[.106,gather],[launch,toe],[.282,rise],[.408,high],[wind,swing],[.581,drive],[.646,drop],[impact,land]];
export function height(t){
  const k=clamp((t-launch)/(impact-launch));
  return 356*4*k*(1-k);
}
export function liftLabel(t){
  const up=height(Math.min(t,.442+Math.max(0,t-.641)*.82))*.28;
  return (up+42*ease((t-.14)/.17))*(1-ease((t-impact-.16)/.31));
}
export function phase(t){
  if(t>=impact)return oldHit+(t-impact);
  return t<wind?oldSwing*t/wind:oldSwing+(oldHit-oldSwing)*(t-wind)/(impact-wind);
}
export function jumpPose(t,dy=0,hit=true){
  if(t>=impact)return cleavePose(oldHit+(t-impact),dy,hit);
  const p=track(keys,t),z=height(t);
  p.y-=z;p.near[1]-=z;p.far[1]-=z;
  const reach=ease((t-wind)/(impact-wind));
  p.arm[0]+=dy*reach*13;p.arm[2]+=dy*reach*22;
  const rig=solve(p);
  const yaw=-12*ease(t/.26)*(1-ease((t-wind)/.09))+66*ease((t-wind)/.167);
  for(const key of ['shoulder','elbow','hand']){
    rig.right[key].x+=yaw;rig.left[key].x-=yaw*1.12;
  }
  rig.lift=z*.28;
  return rig;
}
export function sampleTrail(age,dy){
  return jumpPose(wind+(age-oldSwing)*(impact-wind)/(oldHit-oldSwing),dy);
}
