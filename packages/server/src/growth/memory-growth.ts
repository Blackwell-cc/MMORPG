// ระบบเติบโตแบบเก็บในหน่วยความจำ (ทดสอบ และบริการที่ไม่มีช่อง growth) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
// กติกาเดียวกับ SQLite (sqlite-backend.ts): คำขอที่สำเร็จแล้วส่งซ้ำได้ผลเดิม · ปิดเซิร์ฟเวอร์แล้วหาย ห้ามใช้จริง

import type { GrowthRecord } from "@upclass/shared";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { FIRST_CLASSES, NOVICE } from "@upclass/shared/data/novice.ts";
import type { AllocateDecision, LearnDecision } from "@upclass/shared/rules/growth.ts";
import { freshGrowth } from "@upclass/shared/rules/growth.ts";
import { novicePlanCost } from "@upclass/shared/rules/novice.ts";
import type { GrowthCommit, GrowthLedger, GrowthLoad, GrowthOutcome, SkillResetCommit, SkillResetOutcome } from "../persistence/types.ts";

export interface MemoryGrowthLedger extends GrowthLedger {
  /** ระบบบันทึกในหน่วยความจำเรียกเมื่อบันทึกรางวัลที่มี Job EXP (ไม่ถอยหลัง) */
  recordJob(playerId: string, jobLevel: number, jobExp: number, rewardJobId?: string): void;
}

interface Entry {
  jobId: string;
  jobLevel: number;
  jobExp: number;
  record: GrowthRecord;
}

const copy = (r: GrowthRecord): GrowthRecord => ({ statsAdded: { ...r.statsAdded }, skillsLearned: { ...r.skillsLearned } });

export function createMemoryGrowthLedger(): MemoryGrowthLedger {
  const players = new Map<string, Entry>();
  const done = new Map<string, { applied: Record<string, number>; spent: number }>();
  const entry = (playerId: string): Entry => {
    let e = players.get(playerId);
    if (!e) {
      e = { jobId:GROWTH.job.startJobId, jobLevel: 1, jobExp: 0, record: freshGrowth() };
      players.set(playerId, e);
    }
    return e;
  };

  function commit<D extends { ok: boolean }>(
    kind: "stats" | "skills",
    input: GrowthCommit<D>,
    apply: (e: Entry, d: D) => { applied: Record<string, number>; spent: number },
  ): GrowthOutcome<D> {
    const e = entry(input.playerId);
    const key = `${input.playerId}\n${kind}\n${input.requestId}`;
    const prior = done.get(key);
    if (prior) return { repeated: true, applied: { ...prior.applied }, spent: prior.spent, record: copy(e.record) };
    const decision = input.decide(copy(e.record));
    if (decision.ok) done.set(key, apply(e, decision));
    return { repeated: false, decision, record: copy(e.record) };
  }

  return {
    async loadGrowth(playerId): Promise<GrowthLoad> {
      const e = entry(playerId);
      return { jobId: e.jobId, jobLevel: e.jobLevel, jobExp: e.jobExp, record: copy(e.record) };
    },
    async changeFirstClass(input) {
      const e=entry(input.playerId);
      const load=():GrowthLoad=>({jobId:e.jobId,jobLevel:e.jobLevel,jobExp:e.jobExp,record:copy(e.record)});
      if(!FIRST_CLASSES.includes(input.jobId))return{ok:false,reason:"unknown-job",growth:load()};
      if(e.jobId===input.jobId)return{ok:true,repeated:true,growth:load()};
      if(e.jobId!=="hunter-trainee"&&e.jobId!=="novice")return{ok:false,reason:"not-next",growth:load()};
      if(input.level<NOVICE.changeLevel)return{ok:false,reason:"not-ready",growth:load()};
      e.jobId=input.jobId;e.jobLevel=1;e.jobExp=0;
      // (G5.81) แต้มที่ลงตอนเป็น Novice หายไปกับผัง Novice เหมือน SQLite
      e.record.skillsLearned={};
      // (G4.42) แต้มสเตตัสที่ลงตอนเป็น Novice คืนทั้งหมด เหมือน SQLite
      const statsRefunded=novicePlanCost(e.record.statsAdded);
      e.record.statsAdded=freshGrowth().statsAdded;
      return{ok:true,repeated:false,statsRefunded,growth:load()};
    },
    async commitStats(input: GrowthCommit<AllocateDecision>) {
      return commit("stats", input, (e, d) => {
        if (!d.ok) throw new Error("unreachable");
        e.record.statsAdded = { ...d.statsAdded };
        return { applied: { ...d.added } as Record<string, number>, spent: d.spent };
      });
    },
    // (G4.8) ไม่มีกระเป๋าในตัวนี้: รีเซ็ตฟรีได้ · รีเซ็ตที่ต้องใช้ตั๋วตอบ no-ticket (เกมจริงใช้ SQLite)
    async resetSkills(input: SkillResetCommit): Promise<SkillResetOutcome> {
      const e = entry(input.playerId);
      const stats = input.stats === true || input.statStackId !== undefined;
      const key = `${input.playerId}\n${stats ? "stat-reset" : "reset"}\n${input.requestId}`;
      const prior = done.get(key);
      if (prior) return { repeated: true, refunded: prior.spent, ticketUsed: false, record: copy(e.record) };
      const decision = input.decide(copy(e.record));
      if (!decision.ok) return { repeated: false, decision, ticketUsed: false, record: copy(e.record) };
      if (decision.tickets) return { repeated: false, decision: { ok: false, reason: "no-ticket" }, ticketUsed: false, record: copy(e.record) };
      if (stats) e.record.statsAdded = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
      else e.record.skillsLearned = {};
      done.set(key, { applied: {}, spent: decision.refunded });
      return { repeated: false, decision, ticketUsed: false, record: copy(e.record) };
    },
    async commitSkills(input: GrowthCommit<LearnDecision>) {
      return commit("skills", input, (e, d) => {
        if (!d.ok) throw new Error("unreachable");
        e.record.skillsLearned = { ...d.skillsLearned };
        return { applied: { ...d.ranks }, spent: d.spent };
      });
    },
    recordJob(playerId, jobLevel, jobExp, rewardJobId) {
      const e = entry(playerId);
      if(rewardJobId!==undefined&&rewardJobId!==e.jobId)return;
      if (jobLevel > e.jobLevel || (jobLevel === e.jobLevel && jobExp >= e.jobExp)) {
        e.jobLevel = jobLevel;
        e.jobExp = jobExp;
      }
    },
  };
}
