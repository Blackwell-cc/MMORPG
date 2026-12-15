// คัดจาก previews/warrior-play-v99e/poses.mjs @ 5c24a01 (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ
import {REST,solve,track,at} from '../warrior-rig-v99/skeleton.mjs';

// Time keys relative to each move. Warp the swing and contact to the shared
// timeline, including the slight pause at contact if the game reports a hit.
const pose=(x,y,lean,nod,arm,off,feet={})=>({x,y,lean,nod,arm,off,...feet});
const guard=[82,-44,-6];
const ready=pose(-5,-146,-5,4,[128,-31,23],[68,-45,-5]);
const high=pose(0,-146,-7,5,[95,-83,-134],[103,-37,-17]);
const low=pose(6,-132,14,-9,[67,-14,18],[111,-39,-8]);
const cut=pose(10,-134,11,-7,[4,-10,-15],[109,-26,-10]);
const step={far:[73,-24,0],near:[-64,-26,9]};
const tracks=[
  [[0,REST],[.28,ready],[.4,pose(-3,-141,-6,4,[139,-26,12],guard)],
   [.6,cut],[.75,pose(12,-131,14,-9,[21,-16,3],[116,-32,-10])],[1,low]],
  [[0,low],[.4,pose(-4,-133,7,-5,[124,-14,27],[80,-38,3])],
   [.6,pose(8,-138,7,-9,[5,-20,-22],[112,-34,0])],
   [.76,pose(8,-146,0,-5,[16,-47,-53],[109,-38,-12])],[1,high]],
  [[0,high],[.4,pose(-4,-144,-12,7,[111,-105,-141],[83,-37,-6])],
   [.6,pose(13,-130,15,-9,[12,-21,-5],[116,-33,-9],step)],
   [.72,pose(15,-123,18,-13,[46,-21,16],[118,-36,-4],step)],
   [.83,pose(9,-132,12,-6,[64,-12,15],[98,-38,-6],step)],[1,REST]],
  [[0,REST],[.21,ready],[.4,pose(-10,-137,-13,7,[158,-30,-8],[60,-50,-9])],
   [.51,pose(2,-140,3,-3,[98,-35,4],guard)],
   [.6,pose(13,-133,12,-9,[14,-13,-16],[113,-30,-12],step)],
   [.75,pose(11,-127,18,-12,[41,-21,3],[130,-33,-8],step)],
   [.86,pose(7,-136,10,-6,[71,-19,13],[110,-46,-9])],[1,REST]]
];
export function strike(a,now){
  const elapsed=((now<a.holdUntil?a.freezeTime??now:now)-a.startAt)*1000;
  const beat=a.move.beats[0],swing=beat.swingAtMs,hit=beat.atMs,end=a.move.durationMs;
  const u=elapsed<swing ? .4*elapsed/swing:elapsed<hit ? .4+.2*(elapsed-swing)/(hit-swing):.6+.4*(elapsed-hit)/(end-hit);
  return solve(track(tracks[a.kind==='skill'?3:a.combo],Math.min(1,Math.max(0,u))));
}
export function bladeSample(w,now,scale,bits){
  const hand=strike(w.action,now).right.hand;
  const point=n=>{const p=at(hand,n,0);return [w.x+p.x*scale*w.facing,w.y+p.y*scale]};
  return {root:point(28),tip:point(bits&4?150:132)};
}

// A single somersault. Ground motion and collision still come from the dash.
// Pose compresses into the rotation; origin stays on the separate ground shadow.
const tuck=pose(-2,-115,24,12,[56,-104,-92],[98,-94,-26],{near:[-33,-74,42],far:[12,-68,38]});
const rollKeys=[
  [0,REST],[.12,pose(4,-126,20,-2,[137,-28,14],[76,-72,-18])],
  [.37,tuck],[.63,tuck],[.88,pose(9,-119,22,-9,[108,-34,4],[70,-42,-18])],[1,REST]
];
export function rollPose(u){
  const t=Math.min(1,Math.max(0,u)),p=Math.min(1,Math.max(0,(t-.065)/.87));
  const turn=p-Math.sin(2*Math.PI*p)*.09;
  const center=-208;
  return {pose:solve(track(rollKeys,t)),angle:2*Math.PI*turn,lift:4*t*(1-t)*148,center};
}
