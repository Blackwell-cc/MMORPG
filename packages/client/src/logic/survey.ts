// (G10.87 แชมป์ 1 ม.ค. 2027) ฝั่งจอของการสำรวจจุดเควส 4 วินาที · เซิร์ฟเวอร์จับเวลาและตัดสิน (server rooms/survey.ts)
import { MAIN_QUEST_REACH, type MainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_MS, surveyPoint, type SurveyStop } from "@upclass/shared/data/survey.ts";

export interface SurveyBar {
  /** วินาทีที่เหลือ ปัดขึ้น */
  seconds: number;
  /** 0 → 1 */
  fraction: number;
}

/** สิ่งที่ฉากวาดที่จุดสำรวจของเรา · ไม่มี bar = ยังไม่ได้กด */
export interface SurveyMark {
  point: Pick<MainQuestPoint, "id" | "x" | "y">;
  bar?: SurveyBar | undefined;
}

export function surveyBar(until: number, serverNow: number): SurveyBar {
  const left = Math.min(SURVEY_MS, Math.max(0, until - serverNow));
  return { seconds: Math.max(1, Math.ceil(left / 1000)), fraction: 1 - left / SURVEY_MS };
}

/** จุดสำรวจที่เควสชี้อยู่ตอนนี้ · undefined = ขั้นนี้ไม่ใช่การสำรวจ */
export function surveyOf(view: MainQuestView | undefined): MainQuestPoint | undefined {
  return view?.status === "active" && view.objective ? surveyPoint(view.questId, view.objective.key) : undefined;
}

export const surveyNear = (at: { x: number; y: number }, me: { x: number; y: number }): boolean => Math.hypot(at.x - me.x, at.y - me.y) <= MAIN_QUEST_REACH;

/** บทของขั้นนี้ในข้อความเหนือหัว: คำของเราและคำบรรยายไม่ต้องบอกชื่อคนพูด */
export function surveyWords(view: MainQuestView): string {
  return view.dialogue.map((l) => (l.speaker === "ผู้เล่น" || l.speaker === "ระบบ" ? l.text : `${l.speaker}: ${l.text}`)).join(" ")
    || `กำลังดู${view.objective?.label ?? "รอบ ๆ"}`;
}

const STOPPED: Readonly<Record<SurveyStop, string>> = {
  "survey-moved": "หยุดสำรวจแล้ว เพราะขยับตัว · ยืนนิ่งแล้วกดสำรวจใหม่ได้",
  "survey-acted": "หยุดสำรวจแล้ว เพราะโจมตี · กดสำรวจใหม่ได้",
  "survey-down": "หยุดสำรวจแล้ว เพราะล้ม · ลุกแล้วกดสำรวจใหม่ได้",
  "survey-far": "หยุดสำรวจแล้ว เพราะอยู่ไกลจุดเกินไป",
  "survey-left": "หยุดสำรวจแล้ว · กดสำรวจใหม่ได้",
};

export function surveyStopText(reason: string | undefined): string | undefined {
  return STOPPED[reason as SurveyStop];
}
