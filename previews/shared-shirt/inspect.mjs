import {end} from './timeline.mjs'
import {at} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs'

export function inspect(actor,samplePose){
 const canvas=document.createElement('canvas')
 canvas.width=320;canvas.height=220
 const c=canvas.getContext('2d',{willReadFrequently:true})
 const gaps=[],seen=new Set()
 let frames=0,maxError=0
 for(const dir of [1,-1])for(let i=0;i<end*60/1000;i++){
   const ms=i*1000/60
   const {r,hit}=samplePose(ms)
   if(hit)seen.add(hit)
   c.setTransform(dir,0,0,1,160,323)
   c.clearRect(-160,-323,320,220)
   actor(c,r,true)
   const data=c.getImageData(0,0,320,220).data
   const covered=(x,y)=>data[4*(Math.floor(x*dir+160)+320*Math.floor(y+323))+3]>215
   const center=at(r.chest,0,-77)
   for(const side of ['right','left']){
     const {shoulder:s,elbow:e,hand:h}=r[side]
     const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
     maxError=Math.max(maxError,Math.abs(distance(s,e)-50),Math.abs(distance(e,h)-47))
     let gap=false
     for(const dy of [-5,0,5])for(let k=0;k<=20;k++){
       const u=k/20
       if(!covered(center.x*(1-u)+s.x*u,center.y*(1-u)+s.y*u+dy))gap=true
     }
     for(const dx of [10,20,30]){
       const target=at(s,dx,0)
       if(!covered(target.x,target.y))gap=true
     }
     if(gap)gaps.push([dir,Math.round(ms),side])
   }
   frames++
 }
 return {frames,combo:[...seen],maxError,totalGaps:gaps.length,first:gaps.slice(0,8)}
}
