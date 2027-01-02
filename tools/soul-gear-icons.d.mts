export const OUT: string;
export const TABLE: string;
/** Every piece the Soul Binder rig can draw (design.mjs) */
export const SOUL_RIG_PIECES: readonly string[];
/** id → PNG bytes */
export function soulGearIcons(): Map<string, Buffer>;
