import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { STORAGE_INTRO_LEVEL } from "@upclass/shared/data/capacity.ts";
import { TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import type { QuestGuide, QuestLine } from "../view/renderer.ts";
import { GO_ON } from "./quest-key.ts";
import type { JournalEntry } from "./quest-journal.ts";
import type { TalkAction } from "./quest-offer.ts";
import { handWords } from "./touch-mode.ts";

const STORAGE_INTRO = {npcId:STORAGE_NPC_ID,level:STORAGE_INTRO_LEVEL};
const TEXT = {title:"รู้จักคลังของเรน",about:"คุยกับเรนเพื่อปลดล็อกคลังส่วนตัวและรับใบขยายคลัง +5 ช่อง 1 ใบทางจดหมาย"};
export const STORAGE_INTRO_LINE_ID = "storage-intro";

export interface StorageIntroHost {
  level(): number | undefined;
  job(): string | undefined;
  mapId(): string;
  position(): { x: number; y: number } | undefined;
  navigate(point: MainQuestPoint): void;
  walking(): boolean;
  stopNavigation(): void;
  /** กดคุยกับเรน (คำขอ interact ปกติ) */
  talk(npcId: string): void;
}

/** จุดหมายของเควส = ตัวเรนในเมือง */
export function storagePoint(): MainQuestPoint {
  const n = NPC_BY_ID.get(STORAGE_INTRO.npcId)!;
  return { id: n.id, mapId: n.mapId, x: n.x, y: n.y, label: n.name };
}

export class StorageIntroControl {
  /** undefined = เซิร์ฟเวอร์ยังไม่บอก (ไม่แสดงเควส) */
  claimed: boolean | undefined;
  constructor(private readonly host: StorageIntroHost) {}

  /** แสดงเมื่อเปลี่ยนอาชีพแล้วและ Base Lv.10 ขึ้นไป */
  get open(): boolean {
    const level = this.host.level();
    return this.claimed !== undefined && level !== undefined && level >= STORAGE_INTRO_LEVEL && ["warrior","mage","archer","assassin","cleric"].includes(this.host.job() ?? "") && !this.claimed;
  }
  get near(): boolean {
    const me = this.host.position();
    const p=storagePoint();
    return !!me && this.host.mapId()===p.mapId && Math.hypot(me.x-p.x,me.y-p.y)<=TALK_RANGE;
  }
  /** เรนที่ควรคุยก่อนคนอื่นและก่อนเควสอื่นตอนยืนใกล้ */
  get npcHere(): string | undefined {
    return this.open && this.near ? STORAGE_INTRO.npcId : undefined;
  }
  get mark(): { npcId: string; kind: "accept" } | undefined {
    return this.open ? { npcId: STORAGE_INTRO.npcId, kind: "accept" } : undefined;
  }
  get line(): QuestLine | undefined {
    if (!this.open) return undefined;
    return {
      questId: STORAGE_INTRO_LINE_ID,
      title: TEXT.title,
      objective: this.near ? handWords("กด E คุยกับเรน", "แตะปุ่มคุยกับเรน") : "ไปหาเรนที่คลังในเมือง",
      progress: 0,
      goal: 1,
      completed: false,
      fresh: true,
      about: TEXT.about,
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
      id: STORAGE_INTRO_LINE_ID,
      offer: {
        title: TEXT.title, category: "แนะนำระบบ", level: String(STORAGE_INTRO.level), recipient: "เรน",
        goals: [{ icon: "talk", title: "คุยกับเรน รับใบขยายคลัง 1 ใบ", location: "คลังในเมือง", count: "1 ครั้ง" }],
      },
      status: "กำลังทำ",
      action: "คุยกับเรน · คลังในเมือง",
    };
  }
  /** ปุ่ม E "ไปต่อ" = เดินไปหาเรน · อยู่ใกล้แล้ว = ไม่มี (E คุยเอง) */
  onward(): TalkAction | undefined {
    return this.open && !this.near ? { label: GO_ON, onPress: () => this.press() } : undefined;
  }
  press(): void {
    if (this.near) this.host.talk(STORAGE_INTRO.npcId);
    else this.host.navigate(storagePoint());
  }
}
