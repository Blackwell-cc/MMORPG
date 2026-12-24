// (G10.65 แชมป์ 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพบนกรอบขวา: Novice Lv 10 ที่ยังไม่ได้คุยกับครูนาเดีย
// ขึ้นเองแม้เควสหลักยังไม่จบ · ปุ่มนำทางพาไปหาครูข้ามแมพ · ถึงแล้วคุยได้ (เซิร์ฟเวอร์นับการคุยและปลดล็อก)
// เครื่องผู้เล่นไม่ตัดสินอะไร: talked มาจากเซิร์ฟเวอร์ (S2C classPath ตอนเข้าห้อง · classPath ในคำตอบคุยกับครู)
import { CLASS_PATH_TITLE, CLASS_TRAINER_ID, classChangeLocked, classPathQuestOpen } from "@upclass/shared/data/class-path-quest.ts";
import type { MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import type { QuestLine } from "../view/renderer.ts";

export const CLASS_PATH_LINE_ID = "class-path";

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
    const p = trainerPoint(), me = this.host.position();
    return !!me && p.mapId === this.host.mapId() && Math.hypot(p.x - me.x, p.y - me.y) <= TALK_RANGE;
  }
  get line(): QuestLine | undefined {
    if (!this.open) return undefined;
    const name = trainerPoint().label.split(" · ")[0];
    return {
      questId: CLASS_PATH_LINE_ID,
      title: `เควสใหม่ · ${CLASS_PATH_TITLE}`,
      objective: this.near ? `กด E คุยกับครู${name}` : `ไปคุยกับครู${name}ที่ลานฝึกในเมือง`,
      progress: 0,
      goal: 1,
      completed: false,
      fresh: true,
    };
  }
  get guide(): { label: string; walking: boolean; onPress: () => void } | undefined {
    if (!this.open) return undefined;
    const walking = this.host.walking();
    return { label: walking ? "หยุดนำทาง" : this.near ? "คุย" : "นำทาง", walking, onPress: () => (walking ? this.host.stopNavigation() : this.press()) };
  }
  /** ใกล้ครู = คุย · ไกล (หรือคนละแมพ) = นำทางไปหาครู */
  press(): void {
    if (this.near) this.host.talk(CLASS_TRAINER_ID);
    else this.host.navigate(trainerPoint());
  }
}
