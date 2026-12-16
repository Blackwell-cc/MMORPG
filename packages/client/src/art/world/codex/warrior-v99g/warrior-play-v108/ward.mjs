// คัดจาก previews/warrior-play-v108/ward.mjs @ 757c1a6 (Codex V108 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v108.mjs · ห้ามแก้มือ
import {REST,solve,track} from '../warrior-rig-v99/skeleton.mjs';

// Offline comparison index only. At DEF 100, use the existing room's incoming
// values unchanged. A percentage of DEF is not a flat damage-reduction percentage.
export const makeWard=(now,start,rank,bonus,duration)=>({
  rank,start,bonus,duration,until:now+duration,def:100+bonus
});
export const mitigate=(raw,ward)=>Math.max(1,Math.round(raw*100/ward.def));

export const times=[0,.238,.432,.914];
export const recovery=.236;
export const duration=pace=>times[3]-recovery*pace/100;
const near=[-61,-22,0],far=[59,-24,0];
// Gather, brace low, open the chest, lift the crest, relax both elbows.
// The feet stay on their planted points through the main cast.
const gather={x:-6,y:-135,lean:6,nod:1,arm:[104,-48,56],off:[80,-90,-13],near,far};
const kneel={x:-9,y:-115,lean:12,nod:3,arm:[79,-76,68],off:[98,-124,-15],near,far};
const rise={x:2,y:-147,lean:-5,nod:-6,arm:[130,-37,91],off:[12,-54,-13],near,far};
const crest={x:2,y:-152,lean:-9,nod:-4,arm:[151,-18,101],off:[-18,-41,-14],near,far};
const settle={x:1,y:-145,lean:-4,nod:0,arm:[140,-18,80],off:[19,-49,-8],near,far};
const keys=[[0,REST],[.132,gather],[times[1],kneel],[.351,rise],[times[2],crest],
  [.515,{...crest,y:-148,off:[-13,-40,-13]}],[.678,settle],[times[3],REST]];
export function wardPose(t,pace=0){
  const age=t<.678?t:.678+(t-.678)/(1-pace/100);
  return solve(track(keys,age));
}
