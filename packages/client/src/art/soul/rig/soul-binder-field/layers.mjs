import {drawSoulCrown} from "../../../world/outfit-layers.ts"
import {sets} from './design.mjs'
const clips=new Map(sets.map(s=>[s.id,s.clip]))
export function hairClip(c,img,key,role='binder'){
 if(key==="crown"){drawSoulCrown(c);return}
 const box=clips.get(key)
 if(!box)return
 const [cx,cy,size]=role==='keeper'?[-52,-111,89]:role==='reaper'?[-56,-117,90]:[-50,-104,76]
 const scale=size/Math.max(box[2],box[3])
 c.save()
 c.translate(cx,cy)
 c.rotate(-.12)
 c.drawImage(img.clips,...box,-box[2]*scale/2,-box[3]*scale/2,box[2]*scale,box[3]*scale)
 c.restore()
}
import * as base from '../necromancer-rig/soul.mjs'
import {joint,brush} from '../../../../../../../previews/mage-folio/brush.mjs'
export const shaftBelowGrip=base.shaftBelowGrip
const rad=Math.PI/180
const dress=(img,slot)=>img.wear[slot]==='bud'?{...img,souls:img.green}:img
const turn=a=>Math.atan2(Math.sin(a*rad),Math.cos(a*rad))
const ink='#29191d'

// A bent fabric knee overlaps both bones. The boot opening is behind the
// trousers, and only its front lip is painted over the cloth.
export function thigh(c,img,b){
 const bud=img.wear.legs==='bud'
 const {p,g}=brush(c)
 joint(c,b.hip,()=>{
  const tone=bud?['#442626','#995d46','#814535','#482824']:['#31212a','#60424b','#49333f','#271d29']
  p('M-26 0 Q-5 -23 25 -1 L25 64 Q22 78 0 79 Q-25 78 -26 63Z',g(-29,38,29,38,...tone),ink,3)
  // The knee lies on the vertical axis of this bone. Correct the original
  // atlas tilt at the centre of the thigh instead of swinging the cuff away.
  c.clip(new Path2D('M-32 13 Q-25 -5 24 1 Q40 35 28 63 Q24 83 2 81 Q-33 82 -32 13Z'))
  c.rotate(.108)
  c.drawImage(bud?img.green:img.souls,475,843,285,377,-30,-13,71,103)
 },-90)
}
export function boot(c,img,b,near){
 const bud=img.wear.legs==='bud'
 const {p,g}=brush(c)
 const lean=turn(b.hip.a-b.knee.a)
 const roll=turn(b.ankle.a+90-b.knee.a)
 const cloth=bud?['#482824','#965941','#7d4534','#4c2822']:['#33212e','#63434c','#49313f','#2b1d28']
 // Close the outside of a deep bend with rounded fabric, under both creases.
 joint(c,b.knee,()=>{
  c.rotate(lean*.53)
  p('M-26 -7 Q-29 11 -17 16 Q-4 25 16 19 Q31 15 26 -9 Q20 -15 7 -13 Q-14 -12 -26 -7Z',
   g(-28,4,29,0,...cloth),null)
  p('M-26 -7 Q-29 11 -17 16 Q-4 25 16 19 Q31 15 26 -9',null,ink,2.7)
 },-90)
 // Upper calf and gathered trouser folds move with the knee, not the sole.
 joint(c,b.knee,()=>{
  c.rotate(lean*.39)
  p('M-23 -12 Q-31 -3 -24 7 L-26 11 Q-19 22 -1 24 Q17 25 25 16 L22 10 Q32 1 24 -10 Q13 -5 -4 -4 Q-14 -4 -23 -12Z',g(-30,2,30,2,...cloth),null)
  p('M-24 -6 Q-30 -1 -24 7 L-26 11 Q-19 22 -1 24 Q17 25 25 16 L22 10 Q31 2 25 -7',null,ink,2.6)
  p('M-26 -3 Q-11 7 12 3 Q-9 11 -25 4Z M25 3 Q16 13 -12 13 Q2 18 22 12Z','#28131c66',null)
  p('M-18 7 Q-7 11 6 9',null,bud?'#bd7954':'#795565',1.8)
 },-90)
 joint(c,b.knee,()=>{
  // Boot shaft extends into the ankle even on the planted heel of a deep cut.
  p('M-22 12 Q-2 18 22 12 Q21 38 26 58 Q22 79 -17 78 Q-31 74 -25 51Z',
    g(-25,37,25,38,'#392121','#875444','#724236','#422226'),ink,3)
  p('M-24 31 Q-5 40 24 30 L24 40 Q9 49 -24 39Z','#260e1966',null)
 },-90)
 // Use the vamp only. Do not carry any part of the unoccupied cuff in the toe.
 joint(c,b.ankle,()=>{
  c.clip(new Path2D('M-35 26 L-35 -2 Q-22 -21 -6 -23 Q12 -27 34 -17 L61 -3 V26Z'))
  if(bud)c.drawImage(img.green,891,985,323,201,-36,-36,near?86:93,61)
  else c.drawImage(img.souls,894,985,307,198,-36,-36,near?86:94,61)
 })
 joint(c,b.knee,()=>{
  c.translate(0,19)
  c.rotate(.18*roll)
  const trim=bud?['#6d391a','#e99d35','#fff3a6','#e49731','#7b411c']:['#502b24','#ab6a46','#b77a56','#895036','#4e2923']
  const face=bud?['#22301c','#566122','#7b8031','#505a1c','#2a2c15']:['#48251e','#85503c','#a26849','#75402e','#42211a']
  if(img.boots){
    const a=img.boots
    c.drawImage(a,near?0:a.width*.51,a.height*.49,a.width*.49,a.height*.3,-35,-10,70,38)
    return
   }
   if(!near)c.scale(-1,1)
  p('M-27 -7 Q-2 0 27 -7 L31 14 Q25 17 17 18 L12 12 L10 20 Q-12 23 -31 15Z',g(-32,0,32,0,...trim),ink,3)
  p('M-25 -2 Q-4 4 25 -2 L28 12 L19 15 L11 5 L7 16 Q-11 18 -28 12Z',g(-28,6,28,5,...face),null)
  p('M-25 -4 Q0 3 24 -4',null,bud?'#fff1a0':'#d99363',1.6)
  p('M-25 10 Q-7 15 8 12 L7 16 Q-11 18 -28 12Z M14 6 L24 -1 L27 11 L19 15Z','#220e173d',null)
 },-90)
}
export function cape(c,img,r){
 const bud=img.wear.body==='bud'
 joint(c,r.chest,()=>{
  c.translate(0,-92);c.rotate((-r.cape-.48*r.chest.a)*rad)
  if(bud)c.drawImage(img.green,825,50,416,365,-171,-19,224,170)
  else c.drawImage(img.souls,843,49,402,361,-174,-21,232,180)
 })
}
export function tunic(c,img){
 // Keep the belt at the waist. Shorten only the lower coat panels so that
 // the two bent legs remain legible when the torso leans into a strike.
 const bud=img.wear.body==='bud'
 if(img.coat){
    const a=img.coat
    c.save();c.clip(new Path2D('M-62 -104 H57 L50 -33 L77 46 H-82 L-58 -29Z'))
    c.drawImage(a,-97,-117,187,162);c.restore()
    return
   }
   const sheet=bud?img.green:img.souls
 const [x,y,w,split,end]=bud?[485,28,307,239,410]:[490,24,292,238,420]
 c.drawImage(sheet,x,y,w,split-y,-81,-111,151,109)
 c.drawImage(sheet,x,split-1,w,end-split+1,-81,-3,151,bud?47:49)
}
export function neckBack(c,img,r){
 // A closed hood has only its lining between the scarf and the portrait.
 joint(c,r.chest,()=>{
  const {p,g}=brush(c)
  c.translate(0,-119)
  if(img.wear.head!=='base'){
   p('M-54 4 Q-41 -27 2 -21 Q44 -17 50 3 L31 13 H-38Z',img.wear.body==='bud'?'#292d11':'#321727','#20141b',2)
   return
  }
  p('M-34 -24 H33 L34 14 H-34Z',g(0,-11,0,11,'#24111f','#462032','#2b1524'),null)
 })
}
export function collar(c,img,r){
 const bud=img.wear.body==='bud',closed=img.wear.head==='base'
 joint(c,r.chest,()=>{
  // Keep the lower edge on the shoulders. Raise the opening behind the jaw on open outfits.
  const lift=closed?9:bud?26:21
  if(bud)c.drawImage(img.green,15,507,416,242,-102,-115-lift,194,87+lift-3)
  else c.drawImage(img.souls,20,520,405,237,-101,-117-lift,190,90+lift-3)
  if(img.coat){
   // Use the original neckline ornament, clipped just inside the stole.
   const a=img.coat
   c.save()
   c.translate(-5,closed?-69:-78)
   c.clip(new Path2D('M-29 -14 Q0 -21 29 -14 L24 10 L0 23 L-24 10Z'))
   c.drawImage(a,a.width*.33,a.height*.15,a.width*.34,a.height*.22,-30,-20,60,44)
   c.restore()
  }
  if(closed||img.omitThroat)return
  const {p,g}=brush(c)
  c.translate(0,-119)
  // Trace each painted neckline in chest space. Its visible lip and the
  // base of the throat share a single seam, even during a torso twist.
  const throat=bud
   ?'M-29 4.5 Q-10 11 7 13.5 Q16 15 28 8 Q18 0 21 -28 H-22 Q-18 -5 -29 4.5Z'
   :'M-29 0 Q-8 9 8 12 Q18 13 28 9 Q18 0 21 -28 H-22 Q-18 -6 -29 0Z'
  p(throat,g(4,-8,-3,14,'#843b30','#c97750','#eda371','#ec9f71'),'#33191d',1.7)
 })
}
export function sleeve(c,img,b){
 if(img.wear.body!=='bud')return base.sleeve(c,img,b)
 joint(c,b.shoulder,()=>{c.rotate(-.25);c.drawImage(img.green,519,468,229,309,-31,-20,60,88)},-90)
}
export function bracer(c,img,b){
 joint(c,b.elbow,()=>{
  const {p,g}=brush(c)
  p('M-16 0Q0 -29 16 0L16 48H-16Z',g(-16,0,16,0,'#391f20','#744337','#4b2929'),ink,2.5)
  c.rotate(.075)
  c.drawImage(dress(img,'body').souls,945,470,202,309,-22,-14,47,62)
 },-90)
}
export function glove(c,img,item,b,near){
 if(!near)return base.glove(c,img,item)
 // The painted knuckles lie below and right of the wrist. Rotate about
 // the knuckles, so the back of the glove always overlaps the bracer.
 c.save()
 c.rotate((b.elbow.a-b.hand.a-59)*rad)
 c.drawImage(img.souls,126,920,224,228,-26,-32,54,55)
 c.restore()
}
export function hood(c,img,r,id,draw){
 // (G7.219) The player's own face and hair inside the same hood.
 if(img.own?.customHead){base.hood(c,img,r,'own',()=>img.own.customHead.front(c));return}
 // Only hair and ear from the bare head belong behind the hooded portrait.
 base.hood(c,img,r,id,()=>{
  brush(c).p('M-41 -28 L-21 -22 Q9 -3 38 6 L38 9 Q7 4 -26 -17 L-33 -22 L-40 -21Z','#28121d',null)
  c.clip(new Path2D('M-130 -185 H130 V-15 H-12 L-33 -25 Q-36 -26 -38 -24 Q-37 -14 -30 -8 Q-45 -12 -51 -19 L-51 4 H-130Z'))
  draw()
 })
}
export function bare(c,img){
 if(img.own?.customHead)img.own.customHead.front(c)
 else base.bare(c,img)
 hairClip(c,img,img.wear.head)
 img.own?.layers.head?.(c)
}
export const pivot={x:773,y:962,scale:shaftBelowGrip/(1523-962)}
export function weapon(c,img,r,item){
    if(img.custom?.(c,r,item))return
 if(item==='vessel'){
  c.save();c.rotate(((r.swing?.sway??r.fold*.75)-r.right.hand.a)*rad)
  if(img.wear.lantern==='bud')c.drawImage(img.hands,174,875,339,519,-32,4,64,99)
  else c.drawImage(img.gear,230,985,255,486,-27,3,54,103)
  c.restore();return
 }
 if(img.wear.scythe!=='bud')return base.weapon(c,img,r,item)
 c.save()
 {
  const {x,y,scale}=pivot
  const a=(r.swing?.angle??0)*rad
  const length=r.swing?Math.hypot(r.swing.sx,r.swing.sy):1
  const width=r.swing?-(Math.cos(a)*r.swing.bx+Math.sin(a)*r.swing.by):1
  const shear=r.swing?Math.sin(a)*r.swing.bx-Math.cos(a)*r.swing.by:0
  c.scale(scale,scale)
  c.save();c.scale(1,length)
  c.drawImage(img.hands,724,352,99,1180,724-x,352-y,99,1180)
  c.restore()
  // Blade projection follows the actual combo axes while the shaft stays round.
  // Show the unsharpened spine at grazing angles, even at zero projected width.
  if(Math.abs(width)<.33){
   c.save()
   c.globalAlpha=1-Math.abs(width)/.33
   c.beginPath()
   const project=(u,v)=>[(u-x)*width,(u-x)*shear+(v-y)*length]
   c.moveTo(...project(773,145))
   c.bezierCurveTo(...project(565,43),...project(196,178),...project(64,356))
   c.strokeStyle='#352330';c.lineWidth=16;c.stroke()
   c.strokeStyle='#efdfdc';c.lineWidth=8;c.stroke()
   c.restore()
  }
  c.save();c.transform(width,shear,0,length,0,0)
  c.drawImage(img.hands,52,42,674,332,52-x,42-y,674,332)
  c.restore()
  c.save()
  const rim=Math.sign(width||1)*Math.max(.34,Math.abs(width))
  c.transform(rim,shear,0,length,0,0)
  c.drawImage(img.hands,720,8,287,201,720-x,8-y,287,201)
  c.drawImage(img.hands,720,209,135,79,720-x,209-y,135,79)
  c.drawImage(img.hands,720,288,108,100,720-x,288-y,108,100)
  c.drawImage(img.hands,895,209,112,25,895-x,209-y,112,25)
  c.restore()
  c.save()
  c.translate((874-x)*rim,(874-x)*shear+(209-y)*length)
  c.rotate(((r.swing?.bell??r.fold)-r.left.hand.a)*rad)
  c.drawImage(img.hands,855,209,40,79,-19,0,40,79)
  c.drawImage(img.hands,830,288,100,100,-44,79,100,100)
  c.restore()
 }
 c.restore()
}
