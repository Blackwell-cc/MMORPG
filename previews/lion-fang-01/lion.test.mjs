import {runInNewContext} from 'node:vm'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {isInArea} from '../../packages/shared/src/rules/geometry.ts'
import {id,move,percent,limit,power,earn,pay,block,candidates} from './rules.mjs'
import {room,skills,growth} from './adapter.mjs'
import {lionTrial} from './client.mjs'

test('one light sweep on the approved progression, even at milestones',()=>{
 assert.equal(move.moveId,id)
 assert.equal(move.cooldownMs,1600)
 assert.equal(move.beats.length,1)
 assert.ok(move.beats[0].atMs<move.durationMs)
 for(let i=1;i<=10;i++){
  assert.equal(percent(i),205+(i-1)*15)
  assert.equal(percent(i,true),percent(i)+60)
 }
})
test('front only in either direction, arc 160°, range 250 and seven nearest valid targets',()=>{
 const p={x:0,y:0}
 const monster=(x,y=0)=>({state:{x,y},alive:true,shieldedFrom:()=>false,id:String(x)})
 for(const sign of [1,-1]){
  const area={...p,shape:'cone',angle:sign===1?0:Math.PI,spread:move.spread,radius:move.beats[0].reach}
  const eligible=m=>isInArea(area,m.state.x,m.state.y)&&!m.wall
  const pack=[monster(-30*sign),monster(254*sign),monster(sign*14,100),monster(sign*20,100),monster(sign*250)]
  assert.deepEqual(candidates(pack,p,eligible),pack.slice(3))
  const group=Array.from({length:11},(_,i)=>monster(sign*(i+1)*20))
  group[0].alive=false;group[1].wall=true;group[2].shieldedFrom=()=>true
  assert.deepEqual(candidates([...group].reverse(),p,eligible),group.slice(3,10))
  assert.equal(limit,7)
 }
})
test('combo finisher and shield grant once per successful cast, spending never requires charge',()=>{
 const rt={sessionId:'player'},hit={damage:10}
 const basic={move:{moveId:'warrior.basic'},cast:{}}
 assert.deepEqual(pay(rt),{owner:'player',charged:false,n:0})
 assert.equal(earn(rt,basic,hit),undefined)
 basic.lionFinal=true
 assert.equal(earn(rt,basic,{damage:0}),undefined)
 assert.equal(earn(rt,basic,{...hit,dodged:true}),undefined)
 for(let i=0;i<7;i++)earn(rt,basic,hit)
 assert.equal(power(rt).n,1)
 const bash={move:{moveId:'warrior.bash'},cast:{}}
 for(let i=0;i<7;i++)earn(rt,bash,hit)
 assert.equal(power(rt).n,2)
 assert.deepEqual(pay(rt),{owner:'player',charged:true,n:1})
 assert.equal(power({}).n,0)
})
test('perfect block replaces normal gain, at most once a second, capped at five',()=>{
 const rt={}
 power(rt).guardStart=100
 assert.equal(block(rt,499).n,2)
 assert.equal(block(rt,1498),undefined)
 assert.equal(block(rt,1499).n,3)
 block(rt,2500);block(rt,3500)
 assert.equal(block(rt,4500).n,5)
 const other={}
 power(other).guardStart=100
 assert.equal(block(other,500).n,1)
})
const source=f=>readFileSync(new URL('../../packages/'+f,import.meta.url),'utf8').replaceAll('\r\n','\n')
test('playtest adapters use real files, the same move on both sides, and the unchanged HP pass',()=>{
 const server=room(source('server/src/rooms/FieldRoom.ts'))
 assert.match(server,/!this.spendMp[\s\S]+Lion.pay\(rt\)[\s\S]+Lion.candidates/)
 assert.match(server,/Lion\.power\(rt\).n\*3/)
 transformSync(server,{loader:'ts'})
 const plugin=lionTrial()
 for(const [name,patch] of [['warrior',skills],['growth',growth]]){
  const file='shared/src/data/'+name+'.ts'
  const out=plugin.transform(source(file),'/'+file)
  assert.equal(out,patch(source(file)))
  if(name==='warrior')assert.ok(out.includes(JSON.stringify(move)))
  else assert.match(out,/ดาบเขี้ยวสิงห์.*startRank: 1.*maxRank: 10.*mpCost: 18/)
 }
 for(const f of ['ui/skill-window.ts','logic/skill-details.ts','art/world/world.ts','art/world/warrior-ii/live.mjs','art/world/warrior-rig.ts','scenes/FieldScene.ts','art/ui/v109-art.ts','art/world/warrior-ii/strike.mjs','art/hud/art-hud.ts']){
  const path='client/src/'+f,s=source(path),out=plugin.transform(s,'/'+path)
  transformSync(out,{loader:'ts'})
  if(f==='art/world/world.ts'){
   assert.equal(out.split('Lion.paintBounds(p.action,reachOf(').length-1,2)
   const bars=s.slice(s.indexOf('const lowered = new Set<SlimeView>();'),s.indexOf('this.drawDropForeground(ctx, now);'))
   assert.ok(bars.includes('m.drawBar(ctx, now)')&&out.includes(bars))
  }
 }
 transformSync(plugin.load('\0virtual:lion'),{loader:'js'})
})

test('lion crest, shield and fangs keep transforms finite and restore the canvas across the cast',()=>{
 const src=['sun.js','crest.js'].map(f=>readFileSync(new URL(f,import.meta.url),'utf8')).join('\n')
 const hand={x:50,y:70,a:12}
 const paint=runInNewContext(src+'\npaintLion',{
  Lion:{move,boosted:actor=>actor.hot},scale:.28,Path2D:class{},
  strike:()=>({right:{hand},left:{hand},attack:{}}),swordPitch:()=>-15
 })
 const frames=[0,47,121,246,314,364,365,386,439,545,638,791,888,925]
 for(const hot of [false,true])for(const calm of [false,true])for(const hitStopped of [false,true]){
  for(const t of frames){
   let depth=0,actors=0,paths=0
   const ctx=new Proxy({
    globalAlpha:1,save(){depth++},restore(){assert.ok(--depth>=0)},
    fill(shape){if(shape)paths++}
   },{get(obj,key){
    return obj[key]??((...args)=>{
     for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key)
     if(key.endsWith('Gradient'))return {addColorStop(){}}
    })
   }})
   paint(ctx,{hands:{off:true},paint(){actors++}},{move,startAt:0,angle:-1.2,hitStopped},{hot},t/1000,calm)
   assert.equal(actors,1)
   assert.equal(depth,0)
   if(t===365)assert.ok(paths>=12)
   if(!t||t===925)assert.equal(paths,0)
  }
 }
})

test('hurt flash includes the whole mane and downward cut without shrinking level-up art',async()=>{
 const src=lionTrial().load('\0virtual:lion')
 const {paintBounds}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
 const base={side:160,up:260,down:60}
 assert.equal(paintBounds({move},undefined),undefined)
 assert.equal(paintBounds(undefined,base),base)
 assert.equal(paintBounds({move:{moveId:'warrior.basic'}},base),base)
 const box=paintBounds({move},base)
 assert.ok(box.side>=400&&box.down>=350&&box.up>=380)
 assert.equal(paintBounds({move},{...base,up:720}).up,720)
})
