import {SOUL_SKILLS} from "@upclass/shared/data/soul-skills.ts";
import { book as clericBook } from "@upclass/shared/data/cleric-plan.ts";
// (G4.34 แชมป์ ทีม H 27 ธ.ค. 2026 · เจ้าของตัดสิน) Job ของ Warrior Mage Archer สูงสุดเท่าเลเวลตัวละคร · (G4.39 29 ธ.ค.) สูงสุด 50 ทั้งคู่ (เดิม 49)
// ไฟล์บันทึก SQLite จริง · ห้องทุ่งจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
// - เซฟเดิมที่ Job 10 EXP 0 ไปต่อได้ทันที ไม่ต้องแก้ฐานข้อมูล · แต้มที่มีอยู่ไม่ลด
// - Lv 50 แล้วยังได้ Job EXP จนถึง Job 50 แล้วหยุด · คนที่ตัน 49 ของรุ่นก่อนไปต่อได้ทันที · รางวัลซ้ำและเข้าใหม่ไม่บวกซ้ำ
// - ก่อนเปลี่ยนอาชีพยังหยุดที่ Job 10
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type LearnSkillsResult } from "@upclass/shared";
import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { GROWTH, SKILLS } from "@upclass/shared/data/growth.ts";
import { MAGE_SKILL_BOOK } from "@upclass/shared/data/mage-skills.ts";
import { FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { huntExpPct } from "@upclass/shared/data/progression.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-job49-"));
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

/** ตัวละครในเซฟ: เปลี่ยนอาชีพที่ Lv 10 ด้วยรายการจริง แล้วล่าต่อถึงเลเวลและ Job ที่ต้องการ */
async function saved(key: string, job: FirstClass | "novice", level: number, jobLevel: number, jobExp = 0) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "นักล่า");
  const old = (await services.growth.loadGrowth(playerId)).jobId;
  await services.save.applyKillReward({ rewardId: `${key}-to10`, playerId, expGained: 1, newLevel: 10, newExp: 0, ...(job === "novice" ? { newJobLevel: jobLevel, newJobExp: jobExp, rewardJobId: old } : {}) });
  if (job !== "novice") {
    assert.equal((await services.save.changeFirstClass!({ playerId, jobId: job, level: 10 })).ok, true);
    await services.save.applyKillReward({ rewardId: `${key}-on`, playerId, expGained: 1, newLevel: level, newExp: 0, newJobLevel: jobLevel, newJobExp: jobExp, rewardJobId: job });
  }
  return playerId;
}

async function enter(key: string) {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 700, y: 600 }], spawn: { x: 620, y: 600 } });
  const p = await join(colyseus, room, key, "นักล่า");
  const learned: LearnSkillsResult[] = [];
  p.sdk.onMessage(S2C.learnSkillsResult, (m: LearnSkillsResult) => learned.push(m));
  await until(() => p.growths.length > 0, "growth แรก");
  return {
    room, p,
    /** ล่าสไลม์จริงหนึ่งตัวผ่านทางรางวัลของเกม · exp = EXP ที่ผู้เล่นได้จริงหลังอัตราล่า (G4.43) เลเวลเท่าผู้เล่น */
    kill: async (exp: number) => {
      const slime = room.monster("slime-1")!, n = p.rewards.length;
      await until(() => { if (!slime.alive) room.advance(500); return slime.alive; }, "สไลม์เกิด", 5000);
      const level = room.state.players.get(p.sessionId)!.level;
      (slime as unknown as { def: typeof slime.def }).def = { ...slime.def, exp: 2 * Math.ceil((exp * 50) / huntExpPct(level)), level };
      slime.state.hp = 1;
      if (slime.state.shield) slime.state.shield = 0;
      for (let i = 0; i < 4 && p.rewards.length === n; i++) {
        room.advance(2000);
        await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: "slime-1", aimX: slime.state.x, aimY: slime.state.y });
        for (let k = 0; k < 10 && p.rewards.length === n; k++) { room.advance(100); await new Promise((r) => setTimeout(r, 5)); }
      }
      await until(() => p.rewards.length > n, `รางวัล ${JSON.stringify(p.rejected.at(-1))}`);
      await room.settleSaves();
      return p.rewards.at(-1)!;
    },
    learn: async (ranks: Record<string, number>) => {
      const n = learned.length;
      await sendAndWait(room, p, C2S.learnSkills, { requestId: newRequestId(), ranks });
      await until(() => learned.length > n, "ผลเรียนสกิล");
      return learned[n]!;
    },
    leave: async () => { await p.sdk.leave(); await until(() => room.state.players.size === 0, "ออกจากห้อง"); },
  };
}
const stored = async (playerId: string) => { const g = await services.growth.loadGrowth(playerId); return [g.jobLevel, g.jobExp]; };

test("G4.34 เซฟเดิม Job 10 EXP 0 ของทุกอาชีพไปต่อเป็น Job 11 จากการล่าจริง และได้แต้มเพิ่ม 1", async () => {
  // Mage ได้แต้มจาก Job สองเท่าถึง Job 10 (G5.103) จึงมี 27 (แต้มตอนเปลี่ยนอาชีพ 9 · G5.108) แล้วหลังจากนั้นขึ้นทีละ 1 เท่าอาชีพอื่น
  const before: Record<FirstClass, number> = { warrior: 18, archer: 18, "soul-binder":18, cleric: 18, assassin: 18, mage: 27 };
  for (const job of FIRST_CLASSES) {
    const key = `job10-${job}`, playerId = await saved(key, job, 20, 10);
    const a = await enter(key), g = a.p.growths[0]!;
    assert.deepEqual([g.jobId, g.jobLevel, g.jobExp, g.jobMaxLevel, g.jobExpToNext, g.skillPoints], [job, 10, 0, 50, GROWTH.job.classExpToNext[9], before[job]], job);
    const r = await a.kill(GROWTH.job.classExpToNext[9]! * 2 + 6);
    assert.deepEqual([r.jobExpGained, r.jobLevel, r.jobLeveledUp], [GROWTH.job.classExpToNext[9]! + 3, 11, true], job);
    await until(() => a.p.growths.at(-1)!.jobLevel === 11, "growth Job 11");
    assert.deepEqual([a.p.growths.at(-1)!.jobExp, a.p.growths.at(-1)!.skillPoints], [3, before[job] + 1], job);
    assert.deepEqual(await stored(playerId), [11, 3], job);
    await a.leave();
  }
});

test("G4.39 คนที่ตัน Lv 49 Job 49 ของรุ่นก่อน (EXP 0) ฆ่ามอนแล้วได้ EXP และ Job EXP ต่อทันที ขึ้น Lv 50 ได้", async () => {
  const playerId = await saved("old-cap-49", "warrior", 49, 49);
  const a = await enter("old-cap-49");
  const r = await a.kill(1_000);
  assert.deepEqual([r.level, r.exp, r.jobLevel, r.jobExpGained], [49, 1_000, 49, 500]);
  assert.deepEqual(await stored(playerId), [49, 500]);
  const up = await a.kill(46_400);
  assert.deepEqual([up.level, up.exp, up.leveledUp], [50, 0, true], "47,400 EXP = Lv 50 และ EXP หยุดที่ 0");
  await a.leave();
});

test("G4.34 ตัวละคร Lv 50 ยังได้ Job EXP จนถึง Job 50 แล้วหยุด · รางวัลเดิมซ้ำและเข้าใหม่ไม่บวกซ้ำ", async () => {
  const last = GROWTH.job.classExpToNext[48]!;
  const playerId = await saved("job49-archer-top", "archer", 50, 49, last - 10);
  const a = await enter("job49-archer-top");
  const first = await a.kill(8);
  assert.deepEqual([first.level, first.exp, first.jobExpGained, first.jobLevel], [50, 0, 4, 49], "EXP ตัวละครเต็มแล้ว แต่ Job EXP ยังเดิน");
  assert.deepEqual(await stored(playerId), [49, last - 6]);

  // ส่งรางวัลเดิมซ้ำ (เช่นหลุดแล้วเซิร์ฟเวอร์ลองบันทึกใหม่): ไม่บวกอีก
  const again = { rewardId: "job49-replay", playerId, expGained: 0, newLevel: 50, newExp: 0, newJobLevel: 49, newJobExp: last - 5, rewardJobId: "archer" };
  await services.save.applyKillReward(again);
  await services.save.applyKillReward({ ...again, newJobLevel: 50, newJobExp: 0 });
  assert.deepEqual(await stored(playerId), [49, last - 5]);
  await a.leave();

  const b = await enter("job49-archer-top");
  assert.deepEqual([b.p.growths[0]!.jobLevel, b.p.growths[0]!.jobExp], [49, last - 5], "เข้าใหม่ได้ค่าเดิม");
  const top = await b.kill(40);
  assert.deepEqual([top.jobLevel, top.jobLeveledUp], [50, true]);
  await until(() => b.p.growths.at(-1)!.jobLevel === 50, "growth Job 50");
  const g = b.p.growths.at(-1)!;
  assert.deepEqual([g.jobExp, g.jobExpToNext, g.jobMaxLevel, g.skillPoints], [0, 0, 50, 58], "เต็ม: จอเขียนว่าสูงสุด · 49 + 9 แต้ม");
  const more = await b.kill(40);
  assert.equal(more.jobExpGained, undefined, "Job เต็มแล้วไม่บอก Job EXP");
  assert.deepEqual(await stored(playerId), [50, 0]);
  await b.leave();
});

test("G4.34 แต้มที่ Job 50 ใช้เรียนได้จริง ไม่เกินที่ได้ และไม่พอเรียนครบทุกสกิล", async () => {
  const books: Record<FirstClass, ReadonlyMap<string, { id: string; maxRank: number }>> = {
    warrior: new Map(SKILLS.map((s) => [s.id, s])), mage: MAGE_SKILL_BOOK, archer: ARCHER_SKILL_BOOK, "soul-binder":SOUL_SKILLS, cleric: clericBook, assassin: ASSASSIN_SKILL_BOOK,
  };
  const points: Record<FirstClass, number> = { warrior: 58, archer: 58, "soul-binder":58, cleric: 58, assassin: 58, mage: 67 };
  for (const job of FIRST_CLASSES) {
    const key = `job50-${job}`;
    await saved(key, job, 50, 50);
    const a = await enter(key);
    assert.equal(a.p.growths[0]!.skillPoints, points[job], job);
    const all = [...books[job].values()].reduce((n, s) => n + s.maxRank, 0);
    // (G5.108) แต้มตอนเปลี่ยนอาชีพ 9: Archer 58 จาก 91 ระดับ
    assert.ok(points[job] <= all * 0.65, `${job} ${points[job]} จาก ${all} ระดับ`);
    // เรียนทีละท่าให้สูงสุดเท่าที่แต้มเหลือ
    let left = points[job];
    for (let pass = 0; pass < 4 && left > 0; pass++) for (const s of books[job].values()) {
      const now = a.p.growths.at(-1)!.skillRanks[s.id] ?? 0, want = Math.min(s.maxRank, now + left);
      if (want <= now || left <= 0) continue;
      const r = await a.learn({ [s.id]: want });
      if (r.ok) { left -= want - now; await until(() => a.p.growths.at(-1)!.skillPoints === left, `${s.id} แต้มเหลือ`); }
      else assert.equal(r.reason, "needs-prerequisite", s.id);
    }
    assert.equal(left, 0, `${job} ใช้แต้มหมด`);
    const open = [...books[job].values()].find((s) => { const n = a.p.growths.at(-1)!.skillRanks[s.id] ?? 0; return n > 0 && n < s.maxRank; })
      ?? [...books[job].values()].find((s) => (a.p.growths.at(-1)!.skillRanks[s.id] ?? 0) === 0)!;
    const over = await a.learn({ [open.id]: (a.p.growths.at(-1)!.skillRanks[open.id] ?? 0) + 1 });
    assert.equal(over.ok, false, "แต้มหมดแล้วเรียนเพิ่มไม่ได้");
    const spent = a.p.growths.at(-1)!.skillRanks;
    await a.leave();
    const b = await enter(key);
    assert.deepEqual([b.p.growths[0]!.skillPoints, b.p.growths[0]!.skillRanks], [0, spent], `${job} เข้าใหม่ได้ระดับเดิม`);
    await b.leave();
  }
});

test("G4.34 Novice ที่ยังไม่เปลี่ยนอาชีพหยุดที่ Job 10 เหมือนเดิม", async () => {
  const playerId = await saved("job10-novice", "novice", 10, 9, GROWTH.job.expToNext[8]! - 1);
  const a = await enter("job10-novice");
  assert.deepEqual([a.p.growths[0]!.jobId, a.p.growths[0]!.jobMaxLevel], ["novice", 10]);
  assert.equal((await a.kill(40)).jobLevel, 10);
  await until(() => a.p.growths.at(-1)!.jobLevel === 10, "growth Job 10");
  assert.deepEqual([a.p.growths.at(-1)!.jobExpToNext, a.p.growths.at(-1)!.skillPoints], [0, 9]);
  assert.equal((await a.kill(40)).jobExpGained, undefined);
  assert.deepEqual(await stored(playerId), [10, 0]);
  await a.leave();
});

test("G5.124 saved Cleric learns, casts and reconnects without trial flags or bonus points", async () => {
  const key="cleric-saved-01";
  await saved(key,"cleric",10,1);
  const a=await enter(key);
  assert.equal(a.p.growths[0]!.skillPoints,9);
  assert.equal(a.p.growths[0]!.skillRanks["cleric.lance"],0);
  assert.equal((await a.learn({"cleric.lance":10})).ok,false);
  assert.equal((await a.learn({"cleric.lance":5,"cleric.verdict":1})).ok,true);
  await until(()=>a.p.growths.at(-1)!.skillPoints===3,"learn Cleric ranks");
  const fx:string[]=[];
  a.p.sdk.onMessage("cleric.light",(e:{kind:string})=>fx.push(e.kind));
  await sendAndWait(a.room,a.p,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId:"cleric.lance",targetId:"slime-1",aimX:700,aimY:600});
  for(let i=0;i<12;i++)a.room.advance(80);
  await until(()=>fx.includes("cast")&&fx.includes("strike"),"saved cleric strike");
  await a.leave();
  const b=await enter(key);
  assert.equal(b.p.growths[0]!.skillRanks["cleric.verdict"],1);
  assert.equal(b.p.growths[0]!.skillPoints,3);
  await b.leave();
});
