import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createCanvas,source,actual,world,project,zoom} from './review.mjs'
import {loadImage} from '../warrior-rig-v99/io.mjs'
import {sample,look,paintMage} from './mage.mjs'
import {times,durationS,poseAt,sockets} from './motion.mjs'
import {paintSeal,paintLight} from './light.mjs'
import {sizes} from '../warrior-rig-v99/skeleton.mjs'
const manifest=JSON.parse(readFileSync(source+'manifest.json','utf8'))
const client=file=>readFileSync(project+'packages/client/src/art/world/'+file+'.ts','utf8')
const value=(file,id)=>Number(client(file).match(new RegExp('export const '+id+' = ([0-9.]+)'))[1])
assert.equal(world,value('warrior-rig','RIG_SCALE')*value('units','UNIT'))
assert.equal(zoom,.805)
assert.equal(actual,zoom*world)
assert.equal(manifest.status,'proposal')
assert.equal(manifest.rig.artToWorld,world)
assert.equal(manifest.rig.camera100,zoom)
assert.deepEqual(manifest.rig.timeS,times)
const [w,h]=manifest.cell
const area=createCanvas(240,170),c=area.getContext('2d')
const pixels=ctx=>ctx.getImageData(0,0,w,h).data
const near=(a,b)=>assert(Math.abs(a-b)<1e-6)
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
let n=0,parts=0
for(const k of ['A','B','C']){
  const data=manifest.looks[k],kit=look(k)
  assert(Math.abs(data.body.screen100-manifest.warriorV99g.screen100)<2)
  const rest=sample(k,0)
  assert.deepEqual(rest.rig,poseAt(k,durationS))
  assert.deepEqual(data.layers.map(l=>l.name),rest.layers.map(l=>l.name).filter(name=>name!=='left-focus'))
  const page=createCanvas(w,h).getContext('2d'),flat=createCanvas(w,h).getContext('2d')
  for(const {file,name} of data.layers){
    const img=await loadImage(source+file)
    assert.deepEqual([img.width,img.height],[w,h])
    page.drawImage(img,0,0)
    const part=createCanvas(w,h).getContext('2d')
    part.drawImage(img,0,0)
    const rgba=pixels(part)
    let ink=0
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!rgba[(y*w+x)*4+3])continue
      ink++
      assert(x>0&&y>0&&x<w-1&&y<h-1,'clipped '+file)
    }
    assert(ink>0,name)
    parts++
  }
  flat.drawImage(await loadImage(source+k+'.png'),0,0)
  const assembled=pixels(page),target=pixels(flat)
  // PNG round-trip quantisation and intermediate antialias rounding.
  let delta=0
  for(let i=0;i<target.length;i++)delta+=Math.abs(assembled[i]-target[i])
  assert(delta/target.length<.02,'layer mismatch '+k)
  const clean=createCanvas(w,h).getContext('2d')
  clean.translate(...manifest.anchor)
  paintMage(clean,rest)
  const current=pixels(clean)
  for(let i=3;i<current.length;i+=4)assert.equal(current[i],target[i],'rest alpha '+k)
  for(let j=0;j<=104;j++){
    const t=j/100,r=poseAt(k,t)
    for(const arm of [r.left,r.right]){
      near(length(arm.shoulder,arm.elbow),sizes.upper)
      near(length(arm.hand,arm.elbow),sizes.fore)
    }
    for(const leg of [r.near,r.far]){
      near(length(leg.hip,leg.knee),sizes.thigh)
      near(length(leg.ankle,leg.knee),sizes.shin)
    }
    if(t<=.49)near(r.near.ankle.x,rest.rig.near.ankle.x)
    if(t>=.49&&t<=.624)near(r.far.ankle.y,-24)
  }
  const origin=sample(k,times[2]).points.light
  for(const dir of [1,-1])for(const t of times.slice(0,3)){
    const set=new Set(),baseline=sample(k,t)
    for(let i=0;i<16;i++){
      const gear={...kit,head:i&1?k:null,body:i&2?k:k==='B'?'C':'B',
        legs:i&4?k:k==='C'?'A':'C','right-hand':i&8?k:null}
      const frame=sample(k,t,gear)
      assert.deepEqual(frame.rig,baseline.rig)
      assert.deepEqual(frame.points.light,baseline.points.light)
      assert.deepEqual(frame.points.grip,frame.rig.right.hand)
      if(!gear['right-hand'])assert.deepEqual(frame.points.tip,frame.rig.right.hand)
      c.clearRect(0,0,240,170);c.save();c.translate(120,137);c.scale(dir*actual,actual)
      const m=c.getTransform()
      paintMage(c,frame)
      set.add(createHash('sha256').update(c.getImageData(0,0,240,170).data).digest('hex'))
      for(const calm of [false,true]){
        paintSeal(c,t,frame,calm)
        paintLight(c,t,{...frame,origin},calm)
        assert.deepEqual(c.getTransform(),m)
        assert.equal(c.globalAlpha,1)
      }
      assert.deepEqual(frame.rig,baseline.rig)
      c.restore()
      n++
    }
    assert.equal(set.size,16,k+' at '+t)
  }
  assert.deepEqual(sockets(poseAt(k,.56),k,k==='B').light,origin)
  console.log(k,'recomposed mean channel error',Number((delta/target.length).toFixed(6)))
}
console.log('PASS',parts,'transparent layers,',n,'kit/pose/facing renders, bones, release anchors, canvas state, scale',actual)
