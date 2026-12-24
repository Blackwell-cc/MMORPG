// (G3.9 G6.92 แชมป์ ทีม H 25 ธ.ค. 2026) ตาราง EXP Lv 2–10 และตาราง Job ของ Novice ใหญ่ขึ้นราว 3 เท่า
// ตัวละครเก่าที่มี EXP ค้างในเลเวล: ไม่เลเวลเด้ง ไม่เลเวลลด เข้าห้องแล้วเลเวลและ EXP เท่าที่เซฟไว้ ล่าต่อได้ EXP บวกจากเดิม
// ไฟล์เซฟ SQLite จริงในโฟลเดอร์ชั่วคราว (ลบตอนจบ) · ห้องทุ่งจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { EXP_TO_NEXT, expToNextLevel } from "@upclass/shared/data/progression.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { applyJobExpGain } from "@upclass/shared/rules/growth.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

/** ตารางก่อน 25 ธ.ค. (G4.27) */
const OLD_EXP = [60, 130, 210, 300, 430, 560, 700, 850, 1000];
const OLD_JOB = [60, 90, 130, 180, 240, 310, 390, 480, 580];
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

test("G6.92 ตารางใหม่ไม่น้อยกว่าตารางเดิมทุกขั้น: ทุกค่าที่เซฟเดิมได้ คงเลเวลและ EXP เดิม (ตัวละครและ Job)", () => {
  for (let lv = 1; lv <= OLD_EXP.length; lv++) {
    assert.ok(expToNextLevel(lv) >= OLD_EXP[lv - 1]!, `Lv ${lv}: ${expToNextLevel(lv)} < ${OLD_EXP[lv - 1]}`);
    for (let exp = 0; exp < OLD_EXP[lv - 1]!; exp++) {
      const r = applyExpGain(lv, exp, 0);
      if (r.level !== lv || r.exp !== exp) assert.fail(`Lv ${lv} EXP ${exp} → Lv ${r.level} EXP ${r.exp}`);
    }
  }
  for (let jl = 1; jl <= OLD_JOB.length; jl++) {
    assert.ok(GROWTH.job.expToNext[jl - 1]! >= OLD_JOB[jl - 1]!, `Job ${jl}`);
    for (let je = 0; je < OLD_JOB[jl - 1]!; je++) {
      const r = applyJobExpGain(jl, je, 0, NOVICE_JOB);
      if (r.jobLevel !== jl || r.jobExp !== je) assert.fail(`Job ${jl} EXP ${je} → Job ${r.jobLevel} EXP ${r.jobExp}`);
    }
  }
  // Lv 10 ขึ้นไปไม่เปลี่ยน · Lv 9→10 ต่อกับ Lv 10→11 ไม่สะดุด
  assert.deepEqual(EXP_TO_NEXT.slice(9, 14), [2800, 3600, 4400, 5200, 6200]);
  assert.ok(EXP_TO_NEXT[8]! <= EXP_TO_NEXT[9]!, "Lv 9→10 ไม่มากกว่า Lv 10→11");
});

/** เซฟแบบตัวละครที่เล่นก่อนเปลี่ยนตาราง: EXP และ Job EXP ค้างเกือบเต็มขั้นของตารางเดิม */
const OLD_SAVES = [
  { key: "old-exp-lv1", level: 1, exp: 40, jobLevel: 1, jobExp: 50 },
  { key: "old-exp-lv3", level: 3, exp: 205, jobLevel: 3, jobExp: 125 },
  { key: "old-exp-lv9", level: 9, exp: 990, jobLevel: 9, jobExp: 570 },
  { key: "old-exp-lv10", level: 10, exp: 2790, jobLevel: 10, jobExp: 0 },
] as const;

test("G6.92 ตัวละครเก่ามี EXP ค้าง: เข้าห้องเลเวลและ EXP เท่าเดิม ล่าต่อได้ EXP บวกจากเดิม ออกแล้วเข้าใหม่ค่าเดิม", async () => {
  for (const s of OLD_SAVES) {
    assert.ok(s.exp < OLD_EXP[s.level - 1]! || s.level >= 10, `${s.key} เป็นค่าที่ตารางเดิมเซฟได้`);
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
    if (s.level >= 3) assert.equal(me().level, s.level, `${s.key} ไม่เลเวลเด้ง`);

    // ออกแล้วเข้าใหม่: ค่าที่เซฟตรงกับในห้อง
    (p.sdk as any).reconnection.enabled = false;
    await p.sdk.leave(true);
    await until(() => room.state.players.size === 0, `${s.key} ออก`);
    const back = await services.save.loadOrCreatePlayer(s.key, "ตัวเก่า");
    assert.deepEqual([back.level, back.exp], [want.level, want.exp], `${s.key} เซฟหลังออก`);
  }
});
