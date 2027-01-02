// (G7.103 แชมป์ 22 ธ.ค. 2026) ห้องจริงบนเซฟ SQLite: Novice สวมตำรา (MP จากอุปกรณ์) แล้ว MP สูงสุดต้องอยู่
// หลังเซิร์ฟเวอร์ส่งค่าเติบโตทุกครั้ง (snapshot คิด MP ใหม่ผ่าน refreshNoviceMp) และหลังออกแล้วเข้าใหม่
// เดิม gearBonus ไม่มี mp: Lv.10 MP 48 → สวมตำรา 60 → snapshot ครั้งถัดไปกลับ 48
// ตำราใช้ได้เฉพาะ Mage (Novice ยังไม่เลือกอาชีพได้ not-equippable) จึงเปลี่ยนเป็น Mage ที่ Lv.10 ก่อน · โหมด Novice ยังเปิด (noviceProfile)
// ทดสอบสองแบบสวิตช์: ออนไลน์ (UPCLASS_COMBAT_STATS=0 ค่าพลังปิด ผลอุปกรณ์ปิด) และผลอุปกรณ์เปิด
// ค่าอื่น (ATK MATK DEF MDEF HP) ต้องเท่าสูตรเดิมทุกตัว: งานนี้เปลี่ยนแค่ MP ที่หายไป ไม่แตะตัวเลขสมดุล
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, FIRST_MAP, type ChangeJobResult, type EquipResult, type GrowthSnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { setCombatStats, setGearEffects, seatCombatStats } from "../../src/growth/combat-stats.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { createMemoryGrowthLedger } from "../../src/growth/memory-growth.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, until, newRequestId,metTrainer } from "./helpers.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-novice-gear-mp-"));
let server: ColyseusTestServer;
let services: DurableServices;
let restore: () => void = () => {};
before(async () => {
  setNoviceMode(true);
  services = createDurableServices(join(dir, "save.sqlite"), { sqlite: { checkpointWorker: false } });
  server = await bootFreePort(createServer(services, { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => { restore(); resetFieldRoomConfig(); await server.cleanup(); });
after(async () => {
  await server.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const BOOK = ITEM.puffcapBook;
const sight = emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height);
const room0 = () => makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 }, sight });

function switches(combat: boolean, effects: boolean) {
  const priorCombat = setCombatStats(combat), priorEffects = setGearEffects(effects);
  restore = () => { setCombatStats(priorCombat); setGearEffects(priorEffects); restore = () => {}; };
}

async function enter(room: FieldRoom, key: string) {
  const sdk: SdkRoom = await server.sdk.joinById(room.roomId, { playerKey: key, name: "ตำรา" });
  const p = watch(sdk), answers: EquipResult[] = [], jobs: ChangeJobResult[] = [];
  sdk.onMessage(S2C.equipResult, (m: EquipResult) => answers.push(m));
  sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => jobs.push(m));
  for (const type of [S2C.mageBolt, S2C.quest, S2C.nameRequired]) sdk.onMessage(type, () => {});
  await until(() => p.growths.length > 0, "growth แรก");
  return Object.assign(p, { room, answers, jobs, rt: () => room["runtimes"].get(p.sessionId)! });
}
type Seen = Awaited<ReturnType<typeof enter>>;

/** Put one item in the saved bag through the real drop and pickup path. */
async function give(playerId: string, itemTypeId: string): Promise<string> {
  const before = new Set((await services.save.getInventory(playerId)).map((s) => s.stackId));
  const [drop] = services.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId, qty: 1 }] });
  const got = await services.loot.pickup({ requestId: newRequestId(), playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(got.ok, true, JSON.stringify(got));
  return (await services.save.getInventory(playerId)).find((s) => !before.has(s.stackId))!.stackId;
}

async function ask(p: Seen, type: string, body: Record<string, unknown>) {
  const n = p.answers.length;
  p.sdk.send(type, { requestId: newRequestId(), ...body });
  await until(() => p.answers.length > n, type);
  const answer = p.answers.at(-1)!;
  if (type === C2S.unequip) {
    assert.equal(answer.ok, false);
    assert.equal(answer.reason, "weapon-required");
  } else assert.equal(answer.ok, true, JSON.stringify(answer));
}

/** Ask the room for one more growth message: this runs snapshot(), where the MP used to drop.
 * The manual clock means the room only ticks (and flushes growth) when the test advances it. */
async function resend(p: Seen): Promise<GrowthSnapshot> {
  const n = p.growths.length;
  p.rt().growth.markDirty();
  p.room.advance(50);
  await until(() => p.growths.length > n, "growth อีกรอบ");
  return p.growths.at(-1)!;
}

/** Everything but MP must equal the Novice formula fed with the old inputs (gearBonus only). */
function onlyMpChanged(p: Seen, level: number, growth: GrowthSnapshot) {
  const seat = p.rt().growth;
  const old = noviceCombat(level, noviceClassOf(seat.jobId), seat.record.statsAdded, seat.gearBonus);
  const keys = ["atk", "matk", "def", "mdef", "maxHp", "critPct"] as const;
  assert.deepEqual(Object.fromEntries(keys.map((k) => [k, growth.combat![k]])), Object.fromEntries(keys.map((k) => [k, old[k]])));
  assert.equal(p.rt().state.maxHp, old.maxHp, "HP สูงสุดในห้องไม่เปลี่ยน");
}

for (const mode of [
  { name: "ออนไลน์ UPCLASS_COMBAT_STATS=0 (ค่าพลังปิด ผลอุปกรณ์ปิด)", combat: false, effects: false },
  { name: "ผลอุปกรณ์เปิด", combat: false, effects: true },
]) {
  test(`G7.103 ห้องจริง SQLite ${mode.name}: MP จากตำราอยู่หลัง snapshot และหลังเข้าใหม่ ห้ามถอดให้มือว่าง`, async () => {
    switches(mode.combat, mode.effects);
    const key = "novice-book-mp-" + newRequestId();
    const { room } = await room0();
    const p = await enter(room, key);
    p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
    await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
    await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "mage" });
    await until(() => p.jobs.length === 1, "เปลี่ยนเป็น Mage");
    assert.equal(p.jobs[0]!.ok, true, JSON.stringify(p.jobs[0]));
    assert.equal(p.rt().growth.noviceProfile, true);
    // (G7.120) the class kit already wears a book with MP: it counts at once, even after a rejected removal. The hat waits in the bag.
    const kit = await resend(p), kitMp = p.rt().growth.worn.mp;
    assert.ok(kitMp >= 12, `the class kit gives MP: ${kitMp}`);
    await ask(p, C2S.unequip, { slot: "left-hand" });
    assert.equal(p.rt().growth.worn.mp, kitMp);
    const base = noviceCombat(10, noviceClassOf(p.rt().growth.jobId), p.rt().growth.record.statsAdded).maxMp;
    assert.equal(kit.jobId, "mage");
    assert.equal(kit.maxMp, base + kitMp);
    assert.equal((await resend(p)).maxMp, kit.maxMp);

    const playerId = p.rt().playerId;
    await ask(p, C2S.equip, { stackId: await give(playerId, BOOK) });
    assert.equal(room.state.players.get(p.sessionId)!.gear.get("left-hand"), BOOK);
    const gearMp = p.rt().growth.worn.mp;
    assert.ok(gearMp >= 12, `the book's own MP line is 12 (rolled MP may add more): ${gearMp}`);

    for (const round of [1, 2]) {
      const g = await resend(p);
      assert.equal(g.maxMp, base + gearMp, `snapshot ${round}: max MP keeps the book`);
      assert.equal(g.combat!.maxMp, base + gearMp, `snapshot ${round}: combat view agrees`);
      assert.equal(seatCombatStats(p.rt().growth, 10).maxMp, base + gearMp);
      onlyMpChanged(p, 10, g);
    }
    // MP can be filled up to the new max and stays there through another snapshot.
    p.rt().growth.mp = p.rt().growth.maxMp;
    assert.equal((await resend(p)).mp, base + gearMp);

    await p.sdk.leave();
    await until(() => !room.state.players.has(p.sessionId), "ออกจากห้อง");
    // The room closes when the last player leaves: re-enter a new room, like logging back in.
    const next = (await room0()).room;
    const back = await enter(next, key);
    assert.equal(next.state.players.get(back.sessionId)!.gear.get("left-hand"), BOOK, "relog: still wearing the book");
    const relog = await resend(back);
    assert.equal(relog.maxMp, base + gearMp, "relog: max MP keeps the book");
    assert.equal(relog.mp, base + gearMp, "relog: MP starts full, book included");
    onlyMpChanged(back, 10, relog);

    // A rejected hand removal after reconnect cannot clear the item or its MP.
    await ask(back, C2S.unequip, { slot: "left-hand" });
    const off = await resend(back);
    assert.equal(off.maxMp, base + gearMp);
    assert.equal(off.mp, relog.mp);
    assert.equal(back.rt().growth.worn.mp, gearMp);
    assert.equal(next.state.players.get(back.sessionId)!.gear.get("left-hand"), BOOK);
    await back.sdk.leave();
  });
}

test("G7.103 นอกโหมด Novice ผลอุปกรณ์ปิด: MP จากอุปกรณ์คิดเหมือนเดิม (งานนี้ไม่แตะทางนี้)", async () => {
  switches(false, false);
  setNoviceMode(false);
  try {
    const seat = new GrowthSeat(await createMemoryGrowthLedger().loadGrowth("g7103-plain"), 10);
    assert.equal(seat.noviceProfile, false);
    const before = seat.maxMp;
    seat.setGear({ ...emptyGearTotals(), mp: 12 }, true);
    assert.equal(seat.snapshot(10).maxMp, before + 12);
    assert.equal(seat.snapshot(10).maxMp, before + 12);
    seat.setGear(emptyGearTotals());
    assert.equal(seat.snapshot(10).maxMp, before);
  } finally {
    setNoviceMode(true);
  }
});
