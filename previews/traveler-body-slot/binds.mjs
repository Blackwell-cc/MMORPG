import {locomotion,profiles,scale} from '../warrior-gait-v99c/gait.mjs'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
import {traveler,transforms} from './item.mjs'

// Sample the live rig inputs without starting playback or altering game state.
window.checkBinds=texture=>{
 const canvas=document.createElement('canvas')
 canvas.width=300;canvas.height=280
 const c=canvas.getContext('2d',{willReadFrequently:true})
 const item=traveler(texture)
 let frames=0,failed=0
 for(const mode of ['idle','walk','jog'])for(let i=0;i<48;i++){
   const r=mode==='idle'?evaluate('idle',i*3700/48):locomotion(mode,profiles[mode].stride*scale*i/48)
   for(const dir of [1,-1]){
     c.setTransform(dir,0,0,1,150,335)
     c.clearRect(-150,-335,300,280)
     item.draw(c,r)
     const a=c.getImageData(0,0,300,280).data
     const alpha=(x,y)=>a[4*(Math.floor(x*dir+150)+300*Math.floor(335+y))+3]
     for(const t of transforms(r)){
       if(!Number.isFinite(t.angle)||alpha(t.x,t.y)<245)throw Error('Detached '+mode+' '+t.bone)
     }
     // There must be continuous cloth along the top, middle and bottom
     // of the path from the upper chest into both shoulder pivots.
     let gap=false
     for(const arm of [r.left,r.right]){
       for(const dy of [-6,0,8])for(let n=0;n<=32;n++){
         const t=n/32
         const x=(r.chest.x+Math.sin(r.chest.a*Math.PI/180)*78)*(1-t)+arm.shoulder.x*t
         const y=(r.chest.y-78)*(1-t)+arm.shoulder.y*t+dy
         if(alpha(x,y)<220)gap=true
       }
     }
     if(gap)failed++
     frames++
   }
 }
 return {frames,failed}
}

import {head} from '../warrior-rig-v99b/wardrobe.mjs'
window.checkPortrait=(face,r,before,after)=>{
 const v=document.createElement('canvas')
 v.width=640;v.height=840
 const c=v.getContext('2d')
 c.scale(1.6,1.6)
 c.translate(200+r.neck.x,488+r.neck.y)
 c.imageSmoothingQuality='high'
 head(c,{face})
 const mask=c.getImageData(0,0,640,840).data
 let opaque=0
 for(let k=0;k<mask.length;k+=4){
   if(mask[k+3]<245)continue
   opaque++
   for(let i=0;i<4;i++)if(before[k+i]!==after[k+i])throw Error('Portrait changed at '+[k/4%640,Math.floor(k/2560)])
 }
 if(opaque<60000)throw Error('Portrait missing '+opaque)
 return opaque
}
