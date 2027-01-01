import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cone,nearest,addMark,life,skills,preset,firstPreset,allowed,damage} from './rules.mjs'

test('front arc, edge, range, primary priority, and six unique monster slots',()=>{
 const start={x:0,y:0},angle=0
 const mob=(x,y=0)=>({id:x+':'+y,state:{x,y}})
 const pool=[mob(-10),mob(321),mob(10,11),mob(320),mob(100,-100)]
 assert.deepEqual(cone(pool,{start,angle}),[pool[4],pool[3]])
 assert.equal(nearest(pool,start,Math.PI),pool[0])
 const wave=cone([...pool,...[7,2,1,3,4,5,6].map(x=>mob(x))],{start,angle,target:pool[3].id})
 assert.deepEqual(wave.map(m=>m.state.x),[320,1,2,3,4,5])
})
test('one mark per action, three stacks, per owner, timeout, respawn and death',()=>{
 const a=new Map(),b=new Map()
 const hit=(time,action,timeBorn=1,owner=a,kill=false)=>addMark(owner,'slime',timeBorn,time,action,kill)?.count
 assert.equal(hit(0,1),1)
 assert.equal(hit(10,1),undefined)
 assert.equal(hit(3000,2),2)
 assert.equal(hit(6500,3),3)
 assert.equal(hit(6900,4),3)
 assert.equal(hit(6900,4,1,b),1)
 assert.equal(hit(6900+life,5),1)
 assert.equal(hit(14000,6),2)
 assert.equal(hit(14200,7,2),1)
 assert.equal(hit(14300,8,2,a,true),2)
 assert.equal(a.size,0)
})
test('trial ranks respect the approved board',()=>{
 assert(allowed(firstPreset,preset))
 assert(!allowed(firstPreset, [1,1,0,0,0,0,0,0]))
 assert(!allowed(firstPreset, [11,...preset.slice(1)]))
 assert(!allowed(firstPreset.map(()=>0),preset))
 for(let r=1;r<=10;r++){
   assert(allowed(firstPreset,[r,...preset.slice(1)]))
   assert.equal(skills[0].value(r).split('|')[0],'ดาเมจ '+damage(r)+'%')
 }
 assert.deepEqual([skills[0].cost(1),skills[0].cost(10),skills[0].cd],[12,18,1.4])
})
