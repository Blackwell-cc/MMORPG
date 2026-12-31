// (G10.84 แชมป์ 31 ธ.ค. 2026 · เจ้าของสั่ง) ของขวัญ Lv 30 จากพริม · กติกาและข้อความอยู่ใน shared/data/level30-gift.ts
// แถว quest_progress กับการ์ดสองใบอยู่ในรายการฐานข้อมูลเดียวกัน (commitQuestStep): ได้ครบทั้งคู่หรือไม่ได้เลย และได้ครั้งเดียวตลอดไป
// ไม่นับน้ำหนักเหมือนรางวัลเควสอื่น · ช่องไม่พอ = ไม่ได้สักใบ เควสยังอยู่
import type { WorldStore } from "@upclass/shared";
import { LEVEL30_GIFT, level30GiftOpen } from "@upclass/shared/data/level30-gift.ts";
import type { BagRules, TutorialLedger } from "../persistence/types.ts";

export type GiftClaim = "given" | "bag-full" | "none";

export interface Level30Gift {
  claimed(playerId: string): Promise<boolean>;
  /** none = เลเวลไม่ถึงหรือรับไปแล้ว · ผู้เรียกตรวจแมพและระยะก่อน · level มาจากเซิร์ฟเวอร์เท่านั้น */
  claim(playerId: string, level: number): Promise<GiftClaim>;
}

export function createLevel30Gift(store: Pick<WorldStore, "getQuests"> & Pick<TutorialLedger, "commitQuestStep">, bagRules: (itemTypeId: string) => BagRules): Level30Gift {
  const claimed = async (playerId: string) =>
    (await store.getQuests(playerId)).some((q) => q.questId === LEVEL30_GIFT.questId && q.progress >= 1);
  return {
    claimed,
    async claim(playerId, level) {
      if (!level30GiftOpen(level, false) || (await claimed(playerId))) return "none";
      const r = await store.commitQuestStep({
        playerId, questId: LEVEL30_GIFT.questId, goal: 1, expectProgress: 0, eventId: LEVEL30_GIFT.eventId,
        bagRules, grant: { coins: 0, items: LEVEL30_GIFT.items },
      });
      return r === "advanced" ? "given" : r === "bag-full" ? "bag-full" : "none";
    },
  };
}
