import { FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { CLASS_TRAINER, CLASS_WEAPONS, classTrialId, classTrainingId, type ClassQuestView, type ClassQuestAction, type ClassQuestGoal } from "@upclass/shared/data/class-quest.ts";
import type { SaveBackend } from "../persistence/types.ts";
import { bagRulesOf } from "../shop/shop-service.ts";

/** Persisted quest counters and the existing class ledger are the only sources of truth. */
export function createClassQuestService(store: SaveBackend) {
  const count = (rows: Awaited<ReturnType<SaveBackend["getQuests"]>>, id: string) => rows.find(q => q.questId === id)?.progress ?? 0;
  const trialGoals = [
    { key: "beetle", typeId: "beetle.acorn", label: "ด้วงลูกโอ๊ก", minLevel: 10, maxLevel: 10 },
    { key: "goblin", typeId: "goblin.rookie", label: "กอบลินฝึกหัด", minLevel: 10, maxLevel: 10 },
  ];
  const practiceGoal = (job: FirstClass) => job === "warrior"
    ? { key: "practice", typeId: "beetle.acorn", label: "ด้วงลูกโอ๊ก", minLevel: 8, maxLevel: 10 }
    : job === "mage"
      ? { key: "practice", typeId: "puffcap.sleepy", label: "เห็ดปุ๊กปิ๊ก", minLevel: 8, maxLevel: 10 }
      : { key: "practice", typeId: "bun.sprout", label: "กระต่ายใบอ่อน", minLevel: 8, maxLevel: 10 };

  async function view(playerId: string): Promise<ClassQuestView> {
    const [p, growth, rows] = await Promise.all([store.tutorialProgress(playerId), store.loadGrowth(playerId), store.getQuests(playerId)]);
    const job = FIRST_CLASSES.includes(growth.jobId as FirstClass) ? growth.jobId as FirstClass : undefined;
    const selected = job ?? FIRST_CLASSES[count(rows, "class-trial-selection") - 1];
    const phase = job ? count(rows, classTrainingId(job)) : selected ? count(rows, classTrialId(selected)) : 0;
    const targets = job ? [practiceGoal(job)] : trialGoals;
    const root = job ? classTrainingId(job) : selected ? classTrialId(selected) : "";
    const goals: ClassQuestGoal[] = targets.map(t => ({ ...t, mapId: "meadow-01", goal: 5, progress: Math.min(5, count(rows, root + "." + t.key)) }));
    const ready = goals.every(goal => goal.progress >= goal.goal);
    const locked = p.level < 10 || (!job && growth.jobId !== "novice");
    const status = locked ? "locked" : job
      ? phase >= 2 ? "complete" : phase === 0 ? "training-available" : ready ? "training-ready" : "training-active"
      : !selected ? "available" : ready ? "ready" : "active";
    return {
      level: p.level, jobId: growth.jobId, status, selectedJob: selected,
      trainer: CLASS_TRAINER, goals, canChange: status === "ready", weapon: selected ? CLASS_WEAPONS[selected] : undefined,
      dialogue: locked
        ? ["นาเดีย — ฝึกให้ถึงเลเวลตัวละคร 10 ก่อนนะ แล้วเราค่อยเลือกทางกัน"]
        : status === "complete"
          ? ["นาเดีย — ฝึกครบแล้ว เก็บรางวัลเรียบร้อย ออกล่าต่อได้เลยนะ รางวัลฝึกชุดนี้รับได้ครั้งเดียว"]
        : job
          ? ["นาเดีย — ลองใช้อาชีพที่เลือกจัดการมอนห้าตัว ใช้ท่าพื้นฐานได้ ไม่ต้องมีสกิลใหม่ก่อน"]
          : ["นาเดีย — เลือกสายที่อยากฝึก แล้วล่าด้วงลูกโอ๊กห้าตัวกับกอบลินห้าตัว ระดับ 10", "นาเดีย — กลับมาพร้อมแล้วค่อยยืนยันเปลี่ยนอาชีพ ใช้ยาหรือพักได้ ไม่ต้องเริ่มนับใหม่"],
      ...(job ? { reward: { baseExp: 100, jobExp: 50, coins: 12, items: [{ itemTypeId: job === "warrior" ? "potion.hp-s" : "potion.mp-s", qty: 1 }] } } : {}),
    };
  }

  async function act(playerId: string, msg: ClassQuestAction, mapId: string, position: { x: number; y: number }) {
    if (!FIRST_CLASSES.includes(msg.jobId) || !["accept", "change", "accept-training", "submit-training"].includes(msg.action)) return { ok: false, reason: "bad-request" };
    if (mapId !== CLASS_TRAINER.mapId || Math.hypot(position.x - CLASS_TRAINER.x, position.y - CLASS_TRAINER.y) > 140) return { ok: false, reason: "too-far" };
    const current = await view(playerId);
    if (current.status === "locked") return { ok: false, reason: "not-ready" };
    if (msg.action === "accept") {
      if (current.jobId !== "novice") return { ok: false, reason: "not-next" };
      const accepted = await store.acceptClassTrial?.(playerId, msg.jobId) ?? false;
      return { ok: accepted, ...(accepted ? {} : { reason: "not-next" }) };
    }
    if (msg.action === "change") {
      if (current.jobId === msg.jobId) return { ok: true, repeated: true };
      if (current.selectedJob !== msg.jobId) return { ok: false, reason: "wrong-job" };
      return { ok: current.canChange, ...(current.canChange ? {} : { reason: "not-ready" }) };
    }
    if (current.jobId !== msg.jobId) return { ok: false, reason: "wrong-job" };
    const questId = classTrainingId(msg.jobId);
    if (msg.action === "accept-training") {
      const result = await store.commitQuestStep({ playerId, questId, goal: 2, expectProgress: 0, eventId: "accept", bagRules: bagRulesOf() });
      return { ok: true, repeated: result === "stale" };
    }
    if (current.status === "complete") return { ok: true, repeated: true };
    if (current.status !== "training-ready") return { ok: false, reason: "not-ready" };
    const result = await store.commitQuestStep({ playerId, questId, goal: 2, expectProgress: 1, eventId: "submit", bagRules: bagRulesOf(), grant: current.reward });
    return result === "bag-full" ? { ok: false, reason: "bag-full" } : { ok: true, repeated: result === "stale" };
  }

  async function kill(playerId: string, event: { key: string; typeId: string; level: number; mapId: string }) {
    const current = await view(playerId);
    if (!["active", "training-active"].includes(current.status) || !current.selectedJob) return;
    const goal = current.goals.find(g => g.typeId === event.typeId && g.mapId === event.mapId && event.level >= g.minLevel && event.level <= g.maxLevel && g.progress < g.goal);
    if (!goal) return;
    const root = current.status === "active" ? classTrialId(current.selectedJob) : classTrainingId(current.selectedJob);
    await store.advanceQuest({ playerId, questId: root + "." + goal.key, eventId: event.key, goal: 5 });
  }
  // This reader remains available when the separate tutorial service is disabled.
  return { view, act, kill, progress: (id: string) => store.tutorialProgress(id) };
}
export type ClassQuestService = ReturnType<typeof createClassQuestService>;
