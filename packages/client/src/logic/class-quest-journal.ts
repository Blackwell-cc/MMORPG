import { CLASS_WEAPONS, type ClassQuestView } from "@upclass/shared/data/class-quest.ts";
import { CLASS_PROFILES, FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import type { JournalEntry } from "./quest-journal.ts";
import type { QuestOffer } from "./quest-offer.ts";

/** Journal history keeps the server's practice goals and reward after completion. */
export function classQuestEntry(view: ClassQuestView | undefined, chosen: FirstClass): JournalEntry | undefined {
  if (!view || view.status === "locked") return;
  const training = view.status === "complete" || view.status.startsWith("training");
  const job = view.selectedJob ?? (FIRST_CLASSES.includes(view.jobId as FirstClass) ? view.jobId as FirstClass : chosen);
  const offer: QuestOffer = {
    title: training ? "ฝึก" + CLASS_PROFILES[job].name : "เลือกทางของตัวเอง",
    category: "เควสอาชีพ", level: "10", recipient: "นาเดีย",
    goals: view.goals.map(goal => ({
      icon: { monster: goal.typeId }, title: goal.label,
      location: "ทุ่งใบอ่อน · Lv. " + (goal.minLevel === goal.maxLevel ? goal.minLevel : goal.minLevel + "–" + goal.maxLevel),
      count: goal.progress + " / " + goal.goal,
    })),
    reward: training && view.reward ? view.reward : {
      baseExp: 0, jobExp: 0, coins: 0, items: [{ itemTypeId: CLASS_WEAPONS[job], qty: 1 }],
    },
    ...(!training ? { classReward: "เปลี่ยนเป็น " + CLASS_PROFILES[job].name + " · โบนัสอาชีพถาวรตามหน้าครูฝึก (ครั้งเดียว)" } : {}),
  };
  return {
    id: "class-career", offer,
    status: view.status === "complete" ? "สำเร็จแล้ว" : view.status.includes("ready") ? "พร้อมส่ง"
      : ["active", "training-active"].includes(view.status) ? "กำลังทำ" : "รับได้",
    action: view.status === "complete" ? "รับรางวัลแล้ว" : "คุยกับนาเดียที่ลานฝึก · " + (view.dialogue[0] ?? "ตรวจเป้าหมาย"),
  };
}
