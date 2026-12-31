// G7.173. A dedicated local process owns exactly one Mage basic-attack profile.
// No URL, character save or network message can opt a regular room into it.
export const magePaths = {
  frostfire: {
    id: 1, title: "Frostfire Mage", period: 910, release: 380, speed: 650, power: 18,
    tip: { x: 99.23403, y: -57.68922 },
  },
  thunderstone: {
    id: 2, title: "Thunderstone Mage", period: 1040, release: 470, speed: 1700, power: 21,
    tip: { x: 54.07241, y: -56.39193 },
  },
} as const;

declare const __MAGE_II_REALM__: string;
const requested = typeof __MAGE_II_REALM__ !== "undefined" ? __MAGE_II_REALM__ :
  typeof process !== "undefined" && process.env.UPCLASS_PLAYTEST === "1" && process.env.UPCLASS_ENV !== "production"
    ? process.env.UPCLASS_MAGE_II : undefined;
export const mageII = requested === "frostfire" || requested === "thunderstone" ? magePaths[requested] : undefined;
