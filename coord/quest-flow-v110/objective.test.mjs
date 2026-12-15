import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentObjective } from './objective.mjs'
import { FIRST_STEPS_QUEST, talkEventId } from '../../packages/shared/src/data/quests.ts'
import { NPC_BY_ID } from '../../packages/shared/src/data/npcs.ts'
import { ITEM } from '../../packages/shared/src/data/items.ts'
import { SLIME_LEAF } from '../../packages/shared/src/data/slime.ts'
import { createMemoryServices } from '../../packages/server/src/testing/memory-services.ts'
import { setServices } from '../../packages/server/src/services.ts'
import { questSnapshot, worldStore } from '../../packages/server/src/world/world-services.ts'
import { questLines, newlyCompleted } from '../../packages/client/src/logic/town.ts'

// Fixtures only. The production host supplies its own targets.
const goals = {buy: 1, defeat: 9, sell: 1}
const start = Object.freeze({
  where: 'town', accepted: false, equippedOnce: false, bought: 0, defeats: 0,
  available: 0, sold: 0, reported: false,
})
const ready = {...start,accepted:true,equippedOnce:true,bought:1}
const field = {...ready,where:'field'}
const step = s => currentObjective(s, goals)

test('Re-enter at every milestone. A repeated snapshot has no effects', () => {
  let state = start
  for (const [patch,expected] of [
    [{},'accept'],[{accepted:true},'equip'],[{equippedOnce:true},'buy'],
    [{bought:1},'depart'],[{where:'field'},'hunt'],[{defeats:9},'collect'],
    [{available:2},'return'],[{where:'town'},'sell'],[{sold:1,available:1},'report'],
    [{reported:true},undefined],
  ]) {
    state=Object.freeze({...state,...patch})
    assert.equal(step(state)?.kind, expected)
    assert.deepEqual(step(JSON.parse(JSON.stringify(state))),step(state))
  }
  assert.equal(step(null),null)
  assert.equal(step({...ready,where:'loading'}),null)
})

test('Talking, navigating or closing a panel cannot grant membership or finish', () => {
  const localOnly={arrived:true,clicked:true,dialogueClosed:true}
  assert.equal(step({...start,...localOnly}).kind,'accept')
  assert.equal(step({...ready,defeats:9,sold:1,...localOnly}).kind,'report')
  assert.equal(step({...ready,defeats:9,sold:1,reported:true}),null)
})

test('Early loot and re-entry retain credit. A hit is not a kill', () => {
  const partial={...field,defeats:4,available:1}
  const active=step({...partial,hit:true})
  assert.deepEqual(active,{kind:'hunt',target:SLIME_LEAF.typeId,progress:4,goal:9})
  assert.equal(step({...partial,where:'town'}).kind,'depart')
  assert.equal(step({...partial,defeats:9}).kind,'return')
  assert.equal(step({...field,defeats:9}).target,ITEM.slimeJelly)
  assert.equal(step({...ready,defeats:9,available:0}).kind,'depart')
})

test('A partial sale and a consumed potion never reset earlier milestones', () => {
  const s={...ready,defeats:12,sold:1,available:2,potionsRemaining:0}
  assert.deepEqual(currentObjective(s,{...goals,sell:3}),{kind:'sell',target:'town-buyer',progress:1,goal:3})
  assert.equal(step({...s,available:0}).kind,'report')
  assert.throws(()=>currentObjective(s,{...goals,sell:0}),RangeError)
  assert.throws(()=>step({...s,defeats:NaN}),RangeError)
})

test('The three interaction targets exist in the live NPC catalogue', () => {
  for (const state of [start,{...ready,bought:0},{...ready,defeats:9,available:2},{...ready,defeats:9,sold:1}]) {
    assert.equal(NPC_BY_ID.get(step(state).target)?.role,'talk')
  }
})

// Exercise the current repository boundary only. This does not add the proposed
// stages to the server or claim that the server already handles acceptance.
test('Existing quest store → reconnect snapshot → existing client tracker. No duplicate toast',async()=>{
  setServices(createMemoryServices())
  const playerId='quest-flow-local-test'
  const row=async()=>questLines((await questSnapshot(playerId)).quests)
  const before=await row()
  const q=FIRST_STEPS_QUEST
  const record={playerId,questId:q.id,goal:q.goal,eventId:talkEventId('guild-clerk')}
  assert.equal((await worldStore().advanceQuest(record)).changed,true)
  const after=await row()
  assert.equal((await worldStore().advanceQuest(record)).changed,false)
  const resumed=await row()
  assert.deepEqual(resumed,after)
  assert.equal(newlyCompleted(before,after).length,1)
  assert.equal(newlyCompleted(after,resumed).length,0)
  assert.equal(newlyCompleted([],resumed).length,0)
})
