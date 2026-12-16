import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {img,mod,createCanvas} from './io.mjs'
import {sizes} from '../warrior-rig-v99/skeleton.mjs'
import {frame,release,origin} from '../mage-prism/motion.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
import {EQUIP_SLOTS} from '../../packages/shared/src/protocol.ts'
const {actor,pose,sets,swap,screen,slots,choices,latch,state}=await mod('stage')
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b)
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const cv=createCanvas(194,140),c=cv.getContext('2d')
const hash=()=>createHash('sha256').update(c.getImageData(0,0,194,140).data).digest('hex')
assert.deepEqual([...EQUIP_SLOTS].sort(),slots.filter(k=>k!=='fashion').sort())
eq(screen,.28044*cameraScale(100))
function sample(id,kit,st,side=1){
 c.clearRect(0,0,194,140)
 const r=actor(c,img,id,kit,st,97,122,screen,side)
 for(const b of [r.right,r.left]){
   eq(d(b.shoulder,b.elbow),sizes.upper)
   eq(d(b.elbow,b.hand),sizes.fore)
 }
 for(const b of [r.far,r.near]){
   eq(d(b.hip,b.knee),sizes.thigh);eq(d(b.knee,b.ankle),sizes.shin)
 }
 return hash()
}
const pair=sets()
let matches=0
for(let t=0;t<=1250;t++){
 const r=pose(pair.mage,{mode:'cast',ms:t})
 const swapBook=pose({...pair.mage,'left-hand':'shield'},{mode:'cast',ms:t})
 assert.deepEqual(r.right,swapBook.right)
 eq(d(r.left.elbow,r.left.hand),sizes.fore)
 eq(d(r.crystal,r.right.hand)/r.projection,158)
 if(t>=106&&t<=1143){
   const old=frame(t)
   for(const key of ['near','far','chest','neck','right','tip','crystal'])assert.deepEqual(r[key],old[key])
   matches++
 }
 if(t===release)eq(d(origin,r.tip),0)
}
const states=[{}, {mode:'walk',distance:20,ms:250},{mode:'walk',distance:58,ms:700},
 {mode:'cast',ms:210},{mode:'cast',ms:500},{mode:'cast',ms:975}]
let images=0,extra=0
for(const st of states)for(const side of [1,-1])for(const id of ['mage','warrior']){
 const hashes=new Set()
 for(let mask=0;mask<32;mask++){
   const p=sets(),list=slots.slice(0,5).filter((k,i)=>mask&(1<<i))
   swap(p,list)
   hashes.add(sample(id,p[id],st,side));images++
   swap(p,list);assert.deepEqual(p,pair)
 }
 assert.equal(hashes.size,32)
 for(const k of slots){
   const options=Object.keys(choices[k])
   const all=options.map(choice=>sample(id,{...pair[id],[k]:choice},st,side))
   extra+=all.length
   assert.equal(new Set(all).size,all.length,[k,st.mode,side,id])
 }
}
const after=state()
after.mode='cast';after.ms=release+60;latch(after,333)
assert.equal(after.emitted,true)
swap(after.pair,['right-hand'])
after.ms=750;latch(after,560);assert.equal(after.emitted,true)
after.ms=0;latch(after,750);assert.equal(after.emitted,null)
after.ms=550;latch(after,340);assert.equal(after.emitted,false)
swap(after.pair,['right-hand'])
after.ms=700;latch(after,550);assert.equal(after.emitted,false)
console.log('PASS', {images,extra,matches,release,screen})
