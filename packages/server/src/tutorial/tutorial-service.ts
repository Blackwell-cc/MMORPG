// (G10.2 แชมป์ 16 ธ.ค. 2026) บริการบทสอนตาม coord/quest-flow-v110.md · ตรรกะงานปัจจุบันอยู่ใน shared/data/tutorial.ts (tutorialObjective)
// นับล่า เก็บ ขายหลังรับเควส ใช้รหัสเหตุการณ์กันซ้ำ และให้รางวัลในธุรกรรมส่งเควสเท่านั้น
import type { ItemStack, TutorialEvent, TutorialPassed, WorldStore } from "@upclass/shared";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import {
  POTION_SHOP_INTRO_ID,
  POTION_SHOP_INTRO_ENROLLED,
  TUTORIAL_GOALS,
  TUTORIAL_COMPLETION_REWARD,
  TUTORIAL_LOOT_ITEM,
  TUTORIAL_MILESTONES,
  TUTORIAL_QUEST_ID,
  TUTORIAL_STEPS,
  TUTORIAL_TARGETS,
  tutorialCounterId,
  tutorialObjective,
  tutorialStepIndex,
  type TutorialCounter,
  type TutorialFact,
  type TutorialObjective,
  type TutorialState,
  type TutorialStepId,
} from "@upclass/shared/data/tutorial.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import type { BagRules, TutorialLedger } from "../persistence/types.ts";

export type TutorialApply =
  /** ไม่เกี่ยวกับบทสอน นับไปแล้ว หรือยอดเปลี่ยนแต่สิ่งที่แสดงไม่เปลี่ยน */
  | { kind: "none" }
  /** ยอดของงานปัจจุบันเปลี่ยน (ยังไม่ผ่าน) */
  | { kind: "counted"; view: TutorialEvent }
  /** ผ่านงาน (อาจหลายงานติดกัน) · passed = ยอดของงานที่ผ่าน · granted = ได้ของเริ่มต้น (กระเป๋าเปลี่ยน) · completedNow = ส่งเควสจบ */
  | { kind: "advanced"; view: TutorialEvent; passed: TutorialPassed[]; granted: boolean; completedNow: boolean }
  /** กระเป๋าเต็มตอนส่งเควส จัดของแล้วส่งอีกครั้งได้ */
  | { kind: "bag-full" };

export interface TutorialService {
  /** mapId = แมพของห้องที่ผู้เล่นอยู่ตอนนี้ */
  progress(playerId:string):ReturnType<TutorialLedger["tutorialProgress"]>;
  killLoot(playerId:string,killId:string,naturalQty:number):ReturnType<TutorialLedger["recordTutorialJelly"]>;
  pendingLoot(playerId:string):ReturnType<TutorialLedger["pendingTutorialJelly"]>;
  view(playerId: string, mapId: string): Promise<TutorialEvent>;
  apply(playerId: string, fact: TutorialFact, mapId: string): Promise<TutorialApply>;
}

const TOTAL = TUTORIAL_STEPS.length;
/** งานที่ติ๊ก ✓ เมื่อผ่าน (ออกประตู/กลับเมืองเป็นงานตามตำแหน่ง ไม่ส่งใน passed) */
const PASSABLE = new Set<TutorialStepId>(["join-guild", "hunt-slime", "collect-loot", "sell-loot", "report-guild"]);

interface Snapshot {
  potionShopIntro?: "active" | "complete";
  milestone: number;
  counters: Record<TutorialCounter, number>;
  state: TutorialState;
}

export function createTutorialService(
  store: Pick<WorldStore, "getQuests" | "advanceQuest"> & TutorialLedger & { getInventory(playerId: string): Promise<ItemStack[]> },
  options: { bagRules: (itemTypeId: string) => BagRules },
): TutorialService {
  async function read(playerId: string, mapId: string, repairPickup=true): Promise<Snapshot> {
    if(repairPickup&&await store.tutorialJellyClaimed(playerId)){await store.advanceQuest({playerId,questId:tutorialCounterId("picked"),eventId:"pickup:tutorial-jelly:"+playerId,goal:TUTORIAL_GOALS.sell});}
    const quests = await store.getQuests(playerId);
    const value = (questId: string) => quests.find((q) => q.questId === questId)?.progress ?? 0;
    const milestone = Math.min(TUTORIAL_MILESTONES, value(TUTORIAL_QUEST_ID));
    const counters = {
      defeats: value(tutorialCounterId("defeats")),
      picked: value(tutorialCounterId("picked")),
      sold: value(tutorialCounterId("sold")),
    };
    let available = 0;
    const active = milestone >= 1 && milestone < TUTORIAL_MILESTONES;
    if (active && counters.picked > counters.sold) {
      const inBag = (await store.getInventory(playerId)).reduce((n, s) => (s.itemTypeId === TUTORIAL_LOOT_ITEM ? n + s.qty : n), 0);
      available = Math.max(0, Math.min(inBag, counters.picked - counters.sold));
    }
    return {
      ...(milestone >= TUTORIAL_MILESTONES && value(POTION_SHOP_INTRO_ENROLLED) > 0
        ? { potionShopIntro: value(POTION_SHOP_INTRO_ID) > 0 ? "complete" as const : "active" as const } : {}),
      milestone,
      counters,
      state: {
        accepted: milestone >= 1,
        reported: milestone >= TUTORIAL_MILESTONES,
        defeats: counters.defeats,
        available,
        sold: counters.sold,
        where: mapId === TOWN_01.id ? "town" : "field",
      },
    };
  }

  function toEvent(objective: TutorialObjective | null, intro?: Snapshot["potionShopIntro"]): TutorialEvent {
    if (!objective) return { step: "done", stepIndex: TOTAL, totalSteps: TOTAL, progress: 0, goal: 0, target: null, ...(intro ? { potionShopIntro: intro } : {}) };
    return {
      step: objective.step,
      stepIndex: tutorialStepIndex(objective.step),
      totalSteps: TOTAL,
      progress: objective.progress,
      goal: objective.goal,
      target: { ...TUTORIAL_TARGETS[objective.step] },
    };
  }

  async function view(playerId: string, mapId: string): Promise<TutorialEvent> {
    const at = await read(playerId, mapId);
    return toEvent(tutorialObjective(at.state), at.potionShopIntro);
  }

  /** เพิ่มตัวนับทีละชิ้น (รหัส key#i) จนครบ qty หรือถึงเป้า · คืน true ถ้ามีการนับใหม่ */
  async function count(playerId: string, counter: TutorialCounter, current: number, cap: number, key: string, qty: number) {
    let changed = false;
    for (let i = 0; i < qty && current < cap; i++) {
      const r = await store.advanceQuest({ playerId, questId: tutorialCounterId(counter), eventId: `${key}#${i}`, goal: cap });
      current = r.quest.progress;
      changed ||= r.changed;
    }
    return changed;
  }

  function commit(playerId: string, expectProgress: number, eventId: string, grant?: {coins:number;items:readonly {itemTypeId:string;qty:number}[];baseExp?:number;jobExp?:number}) {
    return store.commitQuestStep({
      playerId,
      questId: TUTORIAL_QUEST_ID,
      goal: TUTORIAL_MILESTONES,
      expectProgress,
      eventId,
      ...(grant ? { grant: { ...grant, coins: grant.coins, items: grant.items.map((it) => ({ ...it })) } } : {}),
      bagRules: options.bagRules,
    });
  }

  /** ยอดสุดท้ายของงานที่ผ่านระหว่าง before กับ after (เรียงตามลำดับ) */
  function passedBetween(before: TutorialObjective, after: TutorialObjective | null, s: TutorialState): TutorialPassed[] {
    const from = tutorialStepIndex(before.step);
    const to = after ? tutorialStepIndex(after.step) : TOTAL;
    const remaining = Math.max(0, TUTORIAL_GOALS.sell - s.sold);
    const passed: TutorialPassed[] = [];
    for (let i = from; i < to; i++) {
      const step = TUTORIAL_STEPS[i]!;
      if (!PASSABLE.has(step)) continue;
      if (step === "hunt-slime") passed.push({ step, progress: Math.min(s.defeats, TUTORIAL_GOALS.defeat), goal: TUTORIAL_GOALS.defeat });
      else if (step === "collect-loot") {
        if (remaining > 0) passed.push({ step, progress: Math.min(s.available, remaining), goal: remaining });
      } else if (step === "sell-loot") passed.push({ step, progress: Math.min(s.sold, TUTORIAL_GOALS.sell), goal: TUTORIAL_GOALS.sell });
      else passed.push({ step, progress: 1, goal: 1 });
    }
    return passed;
  }

  /** บันทึกข้อเท็จจริง · คืน "bag-full" / true (มีการเปลี่ยน) / false */
  async function record(playerId: string, fact: TutorialFact, at: Snapshot): Promise<boolean | "bag-full"> {
    const { milestone, counters, state } = at;
    if (fact.kind === "open-shop") {
      if (at.potionShopIntro !== "active" || fact.npcId !== "potion-seller" || state.where !== "town") return false;
      const result = await store.advanceQuest({ playerId, questId: POTION_SHOP_INTRO_ID, goal: 1, eventId: "open:" + fact.key });
      return result.changed;
    }
    if (state.reported) return false;
    switch (fact.kind) {
      case "confirm": {
        if (fact.step === "join-guild") {
          if (milestone !== 0) return false;
          // Mark only new acceptances; never enrol legacy saves retroactively.
          await store.advanceQuest({ playerId, questId: POTION_SHOP_INTRO_ENROLLED, goal: 1, eventId: "enrol-at-accept" });
          const r = await commit(playerId, 0, "step:join-guild");
          return r === "bag-full" ? "bag-full" : r === "advanced";
        }
        if (!state.accepted || tutorialObjective(state)?.step !== "report-guild") return false;
        // Keep completion at 3 for existing saves and the main story. Old saves may already be at 2.
        if (milestone === 1) await commit(playerId, 1, "step:hunt-ready");
        const r=await commit(playerId,2,"step:report-guild",TUTORIAL_COMPLETION_REWARD);
        return r==="bag-full"?"bag-full":r==="advanced";
      }
      case "equip":
      case "buy":
        return false;
      case "kill":
        if (!state.accepted || fact.typeId !== SLIME_LEAF.typeId) return false;
        return count(playerId, "defeats", counters.defeats, TUTORIAL_GOALS.defeat, `kill:${fact.key}`, 1);
      case "pickup":
        if (!state.accepted || fact.itemTypeId !== TUTORIAL_LOOT_ITEM) return false;
        return count(playerId, "picked", counters.picked, TUTORIAL_GOALS.sell, `pickup:${fact.key}`, fact.qty);
      case "sell":
        if (!state.accepted || fact.itemTypeId !== TUTORIAL_LOOT_ITEM) return false;
        return count(playerId, "sold", counters.sold, TUTORIAL_GOALS.sell, `sell:${fact.key}`, fact.qty);
    }
  }

  async function apply(playerId: string, fact: TutorialFact, mapId: string): Promise<TutorialApply> {
    const before = await read(playerId, mapId, fact.kind!=="pickup");
    const changed = await record(playerId, fact, before);
    if (changed === "bag-full") return { kind: "bag-full" };
    if (!changed) return { kind: "none" };
    const after = await read(playerId, mapId);
    const was = tutorialObjective(before.state);
    const now = tutorialObjective(after.state);
    const event = toEvent(now, after.potionShopIntro);
    const passed = was ? passedBetween(was, now, after.state) : [];
    if (passed.length === 0) {
      const same = was && now && was.step === now.step && was.progress === now.progress && was.goal === now.goal;
      return same ? { kind: "none" } : { kind: "counted", view: event };
    }
    return {
      kind: "advanced",
      view: event,
      passed,
      granted: !before.state.reported && after.state.reported,
      completedNow: !before.state.reported && after.state.reported,
    };
  }

  return { view, apply,progress:(id)=>store.tutorialProgress(id),killLoot:(id,key,qty)=>store.recordTutorialJelly(id,key,qty),pendingLoot:(id)=>store.pendingTutorialJelly(id) };
}
