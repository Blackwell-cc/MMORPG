import { tradeGear, tradable } from "@upclass/shared/rules/tradable.ts";
export { tradeGear, tradable };
import { TRADE_LINES, TRADE_QTY, type Line } from "@upclass/shared/player-interaction.ts";
import { getServices } from "../services.ts";

export type ExchangeLine = Line;

export function validCoins(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function validOffer(lines: readonly ExchangeLine[]): boolean {
  if (!Array.isArray(lines) || lines.length > TRADE_LINES) return false;
  const seen = new Set<string>();
  for (const line of lines) {
    if (
      !line ||
      typeof line.itemTypeId !== "string" ||
      !tradable(line.itemTypeId) ||
      !Number.isSafeInteger(line.qty) ||
      line.qty < 1 ||
      line.qty > TRADE_QTY
    )
      return false;
    const gear = tradeGear(line.itemTypeId);
    if (
      gear
        ? line.qty !== 1 || typeof line.stackId !== "string" || !line.stackId
        : line.stackId !== undefined || line.quality !== undefined || line.forgeLevel !== undefined
    )
      return false;
    const key = gear ? "gear:" + line.stackId : "stack:" + line.itemTypeId;
    if (seen.has(key)) return false;
    seen.add(key);
  }
  return true;
}

/** Only the server may call this, once per consumed, mutually confirmed session. */
export async function exchange(
  a: string,
  b: string,
  left: ExchangeLine[],
  right: ExchangeLine[],
  requestId: string,
  coins: [number, number] = [0, 0],
): Promise<boolean> {
  const commit = getServices().exchange;
  return commit ? commit(a, b, left, right, requestId, coins) : false;
}
