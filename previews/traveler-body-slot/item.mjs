import {RAD} from '../warrior-rig-v99/skeleton.mjs'

// Coordinates in the transparent texture. The small overlaps are hidden by
// sleeve seams. Cuff openings stop at the front hem so the arm is visible.
const pieces=[
 {bone:'left',bind:60,clip:'M956 110 Q1114 347 1050 557 L1100 578 Q1190 502 1300 492 L1395 25 L980 22Z'},
 {bone:'chest',bind:0,clip:'M425 100 Q562 369 411 549 L424 595 L387 781 L319 1040 H1170 L1078 541 Q1126 328 978 110 L962 32 H438Z'},
 {bone:'right',bind:112,clip:'M75 539 Q225 480 393 612 Q588 374 474 125 L440 64 H50Z'}
]
const scale=.151
const anchors={chest:[0,0],right:[-49,-85],left:[49,-82]}
export function transforms(r){
 return pieces.map(({bone,bind,clip})=>{
   const b=bone==='chest'?r.chest:r[bone].shoulder
   const [x,y]=anchors[bone]
   return {bone,clip,x:b.x,y:b.y,angle:(b.a-bind)*RAD,px:752+x/scale,py:900+y/scale}
 })
}
export function traveler(image){
 const paths=new Map(pieces.map(({bone,clip})=>[bone,new Path2D(clip)]))
 return {
   slot:'body',catalogKey:'top.traveler-outfit',
   draw(c,r){
     this.lining(c,r)
     for(const t of transforms(r))this.part(c,t)
   },
   lining(c,r){
     // Interior seam allowance under the two rotating caps. Never draw
     // this outside the garment or onto the character's bare arm.
     c.save()
     c.translate(r.chest.x,r.chest.y)
     c.rotate(r.chest.a*RAD)
     for(const sign of [-1,1]){
       c.save()
       c.scale(sign,1)
       const shadow=c.createLinearGradient(42,-100,48,-59)
       shadow.addColorStop(0,'#f7d8b5')
       shadow.addColorStop(.6,'#c99471')
       shadow.addColorStop(1,'#84452d')
       c.fillStyle=shadow
       c.fill(new Path2D('M24 -96 Q39 -101 51 -96 Q60 -86 57 -62 L49 -54 L32 -64Z'))
       c.restore()
     }
     c.restore()
   },
   part(c,t){
       c.save()
       c.translate(t.x,t.y)
       c.rotate(t.angle)
       c.scale(scale,scale)
       c.translate(-t.px,-t.py)
       c.clip(paths.get(t.bone))
       c.drawImage(image,0,0)
       c.restore()
   }
 }
}
