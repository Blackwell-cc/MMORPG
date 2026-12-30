// (G3.9 G6.92 · G4.31 แชมป์ ทีม H 26 ธ.ค. 2026) ตาราง EXP และ Job เล็กลง: ตัวละครเก่าไม่เสียเลเวล ไม่เสีย EXP
// ตัวละครที่ EXP ค้างเกินขั้นใหม่: เข้าห้องแล้วเลเวลและ EXP เท่าที่เซฟไว้ แล้วขึ้นเลเวลพร้อม EXP ที่เหลือตอนได้ EXP ครั้งถัดไป (ไม่แปลงเซฟ)
// ไฟล์เซฟ SQLite จริงในโฟลเดอร์ชั่วคราว (ลบตอนจบ) · ห้องทุ่งจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { EXP_TO_NEXT, MAX_LEVEL, expToNextLevel } from "@upclass/shared/data/progression.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { applyJobExpGain, jobMaxLevelOf } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

/** ตารางก่อน 26 ธ.ค. (G6.92 และ Lv 10 ขึ้นไปจาก G4.27) */
const OLD_EXP = [60, 500, 800, 1100, 1450, 1800, 2150, 2450, 2700, 2800, 3600, 4400, 5200, 6200, 7500, 10000, 12500, 15000, 18000];
const OLD_JOB = [160, 230, 340, 470, 620, 810, 1010, 1250, 1510];
const OLD_CLASS_JOB = [250, 450, 700, 900, 1150, 1400, 1700, 2050, 2500];
const below = (level: number) => EXP_TO_NEXT.slice(0, level - 1).reduce((s, n) => s + n, 0);
const jobBelow = (table: readonly number[], jobLevel: number) => table.slice(0, jobLevel - 1).reduce((s, n) => s + n, 0);
const NOVICE_JOB = GROWTH.job.startJobId;

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-exp-old-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  setNoviceMode(true);
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => resetFieldRoomConfig());
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

test("G4.31 ทุกขั้นเร็วขึ้นหรือเท่าเดิม · ทุกค่าที่เซฟเดิมมีได้: เลเวลไม่ลด EXP ที่เก็บมาอยู่ครบ (ตัวละครและ Job)", () => {
  for (let lv = 1; lv <= OLD_EXP.length; lv++) { // ตารางเดิมมีถึง Lv 19 → 20 (ขั้นหลังจากนั้นเพิ่มใน G4.33)
    assert.ok(expToNextLevel(lv) <= OLD_EXP[lv - 1]!, `Lv ${lv}`);
    for (let exp = 0; exp < OLD_EXP[lv - 1]!; exp += lv < 10 ? 1 : 7) {
      const r = applyExpGain(lv, exp, 1);
      if (r.level < lv) assert.fail(`Lv ${lv} EXP ${exp} → Lv ${r.level}`);
      if (r.level < MAX_LEVEL && below(r.level) + r.exp !== below(lv) + exp + 1) assert.fail(`Lv ${lv} EXP ${exp} → Lv ${r.level} EXP ${r.exp} ไม่ครบ`);
    }
  }
  for (const [old, table, jobId] of [[OLD_JOB, GROWTH.job.expToNext, NOVICE_JOB], [OLD_CLASS_JOB, GROWTH.job.classExpToNext, "archer"]] as const) for (let jl = 1; jl <= old.length; jl++) {
    assert.ok(table[jl - 1]! <= old[jl - 1]!, `${jobId} Job ${jl}`);
    for (let je = 0; je < old[jl - 1]!; je++) {
      const r = applyJobExpGain(jl, je, 1, jobId);
      if (r.jobLevel < jl) assert.fail(`Job ${jl} EXP ${je} → Job ${r.jobLevel}`);
      if (r.jobLevel < jobMaxLevelOf(jobId) && jobBelow(table, r.jobLevel) + r.jobExp !== jobBelow(table, jl) + je + 1) assert.fail(`Job ${jl} EXP ${je} → Job ${r.jobLevel} EXP ${r.jobExp} ไม่ครบ`);
    }
  }
});

/** เซฟแบบตัวละครที่เล่นก่อนเปลี่ยนตาราง: EXP และ Job EXP ค้างเกือบเต็มขั้นของตารางเดิม */
const OLD_SAVES = [
  { key: "old-exp-lv1", level: 1, exp: 40, jobLevel: 1, jobExp: 50, after: 1 },
  { key: "old-exp-lv3", level: 3, exp: 790, jobLevel: 3, jobExp: 330, after: 5 },
  { key: "old-exp-lv6", level: 6, exp: 400, jobLevel: 6, jobExp: 200, after: 6 },
  { key: "old-exp-lv9", level: 9, exp: 2690, jobLevel: 9, jobExp: 1500, after: 10 },
  { key: "old-exp-lv10", level: 10, exp: 2790, jobLevel: 10, jobExp: 0, after: 11 },
] as const;

test("G4.31 ตัวละครเก่ามี EXP ค้าง: เข้าห้องเลเวลและ EXP เท่าเดิม ตัวถัดไปขึ้นเลเวลที่ค้างพร้อม EXP ที่เหลือ ออกแล้วเข้าใหม่ค่าเดิม", async () => {
  for (const s of OLD_SAVES) {
    assert.ok(s.exp < OLD_EXP[s.level - 1]!, `${s.key} เป็นค่าที่ตารางเดิมเซฟได้`);
    const { playerId } = await services.save.loadOrCreatePlayer(s.key, "ตัวเก่า");
    let gained = s.exp;
    for (let l = 1; l < s.level; l++) gained += OLD_EXP[l - 1] ?? 0;
    await services.save.applyKillReward({ rewardId: `${s.key}-old`, playerId, expGained: gained, newLevel: s.level, newExp: s.exp, newJobLevel: s.jobLevel, newJobExp: s.jobExp, rewardJobId: NOVICE_JOB });

    const { room } = await makeRoom(colyseus, { slimes: [{ x: 700, y: 600 }], spawn: { x: 620, y: 600 } });
    const p = await join(colyseus, room, s.key, "ตัวเก่า");
    await until(() => p.growths.length > 0, `${s.key} growth`);
    const me = () => room.state.players.get(p.sessionId)!;
    assert.deepEqual([me().level, me().exp, me().expToNext], [s.level, s.exp, expToNextLevel(s.level)], `${s.key} เข้าห้อง`);
    const g0 = p.growths.at(-1)!;
    assert.deepEqual([g0.jobLevel, g0.jobExp], [s.jobLevel, s.jobExp], `${s.key} Job เข้าห้อง`);

    // ล่าต่อหนึ่งตัว: EXP บวกต่อจากค่าเดิมตามตารางใหม่
    const slime = room.monster("slime-1")!;
    slime.state.hp = 1;
    if (slime.state.shield) slime.state.shield = 0;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: "slime-1", aimX: 700, aimY: 600 });
    room.advance(400);
    await until(() => p.rewards.length > 0, `${s.key} ได้รางวัล`);
    const got = p.rewards.at(-1)!.expGained;
    assert.ok(got > 0, `${s.key} ได้ EXP`);
    const want = applyExpGain(s.level, s.exp, got);
    assert.deepEqual([me().level, me().exp], [want.level, want.exp], `${s.key} หลังล่า`);
    if (s.level > 1) assert.equal(me().level, s.after, `${s.key} ขึ้นเลเวลที่ค้างอยู่`);
    assert.equal(below(me().level) + me().exp, below(s.level) + s.exp + got, `${s.key} EXP ไม่หาย`);

    // ออกแล้วเข้าใหม่: ค่าที่เซฟตรงกับในห้อง
    (p.sdk as any).reconnection.enabled = false;
    await p.sdk.leave(true);
    await until(() => room.state.players.size === 0, `${s.key} ออก`);
    const back = await services.save.loadOrCreatePlayer(s.key, "ตัวเก่า");
    assert.deepEqual([back.level, back.exp], [want.level, want.exp], `${s.key} เซฟหลังออก`);
  }
});

test("G4.33 ตัวละครที่ตันอยู่ที่ Lv 20 (EXP 0): เข้าห้องเห็นขั้นถัดไป ล่าแล้วเก็บ EXP ต่อ ขึ้น Lv 21 ได้ และเซฟตรง", async () => {
  const key = "old-cap-lv20";
  const { playerId } = await services.save.loadOrCreatePlayer(key, "ตันเก่า");
  await services.save.applyKillReward({ rewardId: `${key}-old`, playerId, expGained: 98210, newLevel: 20, newExp: 0, newJobLevel: 10, newJobExp: 0, rewardJobId: NOVICE_JOB, coinsGained: 0, items: [] } as any);
  for (const [round, start, wantLevel] of [["เก็บต่อ", 0, 20], ["ขึ้นขั้น", expToNextLevel(20) - 1, 21]] as const) {
    if (start) await services.save.applyKillReward({ rewardId: `${key}-fill`, playerId, expGained: 1, newLevel: 20, newExp: start, newJobLevel: 10, newJobExp: 0, rewardJobId: NOVICE_JOB, coinsGained: 0, items: [] } as any);
    const { room } = await makeRoom(colyseus, { slimes: [{ x: 700, y: 600 }], spawn: { x: 620, y: 600 } });
    const p = await join(colyseus, room, key, "ตันเก่า");
    await until(() => p.growths.length > 0, `${round} growth`);
    const me = () => room.state.players.get(p.sessionId)!;
    assert.deepEqual([me().level, me().exp, me().expToNext], [20, start, 7600], `${round} เข้าห้อง`);
    const slime = room.monster("slime-1")!;
    // (G4.44) มอน Lv 1 ไม่ให้ EXP กับ Lv 20 แล้ว: ใช้มอนเลเวลเท่ากัน
    Object.assign(slime, { def: { ...slime.def, level: 20 } });
    slime.state.hp = 1;
    if (slime.state.shield) slime.state.shield = 0;
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: "slime-1", aimX: 700, aimY: 600 });
    room.advance(400);
    await until(() => p.rewards.length > 0, `${round} ได้รางวัล`);
    const got = p.rewards.at(-1)!.expGained;
    assert.ok(got > 0, `${round} ได้ EXP`);
    const want = applyExpGain(20, start, got);
    assert.equal(want.level, wantLevel, round);
    assert.deepEqual([me().level, me().exp, me().expToNext], [want.level, want.exp, want.expToNext], `${round} หลังล่า`);
    (p.sdk as any).reconnection.enabled = false;
    await p.sdk.leave(true);
    await until(() => room.state.players.size === 0, `${round} ออก`);
    const back = await services.save.loadOrCreatePlayer(key, "ตันเก่า");
    assert.deepEqual([back.level, back.exp], [want.level, want.exp], `${round} เซฟหลังออก`);
  }
});
