import { ITEM } from "./items.ts";
export const STORAGE_INTRO_LEVEL = 10;
export const STORAGE_INTRO_ID = "storage-intro";
export function isExpansionItem(id: unknown): id is typeof ITEM.storageExpansion | typeof ITEM.bagExpansion {
  return id === ITEM.storageExpansion || id === ITEM.bagExpansion;
}
export interface CapacityView { bagSlots: number; storageSlots: number; storageIntro: boolean; }
