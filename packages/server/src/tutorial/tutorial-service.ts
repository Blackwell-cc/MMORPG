// (G10.2 แชมป์ 16 ธ.ค. 2026) บริการบทสอนต่อกัน · ลำดับและเงื่อนไขอยู่ใน shared/data/tutorial.ts
// ห้องส่ง "ข้อเท็จจริง" ที่ยืนยันแล้ว (ยืนยันกับกิลด์ สวม ซื้อ ย้ายแมพ ล่า เก็บ ขาย) เข้ามา บริการนับเฉพาะขั้นปัจจุบัน
// การเลื่อนขั้นกับรางวัลของขั้นอยู่ในรายการเดียวของฐานข้อมูล (commitQuestStep) จึงไม่ได้รางวัลซ้ำและไม่หายครึ่งทาง
// ขั้นที่นับหลายครั้ง (ล่าสไลม์ เก็บของถ้าตั้งมากกว่า 1) ใช้ตัวนับย่อยในตารางภารกิจเดิม (advanceQuest กันนับซ้ำด้วย key) แล้วค่อยเลื่อนขั้นหลัก
//   ตัวนับครบแต่เลื่อนขั้นหลักไม่สำเร็จ (เช่น ปิดเซิร์ฟเวอร์กลางทาง) ครั้งถัดไปที่นับขั้นนี้จะเลื่อนขั้นให้เอง
import type { TutorialEvent, WorldStore } from "@upclass/shared";
import {
  TUTORIAL_QUEST_ID,
  TUTORIAL_REWARDS,
  TUTORIAL_STEPS,
  factCountsFor,
  factKey,
  tutorialCounterId,
  type TutorialFact,
} from "@upclass/shared/data/tutorial.ts";
import type { BagRules, TutorialLedger } from "../persistence/types.ts";

export type TutorialApply =
  /** ไม่เกี่ยวกับขั้นปัจจุบัน หรือนับไปแล้ว */
  | { kind: "none" }
  /** ตัวนับของขั้นเพิ่ม (ยังไม่ครบ) */
  | { kind: "counted"; view: TutorialEvent }
  /** ผ่านขั้น · granted = ได้รางวัลของขั้นนี้ (กระเป๋าเปลี่ยน) · completedNow = ขั้นสุดท้าย */
  | { kind: "advanced"; view: TutorialEvent; granted: boolean; completedNow: boolean }
  /** ให้รางวัลไม่ได้เพราะกระเป๋าเต็ม ไม่เลื่อนขั้น */
  | { kind: "bag-full" };

export interface TutorialService {
  view(playerId: string): Promise<TutorialEvent>;
  apply(playerId: string, fact: TutorialFact): Promise<TutorialApply>;
}

const TOTAL = TUTORIAL_STEPS.length;

export function createTutorialService(
  store: Pick<WorldStore, "getQuests" | "advanceQuest"> & TutorialLedger,
  options: { bagRules: (itemTypeId: string) => BagRules },
): TutorialService {
  async function read(playerId: string) {
    const quests = await store.getQuests(playerId);
    const main = quests.find((q) => q.questId === TUTORIAL_QUEST_ID);
    const progress = Math.min(TOTAL, main?.progress ?? 0);
    const step = TUTORIAL_STEPS[progress];
    const counter = step && step.goal > 1 ? quests.find((q) => q.questId === tutorialCounterId(step.id)) : undefined;
    return { progress, step, counted: Math.min(step?.goal ?? 0, counter?.progress ?? 0) };
  }

  async function view(playerId: string): Promise<TutorialEvent> {
    const { progress, step, counted } = await read(playerId);
    return {
      step: step?.id ?? "done",
      stepIndex: progress,
      totalSteps: TOTAL,
      progress: step && step.goal > 1 ? counted : 0,
      goal: step?.goal ?? 0,
      target: step ? { ...step.target } : null,
    };
  }

  async function apply(playerId: string, fact: TutorialFact): Promise<TutorialApply> {
    const { progress, step } = await read(playerId);
    if (!step || !factCountsFor(step, fact)) return { kind: "none" };
    if (step.goal > 1) {
      const key = factKey(fact);
      if (key === undefined) return { kind: "none" };
      const r = await store.advanceQuest({ playerId, questId: tutorialCounterId(step.id), eventId: key, goal: step.goal });
      if (r.quest.progress < step.goal) return r.changed ? { kind: "counted", view: await view(playerId) } : { kind: "none" };
    }
    const grant = TUTORIAL_REWARDS[step.id];
    const result = await store.commitQuestStep({
      playerId,
      questId: TUTORIAL_QUEST_ID,
      goal: TOTAL,
      expectProgress: progress,
      eventId: `step:${step.id}`,
      ...(grant ? { grant } : {}),
      bagRules: options.bagRules,
    });
    if (result === "bag-full") return { kind: "bag-full" };
    if (result === "stale") return { kind: "none" };
    return { kind: "advanced", view: await view(playerId), granted: grant !== undefined, completedNow: progress + 1 >= TOTAL };
  }

  return { view, apply };
}
