import {head,sword} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {portrait,staff2} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
import {wrap} from '../trainee-slots/wardrobe.mjs'
import {tank} from '../shared-shirt/actor.mjs'
import {bow,quiver,hunter} from '../archer-a-rig/kit.mjs'
import {arrow,fingers} from '../archer-a-rig/archery.mjs'
import items from '../../art/proposals/trainee-drop-icons/items.json'
export const outfit=Object.fromEntries(items.map(t=>[t.slot,t.itemTypeId]))
import {cutOutfit} from '../../packages/client/src/art/world/outfit03.mjs'
const rad=Math.PI/180,ink='#381e16'
const unit=276/1135
function joint(c,b,fn,angle=0){
 c.save();c.translate(b.x,b.y);c.rotate((b.a-angle)*rad);fn();c.restore()
}
function path(c,d,col,edge=ink,width=3.25){
 const p=new Path2D(d)
 if(col){c.fillStyle=col;c.fill(p)}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
}
function ramp(c,x,y,u,v,...stops){
 const g=c.createLinearGradient(x,y,u,v)
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
 return g
}
export function tailor(img){
 const {arm,lower,pelvis,chest}=cutOutfit(img)
 function fist(c,b){
   joint(c,b.hand,()=>{
     path(c,'M-17 -10 Q-13 -23 3 -21 Q20 -22 20 -5 Q23 10 16 14 Q10 21 4 17 Q-1 21 -6 16 Q-16 18 -18 6Z',ramp(c,-18,0,17,4,'#d57451','#ffc999','#ffdbb1'))
     path(c,'M-7 16 L-10 9 M4 17 L1 10 M14 14 L12 8',null,'#964c36',2.3)
   },b.hand.a-b.elbow.a+90)
 }
 return function actor(c,r,id,k){
   const top=k.body===outfit.body,bottom=k.legs===outfit.legs
   const arch=id===2,mage=id===1
   c.save();c.lineJoin=c.lineCap='round'
   if(arch&&k.weapon)quiver(c,r)
   lower(c,r.far,1,bottom);lower(c,r.near,0,bottom)
   pelvis(c,r,bottom,top)
   arm(c,r.left,1,top)
   if(!arch||!k.weapon)fist(c,r.left)
   if(top)chest(c,r)
   else joint(c,r.chest,()=>{
     path(c,'M-26 -89 L-21 -130 H24 L32 -90 L21 -67 H-23Z','#ed9c73')
     tank(c)
   })
   joint(c,r.neck,()=>{
     if(arch)hunter(c,img,r)
     else if(mage)portrait(c,r.blink,r.focus)
     else head(c,img)
     if(k.band)wrap(c,img.band)
   })
   if(arch&&k.weapon){
     if(r.string)bow(c,r,true)
     bow(c,r);fist(c,r.left)
   }
   arm(c,r.right,0,top)
   if(!k.weapon)fist(c,r.right)
   else if(mage)staff2(c,r.right.hand,r.projection??1)
   else if(arch){
     arrow(c,r,false)
     if(r.shot)fingers(c,r,'bark',b=>fist(c,b))
     else fist(c,r.right)
   }else joint(c,r.right.hand,()=>sword(c,false))
   c.restore()
 }
}
