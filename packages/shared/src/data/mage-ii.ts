// G7.173. A dedicated local process owns exactly one Mage basic-attack profile.
// No URL, character save or network message can opt a regular room into it.
export const magePaths = {
  frostfire: {
    id: 1, title: "Frostfire Mage", period: 910, release: 380, speed: 650, power: 18,
    tip: { x: 99.23403, y: -57.68922 },
  },
  thunderstone: {
    id: 2, title: "Thunderstone Mage", period: 1040, release: 470, speed: 1700, power: 21,
    tip: { x: 51.01938, y: -50.88166 },
  },
} as const;

// Bonuses are points on the derived stat sheet. Never spend or save them as allocated stats.
export const mageSpecialties = {
  frostfire: { matk: 4, attackSpeedPct: 4 },
  thunderstone: { matk: 2, attackSpeedPct: 8 },
} as const;

export function withMageSpecialty(
  base: import("../protocol.ts").CombatStatsView,
  path?: keyof typeof mageSpecialties,
): import("../protocol.ts").CombatStatsView {
  if (!path || base.mageSpecialty) return base;
  const bonus = mageSpecialties[path];
  return { ...base, mageSpecialty: path, matk: base.matk + bonus.matk,
    attackSpeedPct: (base.attackSpeedPct ?? 100) + bonus.attackSpeedPct };
}

declare const __MAGE_II_REALM__: string;
const requested = typeof __MAGE_II_REALM__ !== "undefined" ? __MAGE_II_REALM__ :
  typeof process !== "undefined" && process.env.UPCLASS_PLAYTEST === "1" && process.env.UPCLASS_ENV !== "production"
    ? process.env.UPCLASS_MAGE_II : undefined;
export const mageII = requested === "frostfire" || requested === "thunderstone" ? magePaths[requested] : undefined;
