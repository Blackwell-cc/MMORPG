// ระบบเติบโตแบบเก็บในหน่วยความจำ (ทดสอบ และบริการที่ไม่มีช่อง growth) · เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026)
// กติกาเดียวกับ SQLite (sqlite-backend.ts): คำขอที่สำเร็จแล้วส่งซ้ำได้ผลเดิม · ปิดเซิร์ฟเวอร์แล้วหาย ห้ามใช้จริง

import type { GrowthRecord } from "@upclass/shared";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import type { AllocateDecision, LearnDecision } from "@upclass/shared/rules/growth.ts";
import { freshGrowth } from "@upclass/shared/rules/growth.ts";
import type { GrowthCommit, GrowthLedger, GrowthLoad, GrowthOutcome, GrowthResetCommit, GrowthResetOutcome, GrowthResetRecord } from "../persistence/types.ts";

export interface MemoryGrowthLedger extends GrowthLedger {
  /** ระบบบันทึกในหน่วยความจำเรียกเมื่อบันทึกรางวัลที่มี Job EXP (ไม่ถอยหลัง) */
  recordJob(playerId: string, jobLevel: number, jobExp: number): void;
}

interface Entry {
  jobLevel: number;
  jobExp: number;
  record: GrowthRecord;
}

const copy = (r: GrowthRecord): GrowthRecord => ({ statsAdded: { ...r.statsAdded }, skillsLearned: { ...r.skillsLearned } });

export function createMemoryGrowthLedger(): MemoryGrowthLedger {
  const players = new Map<string, Entry>();
  const done = new Map<string, { applied: Record<string, number>; spent: number }>();
  /** (G4.8) รีเซ็ตที่สำเร็จแล้ว · ไม่มีกระเป๋าในตัวนี้: นับตั๋วได้ 0 เสมอ (รีเซ็ตได้เฉพาะช่วงฟรี) */
  const resets = new Map<string, GrowthResetRecord>();
  const entry = (playerId: string): Entry => {
    let e = players.get(playerId);
    if (!e) {
      e = { jobLevel: 1, jobExp: 0, record: freshGrowth() };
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
      return { jobId: GROWTH.job.startJobId, jobLevel: e.jobLevel, jobExp: e.jobExp, record: copy(e.record) };
    },
    async commitStats(input: GrowthCommit<AllocateDecision>) {
      return commit("stats", input, (e, d) => {
        if (!d.ok) throw new Error("unreachable");
        e.record.statsAdded = { ...d.statsAdded };
        return { applied: { ...d.added } as Record<string, number>, spent: d.spent };
      });
    },
    async commitSkills(input: GrowthCommit<LearnDecision>) {
      return commit("skills", input, (e, d) => {
        if (!d.ok) throw new Error("unreachable");
        e.record.skillsLearned = { ...d.skillsLearned };
        return { applied: { ...d.ranks }, spent: d.spent };
      });
    },
    async commitReset(input: GrowthResetCommit): Promise<GrowthResetOutcome> {
      const e = entry(input.playerId);
      const key = `${input.playerId}\n${input.requestId}`;
      const prior = resets.get(key);
      if (prior) return { repeated: true, result: { ...prior, refunded: { ...prior.refunded } }, record: copy(e.record) };
      const decision = input.decide({ record: copy(e.record), countItem: () => 0 });
      if (decision.ok) {
        e.record = copy(decision.record);
        resets.set(key, {
          scope: decision.scope,
          cost: decision.cost.kind,
          ticketItemId: decision.cost.kind === "ticket" ? decision.cost.itemTypeId : null,
          refunded: { ...decision.refunded },
        });
      }
      return { repeated: false, decision, record: copy(e.record) };
    },
    recordJob(playerId, jobLevel, jobExp) {
      const e = entry(playerId);
      if (jobLevel > e.jobLevel || (jobLevel === e.jobLevel && jobExp >= e.jobExp)) {
        e.jobLevel = jobLevel;
        e.jobExp = jobExp;
      }
    },
  };
}
