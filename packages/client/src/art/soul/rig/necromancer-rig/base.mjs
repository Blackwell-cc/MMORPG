import {at, sizes, RAD, solve} from "../../../../../../../previews/warrior-rig-v99/skeleton.mjs"
import {locomotion, profiles, scale} from "../../../world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs"
import {leanStride} from "../../../world/stride-lean.ts"
import {evaluate} from "../../../../../../../previews/warrior-rig-v99b/motion.mjs"
import {joint, brush} from "../../../../../../../previews/mage-folio/brush.mjs"
import * as w from "./wardrobe.mjs"
import * as fit from "../../../../../../../previews/archer-a-rig/fitting.mjs"
import * as tailor from "../../../../../../../previews/archer-a-rig/tailor.mjs"
import * as archer from "../../../../../../../previews/archer-a-rig/kit.mjs"

export const screen=.228
export const gaitScale=scale
export const stride=profiles.jog.stride*scale
export const speed=stride/(profiles.jog.period/1000)
export const sets={
 assassin:{body:'assassin',cape:'wine',legs:'assassin',boots:'assassin',gloves:'assassin',head:'none',right:'dagger',left:'dagger'},
 warrior:{body:'armor',cape:'none',legs:'linen',boots:'leather',gloves:'steel',head:'none',right:'dagger',left:'dagger'},
 archer:{body:'forest',cape:'moss',legs:'grove',boots:'trail',gloves:'bark',head:'none',right:'dagger',left:'dagger'},
 mage:{body:'robe',cape:'indigo',legs:'dusk',boots:'inkboot',gloves:'ink',head:'atlas',right:'dagger',left:'dagger'}
}
export const options={
 body:['เสื้อ',{assassin:'ชุดหนัง Assassin',none:'เสื้อพื้นฐาน',armor:'เกราะ Warrior',forest:'เสื้อ Archer',robe:'เสื้อ Mage'}],
 cape:['ผ้าคลุม',{wine:'แดงไวน์',none:'ถอด',moss:'เขียวมอส',indigo:'คราม'}],
 legs:['กางเกง',{assassin:'ผ้าดำ Assassin',none:'กางเกงพื้นฐาน',linen:'Warrior',grove:'Archer',dusk:'Mage'}],
 boots:['รองเท้า',{assassin:'บูต Assassin',none:'รองเท้าพื้นฐาน',leather:'Warrior',trail:'Archer',inkboot:'Mage'}],
 gloves:['ถุงมือ',{assassin:'หนังดำ Assassin',steel:'Warrior',bark:'Archer',ink:'Mage',none:'ถอด'}],
 head:['หมวก',{none:'ถอด',atlas:'หมวก Mage'}],
 right:['มือขวา',{dagger:'มีดสั้น',none:'มือเปล่า'}],
 left:['มือซ้าย',{dagger:'มีดสั้น',none:'มือเปล่า'}]
}

// The approved portrait is sampled in source pixels, with a separate pivot per piece.
const contours = {
 hair:'M160 10 H880 V490 L750 485 Q748 540 655 565 Q575 567 495 529 L452 529 L414 541 L320 545 L160 520Z',
 coat:'M462 624 L687 633 L715 699 L699 760 L714 818 L725 866 L706 878 L770 1007 L719 1023 L684 970 L548 1044 L393 992 L436 934 L411 917 L448 811 L478 810 L472 790 L451 751 L421 693Z',
 scarf:'M314 664 Q318 620 360 593 Q350 544 416 546 Q417 524 475 536 L587 572 L672 557 Q757 558 720 603 Q784 648 753 684 L740 675 Q685 735 512 660 Q491 697 391 712 Q324 713 278 752Z',
 sleeve:'M335 713 Q370 690 409 681 L462 664 L430 758 L414 778 L400 823 Q355 794 298 794 L313 757 L326 747Z',
 bracer:'M271 799 Q327 779 409 830 Q393 862 377 887 L363 934 L344 925 Q302 916 267 919 L273 875 Q257 865 267 841Z',
 nearHand:'M279 906 Q321 909 357 934 L382 967 L379 989 Q327 1003 302 1047 Q202 1021 250 947Z',
 farHand:'M772 945 Q785 922 831 904 Q852 905 891 947 Q920 975 898 995 Q898 1007 886 1016 Q883 1029 872 1033 Q867 1043 852 1045 Q837 1011 800 996 Q772 971 772 945Z',
 leftBlade:'M772 1018 Q773 990 808 998 Q851 1013 858 1050 L848 1076 L744 1174 L738 1174 Q737 1110 772 1018Z',
 leftPommel:'M848 918 Q860 884 889 890 Q926 898 907 959Z',
 rightBlade:'M301 1050 Q332 995 385 985 L397 1002 L382 1016 Q450 1090 480 1180 Q397 1131 329 1071 L316 1077Z',
 rightPommel:'M204 945 Q218 886 271 912 L237 971Z',
 farToe:'M573 1340 Q593 1293 636 1279 Q726 1254 801 1303 L873 1350 V1423 L551 1431Z',
 toe:'M265 1331 Q277 1293 352 1288 Q437 1287 487 1346 L501 1425 L435 1448 H247Z'
}
const cuts = new Map()
function detail(c,img,part,x,y,sx,sy=sx){
 if(!cuts.has(part)) cuts.set(part,new Path2D(contours[part]))
 c.save()
 c.scale(sx,sy)
 c.translate(-x,-y)
 c.clip(cuts.get(part))
 c.drawImage(img.approved,0,0)
 c.restore()
}

export function armPose(origin,upper,fore,wrist){
 const shoulder={...origin,a:upper}
 const elbow=at(shoulder,sizes.upper,0,fore-upper)
 return {shoulder,elbow,hand:at(elbow,sizes.fore,0,wrist-fore)}
}

export function pose(ms,distance,amount=0,lean=0,role="warrior"){
 const idle=evaluate('idle',ms)
 const moving=locomotion('jog',distance)
 const phase=distance/stride*Math.PI*2
 const breath=Math.sin(ms/3700*Math.PI*2)
 const weight=amount*amount*(3-2*amount)
 const mix=(a,b)=>a+(b-a)*weight
 const point=(a,b)=>({x:mix(a.x,b.x),y:mix(a.y,b.y),a:mix(a.a,b.a)})
 const r={}
 for(const key of ['root','chest','neck']) r[key]=point(idle[key],moving[key])
 r.neck.a+=.85*breath*(1-weight)
 r.head=at(r.neck,0,-87)
 // Solve each leg from its interpolated hip, including the hip turn on crossing.
 for(const side of ['near','far']){
  const hip=point(idle[side].hip,moving[side].hip)
  const ankle=point(idle[side].ankle,moving[side].ankle)
  r[side]=solve({x:hip.x+29,y:hip.y,near:[ankle.x,ankle.y,ankle.a]}).near
 }
 // The shoulder follows the opposite foot. The elbow and wrist settle later.
 for(const side of ['left','right']){
  const near=side==='right'
  const shoulder=point(idle[side].shoulder,moving[side].shoulder)
  const swing=Math.cos(phase-.16)
  const follow=Math.cos(phase-.53)
  const upperRest=near ? 119+breath : 67
  const foreRest=near ? 104 : 58
  const upper=near ? 112+19*swing : 75-12*swing
  const fore=near ? 79+15*follow : 48-11*follow
  const wrist=(near ? 1 : -1)*(breath*(1-lean)+8*lean*Math.cos(phase-.85))
  r[side]=armPose(shoulder,upperRest+(upper-upperRest)*lean,foreRest+(fore-foreRest)*lean,wrist)
 }
 // Ease from the resting grip into the trailing grip as the torso leans.
 r.grip=lean
 r.cape=weight*(-10+4*Math.sin(phase-.9))+.82*breath
 r.fold=weight*7*Math.sin(phase-1.15)+1.5*breath
 r.blink=Math.max(0,1-Math.abs(ms%3700-2500)/85)
 return leanStride(r,role,distance/stride,lean)
}

function head(c,img,r,id){
 if(id==='warrior') return w.head(c,img)
 if(id==='archer') return archer.hunter(c,img,r)
 if(id==='mage') return fit.scholar(c,img)
 if(r.back){
  // Two rear locks cover the face as the shoulders rotate past profile.
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.beginPath();c.rect(-155,-195,157,215);c.clip()
   detail(c,img,'hair',431,538,.395,.335)
   c.restore()
  }
  const {p,g}=brush(c)
  p('M-72 -110 Q-28 -169 24 -140 Q85 -122 75 -69 L62 -76 Q76 -40 45 -11 L43 -24 Q33 0 7 10 L12 -6 Q-22 13 -48 -5 L-37 -10 Q-69 -17 -77 -56Z',
    g(5,-150,-24,4,'#584044','#45343b','#241e26'),'#211820',3)
  p('M-44 -100 Q4 -102 26 -134 Q11 -85 -33 -67 M48 -102 Q34 -48 -13 -27',null,'#78595b',4)
  return
 }
 detail(c,img,'hair',552,538,.335)
 if(r.blink>0){
  c.save()
  c.scale(.335,.335)
  c.translate(-552,-538)
  c.globalAlpha*=r.blink
  const {p,f,g}=brush(c)
  f('M513 409 L631 427 L637 484 L545 484Z M691 427 L740 409 L724 478 H690Z',g(524,412,522,490,'#fac6a6','#ffdfc6'))
  p('M521 420 Q572 484 629 448 M691 448 Q716 474 736 419',null,'#331e1d',8)
  c.restore()
 }
}
function boots(c,img,b,near){
 // Draw a single leather shaft between the knee and ankle. Both the trouser
 // opening and cuff are centred at the knee, even at maximum leg flexion.
 joint(c,b.knee,()=>{
  const {p,g,f}=brush(c)
  p('M-24 -4 H24 L23 56 Q24 74 1 76 Q-23 74 -24 56Z',
    g(-24,0,24,0,'#502a21','#98563a','#ab704e','#75432e'),'#301c1b',3.5)
  f('M-23 8 H23 V26 Q-10 36 -23 30Z','#2c181955')
  p('M-24 31 Q0 25 24 31 L24 43 Q0 36 -24 43Z',g(-23,0,23,0,'#6b3829','#b3714e','#844831'),'#452421',2.5)
 },-90)
 joint(c,b.ankle,()=>{
  if(near) detail(c,img,'toe',347,1374,.344,.33)
  else detail(c,img,'farToe',663,1350,.328,.33)
 })
 joint(c,b.knee,()=>{
  const {p,g,f}=brush(c)
  c.translate(0,6)
  // Let the opening follow the bent knee while the leather settles over the foot.
  const bend=(b.hip.a-b.knee.a)*RAD
  const heel=(b.ankle.a+90-b.knee.a)*RAD
  const tilt=.24*Math.atan2(Math.sin(bend),Math.cos(bend))+.36*Math.atan2(Math.sin(heel),Math.cos(heel))
  c.rotate(Math.max(-.44,Math.min(.44,tilt)))
  if(!near) c.scale(-1,1)
  p('M-28 -10 Q-2 -4 27 -10 L33 12 Q26 17 9 18 L4 7 L0 19 Q-20 20 -33 13Z',
    g(-34,0,34,0,'#663a2c','#9d6041','#b37956','#8f563a','#663c2e'),'#2c191c',3.3)
  f('M-26 -8 Q-4 -2 24 -8 Q8 -2 -19 -3 L-27 9Z','#ffcd945c')
  f('M14 -4 L24 -6 L29 10 Q22 3 14 -4Z','#62332863')
 },-90)
}
function assassinThigh(c,img,b){
 joint(c,b.hip,()=>{
  const {p,g,f}=brush(c)
  // Fill beneath the jacket and taper the folds into the centre of the knee.
  const shape='M-29 -11 Q-7 -22 29 -13 L32 35 Q35 43 29 49 L31 55 L24 64 L22 76 Q0 86 -22 76 L-25 63 Q-35 56 -29 48 L-32 39Z'
  p(shape,g(-30,12,32,11,'#2b2026','#503a38','#36262b'))
  c.save()
  c.clip(new Path2D(shape))
  c.drawImage(img.partsAtlas,132,913,163,211,-34,-12,68,92)
  f('M-31 46 Q-4 55 16 43 Q5 55 -14 58 L-27 55 L-15 63 L-23 66Z','#24191e85')
  f('M-31 -10 H33 V19 Q0 31 -31 18Z','#22161c55')
  c.restore()
  p(shape,null,'#28191d',3.4)
 },-90)
}
function legs(c,img,b,k,near){
 if(k.legs==='assassin'){
  assassinThigh(c,img,b)
 }else if(k.legs==='linen') w.thigh(c,b,false,near)
 else tailor.trouser(c,b,k.legs)
 if(k.boots==='assassin') boots(c,img,b,near)
 else if(k.boots==='leather') w.boot(c,b,false,near)
 else tailor.boot(c,b,k.boots,near)
}
function bracer(c,img,b){
 joint(c,b.elbow,()=>{
  const {p,g}=brush(c)
  p('M-17 -1 Q-15 -17 0 -17 Q18 -17 18 0 L16 47 H-16Z',
    g(-18,0,18,0,'#322328','#503933','#392527'),'#27191b',3)
  c.rotate(-17*RAD)
  detail(c,img,'bracer',346,806,.312)
 },-90)
}
function arm(c,img,r,key,k){
 if(k.layers?.arm)return k.layers.arm(c,r,key)
 const b=r[key],top=img.tailor[k.body]
 if(k.gloves==='assassin') bracer(c,img,b)
 if(k.body==='assassin'){
  joint(c,b.shoulder,()=>{
   const {p,g}=brush(c)
   p('M-19 -7 Q-9 -20 12 -13 Q22 -10 21 6 L18 48 Q6 57 -17 49 L-21 19Z',
     g(-19,0,19,0,'#302026','#563c38','#39272a'),'#2c1c20',3)
   c.rotate(-24*RAD)
   detail(c,img,'sleeve',407,680,.355)
  },-90)
 }else if(k.body==='armor') w.upperArm(c,b,false)
 else {
  fit.under(c,b,'upper')
  if(top && key==='left') fit.farSleeve(c,b,k.body==='forest')
  else if(top){top.right(c,r,true);top.right(c,r)}
 }
 if(k.gloves==='assassin') return
 if(k.gloves==='steel') w.lowerArm(c,b,false)
 else {
  fit.under(c,b,'lower')
  tailor.sleeve(c,b,k.gloves)
 }
}
function hand(c,img,r,key,k){
 const b=r[key],armed=k[key]==='dagger' && !(key==='right'?r.freeRight:r.freeLeft)
 const near=key==='right'
 const turn=armed ? r.grip*(near ? 105 : 37) : 0
 const wristRoll=25*r.grip

 joint(c,b.hand,()=>{
  if(armed){
   c.save()
   c.rotate(turn*RAD)
   if(k.layers?.dagger) k.layers.dagger(c,near)
   else {
   const {p}=brush(c)
   p(key==='right'?'M-19 -12 L14 16':'M14 -15 L-9 17',null,'#362022',9)
   const pivot=key==='right'?306:842
   detail(c,img,key+'Pommel',pivot,976,.326)
   detail(c,img,key+'Blade',pivot,976,.326)
   }
   c.restore()
  }
  if(k.gloves==='assassin'){
   const {p,g}=brush(c)
   p('M-17 -8 Q-10 -21 9 -16 Q22 -10 17 10 Q13 21 -5 18 Q-18 16 -17 -8Z',
     g(0,-16,0,20,'#5d443d','#392a2d'),'#24191d',3)
   if(near){
    // Keep the back of the glove toward the camera. The guard changes
    // sides when the knife passes vertical, about 40° from rest.
    c.rotate(wristRoll*RAD)
    if(turn>40) c.scale(-1,1)
    detail(c,img,'nearHand',306,976,.326)
   }else detail(c,img,'farHand',842,976,.326)
  }
 })
 if(k.gloves!=='assassin'){
  if(near && armed){
   const grip={...b,hand:{...b.hand,a:b.hand.a+wristRoll}}
   tailor.fist(c,grip,k.gloves,false)
  }else tailor.fist(c,b,k.gloves,armed,!near)
 }
}
function guide(c,r){
 const chain=(color,...points)=>{
  c.beginPath();for(const p of points)c.lineTo(p.x,p.y)
  c.strokeStyle='#182a2c';c.lineWidth=6;c.stroke();c.strokeStyle=color;c.lineWidth=2.5;c.stroke()
  for(const p of points){c.beginPath();c.arc(p.x,p.y,4.5,0,Math.PI*2);c.fillStyle=color;c.fill()}
 }
 chain('#f2cb70',r.neck,r.root)
 for(const [a,b,color] of [[r.right,r.near,'#80e2ff'],[r.left,r.far,'#ffc2a8']]){
  chain(color,r.neck,a.shoulder,a.elbow,a.hand);chain(color,r.root,b.hip,b.knee,b.ankle)
 }
}
export function draw(c,img,k,x,y,size,facing,r,showRig=false,id='assassin'){
 c.save();c.translate(x,y);c.scale(size*facing*(r.reverse?-1:1),size);c.imageSmoothingQuality='high'
 c.drawImage(img.shadow,-171,-34,355,69)
 const mantle=()=>joint(c,r.chest,()=>{
  c.translate(-15,-91)
  c.rotate((-r.cape-r.chest.a*.7)*RAD)
  c.drawImage(img.partsAtlas,465,44,325,370,-147,-19,186,208)
 })
 if(k.cape==='wine' && !r.back)mantle()
 else if(k.cape==='moss')archer.cape(c,r)
 else if(k.cape==='indigo')fit.cloak(c,r)
 // Mirror the complete stack when turning. The off hand never crosses
 // either leg in depth, even when the forward knee lifts to the wrist.
 if(id==='assassin'){
  arm(c,img,r,'left',k)
  if(!k.layers?.dagger)hand(c,img,r,'left',k)
 }
 if(k.layers?.legs) k.layers.legs(c,r)
 else legs(c,img,r.far,k,false)
 if(id!=='assassin') arm(c,img,r,'left',k)
 if(!k.layers?.legs)legs(c,img,r.near,k,true)
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 if(k.layers?.chest)k.layers.chest(c,r)
 else if(k.body==='assassin')joint(c,r.chest,()=>{
   brush(c).p('M-39 -93 L37 -90 L43 -32 L-37 -22Z','#39272a','#2c1924',2)
   detail(c,img,'coat',566,918,.347,.326)
  })
 else if(k.body==='armor')joint(c,r.chest,()=>w.torso(c,img,false))
 else if(k.body==='none'){
  joint(c,r.chest,()=>brush(c).p('M-52 -98 Q-22 -116 0 -101 Q25 -114 52 -94 L60 17 Q0 36 -61 17Z','#e4c3a2'))
 }else {
  const top=img.tailor[k.body]
  top.chest(c,r,true)
  joint(c,r.chest,()=>brush(c).p('M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z','#f2c7a6'))
  top.chest(c,r);fit.belt(c,r,k.body==='forest')
 }
 if(id!=='assassin'||k.layers?.dagger) hand(c,img,r,'left',k)
 arm(c,img,r,'right',k)
 if(!k.layers?.chest && k.body==='assassin') joint(c,r.chest,()=>{
  // The clasp travels with the near shoulder as the chest turns into the return cut.
  const twist=r.twist??0
  c.translate(.46*twist,0)
  c.scale(1-Math.max(0,twist)*.002,1)
  detail(c,img,'scarf',566,918,.335,.325)
 })
 if(r.back && k.cape==='wine'){
  joint(c,r.chest,()=>{
    c.translate(4,-95);c.rotate(.23)
    c.drawImage(img.partsAtlas,465,44,325,370,-97,-16,213,220)
  })
 }
 fit.mantle(c,img,r,k.cape)
 joint(c,r.neck,()=>{if(k.head==='atlas')fit.cap(c,img,()=>head(c,img,r,id));else head(c,img,r,id);k.layers?.head?.(c)})
 hand(c,img,r,'right',k)
 if(showRig)guide(c,r)
 c.restore()
}
export async function load(sources){
 const img=Object.fromEntries(await Promise.all(Object.entries(sources).map(async([k,url])=>{
  const image=new Image();image.src=url;await image.decode();return [k,image]
 })))
 img.tailor=fit.prepare(img)
 return img
}

export {detail,head,arm,legs,hand,guide,bracer,boots,assassinThigh};
