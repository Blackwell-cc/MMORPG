// คัดจาก previews/warrior-play-v101/motion.mjs @ 40ec711 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {REST,at,solve,track} from '../warrior-rig-v99/skeleton.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';

// Preview-only keys in seconds. The pause is local to this pose, never the scene clock.
export const wind=.206,impact=.302,hold=.059,durationS=.784;
const back=[-68,-23,0],plant=[103,-23,0];
const fold={x:-13,y:-137,lean:2,nod:1,arm:[137,-17,115],off:[78,-94,-13],
  near:back,far:[55,-27,-5]};
const brace={x:-28,y:-112,lean:9,nod:-5,arm:[145,-35,141],off:[93,-144,-18],
  near:back,far:[70,-48,-13]};
const gather={...brace,x:-26,y:-108,lean:12,arm:[144,-34,152],off:[95,-151,-19],far:[79,-51,-15]};
const step={x:4,y:-116,lean:16,nod:-8,arm:[138,-27,155],off:[42,-85,-12],
  near:[-70,-27,7],far:plant};
const drive={x:48,y:-111,lean:28,nod:-14,arm:[133,-36,151],off:[-18,-13,-5],
  near:[-73,-36,16],far:plant};
const recoil={...drive,x:34,y:-96,lean:22,nod:-9,arm:[143,-55,138],off:[9,-57,5],near:[-72,-24,4]};
const guard={x:19,y:-119,lean:11,nod:-4,arm:[128,-19,116],off:[55,-66,-6],
  near:back,far:plant};
const release={x:4,y:-146,lean:1,nod:2,arm:[110,-12,41],off:[74,-41,-9],
  near:[-59,-22,0],far:[73,-38,-8]};
const keys=[[0,REST],[.082,fold],[.168,brace],[wind,gather],[.251,step],
  [impact,drive],[.387,recoil],[.466,{...recoil,x:37,y:-104,off:[8,-46,1]}],
  [.55,guard],[.682,release],[durationS,REST]];
export function poseTime(t,hit){
  if(!hit||t<impact)return t;
  if(t<=impact+hold)return impact;
  return t-hold*(1-ease((t-impact-hold)/(.61-impact-hold)));
}
export function bashPose(time,dy=0,hit=false){
  const t=poseTime(time,hit),p=track(keys,t);
  const extend=ease((t-wind)/(impact-wind))*(1-ease((t-.327)/.219));
  // A near-vertical aim foreshortens the screen projection, never the bones.
  p.off[0]+=dy*extend*46;
  p.off[2]+=dy*extend*36;
  const rig=solve(p);
  const shift=extend*26-11*ease(t/.147)*(1-ease((t-wind)/.07));
  for(const k of ['shoulder','elbow','hand']){
    rig.left[k].x+=shift;rig.right[k].x-=shift*.78;
  }
  return rig;
}
// The round shield and the wolf shield have different faces in wardrobe.mjs.
// Keep their anchors in local art space. Mirroring and world scale happen once.
export function shieldSocket(rig,bits){
  const hand=rig.left.hand,wolf=!!(bits&8);
  // G7.72 tracker shield, in hand space after foreshortening.
  if(bits&512)return {center:at(hand,30,0),rim:at(hand,82,0),angle:hand.a*Math.PI/180,rx:52,ry:80};
  const center=at(hand,wolf?36:22,0),rim=at(hand,wolf?86:65,0);
  return {center,rim,angle:hand.a*Math.PI/180,rx:wolf?59:44,ry:wolf?83:69};
}
export function contactPoint(cast,bits,scale){
  const {rim}=shieldSocket(bashPose(impact,cast.dy,true),bits);
  return {x:cast.x+cast.face*scale*rim.x,y:cast.y+scale*rim.y};
}

// A temporary front disk using the training room's existing melee reach.
// Select facing on input. Re-evaluate live targets at contact, never from visual pixels.
export function facing(me,dir,fallback,mobs,reach){
  if(dir.x||dir.y)return Math.atan2(dir.y,dir.x);
  let distance=reach,angle=fallback;
  for(const m of mobs){
    if(m.hp<=0||m.mode==='dead')continue;
    const dx=m.x-me.x,dy=m.y-me.y,d=Math.hypot(dx,dy);
    if(d>0&&d<=distance){angle=Math.atan2(dy,dx);distance=d}
  }
  return angle;
}
export function targetsAt(cast,mobs,reach){
  const r=reach/2,x=cast.x+cast.dx*r,y=cast.y+cast.dy*r;
  return [...mobs].filter(m=>m.hp>0&&m.mode!=='dead'&&Math.hypot(m.x-x,m.y-y)<=r+1e-6);
}
