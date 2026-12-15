// คัดจาก previews/warrior-play-v103/moves.mjs @ b077d28 (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ
import {REST,solve,track,blend} from '../warrior-rig-v99/skeleton.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {ease,clamp,TAU} from '../warrior-play-v99f/ink.mjs';
import {socket} from '../warrior-play-v99f/poses.mjs';
import {WARRIOR_SKILL1,WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
const reach=WARRIOR_SKILL1.beats[0].reach,melee=WARRIOR_BASIC_COMBO[0].beats[0].reach;
// All times in seconds. The skill book's proposed level 1 values are preview-only.
export const moves={
  guard:{key:'B',times:[0,.105,.232,.398],range:0,shake:0,tail:.83},
  rally:{key:'Y',times:[0,.237,.373,.922],range:reach+melee,shake:3.4,tail:1.54},
  storm:{key:'Z',times:[0,.16,.293,1.343],range:melee,beats:[.293,.62,.947],shake:2.6,tail:1.46},
  quake:{key:'X',times:[0,.302,.472,.977],range:reach,shake:5.9,tail:1.85},
  valor:{key:'C',times:[0,.261,.435,1.021],range:reach+melee,shake:1.3,tail:1.62}
};
export const activeKeys={sweep:'Q',thrust:'R',bash:'T',cleave:'G',guard:'B',rally:'Y',storm:'Z',quake:'X',valor:'C'};
const near=[-75,-22,0],far=[85,-23,0];
const brace={x:-7,y:-118,lean:10,nod:-7,arm:[134,-43,133],off:[28,-52,-11],near,far};
const recoil={...brace,x:-21,y:-107,lean:4,off:[56,-92,-18],arm:[131,-33,150]};
const gather={x:-18,y:-122,lean:1,nod:-7,arm:[70,-96,-49],off:[68,-107,-10],near,far:[71,-36,-12]};
const strike={x:7,y:-114,lean:12,nod:-10,arm:[24,-19,-72],off:[89,-122,-9],near,far};
const roar={x:3,y:-149,lean:-12,nod:-1,arm:[176,-12,-143],off:[-19,-17,-15],near:[-79,-32,6],far:[85,-30,-7]};
const high={x:-14,y:-148,lean:-11,nod:-3,arm:[115,-32,149],off:[-69,-25,-11],near,far:[77,-53,-16]};
const drive={x:27,y:-88,lean:32,nod:-16,arm:[124,-23,138],off:[15,-23,-28],near:[-84,-30,15],far:[106,-23,0]};
const banner={x:2,y:-154,lean:-5,nod:-4,arm:[-87,-7,-85],off:[32,-23,-9],near:[-64,-28,9],far:[75,-27,-3]};
const ready={x:-8,y:-129,lean:9,nod:-8,arm:[96,-53,-25],off:[76,-96,-10],near,far};
const torn={x:-20,y:-112,lean:12,nod:-7,arm:[167,-22,166],off:[83,-121,-4],near,far};
const keys={
  guard:[[0,REST],[.105,recoil],[.232,{...brace,x:6,off:[23,-24,-11]}],[.398,brace]],
  rally:[[0,REST],[.132,ready],[.237,gather],[.373,strike],[.418,strike],[.54,roar],[.702,{...roar,y:-145}],[.922,REST]],
  quake:[[0,REST],[.126,brace],[.256,high],[.302,{...high,off:[-88,-16,-4]}],
    [.396,{...high,x:5,y:-127,lean:8,off:[-27,-16,-19],far:[103,-26,0]}],
    [.472,drive],[.554,drive],[.631,{...drive,y:-84}],[.799,brace],[.977,REST]],
  valor:[[0,REST],[.154,gather],[.261,{...ready,arm:[24,-108,-51]}],[.435,banner],
    [.501,{...banner,y:-151}],[.714,banner],[.882,ready],[1.021,REST]]
};
export function spinTurn(t){return 3*clamp((t-.15)/.981)}
function spinPose(t){
  if(t<.15)return solve(track([[0,REST],[.15,torn]],t));
  const k=spinTurn(t),a=k*TAU,weight=ease((t-.15)/.078)*(1-ease((t-1.102)/.241));
  const s=Math.sin(a),f=Math.cos(a);
  const sweep=Math.atan2(.44*s,Math.abs(f)+.07)*180/Math.PI;
  const p=blend(t<.45?torn:REST,{
    x:s*15,y:-117+12*s,lean:8+12*s,nod:-7-5*s,
    arm:[-8+.53*sweep,-18,-8+sweep],off:[85,-111,-22],
    near:[-61+38*s,-23-39*Math.max(0,-s),13*Math.max(0,-s)],
    far:[65-38*s,-23-39*Math.max(0,s),-12*Math.max(0,s)]
  },weight);
  const r=solve(p);
  // Rotate the shoulder line in depth, trading the leading foot each half-turn.
  for(const key of ['shoulder','elbow','hand']){
    r.right[key].x+=(36+31*s)*weight;
    r.left[key].x-=(29+18*s)*weight;
  }
  r.mirror=t<1.13&&f<0?-1:1;
  return r;
}
export function pose(id,t){
  if(id==='storm')return spinPose(t);
  const r=solve(track(keys[id],t));
  if(id==='rally'){
    const k=ease((t-.208)/.159)*(1-ease((t-.417)/.126));
    for(const key of ['shoulder','elbow','hand']){
      r.right[key].x+=24*k;r.left[key].x-=34*k;
    }
  }
  return r;
}
export function guarding(base,strength,kick,moving){
  const p=blend(brace,recoil,kick);
  // Preserve the gait's planted ankles and solve both knees from the lowered hip.
  if(moving)for(const side of ['near','far']){
    const {x,y,a}=base[side].ankle;
    p[side]=[x,y,a];
  }
  const r=solve(p);
  function mix(a,b){
    const result={};
    for(const key of Object.keys(a)){
      if(typeof a[key]==='number'&&typeof b[key]==='number')result[key]=a[key]+(b[key]-a[key])*strength;
      else result[key]=a[key];
    }
    return result;
  }
  const out={...base};
  for(const k of ['head','neck','chest','root'])out[k]=mix(base[k],r[k]);
  for(const side of ['left','right']){
    out[side]={};
    for(const key of ['shoulder','elbow','hand'])out[side][key]=mix(base[side][key],r[side][key]);
  }
  for(const side of ['near','far']){
    out[side]={};
    for(const k of ['hip','knee','ankle'])out[side][k]=mix(base[side][k],r[side][k]);
  }
  return out;
}
export function origin(id,cast,bits,scale){
  const r=pose(id,moves[id].times[2]),s=shieldSocket(r,bits);
  const p=id==='valor'?socket(r,bits).tip:id==='rally'?[r.right.hand.x,r.right.hand.y]:
    id==='quake'?[s.center.x,0]:id==='storm'?[0,-174]:[s.rim.x,s.rim.y];
  return {x:cast.x+p[0]*cast.face*scale,y:cast.y+p[1]*scale};
}
export function inside(id,c,m){
  const r=moves[id].range;
  return r>0&&m.hp>0&&m.mode!=='dead'&&Math.hypot(m.x-c.x,(m.y-c.y)/.68)<=r+.00001;
}
