// คลังฝากของ (N10) · เพิ่มโดย will 14 ธันวาคม 2026
// คลังเป็นของตัวละคร (ผูกกับ playerId เท่านั้น) ไม่ผูกเลเวล อาชีพ หรือแมพ · ต้องอยู่รอดระบบจุติในอนาคต
// ไม่มีค่าฝาก (เจ้าของตัดสิน 14 ธ.ค. "ไปก่อน") · กองละสูงสุดตาม maxStack ในตารางของ (data/items.ts) เหมือนกระเป๋า

/** จำนวนช่องคลังต่อตัวละคร · ค่าทดลอง รอเจ้าของ */
export const STORAGE_SLOTS = 40;

/** รหัส NPC เจ้าหน้าที่คลังในเมือง (data/npcs.ts) */
export const STORAGE_NPC_ID = "storage-clerk";

/** G8.48 approved account-wide storage gates. */
export const ACCOUNT_STORAGE_SLOTS = 20;
export const ACCOUNT_STORAGE_LEVEL = 30;
export const ACCOUNT_STORAGE_FEE = 10_000;
export type StorageScope = "character" | "account";
export type AccountStorageAction = "start" | "unlock";
