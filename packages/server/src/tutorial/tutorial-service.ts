// (G10.2 แชมป์ 16 ธ.ค. 2026) บริการบทสอนต่อกัน · ลำดับและเงื่อนไขอยู่ใน shared/data/tutorial.ts
// ห้องส่ง "ข้อเท็จจริง" ที่ยืนยันแล้ว (ยืนยันกับกิลด์ สวม ซื้อ ย้ายแมพ ล่า เก็บ ขาย) เข้ามา บริการนับเฉพาะขั้นปัจจุบัน
// การเลื่อนขั้นกับรางวัลของขั้นอยู่ในรายการเดียวของฐานข้อมูล (commitQuestStep) จึงไม่ได้รางวัลซ้ำและไม่หายครึ่งทาง
// ขั้นที่ใช้ตัวนับ (ล่าสไลม์ เก็บของ) ใช้ตัวนับย่อยในตารางภารกิจเดิม (advanceQuest กันนับซ้ำด้วย key) แล้วค่อยเลื่อนขั้นหลัก
//   ตัวนับครบแต่เลื่อนขั้นหลักไม่สำเร็จ (เช่น ปิดเซิร์ฟเวอร์กลางทาง) ครั้งถัดไปที่นับขั้นนี้จะเลื่อนขั้นให้เอง
// (V109c) เก็บเยลลี่ระหว่างล่านับล่วงหน้าให้ขั้นเก็บของ · ผ่านขั้นแล้วขั้นใหม่ที่ตัวนับครบอยู่แล้วผ่านต่อทันทีในคำขอเดียวกัน
import type { TutorialEvent, TutorialPassed, WorldStore } from "@upclass/shared";
import {
  TUTORIAL_QUEST_ID,
  TUTORIAL_REWARDS,
  TUTORIAL_STEPS,
  earlyCountFor,
  factCountsFor,
  factKey,
  stepUsesCounter,
  tutorialCounterId,
  type TutorialFact,
  type TutorialStepDef,
} from "@upclass/shared/data/tutorial.ts";
import type { BagRules, TutorialLedger } from "../persistence/types.ts";

export type TutorialApply =
  /** ไม่เกี่ยวกับขั้นปัจจุบัน หรือนับไปแล้ว (รวมนับล่วงหน้าให้ขั้นถัดไป ซึ่งยังไม่เปลี่ยนสิ่งที่แสดง) */
  | { kind: "none" }
  /** ตัวนับของขั้นเพิ่ม (ยังไม่ครบ) */
  | { kind: "counted"; view: TutorialEvent }
  /** ผ่านขั้น (อาจหลายขั้นติดกัน) · passed = ยอดของขั้นที่ผ่าน · granted = ได้รางวัล (กระเป๋าเปลี่ยน) · completedNow = จบบทสอน */
  | { kind: "advanced"; view: TutorialEvent; passed: TutorialPassed[]; granted: boolean; completedNow: boolean }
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
    const counterOf = (s: TutorialStepDef) => Math.min(s.goal, quests.find((q) => q.questId === tutorialCounterId(s.id))?.progress ?? 0);
    return { progress, step, counterOf };
  }

  async function view(playerId: string): Promise<TutorialEvent> {
    const { progress, step, counterOf } = await read(playerId);
    return {
      step: step?.id ?? "done",
      stepIndex: progress,
      totalSteps: TOTAL,
      progress: step && stepUsesCounter(step) ? counterOf(step) : 0,
      goal: step?.goal ?? 0,
      target: step ? { ...step.target } : null,
    };
  }

  /** เลื่อนขั้นหลักจาก expectProgress หนึ่งขั้น (ให้รางวัลของขั้นนั้นในรายการเดียวกัน) */
  function commit(playerId: string, step: TutorialStepDef, expectProgress: number) {
    const grant = TUTORIAL_REWARDS[step.id];
    return store
      .commitQuestStep({
        playerId,
        questId: TUTORIAL_QUEST_ID,
        goal: TOTAL,
        expectProgress,
        eventId: `step:${step.id}`,
        ...(grant ? { grant } : {}),
        bagRules: options.bagRules,
      })
      .then((result) => ({ result, granted: grant !== undefined }));
  }

  async function apply(playerId: string, fact: TutorialFact): Promise<TutorialApply> {
    const { progress, step, counterOf } = await read(playerId);
    if (!step) return { kind: "none" };
    const early = earlyCountFor(step, fact);
    const key = factKey(fact);
    if (early && key !== undefined) {
      const ahead = TUTORIAL_STEPS.find((s) => s.id === early)!;
      await store.advanceQuest({ playerId, questId: tutorialCounterId(ahead.id), eventId: key, goal: ahead.goal });
      return { kind: "none" };
    }
    if (!factCountsFor(step, fact)) return { kind: "none" };
    let finalCount = fact.kind === "buy" || fact.kind === "sell" ? fact.qty : 1;
    if (stepUsesCounter(step)) {
      if (key === undefined) return { kind: "none" };
      const r = await store.advanceQuest({ playerId, questId: tutorialCounterId(step.id), eventId: key, goal: step.goal });
      if (r.quest.progress < step.goal) return r.changed ? { kind: "counted", view: await view(playerId) } : { kind: "none" };
      finalCount = step.goal;
    }
    const first = await commit(playerId, step, progress);
    if (first.result === "bag-full") return { kind: "bag-full" };
    if (first.result === "stale") return { kind: "none" };
    const passed: TutorialPassed[] = [{ step: step.id, progress: finalCount, goal: step.goal }];
    let granted = first.granted;
    let at = progress + 1;
    // ขั้นใหม่ที่ตัวนับครบอยู่แล้ว (เก็บเยลลี่ไว้ระหว่างล่า) ผ่านต่อทันที
    for (let next = TUTORIAL_STEPS[at]; next && stepUsesCounter(next) && counterOf(next) >= next.goal; next = TUTORIAL_STEPS[at]) {
      const more = await commit(playerId, next, at);
      if (more.result !== "advanced") break;
      passed.push({ step: next.id, progress: next.goal, goal: next.goal });
      granted ||= more.granted;
      at++;
    }
    return { kind: "advanced", view: await view(playerId), passed, granted, completedNow: at >= TOTAL };
  }

  return { view, apply };
}
