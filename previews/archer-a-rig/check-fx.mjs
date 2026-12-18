import assert from 'node:assert/strict'
import {createCanvas,mod} from './io.mjs'
import {img,W,H} from './review-film.mjs'
import {at} from '../warrior-rig-v99/skeleton.mjs'
import {ranges,shaft,impact,launch,free,shot} from './shot.mjs'
const {sample,render,finish}=await mod('white-arrow')
const canvas=createCanvas(W,H),c=canvas.getContext('2d')
const frame=(s,x=0,w=W,art=img)=>{
 render(c,art,s)
 return Buffer.from(c.getImageData(x,0,w,H).data.buffer)
}
for(const [view,range] of Object.entries(ranges)){
 const arrival=impact(range)
 for(const time of [free-1,free,free+1,arrival-.001,arrival,arrival+1,arrival+46,arrival+311,finish]){
  const s={view,time},f=sample(s)
  assert.equal(f.burst,time>=arrival&&time<arrival+310)
  assert.equal(f.spark,time>=free&&time<free+135)
  if(time===free){
   assert.equal(f.bolt.x,launch.x);assert.equal(f.bolt.y,launch.y)
   assert.deepEqual(shot(time,range).serving,launch)
  }
  if(f.hit){
   const tip=at(f.bolt,shaft,0)
   assert(Math.abs(tip.x-f.target.x-f.kick)<1e-7)
   assert(Math.abs(tip.y-f.target.y)<1e-7)
  }
  const off=sample({...s,light:'off'})
  assert(!off.spark&&!off.white&&!off.burst&&!off.trail&&!off.kick)
  assert.deepEqual(off.pose,f.pose)
  const reduced=sample({...s,reduced:true})
  assert(!reduced.kick&&!reduced.trail)
  assert.equal(reduced.burst,f.hit&&f.age<112)
 }
 // Check every millisecond including a target that withdraws before the shot.
 for(let time=0;time<=finish;time++){
  const miss=sample({view,time,mode:'miss'}),cancel=sample({view,time,mode:'cancel'})
  assert(!miss.hit&&!miss.burst&&!miss.kick&&!miss.bolt?.hit)
  if(miss.bolt){
   const tip=at(miss.bolt,shaft,0)
   if(tip.x>range-83&&miss.bolt.x<range+108){
    assert(Math.max(miss.bolt.y,tip.y)+12<miss.target.y+miss.drop-114)
   }
  }
  assert(!cancel.bolt&&!cancel.spark&&!cancel.burst&&!cancel.trail&&!cancel.white)
 }
 assert.equal(sample({view,time:finish,mode:'cancel'}).pose.shot,0)
 for(const side of [-1,1]){
  const s={view,side,time:free-1}
  assert(frame(s).equals(frame({...s,light:'off'})))
  const fire={...s,time:free}
  assert(!frame(fire).equals(frame({...fire,light:'white'})))
  const hit={...s,time:arrival+35}
  const first=frame(hit)
  frame({...s,time:380}) // skip across launch and contact, then replay the same timestamp
  assert(first.equals(frame(hit)))
  assert(!first.equals(frame({...hit,light:'white'})))
  assert(!first.equals(frame({...hit,reduced:true})))
  for(const time of [free+(arrival-free)*.72,arrival+35]){
   const a={...s,time},b={...a,turnAfter:true,gear:{shoulders:'none'}}
   const x=side>0?W/2:0
   assert(frame(a,x,W/2).equals(frame(b,x,W/2)))
   assert(!frame(a).equals(frame(b)))
  }
  if(view==='field'){
   for(const color of ['#fff6d8','#183229']){
    const bg=createCanvas(W,H),ctx=bg.getContext('2d')
    ctx.fillStyle=color;ctx.fillRect(0,0,W,H)
    for(const t of [free+22,arrival+40]){
     const state={...s,time:t},art={...img,bg}
     const a=frame(state,0,W,art),b=frame({...state,light:'white'},0,W,art)
     let visible=0
     for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>75)visible++
     assert(visible>20,'glint below contrast threshold on '+color+' '+visible)
    }
   }
  }
 }
 console.log(view,arrival.toFixed(2),'ms OK')
}
console.log('Release, hit, miss, cancel, reduced motion, mirrors, change gear, skip and repeat, field contrast OK')
