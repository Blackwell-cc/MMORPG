import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {animation as m,source,createCanvas,loadImage,img} from './io.mjs'
import {pose} from '../mage-b-fit/motion.mjs'
import {sizes} from '../warrior-rig-v99/skeleton.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
const meta=JSON.parse(readFileSync(source+'manifest.json'))
assert.equal(meta.effects,false)
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' <> '+b)
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
near(m.screen,.228*1.23*cameraScale(100))
for(const mask of [0,7]){
  const base=pose('mage',mask,false,0,0)
  const end=m.strike(900,mask)
  assert.deepEqual(m.strike(0,mask),end)
  for(const k of ['chest','neck','head','right','left','near','far'])assert.deepEqual(base[k],end[k])
}
const len=d(m.strike(0).orb,m.strike(0).base)
let minFoot=1e6,maxFoot=-1e6
for(let ms=0;ms<=900;ms++){
 const p=m.strike(ms)
 for(const b of [p.near,p.far]){
  near(d(b.hip,b.knee),sizes.thigh);near(d(b.knee,b.ankle),sizes.shin)
 }
 for(const a of [p.right,p.left]){
  near(d(a.shoulder,a.elbow),sizes.upper);near(d(a.elbow,a.hand),sizes.fore)
 }
 near(d(p.orb,p.base),len);near(d(p.orb,p.tip),17.6)
 near(p.near.ankle.x,-57);near(p.near.ankle.y,-22)
 if(ms>=300&&ms<=556){near(p.far.ankle.x,90);near(p.far.ankle.y,-24)}
 minFoot=Math.min(p.far.ankle.y,minFoot);maxFoot=Math.max(p.far.ankle.y,maxFoot)
 assert.ok(p.base.y<0&&p.tip.y<0)
 assert.ok(p.tip.y> -550&&p.tip.x> -323&&p.tip.x<397,'framing '+ms)
}
console.log('PASS 901 timestamps • rigid limbs & staff • planted support • idle match',minFoot,maxFoot)
assert.ok(m.strike(317).tip.y<m.strike(350).tip.y&&m.strike(350).tip.y<m.strike(417).tip.y)
for(const face of [-1,1]){
 const ref=m.releaseBetween(0,900,face)
 assert.ok(ref.x*face>370&&ref.dx*face>.999&&Math.abs(ref.dy)<.001)
 assert.equal(m.releaseBetween(350,351,face),null)
 assert.equal(m.releaseBetween(0,349,face),null)
 const fix=m.strike(350)
 near(ref.x*face,fix.tip.x);near(ref.y,fix.tip.y);assert.ok(d(fix.tip,fix.right.hand)>200)
 for(const mask of [0,1,2,4,7]){
  for(const rate of [12,24,30,60,120]){
    const events=[]
    for(let step=1;step<=rate;step++){
      const item=m.releaseBetween((step-1)*1000/rate,step*1000/rate,face,mask)
      if(item)events.push(item)
    }
    assert.deepEqual(events,[ref])
  }
  assert.deepEqual(m.releaseBetween(181,511,face,mask),ref)
 }
}
console.log('PASS 1 cue per forward playback • mirrored origin • skipped frames • five clothing sets')
const cv=createCanvas(800,535),ctx=cv.getContext('2d')
let n=0
for(const [i,k]of meta.timeline.entries()){
 const r=m.strike(i*1000/60);near(r.tip.x,k.tip[0],.0001);near(r.tip.y,k.tip[1],.0001)
 if(k.png){const page=await loadImage(source+k.png);assert.deepEqual([page.width,page.height],meta.cell)}
 for(const face of [1,-1])for(const mask of [0,7]){
   const p=m.strike(i*1000/60,mask)
   ctx.clearRect(0,0,800,535)
   m.draw(ctx,img,p,face===1?355:445,523,.908,face,false)
   const data=ctx.getImageData(0,0,800,535).data
   const alpha=(x,y)=>data[(800*y+x)*4+3]
   assert.ok(alpha(Math.round((face===1?355:445)+p.orb.x*.908*face),Math.round(523+p.orb.y*.908))>245)
   for(let x=0;x<800;x++)assert.ok(alpha(x,0)<3&&alpha(x,534)<3)
   for(let y=0;y<535;y++)assert.ok(alpha(0,y)<3&&alpha(799,y)<3)
   n++
 }
}
console.log('PASS',n,'renders • both costumes • two directions • no crop • orb at recorded position')
