import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {test} from 'node:test'
import {magePaths} from '../../packages/shared/src/data/mage-ii.ts'
import {styles} from '../mage-ii-field/motion.mjs'

function read(style:string,playtest='1',mode='development'){
  return JSON.parse(execFileSync(process.execPath,['--import','tsx','--input-type=module','-e',`
    import { MAGE_BASIC as move, MAGE_SPEED as speed, MAGE_TIP as tip } from './packages/shared/src/data/mage.ts'
    console.log(JSON.stringify({move,speed,tip}))
  `],{encoding:'utf8',env:{...process.env,UPCLASS_MAGE_II:style,UPCLASS_ENV:mode,UPCLASS_PLAYTEST:playtest}}))
}
test('regular Mage stays unchanged without a dedicated local room',()=>{
  const base=read('','0')
  assert.equal(base.move.beats[0].damage,17)
  assert.equal(base.move.durationMs,1250/1.5)
  assert.equal(base.speed,1100)
  assert.deepEqual(read('frostfire','0'),base)
  assert.deepEqual(read('thunderstone','1','production'),base)
  assert.deepEqual(read('unknown'),base)
})
for(const [key,profile] of Object.entries(magePaths)){
  test(key+' keeps the approved field release, cadence, damage, speed and socket',async()=>{
    const {move,speed,tip}=read(key)
    const test=profile.id===1?styles.fire:styles.stone
    assert.equal(move.durationMs,test.period)
    assert.equal(move.cooldownMs,test.period)
    assert.equal(move.beats[0].atMs,test.release)
    assert.equal(move.beats[0].reach,test.range)
    assert.equal(move.beats[0].damage,test.power)
    assert.equal(speed,test.speed)
    // No drawing in Node. Only the pose and trigger socket are sampled.
    globalThis.Path2D=class {} as typeof Path2D
    const {createRig,scale}=await import('../mage-ii-motion/rig.mjs')
    const rig=createRig([])
    rig.advance(0,0,0)
    const p=rig.origin(profile.id,rig.poseFor(profile.id,test.release))
    assert.ok(Math.hypot(p.x*scale-tip.x,p.y*scale-tip.y)<.001)
    if(key==='thunderstone'){
      for(const dir of [0,1,-1]){
        rig.advance(.2,dir,dir*43)
        const chamber=rig.poseFor(2,345),punch=rig.poseFor(2,420),open=rig.poseFor(2,test.release)
        assert.equal(chamber.cast.spread,0)
        assert.equal(punch.cast.spread,0)
        assert.equal(open.cast.spread,1)
        assert.ok(chamber.right.hand.x<punch.right.hand.x && punch.right.hand.x<open.right.hand.x)
        const tip=rig.origin(2,open)
        assert.ok(tip.x>open.right.hand.x && Math.abs(tip.y-open.right.hand.y)<6)
        // Check the tuck and recovery between keyframes. At 838 ms the
        // fist formerly passed the belt and flipped to a downward grip.
        const chestHeight=(pose:typeof chamber)=>pose.right.hand.y-pose.chest.y
        for(const t of [135,345,838,905]){
          const pose=rig.poseFor(2,t)
          assert.ok(chestHeight(pose)<-12 && pose.right.hand.x>pose.right.elbow.x)
          assert.equal(pose.cast.spread,0)
        }
        let last=rig.poseFor(2,0).right.hand
        for(let t=5;t<1040;t+=5){
          const pose=rig.poseFor(2,t)
          const hand=pose.right.hand
          assert.ok(Math.abs(hand.a-last.a)<5)
          if(t>=115&&t<=925)assert.ok(chestHeight(pose)<-10)
          if(t>=620&&t<=838)assert.ok(hand.x<=last.x+.1)
          last=hand
          assert.ok(pose.left.hand.x>pose.chest.x+60)
          // At the edge of a running stride the fists can share a height
          // on opposite sides of the torso. Check separation throughout,
          // and vertical clearance when the punching arm passes the rune.
          const dx=pose.left.hand.x-hand.x,dy=hand.y-pose.left.hand.y
          assert.ok(Math.hypot(dx,dy)>50)
          if(dx<100||pose.cast.guard===1)assert.ok(dy>25)
          assert.equal(pose.cast.hover,undefined)
        }
        assert.equal(rig.poseFor(2,1040).cast,undefined)
        const spell=rig.poseFor(2,test.release,true)
        assert.ok(spell.cast.hover && spell.cast.spread===undefined)
        // Advance the stride and breathing through two full attack loops.
        for(let t=0;t<=2*test.period;t+=5){
          rig.advance(.005,dir,dir*1.1)
          const ms=t%test.period,pose=rig.poseFor(2,ms),hand=pose.right.hand
          if(ms>=135&&ms<=905)assert.ok(chestHeight(pose)<-10)
          if(t&&(ms>900||ms<130)){
            assert.ok(Math.hypot(hand.x-last.x,hand.y-last.y)<7)
            assert.ok(Math.abs(hand.a-last.a)<5)
          }
          last=hand
        }
      }
    }
  })
}
