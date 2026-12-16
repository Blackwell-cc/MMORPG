import {joint,shape,gradient} from '../mage-b-fit/cutouts.mjs'
import * as warrior from '../warrior-rig-v99b/wardrobe.mjs'
import {bones} from '../mage-b-fit/rig.mjs'
import {head} from './head.mjs'
import {tunic,stole,boots,hand,staff} from './kit.mjs'
import {ink} from './brush.mjs'
const draw=(c,d,fill,edge=ink,w=3.9)=>shape(c,d,fill,edge,w)
function cloak(c,r){
 joint(c,r.neck,()=>{
   const violet=gradient(c,-95,95,86,155,'#686190','#403a60','#29233f','#453f66','#5b5685')
   draw(c,'M-52 38 Q-63 85 -114 164 Q-134 183 -102 200 L-95 178 L-56 174 Q11 167 54 190 L72 178 L99 199 Q121 173 108 161 Q81 114 59 47Z',violet)
   draw(c,'M-55 64 Q-74 124 -106 157 L-98 184 Q-89 142 -65 115 L-74 164 L0 156 L75 178 L72 140 L91 158 L53 65Z','#231b35aa',null)
   draw(c,'M-116 166 Q-111 179 -104 184 L-94 155 M84 171 L98 183 L108 165',null,'#dbab72',5)
 },r.cape*1.15-r.neck.a+r.chest.a*.27)
}
function leg(c,b,near){
 const dx=b.ankle.x+(near?8:-6)-b.hip.x, dy=b.ankle.y-b.hip.y-60
 const q=(b.knee.x-b.hip.x-dx)*.1
 joint(c,{...b.hip,a:0},()=>{
   c.translate(dx,dy)
   const u=-dx
   draw(c,`M${u-27} ${-dy-8} Q${u-6} ${-dy-29} ${u+29} ${-dy-6} L${28+q} -23 Q35 -11 27 2 Q22 11 -24 6 Q-37 -3 ${q-28} -17Z`,gradient(c,-24,-37,28,-11,'#382436','#62444c','#533b45','#33212f'))
   draw(c,'M-18 -20 L-6 -9 L16 -15 L3 -6 L-18 -6Z','#37243799',null)
   draw(c,'M-18 -17 L-12 -7 L-19 -10Z M16 -18 L13 -30 L19 -20Z','#ca87703d',null)
 })
 boots(c,b,near)
}
function sleeve(c,b){
 const cream=()=>gradient(c,5,-19,5,20,'#fff9ea','#ffe6cb','#dab89b','#916859')
 joint(c,b.shoulder,()=>{
   draw(c,'M1 -16 Q-5 -9 -4 3 Q-3 14 2 18 L49 19 Q71 16 66 -6 Q65 -20 48 -20Z',cream())
   draw(c,'M15 20 Q21 8 35 4 Q27 10 26 19Z','#b88769',null)
 })
 joint(c,b.elbow,()=>{
   draw(c,'M1 -16 L40 -15 L40 15 L-2 15Z',gradient(c,5,-15,3,16,'#ffdbb6','#ed9976'))
   draw(c,'M-11 -20 Q-5 -24 8 -23 Q16 -21 13 0 Q15 17 10 22 Q-1 26 -13 21 Q-5 4 -11 -20Z',cream(),ink,3.2)
   draw(c,'M-7 14 Q0 16 11 13 L10 19 Q-1 22 -9 19Z','#dab189',null)
   draw(c,'M22 -16 Q35 -19 42 -14 L45 13 Q28 19 21 16 Q26 2 22 -16Z',gradient(c,29,-16,24,14,'#90624a','#56343a','#352032'))
   draw(c,'M26 -15 Q30 0 26 16',null,'#b77949',3)
 })
}
export function mage(c,img,r,x,y,scale,side=1,armor=0,show=false){
 c.save();c.translate(x,y);c.scale(side*scale,scale);c.lineCap=c.lineJoin='round'
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
 if(img.shadow)c.drawImage(img.shadow,-171,-34,355,69)
 const coat=!(armor&2)
 const limbs=b=>coat?sleeve(c,b):warrior.armParts(c,b,false)
 if(coat)cloak(c,r)
 for(const b of [r.far,r.near]){
   if(armor&4)warrior.leg(c,b,false,b===r.near)
   else leg(c,b,b===r.near)
 }
 joint(c,r.neck,()=>draw(c,'M-19 -13 L-19 14 L23 16 L22 -10Z','#a85e49',ink,2))
 limbs(r.left)
 if(coat)tunic(c,r)
 else joint(c,r.chest,()=>warrior.torso(c,img,false))
 joint(c,r.left.hand,()=>hand(c,false))
 limbs(r.right)
 if(coat)stole(c,r)
 joint(c,r.neck,()=>head(c,!(armor&1),r.blink??0))
 staff(c,r.right.hand,r.projection)
 if(show)bones(c,{...r,orb:r.crystal,base:r.butt})
 c.restore()
}