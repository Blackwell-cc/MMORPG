import {joint,shape,gradient} from '../mage-b-fit/cutouts.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import {bones} from '../mage-b-fit/rig.mjs'
import {staff,hand} from '../mage-prism/kit.mjs'
import {head} from './head.mjs'
import {tunic,stole,grimoire} from './kit.mjs'
import {brush,ink} from './brush.mjs'
import {pose} from './motion.mjs'
export * from './motion.mjs'
const line=(c,d,fill,edge=ink,w=3.9)=>shape(c,d,fill,edge,w)
function cloak(c,r){
 joint(c,r.neck,()=>{
   const violet=gradient(c,-95,95,86,155,'#5b608e','#373963','#232441','#36375e','#484c80')
   line(c,'M-52 38 Q-63 85 -114 164 Q-134 183 -102 200 L-95 178 L-56 174 Q11 167 54 190 L72 178 L99 199 Q121 173 108 161 Q81 114 59 47Z',violet)
   line(c,'M-55 64 Q-74 124 -106 157 L-98 184 Q-89 142 -65 115 L-74 164 L0 156 L75 178 L72 140 L91 158 L53 65Z','#231b35aa',null)
   line(c,'M-116 166 Q-111 179 -104 184 L-94 155 M84 171 L98 183 L108 165',null,'#dbab72',5)
 },r.cape*1.15-r.neck.a+r.chest.a*.27)
}

function leg(c,b,near,kind){
 if(kind==='linen'||kind==='wolf')return w.leg(c,b,kind==='wolf',near)
 const {p,f,g}=brush(c)
 joint(c,b.hip,()=>{
   p('M-24 -6 Q-18 -21 5 -22 Q30 -22 29 -2 L29 47 Q35 61 25 80 Q3 88 -24 80 Q-33 74 -29 52Z',kind==='umber'?g(-24,0,29,8,'#352535','#64434b','#573946','#322134'):g(-30,0,29,5,'#393343','#817987','#62596c','#3d3447'))
   f('M-28 36 Q-9 58 18 46 L0 54 L20 63 L-20 58 L-24 68 L-28 51Z','#160e2066')
   f('M21 29 L26 49 L15 43Z','#e9b49155')
 },-90)
 w.boot(c,b,false,near)
}
function shirt(c,r){
 const {p,g}=brush(c)
 joint(c,r.chest,()=>{
   p('M-48 -104 Q-13 -129 46 -109 L43 -51 L55 13 Q0 34 -53 14 L-42 -41Z',g(-45,-65,54,-62,'#8e6d62','#eed6bb','#fff1db','#c8a486'))
   p('M-22 -110 Q6 -71 31 -115 L24 -123 L-13 -119Z','#523546')
   p('M-48 -24 Q-20 -17 49 -24 L51 -11 Q0 -5 -49 -11Z','#70432f')
 })
}
function sleeve(c,b,kind,holding=false){
 if(kind==='armor'||kind==='wolf')return w.armParts(c,b,kind==='wolf')
 const {p,f,ivory,g,hide,brass}=brush(c)
 joint(c,b.shoulder,()=>{
   p('M-3 -20 Q-22 -13 -14 8 Q-7 19 10 21 L47 20 Q65 14 64 -6 Q61 -21 45 -21Z',ivory(22,-26,22,25))
   f('M14 18 Q23 10 38 1 L29 17Z','#be8869a0')
 })
 if(b.cover)return
 joint(c,b.elbow,()=>{
   if(holding)c.scale(1,.84)
   p('M-10 -20 Q0 -21 8 -18 L38 -20 Q44 2 38 19 L-1 20 Q-13 16 -14 9 Q-8 0 -10 -20Z',ivory(15,-26,21,22))
   f('M-1 16 Q4 6 20 -5 L10 15Z','#b8806694')
   p('M18 -20 Q31 -25 43 -18 L44 18 Q30 23 18 22 Q24 6 18 -20Z',hide(22,-22,30,21),ink,3.4)
   if(kind==='robe'){
     p('M9 -24 Q15 -25 23 -22 Q31 1 24 22 L9 24 Q16 2 9 -24Z',g(15,-18,21,20,'#26234a','#4c548e','#292851'),ink,3)
     p('M12 -21 Q18 0 12 21',null,brass(13,-22,15,22),3.5)
   }
 })
}
function item(c,img,r,k,drawHand=w.glove){
 if(k==='book')return grimoire(c,r.left)
 joint(c,r.left.hand,()=>{
   if(k==='none')return drawHand(c,false)
   // A bare supporting hand holds the shield from behind its face.
   if(drawHand!==w.glove){drawHand(c);w.shield(c,img,k==='wolf',()=>{})}
   else w.shield(c,img,k==='wolf')
 })
}
// Gear drives just one set of painters. Only the portrait varies by wearer.
export function draw(c,img,actor,kit,r,x,y,size,side=1,guide=false){
 c.save();c.translate(x,y);c.scale(size*side,size)
 c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 if(img.shadow)c.drawImage(img.shadow,-171,-34,355,69)
 const layers=img.outfit03
 const drawHand=layers?.hand ? layers.hand : w.glove
 const leftHand=layers?.hand ? (c,holding=true)=>layers.hand(c,'left',holding) : w.glove
 const robe=!layers?.chest&&kit.body==='robe'
 if(robe)cloak(c,r)
 if(img.customHead)joint(c,r.neck,()=>img.customHead.back(c))
 if(layers?.legs)layers.legs(c,r)
 else{leg(c,r.far,false,kit.legs);leg(c,r.near,true,kit.legs)}
 if(layers?.arm)layers.arm(c,r,'left')
 else sleeve(c,r.left,kit.body,kit['left-hand']==='book')
 if(layers?.chest)layers.chest(c,r)
 else if(robe)tunic(c,r)
 else if(kit.body==='none')shirt(c,r)
 else joint(c,r.chest,()=>w.torso(c,img,kit.body==='wolf'))
 if(robe){sleeve(c,r.right,kit.body);stole(c,r)}
 joint(c,r.neck,()=>{
   head(c,img,actor,layers?.head?{...kit,head:'none'}:kit,r)
   layers?.head?.(c)
 })
 if(actor==='warrior'&&layers?.shield&&kit['left-hand']!=='none'){
   item(c,img,r,'none',c=>leftHand(c,true))
   layers.shield(c,r)
 }else if(actor==='mage'&&layers?.book&&r.left.cover)layers.book(c,r.left)
 else item(c,img,r,kit['left-hand'],leftHand)
 if(layers?.arm)layers.arm(c,r,'right')
 else if(!robe)sleeve(c,r.right,kit.body)
 const k=kit['right-hand']
 if(actor==='warrior'&&layers?.sword&&k!=='none'){
   layers.sword(c,r)
   joint(c,r.right.hand,()=>drawHand(c),layers.gripAngle)
 }else if(actor==='mage'&&layers?.staff){
   joint(c,r.right.hand,()=>{
     c.save();c.scale(1,r.projection??1);layers.staff(c);c.restore();hand(c,true)
   })
 }else if(k==='staff')staff(c,r.right.hand,r.projection)
 else joint(c,r.right.hand,()=>k==='none'?drawHand(c,'right',false):w.sword(c,k==='wolf',drawHand))
 if(guide)bones(c,{...r,orb:r.crystal,base:r.butt})
 c.restore()
}
export function actor(c,img,id,kit,state,x,y,size,side=1){
 const r=pose(kit,state)
 draw(c,img,id,kit,r,x,y,size,side,state.guide)
 return r
}
