// (G10.84 แชมป์ 31 ธ.ค. 2026 · เจ้าของสั่ง) เควสของขวัญ Lv 30 บนกรอบขวา: ไปหาพริม รับการ์ดฟรี 2 ใบ
// ทางเดียวกับเควสเลือกเส้นทางอาชีพ (class-path-control.ts): ปุ่มนำทางพาไปข้ามแมพ ถึงแล้วคุย
// เครื่องผู้เล่นไม่ตัดสินอะไร: claimed มาจากเซิร์ฟเวอร์ (S2C level30Gift ตอนเข้าห้อง · level30Gift ในคำตอบคุยกับพริม)
import { LEVEL30_GIFT, LEVEL30_GIFT_TEXT, atGiftNpc, level30GiftOpen } from "@upclass/shared/data/level30-gift.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import type { QuestGuide, QuestLine } from "../view/renderer.ts";
import { GO_ON } from "./quest-key.ts";
import type { JournalEntry } from "./quest-journal.ts";
import type { TalkAction } from "./quest-offer.ts";
import { handWords } from "./touch-mode.ts";

export const LEVEL30_GIFT_LINE_ID = "level30-gift";

export interface Level30GiftHost {
  level(): number | undefined;
  mapId(): string;
  position(): { x: number; y: number } | undefined;
  navigate(point: MainQuestPoint): void;
  walking(): boolean;
  stopNavigation(): void;
  /** กดคุยกับพริม (คำขอ interact ปกติ) */
  talk(npcId: string): void;
}

/** จุดหมายของเควส = ตัวพริมในเมือง */
export function giftPoint(): MainQuestPoint {
  const n = NPC_BY_ID.get(LEVEL30_GIFT.npcId)!;
  return { id: n.id, mapId: n.mapId, x: n.x, y: n.y, label: n.name };
}

export class Level30GiftControl {
  /** undefined = เซิร์ฟเวอร์ยังไม่บอก (ไม่แสดงเควส) */
  claimed: boolean | undefined;
  constructor(private readonly host: Level30GiftHost) {}

  /** อ่านเลเวลทุกครั้ง: ถึง 30 เมื่อไรขึ้นทันที */
  get open(): boolean {
    const level = this.host.level();
    return this.claimed !== undefined && level !== undefined && level30GiftOpen(level, this.claimed);
  }
  get near(): boolean {
    const me = this.host.position();
    return !!me && atGiftNpc(this.host.mapId(), me);
  }
  /** พริมที่ควรคุยก่อนคนอื่นและก่อนเควสอื่นตอนยืนใกล้ */
  get npcHere(): string | undefined {
    return this.open && this.near ? LEVEL30_GIFT.npcId : undefined;
  }
  get mark(): { npcId: string; kind: "accept" } | undefined {
    return this.open ? { npcId: LEVEL30_GIFT.npcId, kind: "accept" } : undefined;
  }
  get line(): QuestLine | undefined {
    if (!this.open) return undefined;
    return {
      questId: LEVEL30_GIFT_LINE_ID,
      title: LEVEL30_GIFT_TEXT.title,
      objective: this.near ? handWords("กด E คุยกับพริม", "แตะปุ่มคุยกับพริม") : "ไปหาพริมที่ร้านน้ำยาในเมือง",
      progress: 0,
      goal: 1,
      completed: false,
      fresh: true,
      about: LEVEL30_GIFT_TEXT.about,
    };
  }
  get guide(): QuestGuide | undefined {
    if (!this.open) return undefined;
    const walking = this.host.walking();
    return { label: walking ? "หยุดนำทาง" : this.near ? "คุย" : "นำทาง", walking, onPress: () => (walking ? this.host.stopNavigation() : this.press()) };
  }
  /** แถวในสมุดเควส (แตะกล่องแล้วเปิดสมุด) */
  get entry(): JournalEntry | undefined {
    if (!this.open) return undefined;
    return {
      id: LEVEL30_GIFT_LINE_ID,
      offer: {
        title: LEVEL30_GIFT_TEXT.title, category: "ของขวัญ", level: String(LEVEL30_GIFT.level), recipient: "พริม",
        goals: [{ icon: "talk", title: "คุยกับพริม รับการ์ดฟรี 2 ใบ", location: "ร้านน้ำยาในเมือง", count: "1 ครั้ง" }],
      },
      status: "กำลังทำ",
      action: "คุยกับพริม · ร้านน้ำยาในเมือง",
    };
  }
  /** ปุ่ม E "ไปต่อ" = เดินไปหาพริม · อยู่ใกล้แล้ว = ไม่มี (E คุยเอง) */
  onward(): TalkAction | undefined {
    return this.open && !this.near ? { label: GO_ON, onPress: () => this.press() } : undefined;
  }
  press(): void {
    if (this.near) this.host.talk(LEVEL30_GIFT.npcId);
    else this.host.navigate(giftPoint());
  }
}
