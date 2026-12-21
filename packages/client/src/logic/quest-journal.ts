import { MAIN_QUEST_DATA, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { TUTORIAL_QUEST_ID } from "@upclass/shared/data/tutorial.ts";
import type { TutorialEvent } from "../net/tutorial-protocol.ts";
import { FIRST_HUNT, firstHuntOffer, storyOffer, type QuestOffer } from "./quest-offer.ts";
import { tutorialQuestLine, TUTORIAL_TEXT } from "./tutorial.ts";

export interface JournalEntry {
  id: string;
  offer: QuestOffer;
  status: "รับได้" | "กำลังทำ" | "พร้อมส่ง" | "สำเร็จแล้ว";
  action: string;
  progress?: string;
}

function finished(id: string, offer: QuestOffer): JournalEntry {
  return { id, offer, status: "สำเร็จแล้ว", action: "รับรางวัลแล้ว" };
}

/** Only the server's current step has a reliable progress count, including after reconnect. */
export function journalEntries(tutorial?: TutorialEvent, story?: MainQuestView): JournalEntry[] {
  if (tutorial && tutorial.step !== "done") {
    const line = tutorialQuestLine(tutorial);
    if (!line) return [];
    const step = tutorial.step;
    return [{
      id: TUTORIAL_QUEST_ID, offer: firstHuntOffer(step === "report-guild",tutorial.huntGoal),
      status: step === "join-guild" ? "รับได้" : step === "report-guild" ? "พร้อมส่ง" : "กำลังทำ",
      action: line.objective + " · " + TUTORIAL_TEXT[step].place,
      ...(line.goal > 1 ? { progress: line.progress + " / " + line.goal } : {}),
    }];
  }
  const rows: JournalEntry[] = [];
  if (tutorial?.step === "done") rows.push(finished(TUTORIAL_QUEST_ID, firstHuntOffer(false,tutorial.huntGoal)));
  if (!story || story.status === "locked") return rows;

  // The story is sequential. Show the current chapter and known history, never future chapters.
  const index = MAIN_QUEST_DATA.findIndex(q => q.id === story.questId);
  for (let i = 0; i <= index; i++) {
    const id = MAIN_QUEST_DATA[i]!.id;
    const offer = storyOffer(id);
    if (!offer) continue;
    if (i < index || story.status === "complete") {
      rows.unshift(finished(id, offer));
      continue;
    }
    const o = story.objective;
    const active = story.status === "active";
    const quest = MAIN_QUEST_DATA[i]!;
    const goal = offer.goals[quest.objectives.findIndex(g => g.key === o?.key)];
    rows.unshift({
      id, offer,
      status: active ? "กำลังทำ" : story.canSubmit ? "พร้อมส่ง" : "รับได้",
      action: active ? goal?.title ?? o?.label ?? "ตรวจเป้าหมาย" : (story.canSubmit ? "ส่งเควสกับ" : "รับเควสจาก") + story.npc.label,
      ...(active && o ? { progress: o.progress + " / " + o.goal } : {}),
    });
  }
  return rows;
}
