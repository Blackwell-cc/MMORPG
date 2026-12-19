// คัดจาก previews/warrior-play-v99f/poses.mjs @ 40ec711 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {REST,solve,track,at} from '../warrior-rig-v99/skeleton.mjs';
export {rollPose} from '../warrior-play-v99e/poses.mjs';

// Project the shoulder turn as a slide across the rib cage. Translate the
// whole arm chain, never scale a bone. Each ending pose starts the next cut.
const key=(x,y,lean,nod,arm,off,near,far,yaw)=>({
  x,y,lean,nod,arm,off,near,far,yaw
});
const n=[-57,-22,0],f=[51,-24,0],drive=[-76,-25,9],plant=[85,-24,0];
const ready=key(-15,-148,-6,6,[179,-11,160],[59,-63,-8],[-68,-22,0],[62,-40,-16],-8);
const hit=key(27,-137,13,-11,[6,-23,-17],[145,-11,-5],drive,plant,55);
const follow=key(28,-123,18,-9,[31,-12,16],[146,-16,-7],drive,plant,54);
const crouch=key(5,-115,13,-6,[50,-14,20],[107,-37,1],[-68,-22,0],plant,20);
const rise=key(21,-142,8,-8,[-18,-14,-41],[154,-16,-7],drive,plant,50);
const crown=key(0,-155,-7,3,[-47,-25,-43],[111,-37,6],[-64,-22,0],[68,-26,-3],23);
const lift=key(-10,-154,-9,5,[-86,-25,-28],[89,-51,-6],[-66,-22,0],[60,-27,-4],3);
const overhead=key(-18,-154,-14,9,[-72,-33,-195],[79,-47,0],[-65,-22,1],[66,-41,-18],-12);
const finish=key(37,-124,24,-12,[1,-21,-13],[148,-11,-7],[-81,-32,17],[97,-24,0],55);
const land=key(36,-105,29,-16,[7,-8,11],[143,-24,-10],[-81,-32,17],[97,-24,0],56);
const coil=key(-14,-142,4,-2,[150,-20,149],[61,-59,-12],[-79,-23,0],[62,-51,-19],-12);
const sweep=key(31,-133,13,-10,[-8,-16,-31],[156,-13,-6],drive,[96,-24,0],56);
const recoil=key(29,-143,8,-12,[-27,-21,-62],[159,-15,-7],drive,[96,-24,0],58);
const rest={...REST,yaw:0};
// Keys .4 and .6 always align to the swing and contact events, respectively.
const tracks=[
  [[0,rest],[.28,ready],[.4,{...ready,arm:[177,-17,164]}],
   [.5,key(4,-144,3,-4,[87,-131,72],[97,-23,-7],drive,plant,24)],
   [.6,hit],[.73,follow],[1,crouch]],
  [[0,crouch],[.36,{...crouch,x:-1,arm:[65,-17,26],yaw:3}],
   [.4,{...crouch,arm:[51,-12,23],yaw:12}],[.6,rise],[.73,crown],[1,lift]],
  [[0,lift],[.26,{...overhead,arm:[-74,-34,-132]}],[.4,overhead],
   [.5,key(6,-146,2,0,[-26,-21,-112],[127,-32,0],drive,plant,32)],
   [.6,finish],[.67,land],[.76,{...land,y:-112,lean:24,arm:[19,-13,16]}],[1,rest]],
  [[0,rest],[.22,{...coil,x:-9,y:-148,arm:[147,-30,101]}],[.4,coil],
   [.495,key(3,-141,7,-5,[85,-84,54],[109,-25,0],drive,plant,20)],
   [.6,sweep],[.71,recoil],[.79,{...recoil,arm:[-6,-25,-37]}],[1,rest]]
];
export const cutIndex=a=>a.kind==='skill'?3:a.combo;
export const timing=a=>{
  const {swingAtMs:s,atMs:h}=a.move.beats[0];
  return [s,h,a.move.durationMs];
};
export function motionMs(a,now){
  const raw=(now-a.startAt)*1000;
  if(!a.hitStopped)return raw;
  // Hold the actual contact key on a confirmed hit, then ease back into
  // the scheduled recovery. Never add time to the next combo stage.
  const [,hit,end]=timing(a);
  const resume=Math.min(end-1,(a.holdUntil-a.startAt)*1000);
  if(raw<hit||resume<=hit)return raw;
  if(raw<=resume)return hit;
  return hit+(end-hit)*(raw-resume)/(end-resume);
}
function turn(keys,u){
  let i=1;
  while(i<keys.length-1&&u>keys[i][0])i++;
  const [start,p]=keys[i-1],[end,q]=keys[i],k=(u-start)/(end-start);
  return p.yaw+(q.yaw-p.yaw)*k*k*(3-2*k);
}
export function poseAt(a,ms){
  const [s,h,end]=timing(a);
  const t=Math.max(0,Math.min(ms,end));
  const u=t<s ? .4*t/s : t<h ? .4+.2*(t-s)/(h-s):.6+.4*(t-h)/(end-h);
  const keys=a.kind==='skill'&&a.visual?.skillTrack||tracks[cutIndex(a)];
  const rig=solve(track(keys,u)),yaw=turn(keys,u);
  for(const joint of ['shoulder','elbow','hand']){
    rig.right[joint].x+=yaw;
    rig.left[joint].x-=yaw*1.43;
  }
  return rig;
}
export const strike=(a,now)=>poseAt(a,motionMs(a,now));
export function socket(rig,bits){
  const hand=rig.right.hand;
  // G7.72 tracker: visual attachment only. Match the grip and the tip in tracker-fitting.
  if(bits&256){
    const grip={...hand,a:hand.a-7};
    const point=n=>{const p=at(grip,n,0);return [p.x,p.y]};
    return {root:point(45),tip:point(195)};
  }
  const point=n=>{const p=at(hand,n,0);return [p.x,p.y]};
  return {root:point(28),tip:point(bits&4?150.76:132)};
}
export function bladeSample(w,now,scale,bits){
  const {root,tip}=socket(strike(w.action,now),bits);
  const toWorld=([x,y])=>[w.x+x*scale*w.facing,w.y+y*scale];
  return {root:toWorld(root),tip:toWorld(tip)};
}
