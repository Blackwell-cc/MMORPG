// (G10.26 แชมป์ 16 ธ.ค. 2026) รับประกันเยลลี่ในบทสอน: ตัวละครมีเยลลี่ที่ตัวเองมีสิทธิ์เก็บอย่างน้อย 1 ชิ้นในสไลม์ 3 ตัวแรกที่ได้เครดิตหลังสมัครกิลด์
// กติกาจาก Codex quests.json tutorialJellyGuarantee (approved-balance.md) · ตัดสินที่เซิร์ฟเวอร์จากค่าที่บันทึก ไม่ใช่ค่าในห้อง
// - นับเฉพาะผู้เล่นที่ตีโดนจริง (ห้องเรียกต่อคนใน storyKillCredit) และรหัสการฆ่าไม่ซ้ำ · ล่าก่อนสมัครไม่นับ
// - ของปกติที่ตัวเองมีสิทธิ์เก็บ (ผลสุ่มของตัวนั้น) ปิดช่วงได้ · ตัวที่ 3 ยังไม่มี = วางเยลลี่ชดเชย 1 ชิ้น สิทธิ์ของคนเดียว
// - ของชดเชยรหัสคงที่ tutorial-jelly:<player> · เก็บเข้ากระเป๋าและปิดสิทธิ์ในรายการเดียว (pickup_requests.claimed_drop_id UNIQUE)
//   กระเป๋าเต็มสิทธิ์ยังอยู่ · ของหายจากพื้น (หมดเวลา ย้ายห้อง ปิดเซิร์ฟเวอร์) ห้องเรียก pendingDrop แล้ววางรหัสเดิมใหม่ ไม่สร้างสิทธิ์ที่สอง
// - ไม่โอนเข้ากระเป๋าเอง ไม่เปลี่ยนอัตราดรอปทั่วไป · บทสอน G10.2 ห้ามแจกเยลลี่ซ้ำ
// ยังไม่ผูกห้อง: รอ G10.2 (guildJoined อ่านจากบทสอน) รวมเข้า main
import { loadMainStory, type JellyGuaranteeRule, type JellyProgress } from "@upclass/shared/data/main-story.ts";
import type { DropRecord } from "@upclass/shared";
import type { StoryLedger } from "../persistence/story-ledger.ts";

export const tutorialJellyDropId = (playerId: string): string => `tutorial-jelly:${playerId}`;

export interface JellyTopUp {
  dropId: string;
  ownerId: string;
  itemTypeId: string;
  qty: number;
}

export interface TutorialJellyDeps {
  ledger: Pick<StoryLedger, "jellyOf" | "commitJellyKill">;
  /** ไม่ใส่ = ข้อมูลจริง */
  rule?: JellyGuaranteeRule;
  /**
   * อยู่ในช่วงบทสอนแรก: สมัครกิลด์สำเร็จแล้ว (เซิร์ฟเวอร์ยืนยัน) และ guild-journey ยังไม่ reported
   * เซฟที่จบบทสอนไปแล้วก่อนมีกติกานี้ต้องได้ false (acceptance Q32 ไม่เริ่มของรับประกันย้อนหลัง)
   * ไม่ใส่ = ยังไม่ต่อบทสอน: ไม่นับอะไรเลย
   */
  guildJoined?: (playerId: string) => Promise<boolean>;
}

export interface TutorialJelly {
  readonly rule: JellyGuaranteeRule;
  /**
   * สไลม์ตายและผู้เล่นนี้ได้เครดิต (ตีโดนจริง) · eventId = รหัสรางวัลการฆ่าต่อผู้เล่นเดิม · drops = ของที่เพิ่งวางจากตัวนี้
   * คืนของชดเชยที่ต้องวาง (spawnOwnedDrop) หรือ null
   */
  onKill(input: { playerId: string; monsterTypeId: string; eventId: string; drops: readonly DropRecord[] }): Promise<JellyTopUp | null>;
  /** สิทธิ์ชดเชยที่ยังไม่เก็บ (วางรหัสเดิมกลับเมื่อเข้าห้องหรือของหาย) */
  pendingDrop(playerId: string): Promise<JellyTopUp | null>;
  progress(playerId: string): Promise<JellyProgress & { claimed: boolean }>;
}

/** ผลสุ่มของตัวนี้มีเยลลี่ที่ผู้เล่นนี้มีสิทธิ์เก็บ (สิทธิ์ก่อนเป็นของตัวเอง หรือไม่มีเจ้าของ) */
export function naturalJellyFor(playerId: string, drops: readonly DropRecord[], itemTypeId: string): boolean {
  return drops.some((d) => d.itemTypeId === itemTypeId && d.qty >= 1 && (d.priorityOwnerId === null || d.priorityOwnerId === playerId));
}

export function createTutorialJelly(deps: TutorialJellyDeps): TutorialJelly {
  const rule = deps.rule ?? loadMainStory().jelly;
  const topUpFor = (playerId: string): JellyTopUp => ({ dropId: tutorialJellyDropId(playerId), ownerId: playerId, itemTypeId: rule.itemTypeId, qty: rule.minQty });

  return {
    rule,

    async onKill({ playerId, monsterTypeId, eventId, drops }) {
      if (monsterTypeId !== rule.monsterTypeId || !deps.guildJoined) return null;
      if (typeof eventId !== "string" || eventId.length === 0) return null;
      if (!(await deps.guildJoined(playerId))) return null;
      const out = await deps.ledger.commitJellyKill({ playerId, eventId, naturalJelly: naturalJellyFor(playerId, drops, rule.itemTypeId), rule });
      return out.outcome === "counted" && out.topUp ? topUpFor(playerId) : null;
    },

    async pendingDrop(playerId) {
      const p = await deps.ledger.jellyOf(playerId, tutorialJellyDropId(playerId));
      return p.outcome === "top-up" && !p.claimed ? topUpFor(playerId) : null;
    },

    progress(playerId) {
      return deps.ledger.jellyOf(playerId, tutorialJellyDropId(playerId));
    },
  };
}
