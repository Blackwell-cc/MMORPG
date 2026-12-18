import {rig,guide} from './stride.mjs'
import * as fit from './fitting.mjs'
import * as t from './tailor.mjs'
export {prepare} from './fitting.mjs'
import {brush,joint,ink} from '../mage-folio/brush.mjs'
import {RAD} from '../warrior-rig-v99/skeleton.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import * as a from './kit.mjs'
export {rig,screen} from './stride.mjs'
export const ids=['warrior','archer','mage']
export const names={warrior:'Warrior',archer:'Archer',mage:'Mage'}
export const defaults={
 archer:{head:'none',body:'forest',legs:'grove',feet:'trail',wrists:'bark','right-hand':'none','left-hand':'bow',shoulders:'moss',back:'arrows',fashion:'none'},
 warrior:{head:'none',body:'armor',legs:'linen',feet:'leather',wrists:'steel','right-hand':'blade','left-hand':'shield',shoulders:'none',back:'none',fashion:'none'},
 mage:{head:'atlas',body:'robe',legs:'dusk',feet:'inkboot',wrists:'ink','right-hand':'staff','left-hand':'book',shoulders:'indigo',back:'none',fashion:'none'}
}
export const sets=()=>Object.fromEntries(ids.map(id=>[id,{...defaults[id]}]))
export const slots={
 head:['หมวก',{atlas:'หมวกดาวเหนือ',none:'ถอด'}],
 body:['เสื้อ',{forest:'เสื้อนักล่า',armor:'เกราะนักรบ',robe:'เสื้อนักปราชญ์',none:'เสื้อพื้นฐาน'}],
 shoulders:['ผ้าคลุม',{moss:'เขียวมอส',indigo:'คราม',none:'ถอด'}],
 legs:['กางเกง',{grove:'เขียวมะกอก',linen:'ผ้าลินิน',dusk:'ผ้าสีคราม',none:'พื้นฐาน'}],
 feet:['รองเท้า',{trail:'บูตเดินป่า',leather:'บูตนักรบ',inkboot:'บูตหนังเกาลัด',none:'พื้นฐาน'}],
 wrists:['ถุงมือ',{bark:'หนังน้ำตาล',steel:'เกราะเหล็ก',ink:'ครามขลิบงาช้าง',none:'ถอด'}],
 'right-hand':['มือขวา',{staff:'คทาดาวเหนือ',blade:'ดาบ',none:'มือเปล่า'}],
 'left-hand':['มือซ้าย',{bow:'ธนูไม้ลายใบ',book:'ตำราดวงดาว',shield:'โล่',none:'มือเปล่า'}],
 back:['หลัง',{arrows:'กระบอกลูกธนู',none:'ถอด'}],
 fashion:['แฟชั่น',{glass:'แว่นกลม',none:'ถอด'}]
}
export const swap=(kits,x,y,key='all')=>{
 for(const k of key==='all'?Object.keys(slots):[key])[kits[x][k],kits[y][k]]=[kits[y][k],kits[x][k]]
}
function portrait(c,img,id,k,r){
 const draw=()=>id==='mage'?fit.scholar(c,img):id==='archer'?a.hunter(c,img,r):w.head(c,img)
 if(k.head==='atlas')fit.cap(c,img,draw)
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
 const drawing=r.shot>0&&r.shot<800&&k.body==='forest'
 function arm(j){
  const b=r[j]
  if(j==='right'&&drawing){
   projected(b.shoulder,b.elbow,50,()=>{
    fit.under(c,b,'upper');top.right(c,r,true);top.right(c,r)
   })
   return
  }
  if(k.body==='armor')w.upperArm(c,b,false)
  else{
   fit.under(c,b)
   if(top&&j==='left')fit.farSleeve(c,b,k.body==='forest')
   else if(top){top[j](c,r,true);top[j](c,r)}
  }
  if(k.wrists==='steel')w.lowerArm(c,b,false)
  else t.sleeve(c,b,k.wrists)
 }
 function leg(b,near){
  if(k.legs==='linen')w.thigh(c,b,false,near)
  else t.trouser(c,b,k.legs)
  if(k.feet==='leather')w.boot(c,b,false,near)
  else t.boot(c,b,k.feet,near)
 }
 function glove(b,grip=false,mirror=false){
  if(k.wrists==='steel'&&!grip)joint(c,b.hand,()=>w.glove(c))
  else t.fist(c,b,k.wrists,grip,mirror)
 }
 c.save();c.translate(x,y);c.scale(size*side,size)
 c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 if(shadow)c.drawImage(img.shadow,-171,-34,355,69)
 if(k.shoulders==='moss')a.cape(c,r)
 if(k.shoulders==='indigo')fit.cloak(c,r)
 if(k.back==='arrows')a.quiver(c,r)
 leg(r.far,false);leg(r.near,true)
 arm('left')
 if(top){
  top.chest(c,r,true)
  joint(c,r.chest,()=>{
   const {p,g}=brush(c)
   p('M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z',g(1,-120,1,-91,'#a55a45','#e79768','#ffcb9f'))
  })
  top.chest(c,r)
  fit.belt(c,r,k.body==='forest')
 }else if(k.body==='armor')joint(c,r.chest,()=>w.torso(c,img,false))
 else joint(c,r.chest,()=>brush(c).p('M-51 -88 Q-22 -123 42 -99 L58 12 Q12 31 -56 14Z','#e4c3a2'))
 arm('right')
 fit.mantle(c,img,r,k.shoulders)
 joint(c,r.neck,()=>portrait(c,img,id,k,r))
 if(r.string){
  c.save();c.globalAlpha*=1-.64*Math.min(1,r.string.flex/18)
  a.bow(c,r,true);c.restore()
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
 if(left==='bow'){a.bow(c,r);glove(r.left,true,true)}
 else if(left==='book'){fit.book(c,img,r.left);t.cradled(c,r.left,k.wrists)}
 else{
  if(left==='shield')joint(c,r.left.hand,()=>w.shield(c,img,false))
  glove(r.left,false,true)
 }
 if(motion?.arrow)motion.arrow(c,r)
 if(motion?.drawHand)motion.drawHand(c,r,k.wrists,glove)
 else if(right==='staff'){fit.staff(c,img,r.right);glove(r.right,true)}
 else{
  if(right==='blade')joint(c,r.right.hand,()=>w.sword(c,false))
  glove(r.right)
 }
 if(motion?.guide)guide(c,r)
 c.restore()
 return r
}
