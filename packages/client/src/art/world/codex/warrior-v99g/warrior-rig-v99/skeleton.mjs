// คัดจาก previews/warrior-rig-v99/skeleton.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
// Shared 2D rest dimensions in art pixels. Positive y points down, angles clockwise.
export const RAD=Math.PI/180;
export const REST={x:0,y:-151,lean:0,nod:0,near:[-57,-22,0],far:[51,-24,0],
  arm:[113,-9,34],off:[86,-42,-5]};
export const sizes={upper:50,fore:47,thigh:70,shin:64};
export function at(o,x,y,a=0){
  const t=o.a*RAD,s=Math.sin(t),c=Math.cos(t);
  return {x:o.x+x*c-y*s,y:o.y+x*s+y*c,a:o.a+a};
}
function bearing(a,b){return Math.atan2(b.y-a.y,b.x-a.x)/RAD}
// Solve an articulated leg to a planted ankle without stretching its segments.
function leg(hip,[x,y,angle]){
  const dx=x-hip.x,dy=y-hip.y;
  const a=sizes.thigh,b=sizes.shin,d=Math.min(a+b,Math.max(Math.abs(a-b)+.001,Math.hypot(dx,dy)));
  const bend=Math.acos(Math.min(1,Math.max(-1,(d*d+a*a-b*b)/(2*d*a))))/RAD;
  const thigh={...hip,a:bearing(hip,{x,y})-bend};
  const knee=at(thigh,a,0);
  knee.a=bearing(knee,{x,y});
  const ankle={...at(knee,b,0),a:angle};
  return {hip:thigh,knee,ankle};
}
function arm(torso,x,y,[angle,bend,wrist]){
  const shoulder=at(torso,x,y,angle),elbow=at(shoulder,sizes.upper,0,bend);
  const hand=at(elbow,sizes.fore,0,wrist-angle-bend);
  return {shoulder,elbow,hand};
}
export function solve(pose={}){
  const p={...REST,...pose},root={x:p.x,y:p.y,a:0},chest={...root,a:p.lean};
  const neck=at(chest,0,-119,p.nod),head=at(neck,0,-87);
  const right=arm(chest,-49,-85,p.arm),left=arm(chest,49,-82,p.off);
  return {root,chest,neck,head,right,left,near:leg(at(root,-29,0),p.near),far:leg(at(root,30,-1),p.far)};
}
export function blend(a,b,t){
  const r={};
  for(const k in REST){
    const v=a[k]??REST[k],w=b[k]??REST[k];
    r[k]=Array.isArray(v)?v.map((n,i)=>n+(w[i]-n)*t):v+(w-v)*t;
  }
  return r;
}
// Monotone Hermite interpolation keeps articulated movement inside the keyed range.
export function track(keys,ms){
  let k=0;
  while(k<keys.length-2&&ms>keys[k+1][0])k++;
  const [t0,p]=keys[k],[t1,q]=keys[k+1];
  const t=Math.max(0,Math.min(1,(ms-t0)/(t1-t0)));
  function value(i,name,j){
    const v=keys[i][1][name]??REST[name];return j==null?v:v[j];
  }
  function slope(i,name,j){
    if(i===0||i===keys.length-1)return 0;
    const s=(value(i,name,j)-value(i-1,name,j))/(keys[i][0]-keys[i-1][0]);
    const h=(value(i+1,name,j)-value(i,name,j))/(keys[i+1][0]-keys[i][0]);
    return s*h<=0?0:2*s*h/(s+h);
  }
  const pose=blend(p,q,t*t*(3-2*t));
  for(const key of Object.keys(pose)){
    const d=j=>t*(1-t)*(t1-t0)*((1-t)*slope(k,key,j)-t*slope(k+1,key,j));
    if(Array.isArray(pose[key]))pose[key]=pose[key].map((v,j)=>v+d(j));
    else pose[key]+=d(null);
  }
  return pose;
}
