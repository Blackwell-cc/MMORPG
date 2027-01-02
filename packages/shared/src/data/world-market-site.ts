/** World Market pavilion. Coordinates are world pixels in the original town v69 layout. */
export const WORLD_MARKET_MAP = "town-01";
export const WORLD_MARKET_NPC = "world-market";
export const WORLD_MARKET_PROP = "world-market-pavilion";
export const WORLD_MARKET_CENTER = { x: 3840, y: 2280 } as const;
// Approved plaza mockup measured against the existing fountain: around 580 world px.
export const WORLD_MARKET_APPROVED_WIDTH = 580;
export const WORLD_MARKET_WIDTH = WORLD_MARKET_APPROVED_WIDTH * .8;
export const WORLD_MARKET_CELL = [640, 481] as const;
export const WORLD_MARKET_HEIGHT = WORLD_MARKET_WIDTH * WORLD_MARKET_CELL[1] / WORLD_MARKET_CELL[0];
// Anchor at the front of the structure, footprint center at the exact plaza center.
export const WORLD_MARKET_ANCHOR = { x: WORLD_MARKET_CENTER.x, y: WORLD_MARKET_CENTER.y + 76 } as const;
export const WORLD_MARKET_FOOTPRINT = { w: 420, h: 152 } as const;
export const WORLD_MARKET_COUNTER = { x: WORLD_MARKET_CENTER.x, y: WORLD_MARKET_ANCHOR.y + 47 } as const;
export const WORLD_MARKET_MARKER = {kind:"talk",id:WORLD_MARKET_NPC,label:"ตลาดโลก",...WORLD_MARKET_COUNTER,offsetY:Math.round(WORLD_MARKET_HEIGHT+WORLD_MARKET_COUNTER.y-WORLD_MARKET_ANCHOR.y+13)} as const;
export const WORLD_MARKET_REACH = 140;
export const WORLD_MARKET_NOTICE = "เดินมาที่ศาลาตลาดโลกกลางลานเมืองเพื่อซื้อขาย";

export function marketDistance(at: { x: number; y: number }): number {
  const dx = Math.max(0, Math.abs(at.x - WORLD_MARKET_CENTER.x) - WORLD_MARKET_FOOTPRINT.w / 2);
  const dy = Math.max(0, Math.abs(at.y - WORLD_MARKET_CENTER.y) - WORLD_MARKET_FOOTPRINT.h / 2);
  return Math.hypot(dx, dy);
}
export function atWorldMarket(mapId: string, at: { x: number; y: number } | undefined, reach = WORLD_MARKET_REACH): boolean {
  return mapId === WORLD_MARKET_MAP && !!at && marketDistance(at) <= reach;
}

/** Keep all six decorative people, leaving the counter, sides and travel lanes clear. */
const PLAZA_ACTORS = [
  [3590, 2260, 3480, 2220], [3680, 2300, 3505, 2390],
  [4090, 2150, 4165, 2125], [4200, 2170, 4275, 2180],
  [4010, 2430, 4130, 2480], [4140, 2410, 4210, 2390],
] as const;
export function marketPlazaActors<T extends { x: number; y: number; role: string }>(actors: readonly T[]): T[] {
  return actors.map(actor => {
    const move = actor.role === "ambient" && PLAZA_ACTORS.find(([x,y]) => actor.x === x && actor.y === y);
    return move ? { ...actor, x: move[2], y: move[3] } : actor;
  });
}
