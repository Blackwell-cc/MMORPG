// (G10.65 แชมป์ 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพบนกรอบขวา: Novice Lv 10 ที่ยังไม่ได้คุยกับครูนาเดีย
// ขึ้นเองแม้เควสหลักยังไม่จบ · ปุ่มนำทางพาไปหาครูข้ามแมพ · ถึงแล้วคุยได้ (เซิร์ฟเวอร์นับการคุยและปลดล็อก)
// เครื่องผู้เล่นไม่ตัดสินอะไร: talked มาจากเซิร์ฟเวอร์ (S2C classPath ตอนเข้าห้อง · classPath ในคำตอบคุยกับครู)
// (G10.67 G10.68 แชมป์ 25 ธ.ค.) กล่องเดียวตั้งแต่ถึง Lv 10 จนเลือกอาชีพ: คุยกับครู ✓ แล้วเลือกอาชีพ (เดิมคุยแล้วกล่องหาย
//   แล้วขึ้นกล่อง "ก้าวต่อไป · กด C" ใหม่) · ปุ่มของกล่องนี้นำทางไปหาครู คุย หรือเปิดหน้าเส้นทางอาชีพ
import { CLASS_PATH_TITLE, CLASS_TRAINER_ID, classChangeLocked, classPathQuestOpen } from "@upclass/shared/data/class-path-quest.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID, atClassTrainer } from "@upclass/shared/data/npcs.ts";
import type { QuestGuide, QuestLine } from "../view/renderer.ts";
import { GO_ON } from "./quest-key.ts";
import type { TalkAction } from "./quest-offer.ts";

export const CLASS_PATH_LINE_ID = "class-path";
/** (G10.68) ข้อความกรอบเควสเลือกเส้นทางอาชีพ คงเดิมทั้งเควส */
export const CLASS_PATH_ABOUT = "ไปคุยกับครูนาเดียที่ลานฝึกในเมือง แล้วเลือกอาชีพแรก เพื่อใช้สกิลของอาชีพนั้น";

export interface ClassPathHost {
  jobId(): string | undefined;
  level(): number | undefined;
  mapId(): string;
  position(): { x: number; y: number } | undefined;
  navigate(point: MainQuestPoint): void;
  walking(): boolean;
  stopNavigation(): void;
  /** กดคุยกับครู (คำขอ interact ปกติ) */
  talk(npcId: string): void;
  /** (G10.67) เปิดหน้าเส้นทางอาชีพ (เลือกอาชีพในหน้านั้น) · ไม่ส่งมา = ไม่มีปุ่มหลังคุยแล้ว */
  openPath?(): void;
}

/** จุดหมายของเควส = ตัวครูนาเดียในเมือง */
export function trainerPoint(): MainQuestPoint {
  const n = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  return { id: CLASS_TRAINER_ID, mapId: n.mapId, x: n.x, y: n.y, label: n.name };
}

export class ClassPathControl {
  /** undefined = เซิร์ฟเวอร์ยังไม่บอก (ไม่แสดงเควส ไม่พาไปหาครู) */
  talked: boolean | undefined;
  constructor(private readonly host: ClassPathHost) {}

  /** เควสขึ้นกรอบขวาตอนนี้ไหม */
  get open(): boolean {
    const job = this.host.jobId(), level = this.host.level();
    return this.talked !== undefined && job !== undefined && level !== undefined && classPathQuestOpen(job, level, this.talked);
  }
  /** ปุ่มเลือกอาชีพควรพาไปหาครูก่อนไหม (Novice ที่เซิร์ฟเวอร์บอกว่ายังไม่ได้คุย) */
  get locked(): boolean {
    const job = this.host.jobId();
    return this.talked === false && job !== undefined && classChangeLocked(job, false);
  }
  get near(): boolean {
    const me = this.host.position();
    return !!me && atClassTrainer(this.host.mapId(), me);
  }
  /** (G10.67) กล่องขึ้นตอนนี้ไหม: เควสเปิด (ยังไม่คุย) หรือคุยแล้วแต่ยังไม่เลือกอาชีพ (ยังเป็น Novice) */
  get shown(): boolean {
    if (this.open) return true;
    const job = this.host.jobId(), level = this.host.level();
    return this.talked === true && job !== undefined && level !== undefined && classPathQuestOpen(job, level, false);
  }
  get line(): QuestLine | undefined {
    if (!this.shown) return undefined;
    const name = trainerPoint().label.split(" · ")[0];
    const talked = this.talked === true;
    return {
      questId: CLASS_PATH_LINE_ID,
      // (G10.67) ป้าย NEW บอกว่าเป็นเควสใหม่แล้ว ชื่อจึงสั้นลง เหลือที่ให้ปุ่มในกล่อง
      title: CLASS_PATH_TITLE,
      objective: talked ? "เลือกอาชีพในหน้าเส้นทางอาชีพ" : this.near ? `กด E คุยกับครู${name}` : `ไปคุยกับครู${name}ที่ลานฝึกในเมือง`,
      progress: talked ? 1 : 0,
      goal: 2,
      completed: false,
      fresh: true,
      about: CLASS_PATH_ABOUT,
      parts: [
        { label: `คุยครู${name}`, done: talked, ...(talked ? {} : { now: true as const }) },
        { label: "เลือกอาชีพ", done: false, ...(talked ? { now: true as const } : {}) },
      ],
    };
  }
  get guide(): QuestGuide | undefined {
    if (!this.shown) return undefined;
    if (!this.open) {
      const openPath = this.host.openPath;
      return openPath ? { label: "เลือกอาชีพ", walking: false, onPress: () => openPath.call(this.host) } : undefined;
    }
    const walking = this.host.walking();
    return { label: walking ? "หยุดนำทาง" : this.near ? "คุย" : "นำทาง", walking, onPress: () => (walking ? this.host.stopNavigation() : this.press()) };
  }
  /** (G4.41) พาไปหาครู (ทุกอาชีพ ไม่เกี่ยวกับเควส) */
  goTo(): void {
    this.host.navigate(trainerPoint());
  }
  /** (G10.79) ปุ่ม E "ไปต่อ" = เดินไปหาครู · คุยกับครูแล้วไม่มี: การเลือกอาชีพผู้เล่นกดเอง */
  onward(): TalkAction | undefined {
    return this.open && !this.near ? { label: GO_ON, onPress: () => this.press() } : undefined;
  }
  /** ใกล้ครู = คุย · ไกล (หรือคนละแมพ) = นำทางไปหาครู */
  press(): void {
    if (this.near) this.host.talk(CLASS_TRAINER_ID);
    else this.host.navigate(trainerPoint());
  }
}
