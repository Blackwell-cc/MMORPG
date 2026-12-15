// (แชมป์ G10.12) บทสอน V109b ฝั่งหน้าจอ: คำแนะนำแต่ละขั้น ตัวติดตาม และธงจบ A
// ลำดับตาม G10-c1 · คำพูดจากตัวอย่าง V109b (previews/hud-v109/journey.mjs) ยังรอตรวจคำ
// ไม่ตัดสินอะไรเอง: ขั้น ความคืบหน้า และการจบมาจากเซิร์ฟเวอร์ (S2C.tutorial) เท่านั้น
import { FIRST_MAP } from "@upclass/shared/constants.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import type { TutorialEvent, TutorialStepId, TutorialTarget } from "../net/tutorial-protocol.ts";

export const TUTORIAL_ORDER: readonly TutorialStepId[] = [
  "join-guild",
  "equip-sword",
  "buy-potion",
  "go-field",
  "hunt-slime",
  "collect-loot",
  "return-town",
  "sell-loot",
  "report-guild",
];

/** ภาพประกอบคำแนะนำ: ภาพผู้พูด หรือไอคอนไอเทมที่มีในเกมแล้ว */
export type TutorialArt =
  | { kind: "portrait"; npc: "guild-clerk" | "merchant" }
  | { kind: "item"; itemTypeId: string }
  | { kind: "crest" }
  | { kind: "slime" };

export interface TutorialStepText {
  title: string;
  place: string;
  art: TutorialArt;
  /** ผู้พูดในการ์ดคำแนะนำ */
  speaker: string;
  say: string;
  hint: string;
}

const CLERK: TutorialArt = { kind: "portrait", npc: "guild-clerk" };
const CLERK_NAME = "เจ้าหน้าที่กิลด์";

export const TUTORIAL_TEXT: Readonly<Record<TutorialStepId, TutorialStepText>> = {
  "join-guild": {
    title: "สมัครสมาชิกกิลด์",
    place: "หน้ากิลด์นักผจญภัย",
    art: CLERK,
    speaker: CLERK_NAME,
    say: "ยินดีต้อนรับสู่หมู่บ้านค่ะ",
    hint: "กดนำทางแล้วมาคุยกับฉันที่หน้ากิลด์นะคะ",
  },
  "equip-sword": {
    title: "สวมดาบนักเดินทาง",
    place: "กระเป๋า",
    art: { kind: "item", itemTypeId: "weapon.traveler-sword" },
    speaker: CLERK_NAME,
    say: "ได้รับดาบและเงินแล้วค่ะ",
    hint: "เปิดกระเป๋าด้วยปุ่ม I เลือกดาบแล้วกดสวมใส่",
  },
  "buy-potion": {
    title: "ซื้อยาฟื้นพลัง",
    place: "ร้านน้ำยา · ตลาดกลาง",
    art: { kind: "item", itemTypeId: "potion.hp-s" },
    speaker: CLERK_NAME,
    say: "เตรียมยาไว้ก่อนออกล่านะคะ",
    hint: "ไปหาแม่ค้าน้ำยา แล้วซื้อยาขวดเล็ก 1 ขวดค่ะ",
  },
  "go-field": {
    title: "ไปทุ่งใบอ่อน",
    place: "ประตูทิศเหนือ",
    art: { kind: "crest" },
    speaker: CLERK_NAME,
    say: "พร้อมออกล่าแล้วค่ะ",
    hint: "เดินเข้าวงแสงที่ประตู เพื่อออกไปทุ่งใบอ่อน",
  },
  "hunt-slime": {
    title: "กำจัดสไลม์ใบไม้",
    place: "ทุ่งใบอ่อน",
    art: { kind: "slime" },
    speaker: CLERK_NAME,
    say: "ช่วยกำจัดสไลม์ใบไม้หน่อยนะคะ",
    hint: "คลิกซ้ายที่สไลม์เพื่อโจมตี",
  },
  "collect-loot": {
    title: "เก็บเยลลี่สไลม์",
    place: "ทุ่งใบอ่อน",
    art: { kind: "item", itemTypeId: "mat.slime-jelly" },
    speaker: CLERK_NAME,
    say: "อย่าลืมเก็บของที่ดรอปนะคะ",
    hint: "กด F เก็บเยลลี่ไปขายที่ตลาดค่ะ",
  },
  "return-town": {
    title: "กลับหมู่บ้าน",
    place: "ประตูเมืองนักผจญภัย",
    art: { kind: "crest" },
    speaker: CLERK_NAME,
    say: "ได้ของครบแล้ว กลับเมืองกันค่ะ",
    hint: "เดินผ่านประตูเดิมเพื่อกลับไปที่ตลาดกลาง",
  },
  "sell-loot": {
    title: "ขายเยลลี่สไลม์",
    place: "ร้านรับซื้อ · ตลาดกลาง",
    art: { kind: "portrait", npc: "merchant" },
    speaker: CLERK_NAME,
    say: "พ่อค้าคนนี้รับซื้อเยลลี่ค่ะ",
    hint: "เลือกจำนวนที่ต้องการขาย แล้วตรวจยอดเงินก่อนยืนยัน",
  },
  "report-guild": {
    title: "ส่งเควสที่กิลด์",
    place: "หน้ากิลด์นักผจญภัย",
    art: CLERK,
    speaker: CLERK_NAME,
    say: "ขายของสำเร็จแล้วค่ะ",
    hint: "กลับมารายงานผลการล่ากับฉันที่กิลด์นะคะ",
  },
};

/** ขั้นที่ต้องกดยืนยันกับเจ้าหน้าที่กิลด์ (ปิดบทสนทนาเฉย ๆ ไม่ได้อะไร) */
export const CONFIRM_LABEL: Readonly<Partial<Record<TutorialStepId, string>>> = {
  "join-guild": "สมัครสมาชิก",
  "report-guild": "ส่งเควส",
};

export const FLAG_TITLE = "จบบทสอนแล้ว";
export const FLAG_SUB = "ออกผจญภัยได้อย่างอิสระ";
/** ธงแสดงนานเท่าไร (มิลลิวินาที) แล้วหายเอง G10.8 เสนอ 2–3 วินาที */
export const FLAG_MS = 3000;
/** ถ้าเข้าเกมใหม่ภายในช่วงนี้หลังส่งเควส ยังแสดงธง (หลุดตอนส่งพอดี) */
export const FLAG_RECENT_MS = 15_000;

export interface TrackerView {
  step: TutorialStepId;
  /** ลำดับขั้น 1–9 */
  index: number;
  total: number;
  title: string;
  place: string;
  art: TutorialArt;
  progress: number;
  goal: number;
  /** 0–1 สำหรับแถบความคืบหน้า: ขั้นที่ผ่านแล้วรวมความคืบหน้าในขั้นนี้ */
  fill: number;
}

export function isTutorialEvent(e: unknown): e is TutorialEvent {
  if (!e || typeof e !== "object") return false;
  const v = e as Record<string, unknown>;
  const stepOk = v.step === "done" || TUTORIAL_ORDER.includes(v.step as TutorialStepId);
  return stepOk && Number.isFinite(v.progress) && Number.isFinite(v.goal) && Number.isFinite(v.finishedAt);
}

export function trackerView(e: TutorialEvent | undefined): TrackerView | undefined {
  if (!e || e.step === "done") return undefined;
  const i = TUTORIAL_ORDER.indexOf(e.step);
  if (i < 0) return undefined;
  const t = TUTORIAL_TEXT[e.step];
  const goal = Math.max(1, Math.floor(e.goal));
  const progress = Math.min(goal, Math.max(0, Math.floor(e.progress)));
  const total = TUTORIAL_ORDER.length;
  return {
    step: e.step,
    index: i + 1,
    total,
    title: t.title,
    place: t.place,
    art: t.art,
    progress,
    goal,
    fill: (i + progress / goal) / total,
  };
}

export interface TutorialUpdate {
  /** ขั้นที่ควรเปิดการ์ดคำแนะนำตอนนี้ (ถ้ามี) */
  prompt?: TutorialStepId;
  /** ขึ้นธงจบ A ตอนนี้ */
  flag: boolean;
}

/**
 * สถานะหน้าจอบทสอน (ไม่มี DOM) · เซิร์ฟเวอร์ส่ง S2C.tutorial มาซ้ำได้ (เข้าใหม่ ต่อใหม่ ความคืบหน้าเปลี่ยน)
 * - การ์ดคำแนะนำเปิดเมื่อขั้นเปลี่ยน (รวมครั้งแรกที่เห็นขั้นในรอบนี้) ไม่เปิดซ้ำเมื่อแค่ความคืบหน้าเปลี่ยน
 * - ระหว่างเปิดกระเป๋า เก็บการ์ดไว้ก่อน ปิดกระเป๋าแล้วจึงเปิด (V109b: สวมดาบ → ปิดกระเป๋า → เป้าหมายใหม่)
 * - ธงจบ A ขึ้นครั้งเดียว: เห็น done หลังจากเคยเห็นขั้นที่ยังไม่จบในรอบนี้ หรือ finishedAt ยังใหม่
 *   ถ้ากระเป๋าเปิดอยู่ รอปิดก่อน (G10.2 "แสดงครั้งเดียวหลังสวมสำเร็จและปิดกระเป๋า")
 */
export class TutorialFlow {
  event?: TutorialEvent;
  private lastStep?: TutorialEvent["step"];
  private sawUnfinished = false;
  private flagDone = false;
  private flagHeld = false;
  private promptHeld?: TutorialStepId;
  private bagOpen = false;

  /** serverNow = เวลาเซิร์ฟเวอร์โดยประมาณ (มิลลิวินาที) ใช้ตัดสินว่า finishedAt ยังใหม่ไหม */
  update(e: TutorialEvent, serverNow: number): TutorialUpdate {
    const prev = this.lastStep;
    this.event = e;
    this.lastStep = e.step;
    if (e.step === "done") {
      this.promptHeld = undefined;
      const fresh = e.finishedAt > 0 && serverNow - e.finishedAt <= FLAG_RECENT_MS;
      if (!this.flagDone && (this.sawUnfinished || fresh)) {
        this.flagDone = true;
        if (this.bagOpen) {
          this.flagHeld = true;
          return { flag: false };
        }
        return { flag: true };
      }
      return { flag: false };
    }
    this.sawUnfinished = true;
    if (e.step === prev) return { flag: false };
    if (this.bagOpen) {
      this.promptHeld = e.step;
      return { flag: false };
    }
    return { prompt: e.step, flag: false };
  }

  setBagOpen(open: boolean): TutorialUpdate {
    this.bagOpen = open;
    if (open) return { flag: false };
    const prompt = this.promptHeld;
    const flag = this.flagHeld;
    this.promptHeld = undefined;
    this.flagHeld = false;
    return { prompt, flag };
  }

  get done(): boolean {
    return this.event?.step === "done";
  }

  /** ขั้นปัจจุบันต้องกดยืนยันกับเจ้าหน้าที่กิลด์ไหม */
  confirmStep(): "join-guild" | "report-guild" | undefined {
    const s = this.event?.step;
    return s === "join-guild" || s === "report-guild" ? s : undefined;
  }
}

/**
 * จุดหมายนำทางของแต่ละขั้น (ชั่วคราว จนกว่า TUTORIAL_STEPS ของทีม A จะลง shared) · ใช้รหัสเดิมทั้งหมด ไม่เพิ่มรหัสใหม่
 * ขั้นสวมดาบไม่มีจุดหมาย (ปุ่มเปิดกระเป๋าแทน)
 */
export function tutorialTarget(step: TutorialStepId): TutorialTarget | undefined {
  switch (step) {
    case "join-guild":
    case "report-guild":
      return { kind: "npc", mapId: TOWN_MAP_ID, npcId: "guild-clerk" };
    case "buy-potion":
      return { kind: "npc", mapId: TOWN_MAP_ID, npcId: "potion-seller" };
    case "sell-loot":
      return { kind: "npc", mapId: TOWN_MAP_ID, npcId: "town-buyer" };
    case "go-field":
      return { kind: "gate", mapId: TOWN_MAP_ID, toMapId: FIRST_MAP.id };
    case "return-town":
      return { kind: "gate", mapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID };
    case "hunt-slime":
      return { kind: "monster", mapId: FIRST_MAP.id, typeId: "slime.leaf" };
    case "collect-loot":
    case "equip-sword":
      return undefined;
  }
}
