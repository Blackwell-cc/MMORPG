// คัดจาก previews/warrior-play-v99g/profile.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {REST} from '../warrior-rig-v99/skeleton.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';

// The front boot steps out during the lift, then stays planted through impact.
// The shoulder leads. Wrist trails through the apex and catches up on the drop.
// .4 = shared swingAtMs, .6 = shared atMs. Remaining time includes recovery.
const rest={...REST,yaw:0};
const back=[-76,-23,3],heel=[-83,-37,20],front=[100,-24,0];
const lift={x:-10,y:-145,lean:-6,nod:4,arm:[26,-74,-70],off:[63,-43,-9],
  near:back,far:[66,-44,-18],yaw:7};
const apex={x:-18,y:-156,lean:-12,nod:6,arm:[-87,-30,-127],off:[60,-42,-4],
  near:back,far:[88,-46,-17],yaw:-14};
const lead={x:7,y:-148,lean:4,nod:-2,arm:[-29,-25,-81],off:[119,-20,-7],
  near:[-79,-27,8],far:front,yaw:33};
const drive={x:27,y:-130,lean:16,nod:-9,arm:[-10,-22,-43],off:[142,-15,-7],
  near:[-81,-31,14],far:front,yaw:50};
const hit={x:40,y:-110,lean:27,nod:-13,arm:[8,-9,14],off:[154,-17,-8],
  near:heel,far:front,yaw:58};
const low={...hit,x:43,y:-102,lean:31,nod:-14,arm:[13,-8,22],off:[151,-20,-5]};
const reset={x:19,y:-126,lean:14,nod:-6,arm:[36,-12,22],off:[119,-25,-3],
  near:[-72,-25,6],far:[92,-24,0],yaw:30};
const skillTrack=[
  [0,rest],[.12,lift],[.284,apex],[.4,{...apex,x:-10,y:-153,lean:-9,arm:[-80,-28,-111]}],
  [.484,lead],[.535,drive],[.6,hit],[.66,low],[.725,{...low,y:-104}],
  [.85,reset],[1,rest]
];

// World Y grows downwards. Mirror the target angle for a left-facing caster,
// never the vertical fall. Keep the leading spark on the lower end of the wave.
export function release({t,face,point,tip,grow,lo,hi}){
  const top=-1+1.06*ease((t-.148)/.267),bottom=.02+.98*ease(t/.129);
  return (radius,l=lo,b=hi)=>{
    const first=top+(lo-l),last=bottom-(b-hi);
    const points=[];
    for(let i=0;i<=48;i++){
      const f=i/48,a=(first+(last-first)*f)*face;
      const p=point((.903+.062*f)*radius,a);
      const trail=1-f;
      points.push([
        p[0]*grow+(1-grow)*(tip[0]-16*face*trail),
        p[1]*grow+(1-grow)*(tip[1]-83*trail)
      ]);
    }
    return points;
  };
}
export function crackReach(t,side){
  // The upper branch opens first and the lower branch follows the falling crest.
  return .25+.75*ease((t-.032*(1+side))/.095);
}
export const profile={version:'V99g',uniformBasic:true,skillTrack,release,crackReach};
