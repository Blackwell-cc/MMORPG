import { REGIONAL_QUEST_NPCS } from "@upclass/shared/data/regional-quest-npcs.ts";
// G10.39 / G10.43 on the central board. Presentation only.
import { TUTORIAL_COMPLETION_REWARD as reward } from "@upclass/shared/data/tutorial.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { TUTORIAL_TEXT } from "./tutorial.ts";
import type { TutorialEvent } from "../net/tutorial-protocol.ts";

export function clerkDialogue(step: TutorialEvent["step"] | undefined): readonly string[] | undefined {
  if (!step || step === "done") return undefined;
  if (step === "join-guild") return [
    "สวัสดีค่ะ ฉันมีนา มีเควสฝึกออกล่าที่ทุ่งใบอ่อนให้ลองค่ะ สนใจดูรายละเอียดไหมคะ?",
  ];
  if (step === "report-guild") return [
    "กลับมาแล้ว! เป็นยังไงบ้างคะ สไลม์ที่ทุ่งใบอ่อนรับมือยากไหม?",
    `ส่งเควสเพื่อรับ ${reward.baseExp} EXP, ${reward.jobExp} Job EXP, ${reward.coins} เหรียญ และ${reward.items.map(item => `${ITEM_TYPES[item.itemTypeId]!.name} ${item.qty} ขวด`).join(" กับ")}ค่ะ`,
  ];
  if (step === "collect-loot") return ["เก็บเยลลี่จากสไลม์ที่ทุ่งใบอ่อน แล้วเอามาขายที่ตลาดนะคะ"];
  return [TUTORIAL_TEXT[step].hint];
}

// V81 role stand-ins until the story cast has its own art. Never use a
// speaker id to move the interaction point, which may be a sign or a report.
const portraits = {
  มีนา: "guild-clerk", พริม: "potion-seller", โทบี้: "merchant", บรอน: "smith", เคน: "gate-guard",
  นาเดีย: "hunter", ไค: "traveler", ลูน่า: "healer", เซน: "hunter",
  ผู้เล่น: "player", ระบบ: "crest",
} as const;

/** (G9.87) ไฟล์ภาพผู้พูดในบท (ไม่รวมผู้เล่นและตรากิลด์) · จอโหลดเตรียมไว้ก่อนเข้าเกม */
export const STORY_PORTRAITS: readonly string[] = [...new Set<string>(Object.values(portraits))].filter((s) => s !== "player" && s !== "crest");

export function storyPortrait(line: string) {
  // MainQuestControl formats both regular and completed dialogue this way.
  const end = line.indexOf(" — ");
  if (end <= 0) return;
  const name = line.slice(0, end);
  const field=REGIONAL_QUEST_NPCS.find(n=>n.speaker===name);
  if(field)return {name,sprite:field.art};
  if (!Object.hasOwn(portraits, name)) return;
  return { name, sprite: portraits[name as keyof typeof portraits] };
}
