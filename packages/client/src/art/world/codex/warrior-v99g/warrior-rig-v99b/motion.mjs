// คัดจาก previews/warrior-rig-v99b/motion.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import { REST,solve,track,blend } from '../warrior-rig-v99/skeleton.mjs';
import { keys,rise } from '../warrior-rig-v99/rise.mjs';

// Source stride and timing from V99. The runner covers this distance once per cycle.
export const cycle=148*1.23/220*1000;
export const align=.44; // The near foot is tucked behind the body on V8's starting pose.
const travel=148/.228,plant=.19;
// Phase, ankle offset from hip, vertical position, pitch, then three phase derivatives.
// Constant contact velocity. Both endpoints share derivatives for seamless wrap.
const knots=[
  [0,plant*travel/2,-22,0,-travel,0,0],
  [plant,-plant*travel/2,-22,0,-travel,0,0],
  [.245,-91,-50,29,-372,-440,415],
  [.33,-105,-88,60,0,-203,170],
  [.412,-94,-96,67,253,0,0],
  [.532,-44,-82,52,562,129,-262],
  [.68,40,-64,9,510,127,-224],
  [.79,83,-54,-12,223,105,-120],
  [.858,91,-47,-17,0,105,0],
  [.93,85,-36,-13,-248,236,171],
  [1,plant*travel/2,-22,0,-travel,0,0]
];
export function footPhase(p,side){
  let i=0;
  while(i<knots.length-2&&p>knots[i+1][0])i++;
  const a=knots[i],b=knots[i+1],h=b[0]-a[0],u=(p-a[0])/h;
  const [dx,y,angle]=[1,2,3].map(k=>a[k]+(b[k]-a[k])*u*u*(3-2*u)+
    h*u*(1-u)*((1-u)*a[k+3]-u*b[k+3]));
  return [dx+(side===1?30:-29),y-(side===1?2:0),angle];
}
function stridePose(ms){
  const p=(ms/cycle+align)%1;
  return {y:-135,near:footPhase(p,-1),far:footPhase((p+.5)%1,1)};
}
// Preserve the approved still upper body while the hips support a full stride.
function liftTorso(r,dy){
  for(const joint of [r.neck,r.head,r.chest,...Object.values(r.left),...Object.values(r.right)])joint.y+=dy;
  return r;
}
// A short symmetric time filter rounds joint acceleration. It acts on motion
// channels only. No blending between sprite images or contacts with past draws.
const arcKeys=keys.map(([ms,p])=>[ms,{...p}]);
const tune=(ms,changes)=>Object.assign(arcKeys.find(([t])=>t===ms)[1],changes);
tune(440,{arm:[140,-22,30]});
tune(645,{arm:[151,-20,23],off:[57,-58,-3]});
tune(760,{arm:[124,-29,30]});
tune(845,{arm:[78,-31,20],lean:13});
tune(935,{arm:[30,-22,-16],lean:7});
tune(980,{arm:[23,-19,-24],lean:4,nod:-6,off:[99,-36,-12]});
tune(1120,{arm:[13,-13,-45],lean:-8});
tune(1260,{arm:[16,-13,-42],lean:-7});
tune(1500,{arm:[52,-27,-13],lean:1});
tune(1790,{arm:[100,-18,25],lean:4});
const weights=[1,4,10,16,19,16,10,4,1];
function smoothed(ms){
  const t=Math.min(ms,rise.duration-ms,80)/4;
  let total=0,r;
  for(let i=0;i<weights.length;i++){
    const v=track(arcKeys,ms+(i-4)*t),w=weights[i];total+=w;
    r=i?blend(r,v,w/total):v;
  }
  return r;
}
const sweepTable=Array.from({length:561},(_,i)=>smoothed(i*4));
function swingPose(ms){
  const t=Math.max(0,Math.min(rise.duration,ms))/4,k=Math.min(559,Math.floor(t));
  return blend(sweepTable[k],sweepTable[k+1],t-k);
}
export const motion={
  idle:{label:'ยืน',duration:3700,pose:()=>({...REST})},
  walk:{label:'เดิน',duration:cycle*4,pose:stridePose},
  rise:{...rise,pose:swingPose}
};
export function evaluate(action,ms){
  const r=solve(motion[action].pose(ms));
  if(action==='idle')liftTorso(r,-1.35*(1-Math.cos(ms*Math.PI*2/3700)));
  if(action==='walk')liftTorso(r,-12);
  return r;
}
