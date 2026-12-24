// (G4.20 แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์ค่าพลัง Warrior ในห้องทุ่งจริง
// ปิด (ค่าเริ่มต้น) = เกมวันนี้ทุกอย่าง · เปิด: Lv 1 ไม่ลงแต้มตีมอนตายด้วยจำนวนครั้งและดาเมจเท่าเดิมทุกครั้ง (ตัวอ้างอิง)
// ลง STR แล้วดาเมจขึ้นตาม ATK · ลง VIT แล้ว HP สูงสุดขึ้น · S2C.growth ส่งค่าพลังที่ใช้จริง
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP } from "@upclass/shared";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { WARRIOR_BASIC_COMBO } from "@upclass/shared/data/warrior.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setClassTrial, setGearEffects, combatStatsFromEnv, combatStatsOn, setCombatStats } from "../../src/growth/combat-stats.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let keySeq = 0;

before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  setCombatStats(false);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SLIME = "slime-1";
const AT = { x: 1100, y: 800 };
const aim = { aimX: AT.x, aimY: AT.y };

/** ตีปกติรัวจนสไลม์ตาย (คลิกถัดไปภายในช่วงคอมโบ) · คืนดาเมจทุกครั้งที่โดน */
async function killSlime(monsterBreak: boolean, prepare?: (room: FieldRoom, p: TestPlayer) => Promise<void>): Promise<number[]> {
  const { room } = await makeRoom(colyseus, { slimes: [AT], spawn: { x: 1050, y: 800 }, monsterBreak });
  const a = await join(colyseus, room, `key-cs-${++keySeq}`, "A");
  await prepare?.(room, a);
  const slime = room.monster(SLIME)!;
  for (let i = 0; i < 40 && slime.state.hp > 0; i++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("cs"), kind: "basic", ...aim });
    const move = WARRIOR_BASIC_COMBO[i % WARRIOR_BASIC_COMBO.length]!;
    room.advance(move.durationMs + 20);
  }
  assert.ok(slime.state.hp <= 0, "สไลม์ตาย");
  await until(() => a.hits.some((h) => h.targetKind === "monster" && h.killed), "ได้ผลฮิตที่ฆ่า");
  return a.hits.filter((h) => h.targetKind === "monster").map((h) => h.damage);
}

async function allocate(room: FieldRoom, p: TestPlayer, add: Record<string, number>) {
  const before = p.growths.length;
  p.sdk.send(C2S.allocateStats, { requestId: newRequestId("alloc"), add });
  await until(() => p.growths.length > before && Object.entries(add).every(([k, v]) => p.growths.at(-1)!.statsAdded[k as "str"] === v), "ลงแต้มสำเร็จ");
  await until(() => room.state.players.get(p.sessionId) !== undefined, "ยังอยู่ในห้อง");
}

test("สวิตช์อ่านจาก UPCLASS_COMBAT_STATS · ค่าเริ่มต้นปิด", () => {
  assert.equal(combatStatsOn(), false);
  assert.equal(combatStatsFromEnv({}), false);
  assert.equal(combatStatsFromEnv({ UPCLASS_COMBAT_STATS: "1" }), true);
  assert.equal(combatStatsFromEnv({ UPCLASS_COMBAT_STATS: " TRUE " }), true);
  assert.equal(combatStatsFromEnv({ UPCLASS_COMBAT_STATS: "0" }), false);
});

for (const monsterBreak of [false, true]) {
  test(`Lv 1 ไม่ลงแต้ม: เปิดสวิตช์แล้วตีสไลม์ตายด้วยดาเมจและจำนวนครั้งเท่าเดิม (โล่ ${monsterBreak ? "เปิด" : "ปิด"})`, async () => {
    const off = await killSlime(monsterBreak);
    await colyseus.cleanup();
    setCombatStats(true);
    const on = await killSlime(monsterBreak);
    assert.deepEqual(on, off);
    assert.ok(off.length >= 4, `ตี ${off.length} ครั้ง`);
  });
}

test("สวิตช์ปิด: ลง STR แล้วดาเมจเท่าเดิม · S2C.growth บอกค่าที่ใช้จริง (ATK 50 live false)", async () => {
  let snapshotAtk = 0;
  const dmg = await killSlime(false, async (room, p) => {
    await allocate(room, p, { str: 5 });
    const c = p.growths.at(-1)!.combat!;
    assert.equal(c.live, false);
    snapshotAtk = c.atk;
  });
  assert.equal(snapshotAtk, 50);
  assert.equal(dmg[0], WARRIOR_BASIC_COMBO[0]!.beats[0]!.damage);
});

test("สวิตช์เปิด: STR +5 → ATK 55 ดาเมจจังหวะแรก 18 × 55 ÷ 50 = 20", async () => {
  setCombatStats(true);
  let atk = 0;
  const dmg = await killSlime(false, async (room, p) => {
    assert.equal(p.growths.at(-1)!.combat!.live, true);
    await allocate(room, p, { str: 5 });
    atk = p.growths.at(-1)!.combat!.atk;
  });
  assert.equal(atk, 55);
  assert.equal(dmg[0], 20);
});

test("สวิตช์เปิด: VIT +5 → HP สูงสุด 110 HP ปัจจุบันเพิ่มตาม · DEF 13 · ปิดสวิตช์ HP คงสูตรเดิม", async () => {
  setCombatStats(true);
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, `key-cs-${++keySeq}`, "A");
  const st = room.state.players.get(a.sessionId)!;
  assert.deepEqual([st.maxHp, st.hp], [100, 100]);
  await allocate(room, a, { vit: 5 });
  await until(() => st.maxHp === 110, "HP สูงสุดตาม VIT");
  assert.equal(st.hp, 110);
  const c = a.growths.at(-1)!.combat!;
  assert.deepEqual([c.maxHp, c.def, c.live], [110, 13, true]);

  setCombatStats(false);
  const b = await join(colyseus, room, `key-cs-${++keySeq}`, "B");
  await allocate(room, b, { vit: 5 });
  const sb = room.state.players.get(b.sessionId)!;
  assert.equal(sb.maxHp, 100, "สวิตช์ปิด VIT ไม่มีผล");
  assert.equal(b.growths.at(-1)!.combat!.maxHp, 100);
});

// (G5.32 ตรวจรวม Archer) Archer และ Mage ทดลองไม่ใช้สูตรค่าพลัง Warrior แม้สวิตช์เปิด (GrowthSeat.trialRanged)
async function archerHunt(prepare?: (room: FieldRoom, p: TestPlayer) => Promise<void>) {
  const { room } = await makeRoom(colyseus, {
    slimes: [{ x: 1200, y: 800 }], spawn: { x: 1000, y: 800 }, monsterBreak: false,
    sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
  });
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: `key-cs-${++keySeq}`, name: "Bow", archerTrial: true })) as SdkRoom;
  const p = watch(sdk);
  await (sdk as any).waitForInitialState();
  await until(() => p.growths.length > 0, "S2C.growth ของ Archer");
  assert.equal(room.state.players.get(p.sessionId)!.archerTrial, true);
  await prepare?.(room, p);
  const slime = room.monster(SLIME)!;
  for (let i = 0; i < 20 && slime.state.hp > 0; i++) {
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("arrow"), kind: "basic", aimX: 1200, aimY: 800, targetId: SLIME });
    room.advance(ARCHER_BASIC.durationMs + 50);
  }
  assert.ok(slime.state.hp <= 0, "สไลม์ตาย");
  await until(() => p.hits.some((h) => h.killed), "ผลฮิตที่ฆ่า");
  return { room, p, damage: p.hits.filter((h) => h.targetKind === "monster").map((h) => h.damage) };
}

test("Archer ทดลอง: สวิตช์ค่าพลังเปิดแล้วดาเมจเท่าเดิม · ลง STR VIT ไม่มีผล · S2C.growth บอก live false", async () => {
  setPlaytest(true);
  try {
    const off = await archerHunt();
    await colyseus.cleanup();
    setCombatStats(true);
    let hp = 0;
    const on = await archerHunt(async (room, p) => {
      p.sdk.send(C2S.allocateStats, { requestId: newRequestId("alloc"), add: { str: 3, vit: 2 } });
      await until(() => p.growths.at(-1)!.statsAdded.vit === 2, "ลงแต้มได้");
      hp = room.state.players.get(p.sessionId)!.maxHp;
      assert.equal(p.growths.at(-1)!.combat!.live, false);
    });
    assert.deepEqual(on.damage, off.damage);
    assert.equal(hp, 100, "VIT ไม่เพิ่ม HP ของ Archer ทดลอง");
    assert.ok(off.damage.every((d) => d === ARCHER_BASIC.beats[0]!.damage || d > 0));
  } finally {
    setPlaytest(false);
  }
});

test("G4.25 three classes break the same slime and earn identical Base and Job EXP",async()=>{
  setPlaytest(true);
  const old = setGearEffects(true);
  setClassTrial(true);
  try {
    let warrior!: TestPlayer;
    const damage = await killSlime(true, async (_room,p) => {warrior=p;});
    await until(()=>warrior.rewards.length>0,"warrior kill reward");
    assert.equal(warrior.rewards[0]!.expGained,12);
    assert.equal(warrior.rewards[0]!.jobExpGained,7);
    assert.deepEqual(damage.slice(0,2),[18,24]);
    assert.equal(damage.length,6);
    await colyseus.cleanup();
    for(const role of ["mage","archer"] as const) {
      const {room} = await makeRoom(colyseus,{
        // (G3.10) ฮิตแรกทำโล่แตกแบบหักโล่ก่อนทั้งฮิต (shieldSplitPct 100)
        slimes:[{x:1200,y:800}],spawn:{x:1000,y:800},monsterBreak:true,shieldSplitPct:100,
        sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)
      });
      const sdk = await colyseus.sdk.joinById(room.roomId,{
        playerKey:"key-cs-"+(++keySeq), name:role, mageTrial:role==="mage", archerTrial:role==="archer"
      }) as SdkRoom;
      const p = watch(sdk);
      await until(()=>p.growths.length>0,"initial class stats");
      assert.equal(p.growths[0]!.combat!.openingClass,role);
      const hits=role==="mage"?2:3;
      for(let i=0;i<hits;i++){
        await sendAndWait(room,p,C2S.attack,{requestId:newRequestId("hunt"),kind:"basic",aimX:1200,aimY:800,targetId:SLIME});
        room.advance(role==="mage"?1100:680);
      }
      await until(()=>p.rewards.length>0,"kill reward");
      const results=p.hits.filter(h=>h.targetKind==="monster");
      assert.equal(results[0]!.damage,role==="mage"?93:56);
      assert.equal(results[0]!.broke,true);
      assert.equal(results.length,hits);
      assert.equal(p.rewards[0]!.expGained,12);
      assert.equal(p.rewards[0]!.jobExpGained,7);
      await colyseus.cleanup();
    }
  }finally{setPlaytest(false);setClassTrial(false);setGearEffects(old);}
});
