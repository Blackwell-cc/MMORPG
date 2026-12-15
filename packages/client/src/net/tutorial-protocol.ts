// (แชมป์ G10.17) ข้อความบทสอน V109b ชั่วคราวฝั่งหน้าจอ ตามที่ตกลงใน playtest-contract.md
// "A (แชมป์) reply to C's G10.12 proposal" (งานนี้เปลี่ยนเป็น G10.17) (claude/tutorial-chain) · เมื่อสาขานั้นลง main ให้ส่งต่อจาก @upclass/shared ที่เดียว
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
  | { kind: "npc"; mapId: string; npcId: string; x?: number; y?: number }
  | { kind: "gate"; mapId: string; toMapId: string; linkId?: string; x?: number; y?: number }
  | { kind: "monster"; mapId: string; typeId: string }
  | { kind: "drops"; mapId: string; itemTypeId: string }
  /** ไม่ต้องเดิน หน้าจอแสดงปุ่มเปิดกระเป๋าแทน */
  | { kind: "bag"; itemTypeId: string };

export interface TutorialEvent {
  step: TutorialStepId | "done";
  /** 0..9 (9 = จบ) ตัวติดตามแสดง stepIndex+1 / totalSteps */
  stepIndex: number;
  totalSteps: number;
  progress: number;
  /** 1 สำหรับขั้นทำครั้งเดียว · 0 เมื่อจบ */
  goal: number;
  target: TutorialTarget | null;
  /** มีเฉพาะข้อความที่ส่งทันทีหลังรับส่งเควส (ขึ้นธง A) · เข้าใหม่ทีหลังไม่มี */
  justFinished?: true;
  /**
   * (ทีม ก G10.17 V109c) ขั้นที่เพิ่งผ่าน เฉพาะข้อความสดหลังผ่านขั้น (เข้าใหม่/ต่อใหม่ไม่มี) · ล่าครบพร้อมเยลลี่ = 2 รายการ
   * ซื้อ/ขาย progress = จำนวนชิ้นของรายการนั้น เกิน goal ได้ (ขายเยลลี่ 3 = sell-loot 3/1)
   */
  passed?: Array<{ step: TutorialStepId; progress: number; goal: number }>;
}

export interface TutorialConfirmMessage {
  requestId: string;
  step: "join-guild" | "report-guild";
}

export type TutorialConfirmFailReason = "wrong-step" | "too-far" | "bag-full" | "transferring" | "unavailable" | "save-error";

export interface TutorialResult {
  requestId: string;
  step?: string;
  ok: boolean;
  reason?: TutorialConfirmFailReason;
  /** มีเฉพาะคำตอบที่ให้ของจริง (สมัครกิลด์) · S2C.inventory ตามมาอีกครั้ง หน้าจอจึงไม่ใช้ค่านี้ */
  inventory?: unknown;
}

export const TUTORIAL_MESSAGE = "tutorial";
export const TUTORIAL_CONFIRM_MESSAGE = "tutorialConfirm";
export const TUTORIAL_RESULT_MESSAGE = "tutorialResult";
