// Still fitting study on the shared Warrior / Mage Folio rig. Slot keys are local.
import {pose} from '../mage-folio/motion.mjs'
import {head} from '../mage-folio/head.mjs'
import * as w from '../warrior-rig-v99b/wardrobe.mjs'
import {joint,shape,gradient} from '../mage-b-fit/cutouts.mjs'
export const order=['head','body','legs','right-hand','left-hand']
export const presets=[[0,0,0,0,0],[0,3,1,2,4],[9,8,5,7,6],[9,3,5,10,4],[11,13,12,16,15]]
const grip={
 16:{x:57,y:192,size:183,a:49,width:236},
 2:{x:100,y:282,size:175,a:46},
 7:{x:66,y:292,size:180,a:46},
 10:{x:128,y:219,size:313,a:-42}
}
function held(c,img,r,id){
 joint(c,r.right.hand,()=>{
  if(id){
   const {x,y,size,a,width=362}=grip[id]
   c.save();if(id!==10){c.scale(-1,1);c.rotate(-9*Math.PI/180)}c.rotate(a*Math.PI/180);c.scale(size/width,size/width);c.drawImage(img[id],-x,-y);c.restore()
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
function torso(c,img,r,id){
 joint(c,r.chest,()=>{
  if(!id)return w.torso(c,img,false)
  if(id===13){c.drawImage(img[id],-93,-155,195,203);return}
  const red=id===8
  const path=red?'M-52 -98 L-47 -136 L52 -135 L55 -78 L48 -35 L78 36 L59 51 L4 36 L-5 52 L-71 40 L-51 -30Z':
   'M-48 -107 L-39 -140 H43 L53 -98 L47 -31 L63 30 L4 47 L-63 36 L-46 -33Z'
  c.save();c.clip(new Path2D(path))
  c.drawImage(img[id],red?-92:-97,red?-139:-168,red?194:204,red?202:216)
  c.restore()
 })
}
function arm(c,img,b,id,near){
 if(!id)return w.armParts(c,b,false)
 const red=id===8
 joint(c,b.shoulder,()=>{
  const shirt=id===13?['#936b5a','#fae0c1','#c99977']:red?['#441723','#9e3330','#702329']:['#112a36','#347981','#114252']
  const panel='M-24 5 Q-23 -25 3 -25 Q25 -21 24 5 L22 55 Q0 65 -22 54Z'
  shape(c,panel,gradient(c,-23,0,24,0,...shirt))
  shape(c,'M-22 39 Q-4 47 21 39 L22 48 Q0 55 -22 48Z','#dfae62')
 },-90)
 joint(c,b.elbow,()=>{
  shape(c,'M-14 -19 Q-20 0 -12 18 L43 18 L45 -17Z',gradient(c,0,-19,0,19,'#4b2920','#956043','#452323'))
  shape(c,'M22 -21 Q26 1 21 21 L29 22 Q34 1 31 -21Z','#f3ba67')
 })
 joint(c,b.shoulder,()=>{
  const edge=near?0:1
  c.save();if(edge)c.scale(-1,1)
  const trim=red?'M-45 4 L-19 -19 L-31 -23 L1 -35 L39 -26 L26 -3 L14 19 L4 10 L-22 28 L-22 14 L-37 20 L-29 6Z':
    'M-38 18 Q-45 -27 26 -26 L35 -3 Q11 23 -38 25Z'
  c.clip(new Path2D(trim))
  if(id===13)c.drawImage(img[id],29,48,71,86,-36,-30,78,72)
  else if(red)c.drawImage(img[id],13,36,138,119,-48,-39,90,76)
  else c.drawImage(img[id],25,104,111,93,-41,-29,78,58)
  c.restore()
 },-90)
}
export function draw(c,img,actor,kit,side=1){
 const [hat,body,pants,right,left]=kit
 const k={head:'none',fashion:'none','right-hand':right===10?'staff':'blade','left-hand':'shield'}
 const r=pose(k,{mode:'idle',ms:0})
 c.save();c.translate(c.canvas.width/2+side*c.canvas.width*.065,c.canvas.height*.935)
 const z=Math.min(c.canvas.width/470,c.canvas.height/549);c.scale(side*z,z)
 c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high'
 c.drawImage(img.shadow,-171,-34,355,69)
 leg(c,img,r.far,false,pants);leg(c,img,r.near,true,pants)
 arm(c,img,r.left,body,false);torso(c,img,r,body)
 joint(c,r.neck,()=>{
  head(c,img,actor,k,r)
  if(hat===9)c.drawImage(img[hat],-97,-209,205,159)
  if(hat===11){
    c.save()
    c.clip(new Path2D('M-140 -235 H153 V-82 L79 -83 Q15 -96 -6 -70 L-39 -61 L-45 6 H-140Z'))
    c.drawImage(img[hat],-150,-223,283,230)
    c.restore()
  }
 })
 guard(c,img,r,left)
 arm(c,img,r.right,body,true);held(c,img,r,right)
 c.restore()
}
