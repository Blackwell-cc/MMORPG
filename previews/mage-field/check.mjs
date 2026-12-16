import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Field,scale,range,world,distance,map} from './field.mjs'
import {isBlocked} from '@upclass/shared/rules/collision.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {DASH} from '@upclass/shared/data/dash.ts'
import {origin} from '../mage-prism/motion.mjs'
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' /= '+b)
const sgn=x=>({x,y:0})
for(const side of [-1,1]){
 for(const far of [false,true]){
   test('first contact on placed target, side '+side+' far '+far,()=>{
     const s=new Field()
     s.hero.side=side
     const t=s.place(far)
     assert.ok(t);assert.equal(Math.sign(t.x-s.hero.x),side)
     assert.ok(far?distance(t,s.hero)>400:distance(t,s.hero)<200)
     assert.ok(s.attack(t));s.advance(1251)
     assert.ok(t.hurt>0);assert.equal(s.hits,1)
   })
 }
 for(const hz of [30,60,144]){
   test('tip, one release, turn, change gear in flight '+side+' at '+hz+' Hz',()=>{
     const s=new Field();s.hero.side=side
     const t=s.place(true)
     assert.ok(s.attack(t))
     assert.ok(!s.attack(t))
     s.equip('left-hand','shield');s.equip('body','armor')
     s.advance(499);assert.equal(s.fired,0)
     s.advance(1)
     const p=s.lastOrigin
     close(p.x,s.hero.x+side*origin.x*scale);close(p.y,s.hero.y+origin.y*scale)
     assert.equal(s.shots.length,1);close(s.shots[0].d,0)
     s.equip('right-hand','blade')
     for(let n=0;n<hz;n++)s.advance(1000/hz,sgn(-side))
     assert.equal(s.hero.side,-side);assert.equal(s.fired,1)
     assert.equal(s.hits,1);assert.ok(t.hurt>0)
     assert.equal(s.shots.length,0);assert.equal(s.pops.length,0)
     assert.equal(s.attack(t),false)
   })
 }
}
test('cancel before release by dash, removal, stop and move',()=>{
 for(const cancel of [s=>s.evade(sgn(1)),s=>s.equip('right-hand','none'),s=>s.cancel(),s=>s.moveTo({x:3800,y:2160})]){
   const s=new Field();s.attack(s.nearest());s.advance(499)
   cancel(s);s.advance(1350);assert.equal(s.fired,0);assert.equal(s.hits,0)
 }
})
test('lost target disappears without re-aiming',()=>{
 const s=new Field()
 const t=s.place(true);s.attack(t);s.advance(525)
 s.targets=s.targets.filter(o=>o!==t);s.advance(1200)
 assert.equal(s.hits,0);assert.equal(s.missed,1)
})
test('first contact only and boundary on caster origin, even with long frames',()=>{
 for(const [dist,expected] of [[range,1],[range+80,0]]){
   const s=new Field(),h=s.hero
   const dummy=offset=>({x:h.x+dist+offset,y:h.y,cy:h.y-20,radius:26,hurt:-1000})
   s.targets=[dummy(0),dummy(50)]
   s.attack(s.targets[0]);s.advance(1800)
   assert.equal(s.fired,1);assert.equal(s.hits,expected);assert.equal(s.missed,1-expected)
   assert.equal(s.targets[1].hurt,-1000)
 }
})
test('walk, stop, diagonal and click speed, turn and dash cooldown',()=>{
 const s=new Field()
 s.advance(200,sgn(-1));assert.equal(s.hero.side,-1)
 close(s.walked,PLAYER.walkSpeed*.2)
 s.advance(100);assert.equal(s.mode,'idle')
 s.advance(200,{x:1,y:1});close(s.walked,PLAYER.walkSpeed*.4)
 s.reset();s.moveTo({x:3980,y:2300});s.advance(250)
 close(s.walked,PLAYER.walkSpeed*.25)
 s.advance(2000);assert.equal(s.goal,null)
 s.reset();assert.equal(s.evade(sgn(1)),true)
 s.advance(DASH.durationMs);close(distance(map.spawn,s.hero),DASH.distance)
 assert.equal(s.evade(sgn(-1)),false)
})
test('shared collision through the bridge and around map obstacles',()=>{
 const s=new Field(),dest={x:4650,y:2270}
 s.moveTo(dest)
 for(let i=0;i<420;i++){
   s.advance(1000/60)
   assert.ok(!isBlocked(world,s.hero.x,s.hero.y,PLAYER.bodyRadius))
 }
 assert.ok(distance(s.hero,dest)<20)
 s.reset()
 for(let i=0;i<1200;i++){
   s.advance(1000/60,sgn(1))
   assert.ok(!isBlocked(world,s.hero.x,s.hero.y,PLAYER.bodyRadius))
 }
 assert.ok(s.hero.x>map.spawn.x&&s.hero.x<map.width-PLAYER.bodyRadius)
})
