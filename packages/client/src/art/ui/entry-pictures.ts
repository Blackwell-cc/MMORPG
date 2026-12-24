// (G9.87 แชมป์ · เจ้าของสั่ง 24 ธ.ค. 2026) ภาพของหน้าต่างที่ผู้เล่นเปิดได้ทันทีที่เข้าเกม: กด E คุย → ใบเควส → รับเควส
// จอโหลดรอภาพชุดนี้ (logic/entry-rest.ts) · โหลดครั้งเดียวต่อหน้าเว็บ และถือไว้ตลอด:
// เบราว์เซอร์ใช้ภาพที่หน้านี้ถืออยู่ทันทีทั้งใน <img> และ CSS ไม่ถามเซิร์ฟเวอร์ซ้ำ (เดิม 0.15–0.25 วินาทีต่อไฟล์ผ่านลิงก์)
import { TUTORIAL_COMPLETION_REWARD } from "@upclass/shared/data/tutorial.ts";
import { MAIN_QUEST_DATA } from "@upclass/shared/data/main-quests.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORY_PORTRAITS } from "../../logic/quest-dialogue.ts";
import type { RestItems } from "../../logic/entry-rest.ts";
import { NPC_LITE_ROOT } from "../world/npc-lite.ts";
import { pickItemIcon } from "./item-art.ts";
import { QUEST_UI, questArt } from "./v71-art.ts";

const BASE = import.meta.env?.BASE_URL ?? "/";

/** กล่องคุยและใบเควส (~0.7 MB) + ภาพผู้พูด (~45 KB ต่อคน): เริ่มพร้อมของในจอ */
export function talkPictureUrls(): string[] {
  const ui = [
    QUEST_UI.dialog, QUEST_UI.next, QUEST_UI.nextHover, QUEST_UI.nextPressed, QUEST_UI.close, QUEST_UI.crest, QUEST_UI.keyE,
    QUEST_UI.ledger, QUEST_UI.notice, QUEST_UI.stamp,
  ].map(questArt);
  const faces = STORY_PORTRAITS.map((sprite) => `${NPC_LITE_ROOT}portraits/${sprite}.webp`);
  return [...new Set([...ui, ...faces, ...questItemIcons()])];
}

/** ไอคอนของรางวัลและของที่ต้องเก็บในใบเควสทุกตอน */
function questItemIcons(): string[] {
  const ids = new Set<string>([ITEM.slimeJelly, ...TUTORIAL_COMPLETION_REWARD.items.map((i) => i.itemTypeId)]);
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      const id = (v as { itemTypeId?: unknown }).itemTypeId;
      if (typeof id === "string") ids.add(id);
      Object.values(v).forEach(walk);
    }
  };
  walk(MAIN_QUEST_DATA);
  return [...ids].flatMap((id) => {
    const icon = pickItemIcon(id, 48);
    return "url" in icon ? [icon.url] : [];
  });
}

/** รูปมอนในใบเควส (1.8 MB ไฟล์เดียวกับตัวมอนในทุ่ง): เริ่มหลังของในจอครบ ไม่แย่งเน็ตกับพื้นและอาคาร */
export function questMonsterSheetUrl(): string {
  return `${BASE}art/youngleaf/concepts.png`;
}

/** ภาพที่ถือไว้ทั้งหน้าเว็บ · โหลดพลาด = นับว่าจบ (หน้าต่างมีข้อความครบ และขอใหม่เองตอนเปิด) */
export class EntryPictures {
  private readonly images = new Map<string, { img: HTMLImageElement; done: boolean }>();

  constructor(private readonly make: () => HTMLImageElement = () => new Image()) {}

  /** เริ่มโหลดไฟล์เหล่านี้ (ไฟล์ที่เริ่มแล้วไม่ขอซ้ำ) */
  start(urls: readonly string[]): void {
    for (const url of urls) {
      if (this.images.has(url)) continue;
      const img = this.make();
      const row = { img, done: false };
      this.images.set(url, row);
      const end = (): void => {
        row.done = true;
      };
      img.decoding = "async";
      // ถอดรหัสให้เสร็จด้วย: เปิดหน้าต่างแล้ววาดได้ในเฟรมแรก
      img.onload = () => void Promise.resolve(img.decode?.()).then(end, end);
      img.onerror = end;
      img.src = url;
    }
  }

  items(): RestItems {
    let done = 0;
    for (const row of this.images.values()) if (row.done) done++;
    return { done, total: this.images.size };
  }
}
