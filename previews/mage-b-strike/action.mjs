// One local visual action, measured in milliseconds. No damage, collision or FX.
import {solve,at} from '../warrior-rig-v99/skeleton.mjs'
import {pose,paint,screen} from '../mage-b-fit/rig.mjs'
import {joint,sample,gradient} from '../mage-b-fit/cutouts.mjs'
export {screen}
export const timing={start:0,drive:200,release:350,follow:450,end:900}
export const staffB={center:[-3.2,-84.5],heel:[6.6,201.8],radius:17.6}
const slope=(staffB.heel[0]-staffB.center[0])/(staffB.heel[1]-staffB.center[1])
const idle=pose('mage',0,false,0,0)
const wrap=a=>a<0?a+360:a
// t, root x,y, lean, world head pitch, clavicle projection x/y, upper and
// forearm headings, prop orientation, grip travel, book yaw, trailing cloth
const rest=[0,-151,idle.chest.a,idle.neck.a,0,0,idle.right.shoulder.a,wrap(idle.right.elbow.a),idle.right.hand.a,0,0,.08]
const keys=[
 [0,...rest],
 [60, -4,-144,-4, 1, -2,2, 120,209,-11,  12, -5, .21],
 [130,-13,-138,-9,-2, -4,1, 153,244,-24, 75,-10, .9],
 [200,-13,-145,-10,-4,-1,0, 187,272,-23,122,-15,1.15],
 [235,-8,-148,-7,-3,  3,4, 205,286,-17,129,-13, .9],
 [267, 2,-143,-1, 0, 12,9, 247,314, -5,130, -7,.67],
 [300,14,-137, 8, 3, 28,15,311,350, 28,130, 4,-.3],
 [333,22,-133,14, 4, 45,17,347,366, 75,130,11,-1.2],
 [350,24,-132,15, 4, 50,18,352,368, 92,130,14,-1.4],
 [375,25,-132,16, 5, 50,17,356,373, 97,130,16,-1.5],
 [450,23,-134,14, 6, 44, 9,373,388,112,126,16,-1.15],
 [515,18,-137,11, 5, 31, 4,384,398,110,120,13,-.5],
 [595,10,-140, 6, 3, 17, 2,416,443, 92,107, 7,.33],
 [680, 1,-137, 1, 1,  2, 0,457,507, 56, 65,-2,.64],
 [725,-3,-142,-2,-1,0,0,472,541,25,34,-4,.55],
 [760,-3,-145,-3,-2, -1,-1,479,557,  6, 15,-5, .31],
 [824,-1,-151,-2,-2,  0, 0,475,564, -4,  3,-2, .02],
 [900,...rest.map((n,i)=>i===6||i===7?n+360:n)]
]
// Monotone cubics keep key poses exact. No overshoot at the turnaround.
function sampleKeys(ms){
  let j=0
  while(j<keys.length-2&&ms>keys[j+1][0])j++
  const a=keys[j],b=keys[j+1],span=b[0]-a[0],u=(ms-a[0])/span
  const slopeAt=(i,k)=>{
    if(i===0||i===keys.length-1)return 0
    const a=keys[i-1],b=keys[i],c=keys[i+1]
    const s=(b[k]-a[k])/(b[0]-a[0]),v=(c[k]-b[k])/(c[0]-b[0])
    return s*v>0?2*s*v/(s+v):0
  }
  return a.map((v,k)=>v+(b[k]-v)*u*u*(3-2*u)+span*u*(1-u)*((1-u)*slopeAt(j,k)-u*slopeAt(j+1,k)))
}
function step(t){
  const out=t<540
  const k=Math.min(1,Math.max(0,out?(t-156)/144:(t-556)/174))
  const f=k*k*(3-2*k)
  return [51+39*(out?f:1-f),-24-13*Math.sin(f*Math.PI),-6*Math.sin(f*Math.PI*2)]
}
export function socket(hand,travel){
  const point=([x,y])=>at(hand,x-slope*travel,y-travel)
  const orb=point(staffB.center),base=point(staffB.heel)
  const d=Math.hypot(orb.x-base.x,orb.y-base.y)
  const unit={x:(orb.x-base.x)/d,y:(orb.y-base.y)/d}
  return {orb,base,tip:{x:orb.x+staffB.radius*unit.x,y:orb.y+staffB.radius*unit.y},unit}
}
export function strike(ms,wardrobe=0){
  if(!Number.isFinite(ms))throw TypeError('Expected local milliseconds')
  const r=pose('mage',wardrobe&7,false,0,0)
  if(ms<=0||ms>=timing.end)return {...r,...socket(r.right.hand,0),travel:0}
  const [,x,y,lean,pitch,dx,dy,upper,fore,yaw,travel,hold,wind]=sampleKeys(ms)
  const skeleton=solve({x,y,lean,nod:pitch-lean,far:step(ms),
    arm:[upper-lean,fore-upper,yaw-lean],off:[r.left.shoulder.a-lean-.38*hold,r.left.elbow.a-r.left.shoulder.a+.42*hold,hold]})
  for(const j of Object.values(skeleton.right)){j.x+=dx;j.y+=dy}
  for(const j of Object.values(skeleton.left)){j.x-=dx*.45;j.y-=dy*.22}
  Object.assign(r,skeleton,{travel,sway:wind,cloth:wind})
  return Object.assign(r,socket(r.right.hand,travel))
}
// Resolve a crossing even if playback steps over the key. Scrubbing and stills
// simply sample strike() and do not emit cues. No offsets are taken from a hand.
export function releaseBetween(previous,now,face=1,mask=0){
  if(previous>=timing.release||now<timing.release)return null
  const r=strike(timing.release,mask)
  return {ms:timing.release,x:face*r.tip.x,y:r.tip.y,dx:face*r.unit.x,dy:r.unit.y}
}
const tipArea='M150 482 L245 480 L281 477 L310 486 L343 515 L349 631 L305 653 L211 653Z'
const gripArea='M208 725 L301 725 Q328 728 331 765 Q343 823 322 852 L292 855 L292 857 L230 858Z'
const lowerArea='M240 1326 L323 1326 L323 1406 L254 1415Z'
// Rigid shaft in the prop's own basis, using the same B artwork. Expose
// only the patch formerly under the glove while the grip slides.
function sliding(c,img,r){
  joint(c,r.right.hand,()=>{
    c.save();c.translate(-slope*r.travel,-r.travel)
    c.save();c.rotate(-Math.atan(slope))
    c.fillStyle=gradient(c,-9,0,7.5,0,'#2b1820','#593630','#805041','#633930','#2d1920')
    c.fillRect(-9,-47.5,16.5,230)
    c.fillStyle='#ffe4b63b';c.fillRect(-4.2,-46,1.1,227)
    c.restore()
    sample(c,img.source,tipArea,274,790,.3375)
    sample(c,img.source,lowerArea,274,790,.3375)
    c.restore()
    sample(c,img.source,gripArea,274,790,.3375)
  })
}
export function draw(c,img,r,x,y,scale=1,facing=1,shadow=true){
  c.save();c.translate(x,y);c.scale(scale*facing,scale)
  if(shadow)c.drawImage(img.shadow,-171+r.root.x*.2,-34,355,69)
  if(!r.travel)paint(c,img,r)
  else{
    // Fold the sleeve under the mantle as it comes back in. Project the
    // leading arm in front of the collar only when it leaves the torso.
    for(const id of ['lining','legFar','legNear','sleeveFar','torso'])paint(c,img,r,id)
    const front=Math.min(1,Math.max(0,(r.travel-50)/56))
    if(front<1)paint(c,img,r,'sleeveNear')
    for(const id of ['collar','face','head','left'])paint(c,img,r,id)
    if(front>0){c.save();c.globalAlpha*=front;paint(c,img,r,'sleeveNear');c.restore()}
    sliding(c,img,r)
  }
  c.restore()
}
