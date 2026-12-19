// G10.39 / G10.43 on the central board. Presentation only.
import { TUTORIAL_GOALS as goals, TUTORIAL_COMPLETION_REWARD as reward } from "@upclass/shared/data/tutorial.ts";
import { TUTORIAL_TEXT } from "./tutorial.ts";
import type { TutorialEvent } from "../net/tutorial-protocol.ts";

export function clerkDialogue(step: TutorialEvent["step"] | undefined): readonly string[] | undefined {
  if (!step || step === "done") return undefined;
  if (step === "join-guild") return [
    `สวัสดีค่ะ ฉันมีนา เควสแรกของคุณคือฝึกออกล่าที่ทุ่งใบอ่อน ลองกำจัดสไลม์ใบไม้ ${goals.defeat} ตัวนะคะ`,
    `เก็บเยลลี่สไลม์ไปขายให้โทบี้ ${goals.sell} ชิ้น แล้วกลับมาส่งเควสกับฉันเพื่อรับรางวัลค่ะ`,
  ];
  if (step === "report-guild") return [
    "กลับมาแล้ว! เป็นยังไงบ้างคะ สไลม์ที่ทุ่งใบอ่อนรับมือยากไหม?",
    `ส่งเควสเพื่อรับ ${reward.baseExp} EXP, ${reward.jobExp} Job EXP, ${reward.coins} เหรียญ และยาฟื้นพลังขวดเล็ก ${reward.items[0].qty} ขวดค่ะ`,
  ];
  if (step === "collect-loot") return ["เก็บเยลลี่จากสไลม์ที่ทุ่งใบอ่อน แล้วเอามาขายที่ตลาดนะคะ"];
  return [TUTORIAL_TEXT[step].hint];
}

// V81 role stand-ins until the story cast has its own art. Never use a
// speaker id to move the interaction point, which may be a sign or a report.
const portraits = {
  มีนา: "guild-clerk", พริม: "potion-seller", โทบี้: "merchant", เคน: "gate-guard",
  นาเดีย: "hunter", ไค: "traveler", ลูน่า: "healer", เซน: "hunter",
  ผู้เล่น: "player", ระบบ: "crest",
} as const;

export function storyPortrait(line: string) {
  // MainQuestControl formats both regular and completed dialogue this way.
  const end = line.indexOf(" — ");
  if (end <= 0) return;
  const name = line.slice(0, end);
  if (!Object.hasOwn(portraits, name)) return;
  return { name, sprite: portraits[name as keyof typeof portraits] };
}
