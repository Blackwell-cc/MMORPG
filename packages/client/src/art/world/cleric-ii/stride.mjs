// V99g neutral stride only. No Class II Warrior runtime or weapon assets.
import {solve} from '../codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'
import {evaluate} from '../codex/warrior-v99g/warrior-rig-v99b/motion.mjs'
import {scale,profiles,locomotion} from '../codex/warrior-v99g/warrior-gait-v99c/gait.mjs'
import {StrideLean,leanStride} from '../stride-lean.ts'
export {scale}
const stride=profiles.jog.stride*scale;
function between(a,b,u){return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,a:a.a+(b.a-a.a)*u}}
function takeoff(a,b,t){
  const u=t*t*(3-2*t),pose={...b};
  for(const k of ["root","chest","neck","head"])pose[k]=between(a[k],b[k],u);
  for(const k of ["near","far"]){
    const h=between(a[k].hip,b[k].hip,u),f=between(a[k].ankle,b[k].ankle,u);
    pose[k]=solve({x:h.x+29,y:h.y,near:[f.x,f.y,f.a]}).near;
  }
  for(const k of ["left","right"]){
    const arm=pose[k]={};
    for(const part of ["shoulder","elbow","hand"])arm[part]=between(a[k][part],b[k][part],u);
  }
  return pose;
}

export function createGait(){
 const lean=new StrideLean()
 let t=0,elapsed=0,phase=.47,moving=false,previous=evaluate('idle',0),start,weight=0
 function advance(dt,direction,distance){
  const run=!!direction
  t+=dt
  if(run!==moving){elapsed=0;start=previous;if(run)phase=.47}
  moving=run
  if(run){
   phase=(phase+distance/stride)%1
   previous=locomotion('jog',phase*stride)
   if(elapsed<.092)previous=takeoff(start,previous,elapsed/.092)
  }else previous=evaluate('idle',elapsed*1000)
  weight=lean.sample(t,moving)
  elapsed+=dt
 }
 return {advance,poseFor:()=>leanStride(previous,'warrior',phase,weight),get moving(){return moving}}
}
