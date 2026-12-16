import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import './assets.mjs'
import {img,mod,createCanvas} from './io.mjs'
import {sizes,at} from '../warrior-rig-v99/skeleton.mjs'
import {frame,shot,origin,release,interval,fraction,destination,arrive,duration,screen} from './motion.mjs'
const {mage,world,base}=await mod('stage')
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
eq(fraction,.4)
const idle=frame(0)
let samples=0,clear=1e4,tipDelta=0
for(const count of [1,3]){
 const end=duration(count)
 for(let t=0;t<=end;t++){
  const r=frame(t,false,count)
  samples++
  for(const b of [r.right,r.left]){
    eq(dist(b.shoulder,b.elbow),sizes.upper)
    eq(dist(b.elbow,b.hand),sizes.fore)
  }
  for(const b of ['near','far']){
    eq(dist(r[b].hip,r[b].knee),sizes.thigh)
    eq(dist(r[b].ankle,r[b].knee),sizes.shin)
    eq(dist(r[b].ankle,idle[b].ankle),0)
  }
  eq(dist(r.crystal,r.right.hand)/r.projection,158)
  eq(dist(r.butt,r.right.hand)/r.projection,151)
  const woodTop=at(r.right.hand,0,-98*r.projection),woodBottom=at(r.right.hand,0,147*r.projection)
  eq(dist(woodTop,r.right.hand)/dist(woodTop,woodBottom),fraction)
  clear=Math.min(clear,-r.butt.y)
  if(t>0)tipDelta=Math.max(tipDelta,dist(r.tip,frame(t-1,false,count).tip))
 }
 for(let i=0;i<count;i++){
   const r=frame(release+i*interval,false,count)
   eq(dist(r.tip,origin),0);eq(r.tip.a,origin.a)
 }
 eq(dist(frame(end,false,count).tip,idle.tip),0)
}
assert.ok(clear>0&&tipDelta<5)
assert.equal(shot(release-1),null)
eq(dist(shot(release),origin),0)
eq(dist(shot(arrive),destination),0)
assert.equal(shot(arrive+1),null)
assert.ok(shot(arrive+20,'miss').x>destination.x)
for(let t=0;t<=1250;t++){assert.equal(shot(t,'cancel'),null)}
eq(dist(frame(995,true).tip,idle.tip),0)
const cv=createCanvas(440,180),c=cv.getContext('2d')
const hash=()=>createHash('sha256').update(c.getImageData(0,0,440,180).data).digest('hex')
let images=0
for(const t of [0,185,425,500,610,900,1020,1250]){
 const unique=new Set()
 for(const side of [-1,1])for(let mask=0;mask<8;mask++){
   c.clearRect(0,0,440,180)
   mage(c,img,frame(t),220,154,screen,side,mask)
   unique.add(hash());images++
 }
 assert.equal(unique.size,16)
}
function snap(opts){
 const s={...base,...opts}
 c.clearRect(0,0,440,180)
 world(c,img,s,s.side<0?358:82,144,screen)
 return hash()
}
for(const side of [-1,1]){
 for(const ms of [300,510,800,910,1050]){
   const s={ms,result:'cancel',side}
   assert.equal(snap(s),snap({...s,fx:false}))
 }
 for(const ms of [425,500,700,955]){
   const s={ms,side}
   assert.notEqual(snap(s),snap({...s,fx:false}))
 }
 const part=opts=>{
   snap({side,ms:770,...opts})
   return Buffer.from(c.getImageData(side===1?180:3,0,251,180).data)
 }
 const a=part({})
 assert.ok(a.equals(part({turn:true,armor:7})))
}
console.log('PASS',{samples,images,clear,tipDelta,scale:screen*307,release,arrive})
