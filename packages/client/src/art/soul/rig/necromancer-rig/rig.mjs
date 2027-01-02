import * as soul from "../soul-binder-field/layers.mjs"
import * as base from './base.mjs'
import * as w from './wardrobe.mjs'
import * as fit from '../../../../../../../previews/archer-a-rig/fitting.mjs'
import * as tailor from '../../../../../../../previews/archer-a-rig/tailor.mjs'
import * as hunter from '../../../../../../../previews/archer-a-rig/kit.mjs'
import {joint,brush} from '../../../../../../../previews/mage-folio/brush.mjs'
import {RAD,sizes} from '../../../../../../../previews/warrior-rig-v99/skeleton.mjs'
export {load,screen,stride,speed,gaitScale} from './base.mjs'

export const kits={
 necro:{body:'requiem',cape:'plum',legs:'ash',boots:'umber',gloves:'night',head:'hood'},
 priest:{body:'dawn',cape:'sun',legs:'navy',boots:'chestnut',gloves:'honey',head:'none'},
 warrior:{...base.sets.warrior},archer:{...base.sets.archer},mage:{...base.sets.mage},assassin:{...base.sets.assassin}
}
export const slots=['body','cape','legs','boots','gloves','head']
for(const k of Object.values(kits)){delete k.left;delete k.right}
const arms={necro:['vessel','reaper'],priest:['sun','scripture'],warrior:['blade','shield'],archer:['none','bow'],mage:['staff','book'],assassin:['dagger','dagger']}
export function outfit(id){return {...kits[id],right:arms[id][0],left:arms[id][1]}}
export function swap(a,b,keys=slots){for(const key of keys)[a[key],b[key]]=[b[key],a[key]]}

export function pose(id,k,ms,d,amount,lean){
 const r=base.pose(ms,d,amount,lean,id==='archer'?'archer':'warrior')
 if(id==='assassin')return r
 const t=2*Math.PI*d/base.stride, breath=Math.sin(ms*2*Math.PI/3700)
 const swing=lean*Math.cos(t-.16),follow=lean*Math.cos(t-.53)
 const bend=(side,a,b,h)=>{r[side]=base.armPose(r[side].shoulder,a,b,h)}
 if(id==='necro'){
  bend('right',116+lean*11+10*swing+breath*(1-lean),108-9*lean+11*follow,4*follow)
  // Let the elbow lift the rigid scythe during the first loaded step.
  // Changing the grip angle keeps the shaft length and both arm lengths fixed.
  const upper=53-15*lean-4*swing, wrist=1+6*lean+2*follow
  const elbowY=r.left.shoulder.y+sizes.upper*Math.sin(upper*RAD)
  const maxY=-soul.shaftBelowGrip*Math.cos(wrist*RAD)-3
  const limit=Math.asin(Math.max(-1,Math.min(1,(maxY-elbowY)/sizes.fore)))/RAD
  bend('left',upper,Math.min(limit,-17-39*lean-4*follow),wrist)
  if(k.left==='none')bend('left',69-8*swing,78-14*follow,4*follow)
  return r
 }
 if(k.right==='sun')bend('right',131+24*lean+5*swing+breath*(1-lean),213-3*lean+4*follow,-2-3*lean+2*follow)
 else if(k.right==='staff')bend('right',141+18*lean+6*swing+breath*(1-lean),162+14*lean+5*follow,-6+4*lean+2*follow)
 else if(k.right==='blade')bend('right',113+14*swing,104+15*follow,34+6*follow)
 if(k.left==='book'||k.left==='scripture')bend('left',54-5*swing,99-6*follow,2-4*follow)
 if(k.left==='shield')bend('left',86-8*swing,44-9*follow,-5-6*follow)
 if(k.left==='bow')bend('left',50-10*lean-4*swing,13-24*lean-2*follow,1+1.4*follow)
 return r
}
// Each crop is bound to its own joint. Coordinates are for the 1536 x 1024 transparent parts sheet.
function parts(c,img){
 return (sx,sy,sw,sh,x,y,w,h)=>c.drawImage(img.priest,sx,sy,sw,sh,x,y,w,h)
}
function priestHead(c,cut,r){
 cut(40,12,458,393,-126,-188,228,196)
 if(r.blink>0){
  const {p,f,g}=brush(c)
  c.save();c.globalAlpha*=r.blink
  f('M-24 -55 Q-3 -56 20 -44 L19 -28 Q-4 -21 -17 -34Z M35 -42 Q42 -51 55 -55 L50 -28 Q43 -23 38 -28Z',g(0,-54,0,-28,'#fbb98d','#ffd6b8'))
  p('M-19 -44 Q-4 -30 15 -38 M39 -38 Q45 -32 51 -44',null,'#42271e',3.5)
  c.restore()
 }
}
function drawArm(c,img,r,k,key,cut,layer='both'){
 const b=r[key],near=key==='right'
 if(layer==='both'&&!['dawn','requiem'].includes(k.body)&&!['honey','night'].includes(k.gloves))return base.arm(c,img,r,key,k)
 if(layer==='forearm')return drawSleeve(c,img,b,k,cut)
 else if(k.body==='requiem')soul.sleeve(c,img,b)
 else if(k.body==='dawn'){
  joint(c,b.shoulder,()=>{
   const {p,g}=brush(c)
   const edge='#36212a'
   p('M-15 4 Q-13 -12 0 -12 Q16 -16 20 4 L22 39 Q2 51 -20 39Z',g(-22,5,22,10,'#b48867','#f1d9b9','#fff4df','#d2ab84'),edge,3)
   p('M-20 20 Q-8 31 15 25 Q3 33 -18 30Z','#87513956',null)
   p('M-20 34 Q2 39 22 34 Q25 48 0 48 Q-24 48 -20 34Z',g(-23,0,23,4,'#a45929','#f6b649','#ffe8a7','#c68c3e'),edge,2.6)
  },-90)
 }else if(k.body==='assassin'){
  // The Assassin painter also includes a lower sleeve. Only use its top
  // half when the casting forearm is in front of the book.
  if(layer==='upper'){
   joint(c,b.shoulder,()=>{
    c.rotate(-24*RAD);base.detail(c,img,'sleeve',407,680,.355)
   },-90)
  }else base.arm(c,img,r,key,{...k,gloves:'none'})
 }
 else if(k.body==='armor')w.upperArm(c,b,false)
 else{
  fit.under(c,b,'upper')
  const top=img.tailor[k.body]
  if(top&&near){top.right(c,r,true);top.right(c,r)}
  else if(top)fit.farSleeve(c,b,k.body==='forest')
 }
 if(layer==='both')drawSleeve(c,img,b,k,cut)
}
function drawSleeve(c,img,b,k,cut){
 if(k.gloves==='night')soul.bracer(c,img,b)
 else if(k.gloves==='honey'){
  joint(c,b.elbow,()=>{
   const {p,g}=brush(c)
   p('M-16 7 C-16 -17 16 -17 16 6 L16 36 Q2 42 -16 36Z',g(-16,4,16,4,'#1a1a34','#484981','#1a1b3a'),'#2f1e25',3)
   c.beginPath();c.moveTo(-15,-4);c.quadraticCurveTo(1,-13,14,-5);c.lineTo(16,17);c.lineTo(25,28);c.lineTo(25,67);c.lineTo(-28,67);c.lineTo(-28,22);c.lineTo(-15,15);c.closePath();c.clip()
   cut(547,780,154,198,-28,-11,60,74)
  },-90)
 }else if(k.gloves==='assassin')base.bracer(c,img,b)
 else if(k.gloves==='steel')w.lowerArm(c,b,false)
 else {fit.under(c,b,'lower');tailor.sleeve(c,b,k.gloves)}
}
// Resolve the *short* signed difference at the +/-180 degree boundary.
const arc=a=>Math.atan2(Math.sin(a*RAD),Math.cos(a*RAD))
function boot(c,b,near,cut){
 const {p,g,f}=brush(c)
 // Rotate the shaft with the shin. Keep the vamp on the ankle so the
 // sole stays planted, and let the cuff cover the tucked trouser leg.
 joint(c,b.ankle,()=>{
  const t=arc(b.knee.a-b.ankle.a-90)
  const q=(x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]
  const shaft=new Path2D()
  shaft.moveTo(...q(-23,-64))
  shaft.bezierCurveTo(...q(-25,-38),-31,-31,-30,5)
  shaft.lineTo(30,6)
  shaft.bezierCurveTo(29,-22,...q(22,-34),...q(24,-64))
  shaft.closePath()
  p(shaft,g(-25,-26,25,-26,'#542d26','#96573f','#ad6b4e','#73392a'),'#32191c',3.2)
  c.save();c.clip(shaft);c.rotate(t)
  f('M-28 -62 H27 V-39 Q5 -32 -28 -39Z','#35121c68')
  f('M-32 -34 Q-15 -28 -4 -33 Q-20 -21 -32 -30Z','#512722a8')
  c.restore()
  // Follow the curved leather seam, never the rectangular crop edge.
  c.save();c.scale(near?1:1.08,1)
  c.clip(new Path2D('M-35 7 L-31 -4 Q-19 -24 -5 -25 Q15 -26 24 -21 L55 -13 L57 27 H-37Z'))
  cut(1260,815,230,151,-36,-36,88,61)
  c.restore()
 })
 joint(c,b.knee,()=>{
  const hinge=arc(b.hip.a-b.knee.a),heel=arc(b.ankle.a+90-b.knee.a)
  c.translate(0,5)
  c.rotate(Math.max(-.52,Math.min(.52,.30*hinge+.14*heel)))
  if(!near)c.scale(-1,1)
  p('M-27 -7 Q-2 0 26 -7 Q27 2 32 11 Q25 16 8 18 L4 9 L0 19 Q-22 18 -33 11 Q-28 4 -27 -7Z',g(-31,2,32,8,'#582c25','#9f5c43','#b57955','#995637','#693426'),'#31191d',3.4)
  f('M-25 -5 Q-5 1 23 -5 Q4 2 -21 -1 L-29 10Z','#ffc38e81')
  f('M19 -3 L24 -4 L30 10 L23 13Z','#52262155')
  f('M-22 11 L-19 -2 Q-3 3 17 0 L14 12 Q-6 16 -22 11Z',g(-20,4,15,5,'#ad6b5100','#eeab792d','#69311f00'))
 },-90)
}
function leg(c,img,b,k,near,cut){
 if(!['ash','navy'].includes(k.legs)&&!['umber','chestnut'].includes(k.boots))return base.legs(c,img,b,k,near)
 if(k.legs==='ash')soul.thigh(c,img,b)
 else if(k.legs==='navy'){
  // Round the knee behind the boot to prevent a slit on deep flexion.
  joint(c,b.knee,()=>{
   const {e,g}=brush(c)
   e(0,-1,22,20,g(-23,0,23,0,'#1f1c34','#353253','#292538'),'#201623',2.6)
  },-90)
  joint(c,b.hip,()=>cut(1264,401,193,289,-32,-13,66,97),-90)
 }else if(k.legs==='assassin')base.assassinThigh(c,img,b)
 else if(k.legs==='linen')w.thigh(c,b,false,near)
 else tailor.trouser(c,b,k.legs)
 if(k.boots==='umber')soul.boot(c,img,b,near)
 else if(k.boots==='chestnut')boot(c,b,near,cut)
 else if(k.boots==='assassin')base.boots(c,img,b,near)
 else if(k.boots==='leather')w.boot(c,b,false,near)
 else tailor.boot(c,b,k.boots,near)
}
// Each piece is clipped in atlas coordinates, so the lining, rim and clasp
// continue to meet when the whole assembly rotates about the chest.
function mantle(c,r,cut,back){
 joint(c,r.chest,()=>{
  c.translate(-96,-125)
  c.scale(193/433,85/218)
  c.translate(-527,-109)
  // Only the top fold crosses the shoulder. Leave both openings clear.
  const flap=new Path2D('M515 305 L543 296 C549 266 587 271 607 277 Q683 303 747 247 L754 272 L809 270 L814 241 Q854 292 912 278 Q948 267 950 286 L966 282 V95 H515Z')
  if(back){
   flap.rect(520,98,455,234)
   c.clip(flap,'evenodd')
  }else c.clip(flap)
  cut(527,109,433,218,527,109,433,218)
 })
}
function neck(c,r,k){
 // Fit the throat inside the collar. The jaw and hair are painted last.
 if(k.cape!=='sun'&&k.body!=='dawn')return
 joint(c,r.chest,()=>{
  const {p,g}=brush(c)
  p('M-24 -136 H19 L18 -112 L15 -108 L9 -107 Q-8 -108 -24 -117Z',g(0,-121,0,-104,'#793a28','#bd6746','#e99563'),null)
 })
}
function tunic(c,cut,back){
 // The flared rear tails hang behind the thighs. The split stole and
 // front panels stay on the chest side of the belt.
 c.save()
 c.translate(-97,-122);c.scale(198/449,185/577);c.translate(-47,-417)
 const front='M36 414 H510 V670 L382 686 L467 924 L326 992 L305 867 L294 960 L265 960 L262 996 L130 954 L140 931 L50 901 L36 719Z'
 const panel=new Path2D(front)
 if(back){
  panel.rect(35,414,470,590)
  c.clip(panel,'evenodd')
 }else c.clip(panel)
 cut(47,417,449,577,47,417,449,577)
 c.restore()
}
function hold(c,img,r,k,key,cut){
 const item=k[key],b=r[key],near=key==='right'
 if(item==='dagger'&&k.gloves==='night'){
  joint(c,b.hand,()=>{
   c.save();c.rotate(r.grip*(near?105:37)*RAD)
   const x=near?306:842
   for(const part of ['Pommel','Blade'])base.detail(c,img,key+part,x,976,.326)
   c.restore();soul.glove(c,img,item,b,near)
  })
  return
 }
 if(item==='dagger')return base.hand(c,img,r,key,{...k,gloves:k.gloves==='honey'?'steel':k.gloves})
 if(item==='staff')fit.staff(c,img,b)
 if(item==='book')fit.book(c,img,b)
 if(item==='bow')hunter.bow(c,r)
 const book=item==='book'||item==='scripture'
 joint(c,b.hand,()=>{
  if((item==='reaper'&&!r.swing?.behind)||item==='vessel')soul.weapon(c,img,r,item)
  if(item==='blade')w.sword(c,false)
  if(item==='shield')w.shield(c,img,false)
  if(item==='sun'){
   const foot=224
   cut(1021,5,242,993,-60,-192,120,192+foot)
  }
  if(item==='scripture')cut(650,332,222,288,-36,-76,67,88)
  if(k.gloves==='night')soul.glove(c,img,item,b,near)
  else if(k.gloves==='honey'){
   if(book)cut(1296,263,169,123,-20,-13,54,39)
   else if(item==='none')w.glove(c)
   else {if(!near)c.scale(-1,1);cut(1310,105,124,139,-24,-27,48,54)}
  }else if(k.gloves==='steel'&&!book&&item!=='reaper'&&item!=='sun'&&item!=='staff')w.glove(c)
  else {
   const hand={hand:{x:0,y:0,a:0}},glove=k.gloves==='assassin'?'bark':k.gloves
   if(book)tailor.cradled(c,hand,glove)
   else tailor.fist(c,hand,glove,['bow','staff','sun','reaper'].includes(item),!near)
  }
 })
}
export function actor(c,img,id,k,r,x,y,scale,dir,guide=false){
 const cut=parts(c,img)
 // (G7.219) Shared gear replaces the robe, its cape and its collar, or the trousers.
 const own=id==='necro'?img.own:undefined,coat=own?.layers.chest,trousers=own?.layers.legs
 c.save();c.translate(x,y);c.scale(scale*dir,scale)
 c.imageSmoothingQuality='high';c.lineCap=c.lineJoin='round'
 c.drawImage(img.shadow,-171+(r.shadowX||0),-34,355,69)
 if(own?.customHead&&k.head!=='hood')joint(c,r.neck,()=>own.customHead.back(c))
 if(k.cape==='plum'&&!coat)soul.cape(c,img,r)
 if(k.cape==='sun')mantle(c,r,cut,true)
 if(k.body==='dawn')joint(c,r.chest,()=>tunic(c,cut,true))
 if(k.cape==='wine')joint(c,r.chest,()=>{
  c.translate(-15,-91);c.rotate((-r.cape-r.chest.a*.7)*RAD)
  c.drawImage(img.partsAtlas,465,44,325,370,-147,-19,186,208)
 })
 if(k.cape==='moss')hunter.cape(c,r)
 if(k.cape==='indigo')fit.cloak(c,r)
 if(k.left==='reaper' && r.swing?.behind)joint(c,r.left.hand,()=>soul.weapon(c,img,r,'reaper'))
 if(coat)own.layers.arm(c,r,'left');else drawArm(c,img,r,k,'left',cut)
 if(id==='assassin')hold(c,img,r,k,'left',cut)
 if(trousers)trousers(c,r);else{leg(c,img,r.far,k,false,cut);leg(c,img,r.near,k,true,cut)}
 if(coat&&k.head!=='hood')joint(c,r.neck,()=>brush(c).p('M-20 -12 H19 L24 36 H-21Z','#e8ae87','#44231d',3))
 else soul.neckBack(c,img,r)
 if(coat)coat(c,r)
 joint(c,r.chest,()=>{
  if(coat)return
  if(k.body==='requiem')soul.tunic(c,img)
  else if(k.body==='dawn')tunic(c,cut,false)
  else if(k.body==='armor')w.torso(c,img,false)
  else if(k.body==='assassin')base.detail(c,img,'coat',566,918,.347,.326)
 })
 const top=img.tailor[k.body]
 if(top){top.chest(c,r,true);top.chest(c,r);fit.belt(c,r,k.body==='forest')}
 if(coat)own.layers.arm(c,r,'right');else drawArm(c,img,r,k,'right',cut,r.cast?'upper':'both')
 if(k.cape==='plum'){if(!coat)soul.collar(c,img,r)}
 else if(k.cape==='sun')mantle(c,r,cut,false)
 else if(k.cape==='wine')joint(c,r.chest,()=>base.detail(c,img,'scarf',566,918,.335,.325))
 else fit.mantle(c,img,r,k.cape)
 neck(c,r,k)
 joint(c,r.neck,()=>{
  if(id==='priest')c.translate(0,5)
  const draw=()=>id==='necro'?soul.bare(c,img):id==='priest'?priestHead(c,cut,r):base.head(c,img,r,id)
  if(k.head==='hood')soul.hood(c,img,r,id,draw)
  else if(k.head==='atlas')fit.cap(c,img,draw);else draw()
 })
 if(id!=='assassin')hold(c,img,r,k,'left',cut)
 if(r.cast&&!coat)drawArm(c,img,r,k,'right',cut,'forearm')
 hold(c,img,r,k,'right',cut)
 if(guide)base.guide(c,r)
 c.restore()
}
