import {at, sizes, RAD, solve} from '../warrior-rig-v99/skeleton.mjs'
import {locomotion, profiles, scale} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs'
import {leanStride} from '../../packages/client/src/art/world/stride-lean.ts'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
import {joint, brush} from '../mage-folio/brush.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import * as fit from '../archer-a-rig/fitting.mjs'
import * as tailor from '../archer-a-rig/tailor.mjs'
import * as archer from '../archer-a-rig/kit.mjs'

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
 nearHand:'M279 906 Q321 909 357 934 L382 967 L379 989 Q327 1003 302 1047 Q202 1021 250 947Z',
 farHand:'M767 944 Q783 907 834 900 Q857 908 887 939 Q928 973 899 996 Q899 1011 884 1018 Q882 1033 869 1034 L855 1047 Q832 1011 792 1001 Q770 982 767 944Z',
 leftBlade:'M780 1001 Q811 988 865 1042 L845 1068 L746 1183 L733 1168 L752 1094Z',
 leftPommel:'M848 918 Q860 884 889 890 Q926 898 907 959Z',
 rightBlade:'M294 1044 Q332 983 392 983 L426 1039 L486 1174 L478 1187 L370 1119 L302 1073Z',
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

function armPose(origin,upper,fore,wrist){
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
 // Use the live shoulder and elbow motion while the wrists retain the dual grip.
 for(const side of ['left','right']){
  const arm=moving[side]
  const near=side==='right'
  const shoulder=point(idle[side].shoulder,arm.shoulder)
  const upper=mix(near ? 119+breath : 67,arm.shoulder.a)
  const fore=mix(near ? 104 : 58,arm.elbow.a)
  // Guiding the points down keeps the edges clear as the hands pass.
  const tuck=(1-Math.cos(phase-.28))*.5
  const roll=mix(near ? breath : -breath,near ? 3+27*tuck : -2-16*tuck)
  r[side]=armPose(shoulder,upper,fore,roll)
 }
 r.cape=weight*(-10+4*Math.sin(phase-.9))+.82*breath
 r.fold=weight*7*Math.sin(phase-1.15)+1.5*breath
 r.blink=Math.max(0,1-Math.abs(ms%3700-2500)/85)
 return leanStride(r,role,distance/stride,lean)
}

function head(c,img,r,id){
 if(id==='warrior') return w.head(c,img)
 if(id==='archer') return archer.hunter(c,img,r)
 if(id==='mage') return fit.scholar(c,img)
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
 // The cuff tracks the knee. The toe rolls separately with the planted foot.
 joint(c,b.knee,()=>{
  const {p,g}=brush(c)
  p('M-26 -3 L25 -3 L27 66 Q1 82 -26 66Z',g(-23,0,26,0,'#532f26','#a56542','#704131'),'#2c1a1b',3.5)
  p('M-25 27 Q0 39 25 27 L25 41 Q0 52 -25 40Z','#925c41','#412322',2.5)
  c.save()
  c.rotate((b.ankle.a+90-b.knee.a)*RAD*.48)
  if(near) c.scale(-1,1)
  p('M-28 -9 Q0 -4 27 -10 L34 13 Q19 20 8 19 L4 9 L0 21 Q-25 21 -35 15Z',
    g(-35,4,35,4,'#623a30','#ae7050','#935a3b','#704233'),'#2c191c',3)
  brush(c).f('M-27 -7 Q-2 -3 25 -8 Q9 -2 -18 -2 L-28 9Z','#ffc38355')
  c.restore()
 },-90)
 joint(c,b.ankle,()=>{
  if(near) detail(c,img,'toe',347,1374,.344,.33)
  else detail(c,img,'farToe',663,1350,.328,.33)
 })
}
function legs(c,img,b,k,near){
 if(k.legs==='assassin'){
  joint(c,b.hip,()=>c.drawImage(img.partsAtlas,98,839,239,368,-34,-15,68,104),-90)
 }else if(k.legs==='linen') w.thigh(c,b,false,near)
 else tailor.trouser(c,b,k.legs)
 if(k.boots==='assassin') boots(c,img,b,near)
 else if(k.boots==='leather') w.boot(c,b,false,near)
 else tailor.boot(c,b,k.boots,near)
}
function arm(c,img,r,key,k){
 const b=r[key],top=img.tailor[k.body]
 if(k.body==='assassin'){
  joint(c,b.shoulder,()=>c.drawImage(img.partsAtlas,962,65,192,306,-23,-16,50,82),-90)
 }else if(k.body==='armor') w.upperArm(c,b,false)
 else {
  fit.under(c,b,'upper')
  if(top && key==='left') fit.farSleeve(c,b,k.body==='forest')
  else if(top){top.right(c,r,true);top.right(c,r)}
 }
 if(k.gloves==='assassin'){
  joint(c,b.elbow,()=>c.drawImage(img.partsAtlas,138,474,181,285,-22,-14,44,69),-90)
 }else if(k.gloves==='steel') w.lowerArm(c,b,false)
 else {
  fit.under(c,b,'lower')
  tailor.sleeve(c,b,k.gloves)
 }
}
function hand(c,img,r,key,k){
 const b=r[key],armed=k[key]==='dagger'
 joint(c,b.hand,()=>{
  if(armed){
   const {p}=brush(c)
   p(key==='right'?'M-19 -12 L14 16':'M14 -15 L-9 17',null,'#362022',9)
   const pivot=key==='right'?306:842
   detail(c,img,key+'Pommel',pivot,976,.326)
   detail(c,img,key+'Blade',pivot,976,.326)
  }
  if(k.gloves==='assassin'){
   if(!armed){
    const {p,g}=brush(c)
    p('M-19 -8 Q-10 -21 9 -16 Q23 -10 19 12 Q14 24 -5 21 Q-20 16 -19 -8Z',
      g(0,-16,0,20,'#5d443d','#392a2d'),'#24191d',3)
   }
   if(key==='right') detail(c,img,'nearHand',306,976,.326)
   else detail(c,img,'farHand',842,976,.326)
  }
 })
 if(k.gloves!=='assassin') tailor.fist(c,b,k.gloves,armed,key==='left')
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
 c.save();c.translate(x,y);c.scale(size*facing,size);c.imageSmoothingQuality='high'
 c.drawImage(img.shadow,-171,-34,355,69)
 if(k.cape==='wine')joint(c,r.chest,()=>{
  c.translate(-15,-91)
  c.rotate((-r.cape-r.chest.a*.7)*RAD)
  c.drawImage(img.partsAtlas,465,44,325,370,-147,-19,186,208)
 })
 else if(k.cape==='moss')archer.cape(c,r)
 else if(k.cape==='indigo')fit.cloak(c,r)
 legs(c,img,r.far,k,false);legs(c,img,r.near,k,true)
 arm(c,img,r,'left',k)
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 if(k.body==='assassin')joint(c,r.chest,()=>{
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
 arm(c,img,r,'right',k)
 if(k.body==='assassin') joint(c,r.chest,()=>detail(c,img,'scarf',566,918,.335,.325))
 fit.mantle(c,img,r,k.cape)
 joint(c,r.neck,()=>{if(k.head==='atlas')fit.cap(c,img,()=>head(c,img,r,id));else head(c,img,r,id)})
 hand(c,img,r,'left',k)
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
