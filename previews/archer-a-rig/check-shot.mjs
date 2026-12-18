import assert from 'node:assert/strict'
import {mod,createCanvas,img,fabrics,requireTools,dir,out} from './io.mjs'
const {shot,ranges,launch,loose,free,end,impact,shaft}=await mod('shot')
const {at}=await mod('../warrior-rig-v99/skeleton')
const {boot}=await mod('tailor'),{bow}=await mod('kit')
const {prepare,rig,defaults}=await mod('rig')
const {scene,W,H}=await mod('archery')
const c=createCanvas(300,165).getContext('2d')
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const hits=[]
const rest=rig(defaults.archer)
for(let t=0;t<=end;t++){
 const r=shot(t),last=shot(t-1)
 for(const leg of ['near','far']){
  assert(dist(r[leg].ankle,rest[leg].ankle)<.0001,'plant '+t)
  assert(Math.abs(dist(r[leg].hip,r[leg].knee)-70)<.0001)
 }
 for(const arm of ['right','left']){
  const {hand,shoulder,elbow}=r[arm]
  assert(dist(hand,elbow)<=47.001&&dist(shoulder,elbow)<=50.001,'reach '+t)
  for(const joint of ['hand','elbow'])assert(dist(r[arm][joint],last[arm][joint])<6,'jump '+arm+' '+t)
 }
 const length=dist(r.serving,r.nock)+dist(r.serving,r.tail)
 assert(Math.abs(265-length)<.002,'string '+t+' '+length)
 if(t>=195&&t<=loose)assert(dist(r.right.hand,at(r.serving,-13,4))<.0001)
 if(t>=195&&t<=free)assert(dist(r.serving,r.arrow)<.0001,'nock '+t)
 if(t===free)assert(dist(launch,r.arrow)<.0001)
 if(t>free&&t<impact(ranges.far))assert(r.arrow.x>last.arrow.x)
 c.save();c.clearRect(0,0,300,165);c.translate(110,145);c.lineJoin=c.lineCap='round'
 boot(c,r.far,'trail',false);boot(c,r.near,'trail',true)
 const a=c.getImageData(0,0,300,165).data
 c.clearRect(-110,-145,300,165);bow(c,r)
 const b=c.getImageData(0,0,300,165).data
 for(let i=3;i<a.length;i+=4)if(a[i]>128&&b[i]>128){hits.push(t);break}
 c.restore()
}
if(hits.length)console.log('bow/boot intersection',hits.length,hits.slice(0,12),hits.slice(-12))
assert.equal(hits.length,0)
globalThis.document={createElement:()=>createCanvas(4,4)}
const {loadImage}=requireTools('@napi-rs/canvas')
for(const key of fabrics)img[key]=await loadImage(dir+key+'.png')
img.bg=await loadImage(out+'field.webp');img.tailor=prepare(img)
const frame=createCanvas(W,H),ctx=frame.getContext('2d')
for(const [id,range] of Object.entries(ranges)){
 const time=impact(range),hit=shot(time,range).arrow
 assert(hit.hit&&Math.abs(at(hit,shaft,0).x-range)<.05)
 assert.deepEqual(hit,shot(end,range).arrow)
 for(const side of [-1,1])for(const t of [0,100,195,331,loose,free-1,free,490,Math.ceil(time),end]){
  const s={side,near:id==='near',field:id==='field',time:t}
  const r=scene(ctx,img,s),off=ctx.getImageData(0,0,W,H).data
  const same=scene(ctx,img,{...s,white:true}),on=ctx.getImageData(0,0,W,H).data
  assert.deepEqual(r,same)
  assert.equal(Buffer.compare(Buffer.from(off.buffer),Buffer.from(on.buffer))===0,t<free)
 }
}
console.log('801 ms samples, anchors, reach, launch, boot clearance, near/far/field, two directions and isolated arrow light OK')
