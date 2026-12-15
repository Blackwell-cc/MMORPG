// คัดจาก previews/warrior-play-v102/motion.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {REST,solve,track} from '../warrior-rig-v99/skeleton.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';

export const wind=.346,impact=.492,hold=.081,durationS=1.035;
const anchor=[-73,-23,0],plant=[104,-23,0];
const set={x:-9,y:-128,lean:7,nod:-6,arm:[88,-47,-6],off:[70,-61,-6],
  near:anchor,far:[55,-24,0]};
const raise={x:-14,y:-148,lean:-3,nod:0,arm:[17,-101,-73],off:[61,-44,-7],
  near:anchor,far:[62,-40,-12]};
const crown={x:-22,y:-161,lean:-14,nod:7,arm:[-67,-24,-122],off:[51,-32,-4],
  near:[-68,-30,3],far:[77,-62,-20]};
const apex={...crown,x:-16,y:-166,lean:-9,nod:6,arm:[-77,-8,-90],far:[86,-57,-17]};
const lead={x:6,y:-136,lean:6,nod:-2,arm:[-42,-14,-76],off:[101,-18,-12],
  near:[-78,-33,12],far:plant};
const drop={x:32,y:-120,lean:24,nod:-10,arm:[-13,-8,-32],off:[149,-21,-12],
  near:[-80,-37,17],far:plant};
const strike={x:49,y:-95,lean:36,nod:-18,arm:[20,-9,13],off:[155,-32,-27],
  near:[-83,-34,19],far:plant};
const low={...strike,x:51,y:-88,lean:38,nod:-22,arm:[17,-9,11],near:[-82,-31,14]};
const pull={x:34,y:-106,lean:25,nod:-14,arm:[24,-24,19],off:[141,-38,-21],
  near:[-73,-23,0],far:plant};
const reset={x:12,y:-134,lean:11,nod:-5,arm:[69,-35,17],off:[103,-32,-9],
  near:[-67,-23,0],far:[85,-35,-9]};
const keys=[[0,REST],[.086,set],[.176,raise],[.283,crown],[wind,apex],
  [.401,lead],[.45,drop],[impact,strike],[.555,low],[.629,{...low,y:-91}],
  [.747,pull],[.878,reset],[durationS,REST]];
// Hold only the body at contact, let the seal and debris continue in real time.
export function poseTime(t,hit){
  const delay=hit?hold:.042;
  if(t<impact)return t;
  if(t<=impact+delay)return impact;
  return t-delay*(1-ease((t-impact-delay)/(.916-impact-delay)));
}
export function cleavePose(t,dy=0,hit=true){
  const age=poseTime(t,hit),p=track(keys,age);
  const reach=ease((age-wind)/(impact-wind))*(1-ease((age-.644)/.252));
  p.arm[0]+=dy*reach*13;p.arm[2]+=dy*reach*22;
  const rig=solve(p);
  const yaw=-12*ease(age/.225)*(1-ease((age-wind)/.07))+66*ease((age-wind)/.127)*(1-ease((age-.629)/.26));
  for(const key of ['shoulder','elbow','hand']){
    rig.right[key].x+=yaw;rig.left[key].x-=yaw*1.12;
  }
  return rig;
}
// Use the exact equipped tip at impact. Never recalculate after gear swaps or recovery.
export function contactPoint(cast,bits,scale){
  const {tip}=socket(cleavePose(impact,cast.dy),bits);
  return {x:cast.x+tip[0]*cast.face*scale,y:cast.y+tip[1]*scale};
}
export function select(cast,mobs){
  return mobs.slice().sort((a,b)=>Math.hypot(a.x-cast.x,a.y-cast.y)-Math.hypot(b.x-cast.x,b.y-cast.y)).slice(0,1);
}
export function recoil(c,t,cast){
  const k=Math.sin(Math.PI*Math.min(1,t/.134));
  const spring=Math.sin(Math.PI*Math.max(0,(t-.09)/.233));
  c.translate(cast.dx*6*spring,3*k-10*spring);
  c.scale(1+.19*k-.08*spring,1-.26*k+.14*spring);
}
