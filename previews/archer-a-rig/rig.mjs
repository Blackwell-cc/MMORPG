import {rig,guide} from './stride.mjs'
import * as fit from './fitting.mjs'
import * as t from './tailor.mjs'
export {prepare} from './fitting.mjs'
import {brush,joint,ink} from '../mage-folio/brush.mjs'
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import * as a from './kit.mjs'
export {rig,screen} from './stride.mjs'
export {ids,names,defaults,slots,sets,swap} from './slots.mjs'
function portrait(c,img,id,k,r){
 const draw=()=>img.customHead?img.customHead.front(c):id==='mage'?fit.scholar(c,img):id==='archer'?a.hunter(c,img,r):w.head(c,img)
 const capped=k.head==='atlas'&&!img.outfit03?.head
 const face=!img.customHead&&id==='mage'&&img.tailor[capped?'capped':'bare']
 if(face)c.drawImage(face,-160,-256)
 else if(capped)fit.cap(c,img,draw)
 else draw()
 if(k.fashion==='glass'){
  const {p,e}=brush(c)
  p('M-36 -39 L-4 -32 M30 -33 Q40 -38 49 -32',null,ink,2.5)
  for(const [x,v] of [[12,18],[61,12]]){e(x,-29,v,16,'#7ce5ff30',ink,3.8);e(x,-29,v,16,null,'#deb169',1.8)}
 }
}
export function actor(c,img,id,k,x,y,size,side=1,shadow=true,motion){
 const r=motion?.pose??rig(k,motion),top=img.tailor[k.body]
 function projected(p,q,len,draw){
  const t=p.a*RAD
  c.save();c.translate(p.x,p.y);c.rotate(t)
  c.scale(Math.min(1,Math.max(.24,Math.hypot(q.x-p.x,q.y-p.y)/len)),1)
  c.rotate(-t);c.translate(-p.x,-p.y);draw();c.restore()
 }
 const layers=img.outfit03
 const drawing=!layers?.arm&&r.shot>0&&r.shot<800&&k.body==='forest'
 function arm(j){
  if(layers?.arm)return layers.arm(c,r,j)
  const b=r[j]
  if(j==='right'&&drawing){
   projected(b.shoulder,b.elbow,50,()=>{
    fit.under(c,b,'upper');top.right(c,r,true);top.right(c,r)
   })
   return
  }
  if(k.body==='armor'||k.body==='wolf')w.upperArm(c,b,k.body==='wolf')
  else{
   fit.under(c,b)
   if(top&&j==='left')fit.farSleeve(c,b,k.body==='forest')
   else if(top){top[j](c,r,true);top[j](c,r)}
  }
  if(k.wrists==='steel')w.lowerArm(c,b,k.body==='wolf')
  else t.sleeve(c,b,k.wrists)
 }
 function leg(b,near){
  if(k.legs==='linen'||k.legs==='wolf')w.thigh(c,b,k.legs==='wolf',near)
  else t.trouser(c,b,k.legs)
  if(k.feet==='leather'||k.feet==='wolf')w.boot(c,b,k.feet==='wolf',near)
  else t.boot(c,b,k.feet,near)
 }
 function glove(b,grip=false,mirror=false){
  if(!grip&&layers?.hand&&!motion?.drawHand)return joint(c,b.hand,()=>layers.hand(c,mirror?'left':'right',false))
  if(k.wrists==='steel'&&!grip)joint(c,b.hand,()=>w.glove(c))
  else t.fist(c,b,k.wrists,grip,mirror)
 }
 c.save();c.translate(x,y);c.scale(size*side,size)
 c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 if(shadow)c.drawImage(img.shadow,-171,-34,355,69)
 if(!layers?.chest&&k.shoulders==='moss')a.cape(c,r)
 if(!layers?.chest&&k.shoulders==='indigo')fit.cloak(c,r)
 if(k.back==='arrows'&&layers?.quiver){
  joint(c,r.chest,()=>{
   c.save()
   if(layers.wardenQuiver)c.translate(-104,-90)
   else c.translate(layers.stairsQuiver?-92:-79,layers.stairsQuiver?-78:-74)
   c.rotate(.08+.12*r.cape*RAD)
   if(!layers.wardenQuiver)c.scale(-1,1)
   if(layers.wardenQuiver)c.drawImage(layers.quiver,-117,-114,230,230)
   else if(layers.stairsQuiver)c.drawImage(layers.quiver,-100,-108,214,214)
   else c.drawImage(layers.quiver,-86,-97,188,188)
   c.restore()
  })
 }
 if(img.customHead)joint(c,r.neck,()=>img.customHead.back(c))
 if(layers?.legs)layers.legs(c,r)
 else{leg(r.far,false);leg(r.near,true)}
 arm('left')
 if(layers?.chest)layers.chest(c,r)
 else if(top){
  top.chest(c,r,true)
  joint(c,r.chest,()=>{
   const {p,g}=brush(c)
   p('M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z',g(1,-120,1,-91,'#a55a45','#e79768','#ffcb9f'))
  })
  top.chest(c,r)
  fit.belt(c,r,k.body==='forest')
 }else if(k.body==='armor'||k.body==='wolf')joint(c,r.chest,()=>w.torso(c,img,k.body==='wolf'))
 else joint(c,r.chest,()=>brush(c).p('M-51 -88 Q-22 -123 42 -99 L58 12 Q12 31 -56 14Z','#e4c3a2'))
 arm('right')
 if(!layers?.chest)fit.mantle(c,img,r,k.shoulders)
 joint(c,r.neck,()=>{portrait(c,img,id,k,r);layers?.head?.(c)})
 if(r.string){
  c.save();c.globalAlpha*=1-.64*Math.min(1,r.string.flex/18)
  if(!layers?.bow)a.bow(c,r,true);c.restore()
 }
 if(drawing)projected(r.right.elbow,r.right.hand,47,()=>{
  fit.under(c,r.right,'lower');t.sleeve(c,r.right,k.wrists)
 })
 if(drawing&&r.shot>280&&r.shot<555){
  joint(c,r.right.elbow,()=>{
   const {p,hide}=brush(c)
   c.globalAlpha*=Math.min(1,(r.shot-280)/36,(555-r.shot)/42)
   p('M-10 -17 C-29 -14 -30 14 -10 17 Q-5 0 -10 -17Z',hide(-18,-14,-12,16),ink,2.8)
  })
 }
 const left=k['left-hand'],right=k['right-hand']
 if(left==='bow'){
   if(layers?.bow)joint(c,r.left.hand,()=>layers.bow(c,r))
   else a.bow(c,r)
   glove(r.left,true,true)
 }
 else if(left==='book'&&layers?.book&&r.left.cover)layers.book(c,r.left)
 else if(left==='book'){fit.book(c,img,r.left);t.cradled(c,r.left,k.wrists)}
 else{
  if(left==='shield'||left==='wolf')joint(c,r.left.hand,()=>w.shield(c,img,left==='wolf'))
  glove(r.left,false,true)
 }
 if(motion?.arrow)motion.arrow(c,r)
 if(motion?.drawHand)motion.drawHand(c,r,k.wrists,glove)
 else if(right==='staff'){
  if(layers?.staff)joint(c,r.right.hand,()=>{
   c.scale(1,r.projection??1)
   layers.staff(c)
  })
  else fit.staff(c,img,r.right,r.projection)
  if(!layers?.paintedGrip)glove(r.right,true)
 }
 else{
  if(right==='blade'||right==='wolf')joint(c,r.right.hand,()=>w.sword(c,right==='wolf'))
  glove(r.right)
 }
 if(motion?.guide)guide(c,r)
 c.restore()
 return r
}
