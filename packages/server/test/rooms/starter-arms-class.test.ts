// (G7.107 แชมป์ 22 ธ.ค. 2026) ห้องจริงบนเซฟ SQLite: Novice ได้ดาบและโล่เริ่มต้น (G7.105) แล้วเปลี่ยนอาชีพ
// Archer และ Mage: สองชิ้นออกจากมือในเซฟและในห้องทันที (state.gear) กระเป๋าได้ข้อมูลใหม่ ยิงได้เลยไม่ต้องเข้าใหม่
// ส่งคำขอเปลี่ยนอาชีพซ้ำไม่ย้ายซ้ำ · ออกแล้วเข้าใหม่ยังเหมือนเดิม · Warrior ถือต่อ · ไม่แจกธนูหรือคทา (G7.106)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, FIRST_MAP, type ChangeJobResult } from "@upclass/shared";
import { CLASS_ARMS, ITEM } from "@upclass/shared/data/items.ts";
import { VOLLEY } from "@upclass/shared/data/archer.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId, sendAndWait,metTrainer } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-starter-class-"));
let server: ColyseusTestServer;
let services: DurableServices;
before(async () => {
  setNoviceMode(true);
  services = createDurableServices(join(dir, "save.sqlite"), { sqlite: { checkpointWorker: false } });
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { resetFieldRoomConfig(); await server.cleanup(); });
after(async () => {
  await server.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const SWORD = ITEM.starterSword, SHIELD = ITEM.starterShield;
const sight = emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height);

async function enter(room: FieldRoom, key: string) {
  const sdk: SdkRoom = await server.sdk.joinById(room.roomId, { playerKey: key, name: "เริ่มต้น" });
  const p = watch(sdk), jobs: ChangeJobResult[] = [];
  sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => jobs.push(m));
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { jobs });
}
const handsOf = (room: FieldRoom, sessionId: string) => {
  const gear = room.state.players.get(sessionId)!.gear;
  return [gear.get("right-hand"), gear.get("left-hand")];
};
const owned = async (playerId: string, type: string) =>
  [...(await services.save.getEquipped(playerId)), ...(await services.save.getInventory(playerId))].filter((x) => x.itemTypeId === type).length;

for (const jobId of ["archer", "mage"] as const) {
  test(`G7.107 ห้องจริง: Novice ถือดาบโล่เริ่มต้น เป็น ${jobId} แล้วถืออาวุธของอาชีพทันที (G7.106) ยิงได้ · ส่งซ้ำและเข้าใหม่ไม่ย้ายซ้ำ`, async () => {
    const { room, clock } = await makeRoom(server, { slimes: [{ x: 1240, y: 800 }], spawn: { x: 1000, y: 800 }, sight });
    const key = `starter-${jobId}-` + newRequestId();
    const p = await enter(room, key);
    const playerId = room["runtimes"].get(p.sessionId)!.playerId;
    assert.deepEqual(handsOf(room, p.sessionId), [SWORD, SHIELD], "G7.105: a new Novice holds both");

    p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
    await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
    const requestId = newRequestId(), seen = p.inventories.length;
    await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId, jobId });
    p.sdk.send(C2S.changeJob, { requestId, jobId });
    await until(() => p.jobs.length === 2, "ผลเปลี่ยนอาชีพสองครั้ง");
    assert.deepEqual(p.jobs.map((j) => [j.ok, j.repeated]), [[true, false], [true, true]], JSON.stringify(p.jobs));
    const arm = CLASS_ARMS[jobId]!;
    assert.deepEqual(handsOf(room, p.sessionId), [arm, undefined], "state.gear: the class weapon replaces them without a relog");
    assert.ok(p.inventories.length > seen, "the bag and C window get the new inventory");
    const bag = p.inventories.at(-1)!;
    assert.deepEqual((bag.equipped?.filter((e) => e.slot.endsWith("-hand")) ?? []).map((e) => [e.slot, e.itemTypeId]), [["right-hand", arm]]);
    assert.deepEqual(bag.stacks.filter((x) => x.itemTypeId === SWORD || x.itemTypeId === SHIELD).map((x) => x.itemTypeId).sort(), [SHIELD, SWORD].sort());

    // Archer and Mage shots are accepted right away (mage-no-target was the G7.107 bug).
    const rt = room["runtimes"].get(p.sessionId)!, slime = room.monster("slime-1")!;
    for (const [kind, skillId] of jobId === "archer" ? [["basic", undefined], ["skill", VOLLEY.id]] as const : [["basic", undefined]] as const) {
      clock.t += 20_000; rt.growth.mp = rt.growth.maxMp; slime.state.hp = slime.state.maxHp;
      const rejected = p.rejected.length, acted = p.actions.length;
      await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind, skillId, targetId: slime.id, aimX: slime.state.x, aimY: slime.state.y });
      await until(() => p.actions.length > acted || p.rejected.length > rejected, skillId ?? kind);
      assert.equal(p.rejected.length, rejected, `${jobId} ${skillId ?? kind}: ${JSON.stringify(p.rejected.at(-1))}`);
    }

    await p.sdk.leave();
    await until(() => !room.state.players.has(p.sessionId), "ออกจากห้อง");
    // The room closes when the last player leaves: re-enter a new room, like logging back in.
    const next = (await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight })).room;
    const back = await enter(next, key);
    assert.deepEqual(handsOf(next, back.sessionId), [arm, undefined], "relog: still held, no second one");
    assert.equal(await owned(playerId, arm), 1);
    assert.equal(await owned(playerId, SWORD), 1);
    assert.equal(await owned(playerId, SHIELD), 1);
    await back.sdk.leave();
  });
}

test("G7.107 ห้องจริง: Novice เป็น Warrior ถือดาบและโล่เริ่มต้นต่อ", async () => {
  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight });
  const p = await enter(room, "starter-warrior-" + newRequestId());
  p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
  await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
  await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "warrior" });
  await until(() => p.jobs.length === 1, "ผลเปลี่ยนอาชีพ");
  assert.equal(p.jobs[0]!.ok, true);
  assert.deepEqual(handsOf(room, p.sessionId), [SWORD, SHIELD]);
  await p.sdk.leave();
});
