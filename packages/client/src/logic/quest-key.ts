// (G10.79 แชมป์ ทีม E 30 ธ.ค. 2026 · เจ้าของสั่ง) ปุ่ม E ปุ่มเดียวทำเควสทั้งวง: รับ → ไป → ส่ง → เควสถัดไป ไม่ต้องใช้เมาส์
// ที่นี่ตัดสินว่าตอนไม่มีหน้าคุยเปิดอยู่ E ทำอะไร และ "ไปต่อ" พาไปกล่องเควสไหน · ในหน้าคุยดู talk-step.ts
// ไม่มีผลเกมในนี้: ทุกขั้นยังส่งคำขอเดิม เซิร์ฟเวอร์เป็นผู้ตัดสิน · ปุ่มแตะบนมือถือใช้กติกาเดียวกัน (FieldScene.touchTalk)
import type { TalkAction } from "./quest-offer.ts";

/** ป้ายปุ่ม E ที่เริ่มนำทางไปขั้นถัดไป */
export const GO_ON = "ไปต่อ";

/** ส่งคำขอแล้วรอคำตอบได้เท่านี้ · ระหว่างรอ E ไม่ส่งซ้ำและไม่ข้ามขั้น เกินนี้กดใหม่ได้ */
export const QUEST_WAIT_MS = 3000;

export interface QuestKeyInput {
  /** ส่งคำขอของเควสไปแล้ว ยังไม่รู้ผล */
  waiting: boolean;
  /** กำลังเดินตามการนำทางอยู่ (เควส แผนที่โลก หรือยืนรอประตู) */
  walking: boolean;
  /** ยืนตรงจุดของเควสหลักแล้ว และขั้นนั้นกดได้ (รับ ส่ง คุย ตรวจ) */
  atQuest: boolean;
  /** NPC ในระยะคุย (ในเมือง) */
  npc?: string | undefined;
  /** เควสเพิ่งเสร็จธุระกับ NPC คนนี้ และยังยืนอยู่ตรงนี้ */
  npcDone?: string | undefined;
  /** เพิ่งเดินมาหาคนของเควส แต่ถูกดึงกลับจนคนนี้อยู่ใกล้กว่า (QuestNav.unfinished) */
  unfinished?: boolean | undefined;
  /** ร้านหรือคลังของ NPC คนนี้เปิดอยู่แล้ว */
  npcOpen: boolean;
  /** AUTO กำลังล่าให้เควสที่ยังไม่ครบ */
  autoHunting: boolean;
  /** เริ่มเดินได้ (ต่ออยู่ ไม่ล้ม ไม่ย้ายแมพ ไม่มีหน้าต่างเปิดทับ) */
  canGo: boolean;
  /** มีเควสที่จุดหมายอยู่ที่อื่น */
  go: boolean;
}

/** none = กดแล้วไม่เกิดอะไร · nobody = ไม่มีใครใกล้และไม่มีเควสให้ไปต่อ */
export type QuestKeyAct = "none" | "quest" | "talk" | "go" | "nobody";

/** E ตอนไม่มีหน้าคุยเปิดอยู่: จุดเควสตรงนี้ → คนใกล้ตัว → ไปต่อ */
export function questKey(s: QuestKeyInput): QuestKeyAct {
  // กดรัว: รอเซิร์ฟเวอร์อยู่ไม่ส่งซ้ำ · กำลังพาเดินอยู่ไม่หยุดเดินและไม่คุยกับคนที่เดินผ่าน
  if (s.waiting || s.walking) return "none";
  if (s.atQuest) return "quest";
  const done = s.npc !== undefined && (s.npc === s.npcDone || (!!s.unfinished && s.go));
  if (s.npc !== undefined && !done) return s.npcOpen ? "none" : "talk";
  if (s.autoHunting) return "none";
  if (s.go) return s.canGo ? "go" : "none";
  if (s.npc !== undefined) return s.npcOpen ? "none" : "talk";
  return "nobody";
}

export interface QuestGoInput {
  /** บทสอนยังไม่จบ (กล่องบทสอนแทนกล่องเควสหลัก) */
  tutorial: boolean;
  tutorialGo?: TalkAction | undefined;
  /** เควสเลือกทำ "รู้จักร้านยา" เปิดอยู่ */
  intro: boolean;
  introGo?: TalkAction | undefined;
  /** เควสเลือกเส้นทางอาชีพเปิดอยู่ (ยังไม่ได้คุยกับครู) */
  classOpen: boolean;
  classGo?: TalkAction | undefined;
  /** (G10.84) เควสของขวัญ Lv 30 เปิดอยู่ (ยังไม่ได้รับการ์ดจากพริม) */
  giftOpen?: boolean | undefined;
  giftGo?: TalkAction | undefined;
  /** เควสหลักหรือเควสภูมิภาคที่ติดตาม · complete = เหลือแค่เป้าถัดไป (จุดล่าตามเลเวล) */
  main?: "available" | "active" | "ready" | "complete" | undefined;
  mainGo?: TalkAction | undefined;
}

/**
 * "ไปต่อ" พาไปไหน: เควสครบแล้วรอส่ง → บทสอน → เลือกอาชีพ (ไปหาครู) → ของขวัญ Lv 30 (ไปหาพริม) → เควสหลักหรือภูมิภาคที่ติดตาม → ร้านยา → จุดล่าตามเลเวล
 * เควสที่ยืนอยู่ตรงจุดล่าแล้ว (Go ว่าง) = ไม่พาไปเควสอื่นแทน
 */
export function questGo(s: QuestGoInput): TalkAction | undefined {
  if (s.tutorial) return s.tutorialGo;
  if (s.main === "ready") return s.mainGo;
  if (s.classOpen) return s.classGo;
  if (s.giftOpen) return s.giftGo;
  if (s.main === "available" || s.main === "active") return s.mainGo;
  if (s.intro) return s.introGo;
  return s.mainGo;
}
