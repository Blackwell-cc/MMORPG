import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import { WORLD_MARKET_NOTICE } from "@upclass/shared/data/world-market-site.ts";

export const MARKET_ART = `${import.meta.env?.BASE_URL ?? "/"}art/v69/world-market-pavilion.png`;
export interface MarketAccess {
  near: boolean;
  inTown: boolean;
  level: number;
  navigate?: () => void;
}
export function marketBlock(access: MarketAccess, action: "buy" | "sell" | "cancel"): string | undefined {
  if (action === "sell" && access.level < TRADE_MIN_LEVEL) return `ลงขายได้ตั้งแต่ Lv. ${TRADE_MIN_LEVEL} (ตอนนี้ Lv. ${access.level})`;
  return access.near ? undefined : WORLD_MARKET_NOTICE;
}
