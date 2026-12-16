import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {rig as m,source,project,img,createCanvas,loadImage} from './io.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
import {sizes} from '../warrior-rig-v99/skeleton.mjs'
import {scale} from '../warrior-gait-v99c/gait.mjs'
import {dress} from '../warrior-rig-v99b/wardrobe.mjs'
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const near=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' != '+b)
const meta=JSON.parse(readFileSync(source+'manifest.json'))
assert.equal(meta.ownerDecision.sha256,hash(source+meta.ownerDecision.source))
assert.equal(meta.status,'proposal')
near(m.screen,cameraScale(100)*scale)
const [w,h]=meta.cell
const ctx=()=>createCanvas(w,h).getContext('2d')
const pack=ctx()
for(const {file,sha256}of [...meta.layers,meta.composite]){
  assert.equal(hash(source+file),sha256)
  const a=await loadImage(source+file)
  assert.deepEqual([a.width,a.height],meta.cell)
  if(file!==meta.composite.file)pack.drawImage(a,0,0)
}
const whole=ctx();whole.drawImage(await loadImage(source+'idle.png'),0,0)
const rgba=c=>c.getImageData(0,0,w,h).data
const orig=rgba(whole),rebuilt=rgba(pack)
let drift=0
for(let i=0;i<orig.length;i+=4)if(Math.abs(orig[i+3]-rebuilt[i+3])>2||
  (orig[i+3]===255&&Math.abs(orig[i]-rebuilt[i])>3))drift++
assert.ok(drift<50,'reassembled layers diverged: '+drift)
console.log('PASS approved source hash, 11 aligned layers and camera')
function foot(b,width,isFar){
  const a=b.ankle.a*Math.PI/180
  let high=-Infinity
  for(let k=0;k<=160;k++){
    const t=k/160,u=1-t
    const x=-30*u**3-60*t*u*u+3*(width-16)*t*t*u+(width-1)*t**3
    high=Math.max(high,x*Math.sin(a)+(16+18*t*u)*Math.cos(a))
  }
  return b.ankle.y+high+1.95+(isFar?3:0)
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
for(const actor of ['mage','warrior']){
 for(let i=0;i<240;i++){
   const d=m.stride*i/240,t=i/60,r=m.pose(actor,0,true,d,t)
   near(Math.max(foot(r.near,54,0),foot(r.far,63,1)),0,.002)
   for(const mask of [0,7,24,31]){
     const p=m.pose(actor,mask,true,d,t)
     for(const b of [p.near,p.far]){
       near(distance(b.hip,b.knee),sizes.thigh);near(distance(b.knee,b.ankle),sizes.shin)
     }
     for(const b of [p.right,p.left]){
       near(distance(b.shoulder,b.elbow),sizes.upper);near(distance(b.hand,b.elbow),sizes.fore)
     }
     if(p.base){assert.ok(p.base.y<0);near(distance(p.base,p.orb),Math.hypot(9.8,286.3))}
     if(p.kit.left==='book')assert.ok(p.left.hand.x>p.chest.x)
   }
   const idle=m.pose(actor,0,false,d,t)
   const swap=m.pose(actor,7,true,d,t)
   for(const part of ['near','far','right','left','chest','neck','head'])assert.deepEqual(swap[part],r[part])
   for(const side of ['near','far'])assert.deepEqual(idle[side],m.pose(actor,7,false,0,0)[side])
   const loop=m.pose(actor,0,true,d+m.stride,t+m.period)
   for(const side of ['near','far'])near(distance(loop[side].ankle,r[side].ankle),0)
 }
}
console.log('PASS 240 samples per actor • planted sole • rest • bone lengths • loop • hands • unchanged pose at clothing swap')
const pair=['mage','warrior']
let renders=0
const plate=ctx()
for(let mask=0;mask<32;mask++){
 for(const i of [0,1]){
  const kit=m.outfit(pair[i],mask)
  for(const [n,key]of m.slots.entries())assert.equal(kit[key],m.sets[pair[i^((mask>>n)&1)]][n])
  for(const face of [1,-1]){
   for(const step of [-1,.25,.66]){
    const r=m.pose(pair[i],mask,step>=0,m.stride*step,0)
    plate.clearRect(0,0,w,h);plate.save();plate.translate(...meta.anchor);plate.scale(face,1);m.paint(plate,img,r);plate.restore()
    const px=rgba(plate)
    for(let k=0;k<w;k++)for(const j of [0,h-1])assert.ok(px[(j*w+k)*4+3]<=2,'vertical crop')
    for(let j=0;j<h;j++)for(const k of [0,w-1])assert.ok(px[(j*w+k)*4+3]<=2,'horizontal crop')
    renders++
   }
  }
 }
}
console.log('PASS',renders,'renders • 32 combinations × two actors × two directions × three poses')
for(const f of [0,1.6,4.3]){
 const v=m.director(f),p=m.pose('warrior',0,v.walk,v.distance,v.time)
 const old=ctx(),base=ctx()
 old.translate(...meta.anchor);base.translate(...meta.anchor);old.imageSmoothingQuality='high'
 dress(old,img,p,0);m.paint(base,img,p)
 assert.deepEqual(rgba(old),rgba(base))
}
for(let i=0;i<456;i++){
 const frame=m.director(i/30)
 assert.deepEqual(frame,m.director(i*2/60));assert.equal(frame.mask,i>=228?7:0)
}
assert.deepEqual(m.director(0),m.director(m.length))
console.log('PASS original Warrior painter • 30/60 fps • 15.2 s autoplay')
