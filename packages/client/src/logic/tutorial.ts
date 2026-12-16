// (แชมป์ G10.19) บทสอนฝั่งหน้าจอ: คำแนะนำแต่ละขั้น บรรทัดในตัวติดตามภารกิจเดิม เครื่องหมายเหนือหัว NPC และธงจบ A
// ลำดับตาม G10-c1 · วิธีรับและส่งเควสตาม G10-c6 (coord/quest-flow-v110.md) ใช้ส่วนเดิมของเกม ไม่ยกหน้าจอ V109
// คำพูดจากตัวอย่าง V109b (previews/hud-v109/journey.mjs) ยังรอตรวจคำ
// ไม่ตัดสินอะไรเอง: ขั้น ความคืบหน้า และการจบมาจากเซิร์ฟเวอร์ (S2C.tutorial) เท่านั้น
import type { TutorialEvent, TutorialStepId } from "../net/tutorial-protocol.ts";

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

export interface TutorialStepText {
  title: string;
  place: string;
  /** ผู้พูด (ขึ้นหน้าคำแนะนำในประกาศ) */
  speaker: string;
  say: string;
  hint: string;
}

const CLERK_NAME = "เจ้าหน้าที่กิลด์";

export const TUTORIAL_TEXT: Readonly<Record<TutorialStepId, TutorialStepText>> = {
  "join-guild": {
    title: "สมัครสมาชิกกิลด์",
    place: "หน้ากิลด์นักผจญภัย",
    speaker: CLERK_NAME,
    say: "ยินดีต้อนรับสู่หมู่บ้านค่ะ",
    hint: "กดนำทางแล้วมาคุยกับฉันที่หน้ากิลด์นะคะ",
  },
  "equip-sword": {
    title: "สวมดาบนักเดินทาง",
    place: "กระเป๋า",
    speaker: CLERK_NAME,
    say: "ได้รับดาบและเงินแล้วค่ะ",
    hint: "เปิดกระเป๋าด้วยปุ่ม I เลือกดาบแล้วกดสวมใส่",
  },
  "buy-potion": {
    title: "ซื้อยาฟื้นพลัง",
    place: "ร้านน้ำยา · ตลาดกลาง",
    speaker: CLERK_NAME,
    say: "เตรียมยาไว้ก่อนออกล่านะคะ",
    hint: "ไปหาแม่ค้าน้ำยา แล้วซื้อยาขวดเล็ก 1 ขวดค่ะ",
  },
  "go-field": {
    title: "ไปทุ่งใบอ่อน",
    place: "ประตูทิศเหนือ",
    speaker: CLERK_NAME,
    say: "พร้อมออกล่าแล้วค่ะ",
    hint: "เดินเข้าวงแสงที่ประตู เพื่อออกไปทุ่งใบอ่อน",
  },
  "hunt-slime": {
    title: "กำจัดสไลม์ใบไม้",
    place: "ทุ่งใบอ่อน",
    speaker: CLERK_NAME,
    say: "ช่วยกำจัดสไลม์ใบไม้หน่อยนะคะ",
    hint: "คลิกซ้ายที่สไลม์เพื่อโจมตี",
  },
  "collect-loot": {
    title: "เก็บเยลลี่สไลม์",
    place: "ทุ่งใบอ่อน",
    speaker: CLERK_NAME,
    say: "อย่าลืมเก็บของที่ดรอปนะคะ",
    hint: "กด F เก็บเยลลี่ไปขายที่ตลาดค่ะ",
  },
  "return-town": {
    title: "กลับหมู่บ้าน",
    place: "ประตูเมืองนักผจญภัย",
    speaker: CLERK_NAME,
    say: "ได้ของครบแล้ว กลับเมืองกันค่ะ",
    hint: "เดินผ่านประตูเดิมเพื่อกลับไปที่ตลาดกลาง",
  },
  "sell-loot": {
    title: "ขายเยลลี่สไลม์",
    place: "ร้านรับซื้อ · ตลาดกลาง",
    speaker: CLERK_NAME,
    say: "พ่อค้าคนนี้รับซื้อเยลลี่ค่ะ",
    hint: "เลือกจำนวนที่ต้องการขาย แล้วตรวจยอดเงินก่อนยืนยัน",
  },
  "report-guild": {
    title: "ส่งเควสที่กิลด์",
    place: "หน้ากิลด์นักผจญภัย",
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

/**
 * ชื่อ NPC บนป้ายเหนือหัว (V109c "ชื่อ · บทบาท") · ชื่อมีนา พริม โทบี เป็นร่าง G8.20 ที่เจ้าของยังไม่เลือก
 * จึงยังว่าง เติมที่นี่ที่เดียวเมื่อ G8.21 อนุมัติ · บทบาท = ชื่อ NPC ของเซิร์ฟเวอร์ (เจ้าหน้าที่กิลด์ แม่ค้าน้ำยา ร้านรับซื้อ)
 */
export const NPC_NAMES: Readonly<Partial<Record<string, string>>> = {};

export function plateLabel(npcId: string | undefined, role: string): string {
  const name = npcId ? NPC_NAMES[npcId] : undefined;
  return name ? `${name} · ${role}` : role;
}

/** เครื่องหมายเหนือหัว NPC: ! ทอง = รับได้ · ? เขียว = ส่งได้ (V109c) */
export type QuestMarkKind = "accept" | "report";

/** NPC ที่ขั้นนี้ต้องไปหา (เป้าหมายจากเซิร์ฟเวอร์ชนิด npc) · ส่งเควสที่กิลด์ = ? ขั้นอื่น = ! */
export function questMark(e: TutorialEvent | undefined): { npcId: string; kind: QuestMarkKind } | undefined {
  if (!e || e.step === "done" || e.target?.kind !== "npc") return undefined;
  return { npcId: e.target.npcId, kind: e.step === "report-guild" ? "report" : "accept" };
}

export function isTutorialEvent(e: unknown): e is TutorialEvent {
  if (!e || typeof e !== "object") return false;
  const v = e as Record<string, unknown>;
  const stepOk = v.step === "done" || TUTORIAL_ORDER.includes(v.step as TutorialStepId);
  const targetOk = v.target === null || v.target === undefined || (typeof v.target === "object" && typeof (v.target as { kind?: unknown }).kind === "string");
  return stepOk && targetOk && Number.isFinite(v.progress) && Number.isFinite(v.goal) && Number.isFinite(v.stepIndex) && Number.isFinite(v.totalSteps);
}

/** ชื่อภารกิจบทสอนในตัวติดตาม (ชื่อเดิมของ G10.1) */
export const TUTORIAL_QUEST_TITLE = "ก้าวแรกของนักผจญภัย";

/** หน่วยท้ายจำนวน (V110: "ซื้อยา 0/1 ขวด" "ล่า 4/9 ตัว") · ขั้นครั้งเดียวไม่มีหน่วย */
export const TUTORIAL_UNIT: Readonly<Partial<Record<TutorialStepId, string>>> = {
  "buy-potion": "ขวด",
  "hunt-slime": "ตัว",
  "collect-loot": "ชิ้น",
  "sell-loot": "ชิ้น",
};

/** บรรทัดเดียวกับภารกิจในตัวติดตามเดิม (ArtHud.setQuests) */
export interface TutorialQuestLine {
  /** มีขั้นในรหัส: ขั้นติดกันที่เป็น 0/1 ทั้งคู่ยังเปลี่ยนข้อความ (V110 เตือนเรื่องคีย์แคช) */
  questId: string;
  title: string;
  objective: string;
  progress: number;
  goal: number;
  completed: false;
  unit?: string;
}

/** ขั้นปัจจุบันเป็นบรรทัดในตัวติดตามภารกิจ · จบแล้วหรือไม่มีบทสอน = undefined · ตัวเลขจากเซิร์ฟเวอร์ */
export function tutorialQuestLine(e: TutorialEvent | undefined): TutorialQuestLine | undefined {
  if (!e || e.step === "done" || !TUTORIAL_ORDER.includes(e.step)) return undefined;
  const goal = Math.max(1, Math.floor(e.goal));
  const progress = Math.min(goal, Math.max(0, Math.floor(e.progress)));
  const unit = TUTORIAL_UNIT[e.step];
  return {
    questId: `tutorial:${e.step}`,
    title: TUTORIAL_QUEST_TITLE,
    objective: TUTORIAL_TEXT[e.step].title,
    progress,
    goal,
    completed: false,
    ...(unit ? { unit } : {}),
  };
}

export interface PassedLine {
  step: TutorialStepId;
  title: string;
  progress: number;
  goal: number;
}

/** passed จากเซิร์ฟเวอร์ (ทีม ก) · รายการรูปผิดตัดทิ้ง · ส่งเควสไม่แสดง (ธงจบ A แทน) */
function passedLines(e: TutorialEvent): PassedLine[] | undefined {
  if (!Array.isArray(e.passed)) return undefined;
  const out: PassedLine[] = [];
  for (const p of e.passed) {
    if (!p || !TUTORIAL_ORDER.includes(p.step) || p.step === "report-guild") continue;
    if (!Number.isFinite(p.progress) || !Number.isFinite(p.goal)) continue;
    out.push({ step: p.step, title: TUTORIAL_TEXT[p.step].title, progress: Math.max(0, Math.floor(p.progress)), goal: Math.max(1, Math.floor(p.goal)) });
  }
  return out;
}

export interface TutorialUpdate {
  /** ขั้นที่ควรเปิดการ์ดคำแนะนำตอนนี้ (ถ้ามี) */
  prompt?: TutorialStepId;
  /** ขึ้นธงจบ A ตอนนี้ */
  flag: boolean;
  /** ขั้นที่เพิ่งผ่านในรอบนี้ (V109c "✓ ชื่อขั้น n/n" เหนือตัวผู้เล่น) · ส่งเควสใช้ธงจบแทน */
  completed?: PassedLine[];
}

/**
 * สถานะหน้าจอบทสอน (ไม่มี DOM) · เซิร์ฟเวอร์ส่ง S2C.tutorial มาซ้ำได้ (เข้าใหม่ ต่อใหม่ ความคืบหน้าเปลี่ยน)
 * - การ์ดคำแนะนำเปิดเมื่อขั้นเปลี่ยน (รวมครั้งแรกที่เห็นขั้นในรอบนี้) ไม่เปิดซ้ำเมื่อแค่ความคืบหน้าเปลี่ยน
 * - ระหว่างเปิดกระเป๋า เก็บการ์ดไว้ก่อน ปิดกระเป๋าแล้วจึงเปิด (V109b: สวมดาบ → ปิดกระเป๋า → เป้าหมายใหม่)
 * - ธงจบ A ขึ้นครั้งเดียว เฉพาะข้อความที่มี justFinished (เซิร์ฟเวอร์ส่งครั้งเดียวหลังรับการส่งเควสครั้งแรก)
 *   ไม่ขึ้นตอนสวมของ โหลดเซฟ หรือต่อใหม่ที่ได้ done เปล่า (G10-c6) · ถ้ากระเป๋าเปิดอยู่ รอปิดก่อน
 */
export class TutorialFlow {
  event?: TutorialEvent;
  private lastStep?: TutorialEvent["step"];
  private flagDone = false;
  private flagHeld = false;
  private promptHeld?: TutorialStepId;
  private bagOpen = false;

  update(e: TutorialEvent): TutorialUpdate {
    const prev = this.lastStep;
    this.event = e;
    this.lastStep = e.step;
    // ✓ ผ่านขั้นมาจาก passed ของเซิร์ฟเวอร์เท่านั้น: ขั้นย้อนได้ (ออกทุ่งระหว่างขั้นในเมือง = return-town) จึงเดาจากขั้นที่เปลี่ยนไม่ได้
    const completed = passedLines(e) ?? [];
    const r = this.step(e, prev);
    return completed.length ? { ...r, completed } : r;
  }

  private step(e: TutorialEvent, prev: TutorialEvent["step"] | undefined): TutorialUpdate {
    if (e.step === "done") {
      this.promptHeld = undefined;
      if (!this.flagDone && e.justFinished === true) {
        this.flagDone = true;
        if (this.bagOpen) {
          this.flagHeld = true;
          return { flag: false };
        }
        return { flag: true };
      }
      return { flag: false };
    }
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

  /** ธงรอกระเป๋าปิดอยู่ */
  get flagPending(): boolean {
    return this.flagHeld;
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

