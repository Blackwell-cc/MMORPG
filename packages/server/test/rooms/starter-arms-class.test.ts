// (G7.107 แชมป์ 22 ธ.ค. 2026) ห้องจริงบนเซฟ SQLite: Novice ได้ดาบและโล่เริ่มต้น (G7.105) แล้วเปลี่ยนอาชีพ
// สองชิ้นออกจากมือในเซฟและในห้องทันที (state.gear) กระเป๋าได้ข้อมูลใหม่ก่อนผลเปลี่ยนอาชีพ ยิงได้เลยไม่ต้องเข้าใหม่
// (G7.120) ทั้งสามอาชีพสวมชุดของอาชีพครบ 5 ช่องแทน · ส่งคำขอซ้ำและเข้าใหม่ไม่ได้ซ้ำ
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, FIRST_MAP, type ChangeJobResult } from "@upclass/shared";
import { CLASS_ARMS, CLASS_KIT_HATS, CLASS_KITS, ITEM } from "@upclass/shared/data/items.ts";
import { VOLLEY } from "@upclass/shared/data/archer.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId, sendAndWait, metTrainer, learnStarters } from "./helpers.ts";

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
  /** The newest bag the client had when each class-change answer arrived. */
  const bagAtJob: (typeof p.inventories)[number][] = [];
  sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => { jobs.push(m); bagAtJob.push(p.inventories.at(-1)!); });
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { jobs, bagAtJob });
}
const handsOf = (room: FieldRoom, sessionId: string) => {
  const gear = room.state.players.get(sessionId)!.gear;
  return [gear.get("right-hand"), gear.get("left-hand")];
};
/** (G7.120) every kit slot as the room state shows it to all players */
const kitOf = (room: FieldRoom, sessionId: string, jobId: string) => {
  const gear = room.state.players.get(sessionId)!.gear;
  return CLASS_KITS[jobId]!.map(([slot]) => [slot, gear.get(slot)]);
};
const owned = async (playerId: string, type: string) =>
  [...(await services.save.getEquipped(playerId)), ...(await services.save.getInventory(playerId))].filter((x) => x.itemTypeId === type).length;

for (const jobId of ["warrior", "archer", "mage"] as const) {
  test(`G7.107 ห้องจริง: Novice ถือดาบโล่เริ่มต้น เป็น ${jobId} แล้วสวมชุดของอาชีพครบทันที (G7.106 G7.120) โจมตีได้ · ส่งซ้ำและเข้าใหม่ไม่ย้ายซ้ำ`, async () => {
    const { room, clock } = await makeRoom(server, { slimes: [{ x: jobId === "warrior" ? 1080 : 1240, y: 800 }], spawn: { x: 1000, y: 800 }, sight });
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
    const kit = CLASS_KITS[jobId]!, arm = kit[0]![1], off = kit[1]![1];
    if (jobId !== "warrior") assert.equal(arm, CLASS_ARMS[jobId], "the same weapon the login grant gives");
    assert.deepEqual(handsOf(room, p.sessionId), [arm, off], "state.gear: the class weapon and off hand replace them without a relog");
    assert.deepEqual(kitOf(room, p.sessionId, jobId), kit, "state.gear: shirt and pants too");
    assert.equal(room.state.players.get(p.sessionId)!.gear.get("head"), undefined, "the class hat is not put on");
    assert.ok(p.inventories.length > seen, "the bag and C window get the new inventory");
    const bag = p.bagAtJob[0]!; // it must already be there when the answer arrives: the client changes looks from it
    assert.deepEqual((bag.equipped ?? []).map((e) => [e.slot, e.itemTypeId]).sort(), kit.map((row) => [...row]).sort());
    assert.equal(bag.stacks.filter((x) => x.itemTypeId === CLASS_KIT_HATS[jobId]).length, 1, "the class hat waits in the bag");
    assert.deepEqual(bag.stacks.filter((x) => x.itemTypeId === SWORD || x.itemTypeId === SHIELD).map((x) => x.itemTypeId).sort(), [SHIELD, SWORD].sort());

    // Shots are accepted right away (mage-no-target was the G7.107 bug), the basic attack before a point is spent (G5.92).
    const rt = room["runtimes"].get(p.sessionId)!, slime = room.monster("slime-1")!;
    assert.deepEqual(p.jobs[0]!.growth.skillPoints, 1); // (G4.60)
    assert.ok(Object.values(p.jobs[0]!.growth.skillRanks).every((rank) => rank === 0));
    for (const [kind, skillId] of [["basic", undefined], ["skill", { warrior: WARRIOR_SKILL1.moveId, archer: VOLLEY.id, mage: MAGE_SKILLS[0]!.id }[jobId]]] as const) {
      if (kind === "skill") await learnStarters(room, p, jobId);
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
    assert.deepEqual(kitOf(next, back.sessionId, jobId), kit, "relog: still worn, no second set");
    for (const type of [...kit.map(([, id]) => id), CLASS_KIT_HATS[jobId]!]) assert.equal(await owned(playerId, type), 1, type);
    assert.equal(await owned(playerId, SWORD), 1);
    assert.equal(await owned(playerId, SHIELD), 1);
    await back.sdk.leave();
  });
}
