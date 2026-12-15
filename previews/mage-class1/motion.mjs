// Visual timing only, seconds. No move ID or combat outcome is inferred here.
import {solve,track,at} from '../warrior-rig-v99/skeleton.mjs'
import {ease} from '../warrior-play-v99f/ink.mjs'

export const times=[0,.40,.56,1.04]
export const durationS=times[3]
const [start,gather,release,end]=times
const neutral={
  A:{x:-4,y:-150,lean:2,nod:-2,near:[-61,-22,0],far:[64,-24,0],arm:[165,-14,-17],off:[59,-81,-9]},
  B:{x:2,y:-152,lean:-2,nod:3,near:[-44,-22,0],far:[52,-24,0],arm:[109,61,-5],off:[19,-84,-33]},
  C:{x:1,y:-150,lean:0,nod:-3,near:[-43,-22,0],far:[61,-24,0],arm:[125,-9,-31],off:[38,-61,-4]}
}
const load={
  A:{x:-21,y:-127,lean:-7,nod:10,near:[-61,-22,0],far:[66,-40,-13],arm:[158,4,-10],off:[77,-117,-18]},
  B:{x:-9,y:-139,lean:0,nod:6,near:[-44,-22,0],far:[52,-24,0],arm:[129,69,5],off:[70,-108,-37]},
  C:{x:-19,y:-130,lean:-7,nod:9,near:[-43,-22,0],far:[80,-39,-12],arm:[149,-71,-32],off:[70,-60,-18]}
}
const send={
  A:{x:31,y:-119,lean:19,nod:-13,near:[-54,-37,19],far:[102,-24,0],arm:[165,2,-57],off:[-14,-8,-86]},
  B:{x:16,y:-137,lean:10,nod:-8,near:[-44,-22,0],far:[52,-24,0],arm:[112,54,-16],off:[-19,-7,-12]},
  C:{x:20,y:-133,lean:9,nod:-14,near:[-36,-36,17],far:[85,-24,0],arm:[140,18,-95],off:[-35,-13,-30]}
}
const arc={A:[40,-76,-39],B:[26,-68,-38],C:[20,-68,-58]}
export const keys=Object.fromEntries(Object.keys(neutral).map(k=>{
  const a=neutral[k],b=load[k],d=send[k]
  return [k,[[start,a],[.22,{...b,x:b.x+6,y:b.y+6,off:[69,-66,8]}],[gather,b],
    [.49,{...d,x:4,lean:4,nod:0,arm:b.arm,off:arc[k],near:b.near}],
    [release,d],[.624,{...d,lean:d.lean+2,nod:d.nod-1,y:d.y+4}],
    [.80,{...a,x:11,y:-137,lean:6,nod:-3,off:[34,-23,-30],far:k==='B'?a.far:[a.far[0]+14,-38,-6]}],[end,a]]]
}))
export function poseAt(k,t){
  const p=track(keys[k],t)
  const rig=solve(p)
  const drive=ease((t-gather)/.16)*(1-ease((t-.64)/.32))
  for(const joint of ['shoulder','elbow','hand']){
    rig.left[joint].x+=drive*18
    rig.right[joint].x-=drive*9
  }
  rig.tail=-17*ease((t-.44)/.23)*(1-ease((t-.67)/.37))+5*ease(t/.4)*(1-ease((t-.4)/.12))
  rig.near.toe=at(rig.near.ankle,53,16)
  rig.far.toe=at(rig.far.ankle,62,16)
  return rig
}
// Held prop is in the right hand. The example casts from the left fingers.
export const tips={A:[0,-260],B:[-19,-64],C:[2,-155]}
export function sockets(rig,key,point=false){
  const right=rig.right.hand,left=rig.left.hand
  return {grip:right,tip:key?at(right,...tips[key]):right,
    light:point?at(left,44,-13):{x:left.x+22+Math.max(0,-left.a)*.23,y:left.y-40+Math.max(0,-left.a)*.51,a:0}}
}
