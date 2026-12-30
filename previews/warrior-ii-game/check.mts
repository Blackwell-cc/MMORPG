import assert from 'node:assert/strict'
import {test} from 'node:test'
import {classCombo,paths,warriorII} from '../../packages/shared/src/data/warrior-ii.ts'
import {WARRIOR_BASIC_COMBO} from '../../packages/shared/src/data/warrior.ts'

test('ordinary Warrior remains the original three swings',()=>{
  assert.equal(warriorII,undefined)
  assert.deepEqual(WARRIOR_BASIC_COMBO.map(m=>m.durationMs),[225,295,410])
})
for(const profile of Object.values(paths)){
  test(profile.title+' preserves the three contacts and recovery at 110% speed',()=>{
    const moves=classCombo(profile)
    assert.equal(moves.length,3)
    let elapsed=0
    for(const [i,move] of moves.entries()){
      const beat=move.beats[0]!
      assert.equal(move.beats.length,1)
      assert.equal(move.durationMs,move.cooldownMs)
      assert.equal(beat.damage,profile.damage[i])
      assert.ok(beat.swingAtMs!<beat.atMs && beat.atMs<move.durationMs)
      assert.equal(elapsed+beat.atMs,Math.round(profile.contact[i]!*1000/66))
      elapsed+=move.durationMs
    }
    assert.equal(elapsed,profile.id===1?1939:2545)
  })
}
