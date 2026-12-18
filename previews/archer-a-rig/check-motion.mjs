import assert from 'node:assert/strict'
import {mod,img,fabrics,dir,createCanvas,requireTools} from './io.mjs'
const {loadImage}=requireTools('@napi-rs/canvas')
globalThis.document={createElement:()=>createCanvas(4,4)}
const {rig,defaults,sets,ids,slots,actor,prepare,swap}=await mod('rig')
const {stride,speed}=await mod('stride')
const {advance,start,camera}=await mod('course')
const {bow}=await mod('kit'),{staff}=await mod('fitting'),{boot}=await mod('tailor')
const {target}=await mod('../warrior-gait-v99c/gait')
for(const k of fabrics)img[k]=await loadImage(dir+k+'.png')
img.tailor=prepare(img)
const abs=Math.abs
let gap=0,drift=0
function joint(a,b,len){
 const delta=abs(Math.hypot(b.x-a.x,b.y-a.y)-len)
 assert(delta<.00001,'joint length '+len+' ('+delta+')')
}
const mask=createCanvas(440,170),ctx=mask.getContext('2d')
function intersects(r,id){
 ctx.clearRect(0,0,440,170);ctx.save();ctx.translate(220,150);ctx.lineJoin=ctx.lineCap='round'
 boot(ctx,r.near,id==='archer'?'trail':'inkboot',true)
 boot(ctx,r.far,id==='archer'?'trail':'inkboot',false)
 const feet=ctx.getImageData(0,0,440,170).data
 ctx.clearRect(-220,-150,440,170)
 if(id==='archer')bow(ctx,r)
 else staff(ctx,img,r.right)
 const weapon=ctx.getImageData(0,0,440,170).data
 ctx.restore()
 for(let i=3;i<feet.length;i+=4)if(feet[i]>120&&weapon[i]>120)return true
 return false
}
const hits={archer:[],mage:[]}
for(const id of ids){
 const k=defaults[id],rest=rig(k)
 for(let i=0;i<=240;i++){
  const phase=i/240
  const idle=rig(k,{ms:phase*3700})
  const r=rig(k,{walk:true,distance:stride*phase,ms:phase*950})
  for(const [side,key] of ['near','far'].entries()){
   assert.deepEqual(rest[key],idle[key])
   const f=r[key],p=(phase+.5*side)%1
   joint(f.hip,f.knee,70);joint(f.knee,f.ankle,64)
   const [x,y]=target('walk',p,side)
   gap=Math.max(gap,Math.hypot(x-f.ankle.x,y-f.ankle.y))
   if(p>.1&&p<.38)drift=Math.max(drift,abs(f.ankle.x+280*p-63-(side?16:-16)))
  }
  for(const arm of [r.left,r.right]){
   joint(arm.shoulder,arm.elbow,50);joint(arm.elbow,arm.hand,47)
  }
  if(id==='archer')joint(r.nock,r.tail,265)
  if(id!=='warrior'&&intersects(r,id))hits[id].push(i)
 }
}
console.log({hits,gap,drift})
assert(gap<.01&&drift<.01)
assert(!hits.archer.length&&!hits.mage.length,'equipment touches boot')
for(const side of [-1,1])for(const hz of [12,30,60,120]){
 const s=start();camera(s,'field')
 for(let i=0;i<hz*2;i++)advance(s,1000/hz,side)
 assert(abs(s.x-675-side*2*speed*.805)<1e-6)
 assert(abs(s.distance-.47*stride-speed*2)<1e-6)
 advance(s,16);assert(!s.walk)
 advance(s,16,-side);assert.equal(s.side,-side)
 advance(s,16);advance(s,200);assert(!s.walk)
 assert.deepEqual(rig(s.kits.archer,s),rig(defaults.archer,{ms:s.ms}))
}
const cv=createCanvas(448,220),c=cv.getContext('2d')
let count=0
for(const side of [-1,1])for(const id of ['mage','warrior']){
 for(const key of ['all',...Object.keys(slots)])for(const i of [0,1,2,3,4,5,6,7]){
  const kits=sets(),m={walk:true,age:900,distance:stride*i/8,ms:940+i*10}
  swap(kits,'archer',id,key)
  c.clearRect(0,0,448,220)
  for(const [j,who] of ['archer',id].entries()){
   const r=actor(c,img,who,kits[who],110+220*j,210,.38,side,true,m)
   const base=rig(defaults[who],m)
   for(const tag of ['near','far','neck','root','chest'])assert.deepEqual(r[tag],base[tag])
   for(const hand of ['left','right'])if(kits[who][hand+'-hand']===defaults[who][hand+'-hand'])assert.deepEqual(r[hand],base[hand])
   count++
  }
  swap(kits,'archer',id,key);assert.deepEqual(kits,sets())
 }
}
console.log(count+' actor frames on the two-way swap matrix, 12/30/60/120 Hz, fixed idle feet and exact joint lengths OK')
