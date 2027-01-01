import {CLASS_POWER_ID} from "@upclass/shared/data/class-power-quest.ts";
import { type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import {QUEST_CATALOGUE as MAIN_QUEST_DATA} from "@upclass/shared/data/quest-catalogue.ts";
import { POTION_SHOP_INTRO_ID, TUTORIAL_GOALS, TUTORIAL_QUEST_ID } from "@upclass/shared/data/tutorial.ts";
import type { TutorialEvent } from "../net/tutorial-protocol.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import type { QuestLine } from "../view/renderer.ts";
import { POTION_SHOP_INTRO_OFFER, FIRST_HUNT, storyOffer, type QuestOffer } from "./quest-offer.ts";
import { tutorialQuestLine, TUTORIAL_TEXT } from "./tutorial.ts";
import { tutorialShownStep, type TutorialTally } from "./quest-box.ts";

export interface JournalEntry {
  id: string;
  offer: QuestOffer;
  status: "รับได้" | "กำลังทำ" | "พร้อมส่ง" | "สำเร็จแล้ว";
  action: string;
  progress?: string;
  onTrack?: () => void;
}

function finished(id: string, offer: QuestOffer): JournalEntry {
  return { id, offer, status: "สำเร็จแล้ว", action: "รับรางวัลแล้ว" };
}

/** (G10.67) เควสเลือกเส้นทางอาชีพ: ใช้หัวข้อและรายการย่อยชุดเดียวกับกล่องขวาจอ (ClassPathControl.line) */
function classEntry(line: QuestLine): JournalEntry {
  const parts = line.parts ?? [];
  const places = ["ลานฝึกในเมือง", "หน้าเส้นทางอาชีพ"];
  return {
    id: line.questId,
    offer: {
      title: line.title, category: "เควสอาชีพ", level: String(NOVICE.changeLevel), recipient: "ครูนาเดีย",
      goals: parts.map((p, i) => ({ icon: i === 0 ? "talk" : "inspect", title: p.label, location: places[i] ?? "", count: p.done ? "สำเร็จ" : "1 ครั้ง" })),
    },
    status: "กำลังทำ",
    action: parts.find(p => p.now)?.label ?? line.objective,
    progress: line.progress + " / " + line.goal,
  };
}

/** Only the server's current step has a reliable progress count, including after reconnect. */
export function journalEntries(tutorial?: TutorialEvent, story?: MainQuestView, tally?: TutorialTally, classLine?: QuestLine, track?: (questId:string)=>void): JournalEntry[] {
  const rows = questRows(tutorial, story, tally);
  const choices:JournalEntry[]=[];
  const rank=(status:string)=>status==="ready"?0:status==="active"?1:status==="available"?2:3;
  const routes=[...(story?.routes??[])].sort((a,b)=>rank(a.status)-rank(b.status)
    ||Number(b.category==="main")-Number(a.category==="main")||a.minLevel-b.minLevel||a.mapName.localeCompare(b.mapName,"th"));
  for(const route of routes){
    if(rows.some(r=>r.id===route.questId)||(route.questId===story?.questId&&route.questId!==CLASS_POWER_ID))continue;
    const offer=storyOffer(route.questId);if(!offer)continue;
    choices.push({id:route.questId,offer,status:route.status==="complete"?"สำเร็จแล้ว":route.status==="ready"?"พร้อมส่ง":route.status==="active"?"กำลังทำ":"รับได้",
      action:route.questId===story?.questId?(story.objective?.label??route.mapName):route.mapName+" · Lv "+route.minLevel+"–"+route.maxLevel,
      ...(track&&route.trackable?{onTrack:()=>track(route.questId)}:{})});
  }
  // Keep the tracked quest first, then work in progress / level-appropriate routes, then history.
  const selected=rows.findIndex(row=>row.id===story?.questId);
  // (G10.77) Finished side quests come later in the data, so they were listed above the tracked quest.
  const above=rows.splice(0,Math.max(0,selected)),done=above.filter(row=>row.status==="สำเร็จแล้ว");
  rows.splice(selected<0?0:1,0,...choices,...done);
  rows.unshift(...above.filter(row=>row.status!=="สำเร็จแล้ว"));
  return classLine ? [classEntry(classLine), ...rows] : rows;
}

function questRows(tutorial?: TutorialEvent, story?: MainQuestView, tally?: TutorialTally): JournalEntry[] {
  if (tutorial && tutorial.step !== "done") {
    const line = tutorialQuestLine(tutorial);
    if (!line) return [];
    const step = tutorial.step;
    // (G10.68) ขั้นเดิน (ออกทุ่ง กลับเมือง) บอกงานถัดไปที่ต้องทำจริง เหมือนกล่องเควสขวาจอ
    const shown = tally ? tutorialShownStep(step, tally) : step;
    const count = shown === step ? (line.goal > 1 ? line.progress + " / " + line.goal : undefined)
      : shown === "hunt-slime" && tally?.hunt !== undefined ? tally.hunt + " / " + TUTORIAL_GOALS.defeat : undefined;
    return [{
      id: TUTORIAL_QUEST_ID, offer: FIRST_HUNT,
      status: shown === "join-guild" ? "รับได้" : shown === "report-guild" ? "พร้อมส่ง" : "กำลังทำ",
      action: TUTORIAL_TEXT[shown].title + " · " + TUTORIAL_TEXT[shown].place,
      ...(count ? { progress: count } : {}),
    }];
  }
  const rows: JournalEntry[] = [];
  if (tutorial?.step === "done") rows.push(finished(TUTORIAL_QUEST_ID, FIRST_HUNT));
  if (tutorial?.potionShopIntro) rows.unshift({
    id: POTION_SHOP_INTRO_ID, offer: POTION_SHOP_INTRO_OFFER,
    status: tutorial.potionShopIntro === "complete" ? "สำเร็จแล้ว" : "กำลังทำ",
    action: tutorial.potionShopIntro === "complete" ? "รู้จักร้านยาแล้ว" : "คุยและเปิดร้านยาของพริม · ตลาดกลาง",
  });
  if (!story || story.status === "locked") return rows;

  // The story is sequential. Show the current chapter and known history, never future chapters.
  const index = MAIN_QUEST_DATA.findIndex(q => q.id === story.questId);
  const completed=story.completedQuestIds?new Set(story.completedQuestIds):undefined;
  for (let i = 0; i <= (completed?MAIN_QUEST_DATA.length-1:index); i++) {
    const id = MAIN_QUEST_DATA[i]!.id;
    const offer = storyOffer(id);
    if (!offer) continue;
    if (completed?completed.has(id):((i < index && MAIN_QUEST_DATA[i]!.episode<=6) || id===story.questId && story.status === "complete")) {
      rows.unshift(finished(id, offer));
      continue;
    }
    if(id!==story.questId)continue;
    const o = story.objective;
    const active = story.status === "active";
    const quest = MAIN_QUEST_DATA[i]!;
    const goal = offer.goals[quest.objectives.findIndex(g => g.key === o?.key)];
    rows.unshift({
      id, offer,
      status: active ? "กำลังทำ" : story.canSubmit ? "พร้อมส่ง" : "รับได้",
      action: active ? (id==="smith-first-forge"?o?.label:goal?.title) ?? o?.label ?? "ตรวจเป้าหมาย" : (story.canSubmit ? "ส่งเควสกับ" : "รับเควสจาก") + story.npc.label,
      ...(active && o ? { progress: o.progress + " / " + o.goal } : {}),
    });
  }
  return rows;
}
