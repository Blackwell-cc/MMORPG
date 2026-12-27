import {at, sizes, RAD, solve} from '../warrior-rig-v99/skeleton.mjs'
import {locomotion, profiles, scale} from '../warrior-gait-v99c/gait.mjs'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
import {joint, brush} from '../mage-folio/brush.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import * as fit from '../archer-a-rig/fitting.mjs'
import * as tailor from '../archer-a-rig/tailor.mjs'
import * as archer from '../archer-a-rig/kit.mjs'

export const screen=scale*.805
export const stride=profiles.walk.stride*scale
export const speed=stride/(profiles.walk.period/1000)
export const sets={
 assassin:{body:'assassin',cape:'wine',legs:'assassin',boots:'assassin',gloves:'assassin',head:'none',right:'dagger',left:'dagger'},
 warrior:{body:'armor',cape:'none',legs:'linen',boots:'leather',gloves:'steel',head:'none',right:'dagger',left:'dagger'},
 archer:{body:'forest',cape:'moss',legs:'grove',boots:'trail',gloves:'bark',head:'none',right:'dagger',left:'dagger'},
 mage:{body:'robe',cape:'indigo',legs:'dusk',boots:'inkboot',gloves:'ink',head:'atlas',right:'dagger',left:'dagger'}
}
export const options={
 body:['เสื้อ',{assassin:'ชุดหนัง Assassin',armor:'เกราะ Warrior',forest:'เสื้อ Archer',robe:'เสื้อ Mage'}],
 cape:['ผ้าคลุม',{wine:'แดงไวน์',none:'ถอด',moss:'เขียวมอส',indigo:'คราม'}],
 legs:['กางเกง',{assassin:'ผ้าดำ Assassin',linen:'Warrior',grove:'Archer',dusk:'Mage'}],
 boots:['รองเท้า',{assassin:'บูต Assassin',leather:'Warrior',trail:'Archer',inkboot:'Mage'}],
 gloves:['ถุงมือ',{assassin:'หนังดำ Assassin',steel:'Warrior',bark:'Archer',ink:'Mage',none:'ถอด'}],
 head:['หมวก',{none:'ถอด',atlas:'หมวก Mage'}],
 right:['มือขวา',{dagger:'มีดสั้น',none:'มือเปล่า'}],
 left:['มือซ้าย',{dagger:'มีดสั้น',none:'มือเปล่า'}]
}
const regions={
 torso:[103,28,294,386],cape:[465,44,325,370],upper:[962,65,192,306],
 fore:[138,474,181,285],right:[522,488,209,249],left:[917,484,214,253],
 thigh:[98,839,239,368],boot:[489,866,290,313],dagger:[905,831,241,375]
}
function sprite(c,img,key,x,y,width,height){c.drawImage(img.partsAtlas,...regions[key],x,y,width,height)}
function armPose(b,upper,fore,wrist){
 const shoulder={...b.shoulder,a:upper}
 const elbow=at(shoulder,sizes.upper,0,fore-upper)
 return {shoulder,elbow,hand:at(elbow,sizes.fore,0,wrist-fore)}
}
export function pose(ms,distance,walk,amount=walk?1:0){
 const idle=evaluate('idle',ms)
 const moving=locomotion('walk',distance)
 const step=distance/stride*Math.PI*2
 const blend=amount*amount*(3-2*amount)
 const mix=(a,b)=>a+(b-a)*blend
 const r=amount===0?idle:amount===1?moving:solve({
  x:mix(idle.root.x,moving.root.x),y:mix(idle.root.y,moving.root.y),
  lean:mix(idle.chest.a,moving.chest.a),nod:mix(idle.neck.a-idle.chest.a,moving.neck.a-moving.chest.a),
  near:['x','y','a'].map(k=>mix(idle.near.ankle[k],moving.near.ankle[k])),
  far:['x','y','a'].map(k=>mix(idle.far.ankle[k],moving.far.ankle[k]))
 })
 const breathe=Math.sin(ms/3700*Math.PI*2)
 const swing=Math.cos(step-.14)*amount,follow=Math.cos(step-.48)*amount
 r.right=armPose(r.right,116+15*swing,105+12*follow,0+10*follow)
 r.left=armPose(r.left,65-13*swing,71-11*follow,-4-8*follow)
 r.cape=-3*amount+2*Math.sin(step-.8)*amount+.35*breathe
 r.fold=5*Math.sin(step-1)*amount
 return r
}
function head(c,img){
 c.save()
 c.translate(-125,-166);c.scale(.31,.31);c.translate(-176,-24)
 c.clip(new Path2D('M176 24 H869 V491 L759 510 Q737 545 695 557 Q654 572 600 557 L494 532 L429 527 L385 542 L339 549 L176 546Z'))
 c.drawImage(img.approved,0,0);c.restore()
}
function legs(c,img,b,kit,near){
 if(kit.legs==='assassin')joint(c,b.hip,()=>sprite(c,img,'thigh',-30,-13,60,94),-90)
 else if(kit.legs==='linen')w.thigh(c,b,false,near)
 else tailor.trouser(c,b,kit.legs)
 if(kit.boots==='assassin'){
  joint(c,b.ankle,()=>sprite(c,img,'boot',-30,-69,near?86:92,91))
 }else if(kit.boots==='leather')w.boot(c,b,false,near)
 else tailor.boot(c,b,kit.boots,near)
}
function arm(c,img,r,key,k){
 const b=r[key],top=img.tailor[k.body]
 if(k.body==='assassin')joint(c,b.shoulder,()=>sprite(c,img,'upper',-25,-10,50,70),-90)
 else if(k.body==='armor')w.upperArm(c,b,false)
 else {
  fit.under(c,b)
  if(key==='left')fit.farSleeve(c,b,k.body==='forest')
  else if(top){top.right(c,r,true);top.right(c,r)}
 }
 if(k.gloves==='assassin')joint(c,b.elbow,()=>sprite(c,img,'fore',-23,-10,46,64),-90)
 else if(k.gloves==='steel')w.lowerArm(c,b,false)
 else tailor.sleeve(c,b,k.gloves)
}
function hand(c,img,r,key,k){
 const b=r[key],armed=k[key]==='dagger'
 joint(c,b.hand,()=>{
  if(armed)sprite(c,img,'dagger',-19,-32,66,105)
  if(k.gloves==='assassin')sprite(c,img,key,-24,-24,48,51)
 })
 if(k.gloves!=='assassin')tailor.fist(c,b,k.gloves,armed,key==='left')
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
export function draw(c,img,k,x,y,size,facing,r,showRig=false){
 c.save();c.translate(x,y);c.scale(size*facing,size);c.imageSmoothingQuality='high'
 c.drawImage(img.shadow,-171,-34,355,69)
 if(k.cape==='wine')joint(c,r.chest,()=>{
  c.rotate(r.cape*RAD);sprite(c,img,'cape',-151,-108,182,216)
 })
 else if(k.cape==='moss')archer.cape(c,r)
 else if(k.cape==='indigo')fit.cloak(c,r)
 legs(c,img,r.far,k,false);legs(c,img,r.near,k,true)
 arm(c,img,r,'left',k)
 hand(c,img,r,'left',k)
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 if(k.body==='assassin')joint(c,r.chest,()=>sprite(c,img,'torso',-73,-126,151,190))
 else if(k.body==='armor')joint(c,r.chest,()=>w.torso(c,img,false))
 else {
  const top=img.tailor[k.body]
  top.chest(c,r,true)
  joint(c,r.chest,()=>brush(c).p('M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z','#f2c7a6'))
  top.chest(c,r);fit.belt(c,r,k.body==='forest')
 }
 arm(c,img,r,'right',k)
 if(k.cape==='moss'||k.cape==='indigo')fit.mantle(c,img,r,k.cape)
 joint(c,r.neck,()=>{if(k.head==='atlas')fit.cap(c,img,()=>head(c,img));else head(c,img)})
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

