import {WHITECROWN_ROLES} from "./whitecrown-gear.ts";
import {EMBERCLIFF_ROLES} from "./embercliff-gear.ts";
import {RING_ROLES} from "./moon-storm-gear.ts";
import {PLUM_ROLES} from "./plum-gear.ts";
import {PINE_ROLES} from "./pine-gear.ts";
import { WIND_ROLES } from "./windward-gear.ts";
import { FIELD_GEAR } from "./field-catalog.ts";
import { TRAINING } from "./training.ts";
// อุปกรณ์ที่สวมได้ · ขั้น B ของระบบอุปกรณ์ (วง 1) · 14 ธันวาคม 2026
// **ตัวเลขทุกตัวในไฟล์นี้เป็นค่าทดลอง ยังไม่อนุมัติ** (เจ้าของให้ Claude ตั้งชื่อ ราคา เลเวลเอง · ยังไม่มีผลต่อการต่อสู้ ไม่มีภาพเสื้อผ้าบนตัว)
// เซิร์ฟเวอร์เป็นคนตัดสินว่าสวมได้ไหมจากตารางนี้เสมอ

import type { EquipSlot } from "../protocol.ts";
import { ITEM } from "./items.ts";

/** ช่องสวม · นิยามใน protocol.ts (สัญญากลาง) ตรงกับช่องที่ docs/23 และหน้าต่างตัวละคร V88 ใช้ */
import { FASHION_ITEMS } from "../fashion.ts";
export { EQUIP_SLOTS, type EquipSlot } from "../protocol.ts";

// G7.91 · Shared clothing, explicit class hats, and primary/secondary equipment slots.
export type EquipmentClass = "hunter-trainee" | "novice" | "warrior" | "mage" | "archer" | "assassin" | "cleric" | "soul-binder";
export type HandKind = "scythe" | "lantern" | "sword" | "shield" | "staff" | "spellbook" | "bow" | "quiver" | "dagger" | "offDagger" | "axe" | "offAxe";

export const HAND_RULES = {
  scythe: { slot:"right-hand", roles:["soul-binder"] },
  lantern: { slot:"left-hand", roles:["soul-binder"] },
  axe: { slot:"right-hand", roles:["berserker"] },
  offAxe: { slot:"left-hand", roles:["berserker"] },
  sword: { slot: "right-hand", roles: ["hunter-trainee", "novice", "warrior"] },
  shield: { slot: "left-hand", roles: ["novice", "warrior"] },
  staff: { slot: "right-hand", roles: ["mage"] },
  spellbook: { slot: "left-hand", roles: ["mage"] },
  dagger: { slot: "right-hand", roles: ["assassin"] },
  offDagger: { slot: "left-hand", roles: ["assassin"] },
  bow: { slot: "right-hand", roles: ["archer"] },
  quiver: { slot: "left-hand", roles: ["archer"] },
} as const satisfies Record<HandKind, { slot: EquipSlot; roles: readonly GearRole[] }>;

// G18.29: the current playable roles are Warrior by default, Mage and Archer.
// All three share a provisional growth jobId. G5.1 must supply the actual role once enabled.
export function equipmentClassOf(player: { soulBinder?: boolean; novice?: boolean; clericTrial?: boolean; assassinTrial?: boolean; mageTrial?: boolean; archerTrial?: boolean }): EquipmentClass {
  return player.novice ? "novice" : player.soulBinder ? "soul-binder" : player.assassinTrial ? "assassin" : player.clericTrial ? "cleric" : player.mageTrial ? "mage" : player.archerTrial ? "archer" : "warrior";
}

const MEADOW_HATS = {
  [ITEM.oakGuard]: "warrior", [ITEM.sporeSage]: "mage", [ITEM.rangerLeaf]: "archer",
} as const;
export const CLASS_HATS = {
  ...MEADOW_HATS,
  "pb-sunbell-helm":"warrior","pb-pollen-witch-hat":"mage","pb-pollen-hood":"archer",
  "cv-warden-helm":"warrior","cv-warden-hat":"mage","cv-warden-hood":"archer",
  "cv-explorer-helm":"warrior","cv-prism-witch-hat":"mage","cv-cave-ranger-hood":"archer",
  "cc-guard-helm":"warrior","cc-guard-hat":"mage","cc-guard-hood":"archer",
  "wt-guard-helm":"warrior","wt-guard-hat":"mage","wt-guard-hood":"archer",
  "fs-ember-helm":"warrior","fs-ember-hat":"mage","fs-ember-hood":"archer",
  "fs-solar-helm":"warrior","fs-solar-hat":"mage","fs-solar-hood":"archer",
  "hw-maple-helm":"warrior","hw-maple-hat":"mage","hw-maple-hood":"archer",
  "hw-slate-helm":"warrior","hw-slate-hat":"mage","hw-slate-hood":"archer",
} as const;
export function classHatRole(id?: string) {
  return id && Object.hasOwn(CLASS_HATS,id) ? CLASS_HATS[id as keyof typeof CLASS_HATS] : undefined;
}

export type GearRole = EquipmentClass | "shadow-fang" | "gale-dancer" | "venom-sovereign" | "berserker" | "lion-knight" | "drake-ranger";
export function allowsEquipment(def: Pick<EquipmentDef, "slot" | "hand"> & { itemTypeId?: string }, role: GearRole): boolean {
  if(def.itemTypeId?.startsWith("sb-gear-") && role!=="soul-binder")return false;
  if(def.itemTypeId && Object.hasOwn(WHITECROWN_ROLES,def.itemTypeId))return WHITECROWN_ROLES[def.itemTypeId as keyof typeof WHITECROWN_ROLES]===role;
  if(def.itemTypeId?.startsWith("sr-50-"))return role==="lion-knight";
  if(role==="lion-knight")role="warrior";
  if(role==="drake-ranger")role="archer";
  if(def.itemTypeId && Object.hasOwn(EMBERCLIFF_ROLES,def.itemTypeId))return role==="berserker";
  if(role==="berserker")role="warrior";
  const special=def.itemTypeId && (RING_ROLES[def.itemTypeId] ?? PLUM_ROLES[def.itemTypeId] ?? PINE_ROLES[def.itemTypeId] ?? WIND_ROLES[def.itemTypeId]);
  // A branch inherits its parent equipment, never its sibling's exclusive items.
  if (role==="venom-sovereign") role="shadow-fang";
  if (special?.includes("shadow-fang") && !special.includes(role)) return false;
  if (role==="shadow-fang" || role==="gale-dancer") role="assassin";
  if (special && !special.includes("shadow-fang") && !special.includes(role)) return false;
  if (role === "cleric") role = "mage";
  if (def.itemTypeId === "wtfb-shield") return role === "warrior" && def.slot === "left-hand";
  if (def.itemTypeId === "wtfb-sword" || def.itemTypeId === "fsq-sword" || def.itemTypeId === "guardian-sword" || def.itemTypeId === "oakheart-sword") return role === "warrior" && def.slot === "right-hand";
  const hatRole = classHatRole(def.itemTypeId);
  if (hatRole) return def.slot === "head" && role === hatRole;
  if (def.slot !== "left-hand" && def.slot !== "right-hand") return !def.hand;
  if (role === "hunter-trainee" && (def.itemTypeId?.startsWith("hw-") || def.itemTypeId?.startsWith("fs-") || def.itemTypeId?.startsWith("wt-") || def.itemTypeId?.startsWith("cc-") || def.itemTypeId?.startsWith("wb-") || def.itemTypeId?.startsWith("cv-") || def.itemTypeId?.startsWith("pb-"))) return false;
  if (!def.hand || (role === "hunter-trainee" && def.itemTypeId === "weapon.training-sword")) return false;
  const rule = HAND_RULES[def.hand];
  return rule.slot === def.slot && (rule.roles as readonly GearRole[]).includes(role);
}

/** (G7.205) Every accessory is registered under accessory-1 and can be worn in either of these. */
export const ACCESSORY_SLOTS = ["accessory-1", "accessory-2"] as const satisfies readonly EquipSlot[];
export type AccessorySlot = (typeof ACCESSORY_SLOTS)[number];
export const isAccessorySlot = (slot: unknown): slot is AccessorySlot => (ACCESSORY_SLOTS as readonly unknown[]).includes(slot);
/** Can this piece be worn in this slot? Use it instead of comparing def.slot. */
export const fitsSlot = (def: Pick<EquipmentDef, "slot"> | undefined, slot: string): boolean =>
  !!def && (def.slot === slot || (isAccessorySlot(def.slot) && isAccessorySlot(slot)));

// Invalid items in old saves stay removable. Never render them or block the class's normal attack.
export function activeEquipment(slot: string, id: string, role: GearRole): boolean {
  // (G7.214) Soul Binder clothes belong to one class as well, so they go through allowsEquipment like the gear of the outer maps
  if (!id.startsWith("sb-gear-") && !Object.hasOwn(WHITECROWN_ROLES,id) && !Object.hasOwn(EMBERCLIFF_ROLES,id) && !RING_ROLES[id] && !PLUM_ROLES[id] && !PINE_ROLES[id] && !WIND_ROLES[id] && slot !== "left-hand" && slot !== "right-hand" && !classHatRole(id)) return true;
  const def = equipmentOf(id);
  return !!def && fitsSlot(def, slot) && allowsEquipment(def, role);
}

/** (G5.78 แชมป์) มือหลักถือธนูที่อาชีพนี้ใช้ได้จริง (ของผิดอาชีพจากเซฟเก่าไม่นับ) · เนตรเวหานับ DEX เฉพาะตอนนี้ */
export function holdsBow(rightHand: string | undefined, role: EquipmentClass): boolean {
  if (role === "cleric") role = "mage";
  return !!rightHand && equipmentOf(rightHand)?.hand === "bow" && activeEquipment("right-hand", rightHand, role);
}
/**
 * (G7.64 แชมป์ 19 ธ.ค. 2026) Mage และ Archer ร่ายหรือยิงได้เมื่อของในมือทุกชิ้นเป็นของที่อาชีพนั้นใช้ได้ตาม HAND_RULES
 * (คทามือขวาและตำรามือซ้ายของ Mage · ธนูช่องหลักและซองลูกธนูช่องรองของ Archer) หรือมือว่าง · ของอาชีพอื่นในมือ = ไม่ได้
 * เซิร์ฟเวอร์ (canCast) และ AUTO ฝั่งเกมใช้ฟังก์ชันเดียวกัน · gear = ของที่แสดงบนตัว (syncGear กรองของผิดอาชีพออกแล้ว)
 */
export function handsAllowCast(
  player: { mageTrial?: boolean; clericTrial?: boolean; archerTrial?: boolean },
  gear: { get(slot: string): string | undefined } | undefined,
): boolean {
  const role = equipmentClassOf(player);
  for (const slot of ["right-hand", "left-hand"] as const) {
    const id = gear?.get(slot);
    if (id && !activeEquipment(slot, id, role)) return false;
  }
  return true;
}

export interface EquipmentDef {
  hand?: HandKind;
  itemTypeId: string;
  slot: EquipSlot;
  /** เลเวลต่ำสุดที่สวมได้ · ค่าทดลอง (ลุคทั้ง 4 ถูกใช้เป็นขั้นเลเวลไปก่อน) */
  minLevel: number;
  /** ค่าทดลอง ยังไม่อนุมัติ */
  status: "experimental";
}

/** ขั้นเลเวลของแต่ละลุค · **ค่าทดลอง ยังไม่อนุมัติ** (traveler 1 · tracker 5 · azure-wolf 10 · moon-alpha 15) */
const LOOK_MIN_LEVEL = { traveler: 1, tracker: 5, "azure-wolf": 10, "moon-alpha": 15 } as const;

const piece = (itemTypeId: string, slot: EquipSlot, minLevel: number): EquipmentDef => ({ itemTypeId, slot, minLevel, status: "experimental" });

const held = (id: string, hand: HandKind, level: number): EquipmentDef => ({ ...piece(id, HAND_RULES[hand].slot, level), hand });

const T = LOOK_MIN_LEVEL;

export const EQUIPMENT: Readonly<Record<string, EquipmentDef>> = Object.fromEntries(
  [
    ...FIELD_GEAR.map(i=>i.kind?held(i.id,i.kind,i.level):piece(i.id,i.slot,i.level)),

    piece(ITEM.noviceShirt,"body",1),
    piece(ITEM.novicePants,"legs",1),
    // (G7.105) Novice starter arms: same hand rules as other swords and shields, level 1, no gear bonus.
    held(ITEM.starterSword, "sword", 1),
    held(ITEM.starterShield, "shield", 1),

    held(ITEM.travelerSword, "sword", T.traveler),
    held(ITEM.travelerShield, "shield", T.traveler),
    piece(ITEM.travelerOutfit, "body", T.traveler),
    piece(ITEM.travelerPants, "legs", T.traveler),
    held(ITEM.trackerSword, "sword", T.tracker),
    held(ITEM.trackerShield, "shield", T.tracker),
    piece(ITEM.trackerOutfit, "body", T.tracker),
    piece(ITEM.trackerPants, "legs", T.tracker),
    held(ITEM.azureWolfSword, "sword", T["azure-wolf"]),
    held(ITEM.azureWolfShield, "shield", T["azure-wolf"]),
    piece(ITEM.azureWolfOutfit, "body", T["azure-wolf"]),
    piece(ITEM.azureWolfPants, "legs", T["azure-wolf"]),
    held(ITEM.moonAlphaSword, "sword", T["moon-alpha"]),
    held(ITEM.moonAlphaShield, "shield", T["moon-alpha"]),
    piece(ITEM.moonAlphaOutfit, "body", T["moon-alpha"]),
    piece(ITEM.moonAlphaPants, "legs", T["moon-alpha"]),
    piece(ITEM.leatherCap, "head", 1),
    // (G7.14 เจ้าของสั่ง 1 ม.ค. 2027) ของหายากประจำทุ่งใบอ่อน สวมช่องเครื่องประดับได้ทุกอาชีพ
    piece(ITEM.amberRing, "accessory-1", 5),
    held(ITEM.leafStaff, "staff", 10),
    ...Object.keys(MEADOW_HATS).map(id => piece(id, "head", 10)),
    held(ITEM.oakQuiver, "quiver", 10),
    held(ITEM.shadeDagger, "dagger", 10),
    held(ITEM.shadeOffhand, "offDagger", 10),
    held(ITEM.acornBow, "bow", 10),
    held(ITEM.puffcapBook, "spellbook", 10),
    ...TRAINING.map(item => "hand" in item
      ? held(item.id, item.hand, item.level)
      : piece(item.id, item.slot, item.level)),
  ].map((d) => [d.itemTypeId, d]),
);

/** รหัสอุปกรณ์ทั้งหมด (ตามลำดับในตาราง) */
export const EQUIPMENT_ITEM_IDS: readonly string[] = Object.keys(EQUIPMENT);

const FASHION_EQUIPMENT = new Map(FASHION_ITEMS.map(item => [item.id, piece(item.id, item.slot, 1)]));

/** นิยามอุปกรณ์ของชนิดนี้ · ไม่ใช่อุปกรณ์ = undefined */
export function equipmentOf(itemTypeId: string): EquipmentDef | undefined {
  return Object.hasOwn(EQUIPMENT, itemTypeId) ? EQUIPMENT[itemTypeId] : FASHION_EQUIPMENT.get(itemTypeId);
}
