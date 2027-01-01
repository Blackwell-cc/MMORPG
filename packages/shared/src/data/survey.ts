// (G10.87 แชมป์ 1 ม.ค. 2027 เจ้าของสั่ง) จุดสำรวจของเควส: กดสำรวจแล้วยืนนิ่ง 4 วินาที เซิร์ฟเวอร์จับเวลาและตัดสิน
// (server rooms/survey.ts) · จุดตรวจในเมือง (เอกสารกิลด์กับมีนา) ไม่ใช่จุดสำรวจ ยืนยันในหน้าคุยเหมือนเดิม
import { mainQuestPoint, type MainQuestPoint } from "./main-quests.ts";
import { QUEST_CATALOGUE } from "./quest-catalogue.ts";
import { TOWN_MAP_ID } from "./world.ts";

/** เวลาสำรวจ (ms) · ค่าเดียวของทั้งเกม */
export const SURVEY_MS = 4000;

/** เซิร์ฟเวอร์ → คนที่กดคนเดียว: เริ่มจับเวลาแล้ว · จบหรือหยุด = mainQuestResult ของ requestId นี้ */
export const SURVEY_STARTED = "mainQuest:survey";
export interface SurveyStarted {
  requestId: string;
  questId: string;
  objectiveKey: string;
  /** นาฬิกาเซิร์ฟเวอร์ */
  until: number;
}

/** reason ของ mainQuestResult เมื่อการสำรวจหยุดกลางทางหรือเริ่มไม่ได้ */
export type SurveyStop = "survey-moved" | "survey-acted" | "survey-down" | "survey-far" | "survey-left";

interface Step { id: string; objectives: readonly { key: string; kind: string; target: unknown }[] }
const POINTS = new Map<string, MainQuestPoint>();
for (const quest of QUEST_CATALOGUE as unknown as readonly Step[]) {
  for (const o of quest.objectives) {
    if (o.kind !== "inspect-confirm" || typeof o.target !== "string") continue;
    const point = mainQuestPoint(o.target);
    if (point.mapId !== TOWN_MAP_ID) POINTS.set(`${quest.id}.${o.key}`, point);
  }
}

/** จุดสำรวจของขั้นนี้ · undefined = ขั้นนี้ไม่ใช่การสำรวจ */
export function surveyPoint(questId: string, objectiveKey: string | undefined): MainQuestPoint | undefined {
  return POINTS.get(`${questId}.${objectiveKey}`);
}

/** จุดสำรวจทั้งหมด (คนละเควสใช้จุดเดียวกันได้ = นับครั้งเดียว) */
export const SURVEY_POINTS: readonly MainQuestPoint[] = [...new Map([...POINTS.values()].map((p) => [p.id, p])).values()];
