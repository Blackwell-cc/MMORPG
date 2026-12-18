import {at,sizes} from '../warrior-rig-v99/skeleton.mjs'
import {leatherCap} from './cap.mjs'
const swords=new Set([2,7,16])
// Still fitting study on the shared Warrior / Mage Folio rig. Slot keys are local.
import {pose} from '../mage-folio/motion.mjs'
import {head} from '../mage-folio/head.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import {joint,shape,gradient} from '../mage-b-fit/cutouts.mjs'
export const order=['head','body','legs','right-hand','left-hand']
export const presets=[[0,0,0,0,0],[0,3,1,2,4],[9,8,5,7,6],[9,3,5,10,4],[11,13,12,16,15]]
export const grip={
 16:{x:57,y:192,size:251,a:45,width:236},
 2:{x:100,y:282,size:247,a:47},
 7:{x:66,y:292,size:262,a:46},
 10:{x:128,y:219,size:313,a:-42}
}
function held(c,img,r,id,actor){
 joint(c,r.right.hand,()=>{
  if(id){
   const {x,y,size,a,width=362}=grip[id]
   c.save();if(swords.has(id)&&actor==='mage')c.scale(.83,.83);c.rotate(a*Math.PI/180);c.scale(size/width,size/width);c.drawImage(img[id],-x,-y);c.restore()
  }
  w.glove(c)
 })
}
function guard(c,img,r,id){
 joint(c,r.left.hand,()=>{
   w.glove(c)
   if(id>=14)c.drawImage(img[id],-49,-90,145,178)
   else if(id)c.drawImage(img[id],-38,-76,id===4?130:123,156)
 })
}
function leg(c,img,b,near,id){
 if(!id)return w.leg(c,b,false,near)
 const silk=id===5||id===12
 joint(c,b.hip,()=>{
  const form='M-25 -6 Q-18 -20 12 -17 Q25 -17 27 2 L30 46 Q37 75 25 85 Q-1 95 -26 79 Q-34 62 -28 49Z'
  shape(c,form,silk?'#ecd4ab':'#613720','#34232a',4)
  c.save();c.clip(new Path2D(form))
  if(id===12)c.drawImage(img[id],near?28:130,71,99,149,-33,-20,69,106)
  else c.drawImage(img[id],near?42:193,106,145,197,-36,-15,72,106)
  c.restore()
 },-90)
 w.boot(c,b,false,near)
 if(!silk)joint(c,b.knee,()=>{
   c.save();c.beginPath();c.ellipse(0,-3,23,21,0,0,2*Math.PI);c.clip()
   c.drawImage(img[id],near?68:237,222,110,99,-23,-24,46,42)
   c.restore()
 },-90)
}
function travelShirt(c,img){
 // A shoulder yoke bridges the two cut sleeves. The cloth shadows fall inside the seam.
 const front='M-49 -89 Q-48 -115 -22 -116 L26 -116 Q47 -110 49 -91 L43 -39 L59 30 Q13 49 -57 31 L-45 -25Z'
 shape(c,front,gradient(c,-49,-65,46,-54,'#b18268','#efd3b1','#f5dab7','#d09b75'),'#362027',3)
 c.save()
 c.clip(new Path2D('M-48 -95 Q-47 -109 -22 -115 L24 -115 Q47 -110 47 -90 Q39 -69 46 -36 L60 42 H-63 L-46 -31 Q-40 -70 -48 -95Z'))
 c.drawImage(img[13],-93,-155,195,203)
 c.restore()
 shape(c,'M-46 -105 Q-54 -79 -44 -59 L-41 -42 Q-51 -40 -52 -66Z','#b88e6b77',null)
 shape(c,'M-46 -104 Q-57 -78 -45 -54 M44 -100 Q36 -74 43 -54',null,'#925f46',2)
 shape(c,'M-43 -103 Q-49 -89 -46 -76',null,'#fff1d2',2.2)
}
// Overlapping rows run from the outer tip back towards the neck.
// Keep the backing under the entire collar rather than sampling empty icon space.
function riverMantle(c){
 const g=(...colors)=>gradient(c,0,-14,2,10,...colors)
 const scale=(x,y,a,k)=>{
   c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
   shape(c,'M-12 -9 Q-4 -16 10 -10 Q15 -2 8 7 Q2 15 -8 9 Q-14 4 -12 -9Z',
     g('#083f59','#0b7585','#34c4bc','#92ece1'),'#0c2938',2.25)
   shape(c,'M-10 -7 Q-4 -11 8 -7 L7 -2 Q-3 6 -9 4Z','#16627788',null)
   shape(c,'M-8 2 Q-6 10 3 8 Q-6 13 -9 6Z','#d7fffa',null)
   shape(c,'M-6 -3 L0 -6 L-3 0Z','#95fff2',null)
   c.restore()
 }
 shape(c,'M-36 14 Q-27 -21 -3 -26 Q17 -33 36 -28 L31 -4 Q12 18 -23 22Z','#14536a','#102334',3)
 for(const [x,y,a,k] of [
   [-27,14,.85,.84],[-12,15,.54,.87],[5,13,.32,.91],[21,8,.13,.82],
   [-19,3,.87,.88],[-3,1,.57,.94],[14,-2,.39,.9],[26,-7,.27,.72],
   [-9,-10,.86,.82],[6,-12,.52,.9],[21,-16,.3,.84]
 ])scale(x,y,a,k)
 shape(c,'M-19 -11 Q-6 -31 32 -31 L32 -20 Q5 -26 -19 -11Z',
   gradient(c,-21,-20,34,-23,'#06687b','#65ddd2','#277786'),'#102638',2.7)
 shape(c,'M-10 -20 Q8 -29 26 -28',null,'#a2fff1',1.9)
}
function torso(c,img,r,id){
 joint(c,r.chest,()=>{
  if(!id)return w.torso(c,img,false)
  if(id===13)return travelShirt(c,img)
  const red=id===8
  const path=red?'M-52 -98 L-47 -136 L52 -135 L55 -78 L48 -35 L78 36 L59 51 L4 36 L-5 52 L-71 40 L-51 -30Z':
   'M-48 -107 L-39 -140 H43 L53 -98 L47 -31 L63 30 L4 47 L-63 36 L-46 -33Z'
  c.save();c.clip(new Path2D(path))
  c.drawImage(img[id],red?-92:-97,red?-139:-168,red?194:204,red?202:216)
  c.restore()
 })
}
// The elbow is under the sleeve. The upper and lower pieces overlap by 17 art pixels.
// Shoulder and cuff panels travel with the upper arm, never with the wrist.
const palettes={
 13:['#956446','#d8a978','#ffe4be','#f0c899','#b27b58'],
 3:['#09243b','#11616b','#3aafb0','#176379','#102e45'],
 8:['#441421','#852730','#bb4138','#8c222b','#52182a']
}
function forearm(c,b,id){
 joint(c,b.elbow,()=>{
   shape(c,'M-13 -17 Q-19 0 -12 17 L44 16 L46 -17Z',gradient(c,0,-18,0,19,'#592c23','#975638','#673224','#3c2022'))
   shape(c,'M22 -17 Q25 0 21 17 L32 18 Q36 0 32 -18Z',gradient(c,0,-17,0,17,'#80501e','#ffdb89','#a96a39','#69371f'),'#3b211b',2.5)
   shape(c,'M1 -12 L18 -11 L19 -6 L5 -6Z','#ffb47877',null)
 })
}
// One smooth shoulder line and an elliptical turned hem, no square elbow socket.
function sleeve(c,b,id){
 joint(c,b.shoulder,()=>{
   const cloth=gradient(c,-29,0,29,0,...palettes[id])
   shape(c,'M-26 -3 Q-25 -26 -4 -26 Q22 -25 25 -5 L25 31 Q30 45 23 61 Q4 55 -23 63 Q-31 53 -26 23Z',cloth)
   shape(c,'M-22 4 Q-19 -19 -2 -20 Q-13 -12 -12 10 L-19 37 L-20 16Z','#fff1bf45',null)
   shape(c,'M-23 40 Q0 47 15 34 L12 42 L23 39 L25 48 L-23 53Z','#1b122139',null)
   shape(c,'M-26 51 Q-7 42 25 49 L25 61 Q-3 55 -25 64Z',
     id===13?gradient(c,-24,54,20,54,'#ae7659','#fbe1b7','#e1b689','#a87254'):gradient(c,-25,55,22,55,'#97552e','#fce98a','#d5913c','#995734'),'#3c2223',2.7)
   shape(c,'M-21 53 Q0 46 21 52',null,'#fff4cead',1.7)
 },-90)
}
function mantle(c,img,b,id,near){
 if(id===13)return
 joint(c,b.shoulder,()=>{
   c.save();if(!near)c.scale(-1,1)
   if(id===8){
     c.clip(new Path2D('M-45 4 L-29 -12 L-32 -24 L-6 -35 L42 -31 L36 -3 L21 20 L8 11 L-3 27 L-9 15 L-25 29 L-23 15 L-43 22 L-35 7Z'))
     c.drawImage(img[id],7,28,151,124,-49,-41,96,76)
   }else{
     riverMantle(c)
   }
   c.restore()
 },-90)
}
// Hands face the same way as the wearer. Only the whole rig is mirrored.
export function ready(kit,actor){
 const [,,,right,left]=kit
 const k={head:'none',fashion:'none','right-hand':right===10?'staff':'blade','left-hand':'shield'}
 const r=pose(k,{mode:'idle',ms:0})
 if(swords.has(right)){
   const warrior=actor==='warrior'
   const arm=(origin,a,e,h)=>{
     const shoulder={...origin,a}
     const elbow=at(shoulder,sizes.upper,0,e-a)
     const hand=at(elbow,sizes.fore,0,h-e)
     return {shoulder,elbow,hand}
   }
   r.right=warrior?arm(r.right.shoulder,113,44,17):arm(r.right.shoulder,118,54,23)
   if(left)r.left=arm(r.left.shoulder,76,12,-6)
 }
 return {r,k}
}
export function draw(c,img,actor,kit,side=1){
 const [hat,body,pants,right,left]=kit
 const {r,k}=ready(kit,actor)
 c.save()
 const z=Math.min(c.canvas.width/470,c.canvas.height/549)
 c.translate(c.canvas.width/2+side*z*(right===10?30:-32),c.canvas.height*.935)
 c.scale(side*z,z)
 c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 c.drawImage(img.shadow,-171,-34,355,69)
 leg(c,img,r.far,false,pants);leg(c,img,r.near,true,pants)
 if(body){
   for(const b of [r.left,r.right]){
     forearm(c,b,body);sleeve(c,b,body)
   }
   mantle(c,img,r.left,body,false)
 }else w.armParts(c,r.left,false)
 torso(c,img,r,body)
 if(body)mantle(c,img,r.right,body,true)
 joint(c,r.neck,()=>{
  head(c,img,actor,k,r)
  if(hat===9)c.drawImage(img[hat],-97,-209,205,159)
  if(hat===11)leatherCap(c)
 })
 guard(c,img,r,left)
 if(!body)w.armParts(c,r.right,false)
 held(c,img,r,right,actor)
 c.restore()
}
