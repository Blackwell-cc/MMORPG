import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {transformSync} from 'esbuild'
import {runInNewContext} from 'node:vm'
import * as K from './kit.mjs'
import * as adapter from './adapter.mjs'
import {lionTrial} from './client.mjs'
const text=p=>readFileSync(new URL(p,import.meta.url),'utf8').replaceAll('\r','')
const source=p=>text('../../packages/'+p)
test('all eight rank tables and starter loadout match the approved board',()=>{
 assert.deepEqual(K.ids.map(id=>K.values(id,1)),[[205,265],[140,7],[210,8],[13,7],[60,90],[60,5],[4,8],[360,180]])
 assert.deepEqual(K.ids.map((id,i)=>K.values(id,K.limits[i])),[[340,400],[240,15],[390,8],[25,15],[100,150],[120,5],[12,20],[600,300]])
 assert.deepEqual(K.values(K.king,5,6),[600,500])
 assert.deepEqual(K.costs,[18,20,30,30,0,0,0,50])
 assert.deepEqual(K.cds,[1600,3500,5000,22000,0,2000,40000,14000])
 assert.ok(K.initial[0]>=5&&K.initial[2]>=3&&K.initial.slice(0,7).reduce((a,b)=>a+b)>=15)
 for(const n of K.needs)if(n)assert.ok(K.initial[n[0]]>=n[1])
})
const mob=(x,boss=false)=>({id:String(x),def:{boss},state:{x,y:5},alive:true,spawnSeq:4,shieldedFrom:()=>false})
test('opening armor halves on bosses, expires once and cannot transfer to a respawn',()=>{
 const m=mob(1)
 assert.equal(K.mark(m,3,100),11)
 assert.equal(K.broken(m,5099),11)
 assert.equal(K.broken(m,5100),0)
 m.spawnSeq++
 assert.equal(K.broken(m,110),0)
 const boss=mob(2,true)
 assert.equal(K.mark(boss,5,100),7.5)
 K.pull(boss,{x:0,y:0},0,1,{},0)
})
test('boss excluded from pull, standard target advances toward a formation in front',()=>{
 const m=mob(-50)
 m.knockBack=(world,from,d,ms)=>{assert.ok(from.x<m.state.x);assert.ok(d>150);assert.equal(ms,244)}
 K.pull(m,{x:0,y:0},0,3,{},100)
})
test('two beats share the same targets without reusing a spawn or exceeding the cap',()=>{
 const pack=Array.from({length:15},(_,i)=>mob(15-i)),p={x:0,y:0}
 pack[14].alive=false;pack[13].shieldedFrom=()=>true
 for(const max of [8,10]){
  const cast={},near=K.select(pack,p,m=>m.state.x>3,max)
  assert.equal(near[0].id,'4')
  assert.equal(K.locked(cast,near,max).length,max)
  near[0].spawnSeq++
  assert.equal(K.locked(cast,[...near,pack[0]],max).length,max-1)
 }
})
test('emergency and mirror cooldowns are independent, per player and reset exactly on time',()=>{
 const p={}
 for(const [id,ms] of [[K.reflect,2000],[K.heart,40000]]){
  assert.equal(K.trigger(p,id,15,1,false),false)
  assert.equal(K.trigger(p,id,15,1,true),true)
  assert.equal(K.trigger(p,id,ms+14,1,true),false)
  assert.equal(K.trigger({},id,20,1,true),true)
  assert.equal(K.trigger(p,id,ms+15,1,true),true)
 }
})
test('shared definitions, room and client compile together and keep native HP bars',()=>{
 const plugin=lionTrial()
 const server=adapter.room(source('server/src/rooms/FieldRoom.ts'))
 transformSync(server,{loader:'ts'})
 assert.ok(server.indexOf('!this.spendMp(rt, msg.skillId ??')<server.indexOf('if(base.moveId===Kit.king)state.n=0'))
 assert.match(server,/m\.taunt\(rt.sessionId,h.at\+4000,1\)/)
 assert.match(server,/if\(!m.def.boss\)[\s\S]+h.at\+700/)
 for(const name of ['warrior','growth']){
  const path='shared/src/data/'+name+'.ts'
  const raw=source(path),built=plugin.transform(raw,'/'+path)
  assert.equal(built,(name==='growth'?adapter.growth:adapter.skills)(raw))
  transformSync(built,{loader:'ts'})
 }
 for(const f of ['ui/skill-window.ts','logic/skill-details.ts','logic/skill-tree.ts','art/world/world.ts','art/world/warrior-ii/live.mjs','art/world/warrior-rig.ts','scenes/FieldScene.ts','art/ui/v109-art.ts','art/world/warrior-ii/strike.mjs','art/world/warrior-ii/rig.mjs','art/hud/art-hud.ts']){
  const path='client/src/'+f,s=source(path),out=plugin.transform(s,'/'+path)
  transformSync(out,{loader:'ts'})
  if(f==='art/world/world.ts'){
   const bars=s.slice(s.indexOf('const lowered = new Set<SlimeView>();'),s.indexOf('this.drawDropForeground(ctx, now);'))
   assert.equal(bars.match(/m\.drawBar\(ctx, now\)/g).length,2)
   const result=out.slice(out.indexOf('const lowered = new Set<SlimeView>();'),out.indexOf('this.drawDropForeground(ctx, now);'))
   assert.equal(result.match(/m\.drawBar\(ctx, now\)/g).length,2)
   assert.ok(result.includes('Kit.clearFace(caster,m,now,rigCalm,UNIT)'))
  }
 }
 for(const v of ['royal','lion'])transformSync(plugin.load('\0virtual:'+v),{loader:'js'})
})
test('ten targets with two hits are counted once and both damage totals remain visible',async()=>{
 const plugin=lionTrial(),url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64')
 const all=await import(url(plugin.load('\0virtual:lion').replace('virtual:royal',url(plugin.load('\0virtual:royal')))))
 all.action({actorId:'p',actionId:'a',angle:0,lion:{n:0,owner:'p',used:2}},'p')
 for(let i=0;i<20;i++)all.contact({actionId:'a',targetKind:'monster',targetId:'m'+i%10,damage:100},'p')
 const list=[]
 all.total({save(){},restore(){},translate(){},strokeText(){},fillText:s=>list.push(s)},{x:0,y:0})
 assert.equal(list[0],'2,000 · 10 ตัว')
})
test('royal cast frames are finite, balanced and render the rig in both motion modes',()=>{
 const script=['../lion-fang-01/sun.js','../lion-fang-01/crest.js','motion.js'].map(text).join('\n')
 const hand={x:16,y:22,a:23}
 const draw=runInNewContext(script+'\nroyalPose',{
  Lion:{move:{spread:2,beats:[{reach:250}]}},Kit:{...K,spent:()=>5},Path2D:class{},scale:.28,
  strike:()=>({right:{hand},left:{hand},attack:{}}),swordPitch:()=>-45
 })
 for(const move of Object.values(K.moves))for(const calm of [true,false]){
  for(let t=0;t<=move.durationMs;t+=19){
   let depth=0,n=0
   const c=new Proxy({globalAlpha:1,save(){depth++},restore(){assert.ok(--depth>=0)}},{
    get(o,k){return o[k]??((...a)=>{
     if(k.endsWith('Gradient'))return {addColorStop(){}}
     for(const x of a)if(typeof x==='number')assert.ok(Number.isFinite(x),k)
    })}
   })
   draw(c,{paint(){n++}},{startAt:0,move,angle:-2.5},t/1000,calm)
   assert.equal(depth,0);assert.equal(n,1)
  }
 }
})
test('articulated arms remain active through each contact including the 988ms explosion',async()=>{
 const base='client/src/art/world/'
 const {at,solve,RAD}=await import('../../packages/'+base+'codex/warrior-v99g/warrior-rig-v99/skeleton.mjs')
 const f=base+'warrior-ii/strike.mjs'
 const s=lionTrial().transform(source(f),'/'+f)
 const strike=runInNewContext(s.slice(s.indexOf('const {poseFor}')).replaceAll('export ','')+'\nstrike',
  {at,solve,RAD,createRig:()=>({poseFor:()=>solve({})})})
 const keys=runInNewContext(text('motion.js')+'\nroyalKeys',{Kit:K})
 for(const m of Object.values(K.moves)){
  const curve=keys[m.moveId]
  for(const beat of m.beats){
   const pose=strike(2,beat.atMs,curve)
   assert.ok(pose.attack,m.name)
   for(const hand of [pose.left.hand,pose.right.hand])assert.ok([hand.x,hand.y,hand.a].every(Number.isFinite))
  }
  assert.ok(!strike(2,m.durationMs,curve).attack)
 }
 assert.ok(!strike(2,168).attack)
})

test('shield lands once at the end of travel, hits the entire disk around the landing point',async()=>{
 const {skillArea}=await import('../../packages/shared/src/rules/skill-area.ts')
 const {isInArea}=await import('../../packages/shared/src/rules/geometry.ts')
 const m=K.moves.BASH
 assert.equal(m.beats.length,1)
 assert.equal(m.travel.toMs,m.beats[0].atMs)
 assert.equal(m.beats[0].reach,m.radius)
 for(const angle of [0,Math.PI,-1]){
  const area=skillArea(m,{x:400,y:300},angle)
  for(const [dx,dy] of [[270,0],[-270,0],[0,270],[0,-270],[0,0]]){
   assert.ok(isInArea(area,400+dx,300+dy))
  }
  assert.ok(!isInArea(area,671,300))
 }
 for(const calm of [false,true]){
  const a={startAt:0,move:m}
  assert.equal(K.labelRise(a,.15,calm),0)
  assert.ok(K.labelRise(a,.345,calm)>25)
  assert.equal(K.labelRise(a,.54,calm),0)
 }
})
test('gray health segment tracks shield separately from buff time and is local only',async()=>{
 const s=lionTrial().load('\0virtual:royal')
 const ui=await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'))
 const mine={hp:237,guardUntil:10100,rallyShield:27,rootShield:0,rootShieldUntil:0}
 const fills=[],rects=[]
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillRect:(...a)=>rects.push(a)},{get:(o,k)=>o[k]??(()=>{})})
 const bar=(self=true,fill=1)=>ui.lifeBar((...args)=>fills.push(args[5]),ctx,0,0,105,15,{fill,trail:fill},237,true,self)
 const jumping={x:80,y:200,action:{move:K.moves.BASH,startAt:0}}
 const mob={x:100,y:140,barOffset:()=>86,hp:1,stunLook:()=>false}
 assert.equal(ui.clearFace(jumping,mob,.345,false,1.23),45)
 assert.equal(ui.clearFace(jumping,mob,.54,false,1.23),0)
 assert.equal(ui.clearFace(jumping,{...mob,y:74,stunLook:()=>true},.67,false,1.23),45)
 ui.sync(mine,100)
 bar(false);assert.equal(fills.pop(),1);assert.equal(rects.length,0)
 bar();assert.ok(Math.abs(fills.pop()-237/264)<1e-9)
 assert.ok(Math.abs(rects[0][2]-100*27/264)<1e-9)
 bar(true,.5);assert.equal(fills.pop(),.5)
 mine.rallyShield=0
 ui.sync(mine,1300);bar()
 assert.equal(ui.shieldHp(),0);assert.equal(fills.pop(),1)
 let rings=0
 ctx.arc=()=>rings++
 ctx.createRadialGradient=ctx.createLinearGradient
 ui.guardFloor(ctx,{x:0,y:0},true)
 assert.ok(rings>0)
 ui.sync({...mine,rallyShield:15},10100)
 assert.equal(ui.shieldHp(),0)
 rings=0;ui.guardFloor(ctx,{x:0,y:0},true)
 assert.equal(rings,0)
 ui.sync({...mine,rootShield:19,rootShieldUntil:11000},10150)
 assert.equal(ui.shieldHp(),19)
 ui.sync(undefined,10160)
 assert.equal(ui.shieldHp(),0)
})
