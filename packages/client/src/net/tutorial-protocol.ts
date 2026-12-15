// (แชมป์ G10.12) ข้อความบทสอน V109b ชั่วคราวฝั่งหน้าจอ ตามข้อเสนอใน playtest-contract.md
// "Team C · G10.12 tutorial screen" · เมื่อทีม A ลง TUTORIAL_STEPS และ protocol.ts แล้ว ให้ส่งต่อจาก @upclass/shared ที่เดียว
// เซิร์ฟเวอร์ตัดสินทุกขั้น ของรางวัล และการจบ หน้าจอแค่แสดงและส่งคำขอยืนยันที่เจ้าหน้าที่กิลด์

export type TutorialStepId =
  | "join-guild"
  | "equip-sword"
  | "buy-potion"
  | "go-field"
  | "hunt-slime"
  | "collect-loot"
  | "return-town"
  | "sell-loot"
  | "report-guild";

export type TutorialTarget =
  | { kind: "npc"; mapId: string; npcId: string }
  | { kind: "gate"; mapId: string; toMapId: string }
  | { kind: "monster"; mapId: string; typeId: string };

export interface TutorialEvent {
  step: TutorialStepId | "done";
  progress: number;
  goal: number;
  /** เวลาเซิร์ฟเวอร์ที่รับส่งเควส 0 = ยังไม่จบ */
  finishedAt: number;
}

export interface TutorialConfirmMessage {
  requestId: string;
  step: "join-guild" | "report-guild";
}

export interface TutorialResult {
  requestId: string;
  ok: boolean;
  reason?: "wrong-step" | "too-far";
}

export const TUTORIAL_MESSAGE = "tutorial";
export const TUTORIAL_CONFIRM_MESSAGE = "tutorialConfirm";
export const TUTORIAL_RESULT_MESSAGE = "tutorialResult";
