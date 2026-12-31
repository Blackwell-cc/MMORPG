// G5.200 — the overview does not grant a class, ranks or combat actions.
import {archerIIPlayable,paths,pathSkill} from '@upclass/shared/data/archer-ii.ts'
import {VOLLEY,PIERCE} from '@upclass/shared/data/archer.ts'
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";

import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { learnStarters, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const services = withPlaytestStart(createDurableServices(":memory:", { sqlite: { checkpointWorker: false } }));
let server: ColyseusTestServer;
before(async () => { setPlaytest(true); server = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => { setPlaytest(false); await server.shutdown(); await services.save.close(); });

const enter = async (room: FieldRoom, playerKey: string) =>
  watch(await server.sdk.joinById(room.roomId, { playerKey, name: "Test", archerTrial: true }) as never);
const seat = (room: FieldRoom, p: TestPlayer) => room["runtimes"].get(p.sessionId)!;

async function field() {
  const { room } = await makeRoom(server, { spawn: { x: 1000, y: 800 }, slimes: [{ x: 1300, y: 800 }] });
  const key = newRequestId("archer-ii-key");
  const p = await enter(room, key);
  await learnStarters(room, p, "archer");
  seat(room, p).growth.record.skillsLearned[PIERCE.id] = 1;
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 10_000_000;
  m.stun(room.now + 1e9);
  return { room, p, key };
}
const shoot = (room: FieldRoom, p: TestPlayer, skillId: string | undefined = VOLLEY.id, requestId = newRequestId()) =>
  sendAndWait(room, p, C2S.attack, { kind: skillId ? "skill" : "basic", ...(skillId ? { skillId } : {}), requestId, targetId: "slime-1", aimX: 1300, aimY: 800 });

test('Archer II stays locked for both paths, including direct skill requests',async()=>{
  const {room,p}=await field()
  const rt=seat(room,p)
  assert.equal(archerIIPlayable,false)
  assert.equal(rt.state.archerTrial,true)
  const skills=Object.values(paths).flat()
  assert.equal(new Set(skills.map(s=>s.id)).size,24)
  const before=structuredClone(rt.growth.record.skillsLearned)
  const mp=rt.growth.mp
  for(const path of ['drake','night'] as const){
    await sendAndWait(room,p,'archerPath',path)
    assert.equal(rt.state.archerPath,'')
    assert.equal(paths[path].length,12)
    for(const skill of paths[path]){
      assert.equal(pathSkill(path,skill.id),undefined)
      const count=p.rejected.length
      await shoot(room,p,skill.id)
      await until(()=>p.rejected.length>count,skill.name)
      assert.equal(p.rejected.at(-1)!.reason,'not-learned')
      assert.equal(rt.skillReadyAt.has(skill.id),false)
    }
  }
  assert.equal(p.actions.length,0)
  assert.equal(rt.growth.mp,mp)
  assert.deepEqual({...rt.growth.record.skillsLearned},{...before})
  await shoot(room,p)
  await until(()=>p.actions.some(a=>a.moveId===VOLLEY.id),'Archer I remains usable')
})
