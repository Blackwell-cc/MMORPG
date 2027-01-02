import { FASHION_ITEMS, NEW_YEAR_ANTLERS, SOUL_CROWN } from "../fashion.ts";
import { BOOST_ITEMS } from "../boosts.ts";
import { FOREST_ITEMS } from "./field-catalog.ts";
// ชนิดของที่ดรอปได้ในวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ชื่อเป็นชื่อชั่วคราว ไอคอนและภาพรอเจ้าของอนุมัติงานของ Codex

import { TRAINING } from "./training.ts";
import type { EquipSlot } from "../protocol.ts";

export const ITEM = {
  noviceShirt: "top.novice-b-shirt",
  novicePants: "bottom.novice-b-pants",
  /** (G7.105 แชมป์ 22 ธ.ค. 2026 เจ้าของสั่ง) ดาบและโล่ที่ Novice สวมตั้งแต่เริ่ม · ค่าพลัง 0 จนกว่าเจ้าของเลือกตัวเลข · ไม่มีราคาขาย = ขายไม่ได้ */
  starterSword: "weapon.starter-sword",
  starterShield: "offhand.starter-shield",
  leafStaff: "weapon.leaf-staff",
  oakQuiver: "offhand.oakwing-quiver",
  oakGuard: "hat.oak-guard",
  sporeSage: "hat.spore-sage",
  rangerLeaf: "hat.ranger-leaf",
  shadeDagger: "weapon.shade-dagger",
  shadeOffhand: "offhand.shade-dagger-red",
  acornBow: "weapon.acorn-bow",
  slimeJelly: "mat.slime-jelly",
  coin: "currency.coin",
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ยาฟื้นพลังขวดเล็ก · ค่าฟื้นและคูลดาวน์ใน data/consumables.ts (ทดลอง) */
  hpPotionS: "potion.hp-s",
  /** (ร้านยารอบ 2 · 14 ธ.ค.) ยาฟื้นพลังขวดกลาง/ใหญ่ · ค่าทดลอง ยังไม่อนุมัติ */
  hpPotionM: "potion.hp-m",
  hpPotionL: "potion.hp-l",
  /** ยาฟื้นมานา 3 ขนาดของร้านพริม B · ชื่อตาม manifest V93 · (G8.31) ค่าฟื้น ราคา กองละ = **ค่าทดลอง รอเจ้าของ** (data/consumables.ts · data/shop.ts) */
  mpPotionS: "potion.mp-s",
  mpPotionM: "potion.mp-m",
  mpPotionL: "potion.mp-l",
  /** (อุปกรณ์ ขั้น B · 14 ธ.ค.) อุปกรณ์ 17 ชิ้น ชื่อตาม art/final/items-v93/manifest.json · ชนิดและราคาเป็นค่าทดลอง ยังไม่อนุมัติ · ช่องสวมและเลเวลใน data/equipment.ts */
  travelerSword: "weapon.traveler-sword",
  travelerShield: "offhand.traveler-shield",
  travelerOutfit: "top.traveler-outfit",
  travelerPants: "bottom.traveler-pants",
  puffcapBook: "offhand.puffcap-book",
  trackerSword: "weapon.tracker-sword",
  trackerShield: "offhand.tracker-shield",
  trackerOutfit: "top.tracker-outfit",
  trackerPants: "bottom.tracker-pants",
  azureWolfSword: "weapon.azure-wolf-sword",
  azureWolfShield: "offhand.azure-wolf-shield",
  azureWolfOutfit: "top.azure-wolf-outfit",
  azureWolfPants: "bottom.azure-wolf-pants",
  moonAlphaSword: "weapon.moon-alpha-sword",
  moonAlphaShield: "offhand.moon-alpha-shield",
  moonAlphaOutfit: "top.moon-alpha-outfit",
  moonAlphaPants: "bottom.moon-alpha-pants",
  leatherCap: "hat.leather-cap",
  /**
   * (G7.21 แชมป์ 15 ธ.ค. 2026) ของดรอปทุ่งใบอ่อน 26 ชิ้นจาก data/Monster/loot/meadow-01.md ของ Codex · **รหัสล็อกแล้ว ห้ามเปลี่ยน** (บันทึกลงเซฟ)
   * รูปแบบตามทะเบียน data/Item/field-loot-v1/catalog.json: สมุนไพรใช้ herb. ของเฉพาะทุ่งใช้ meadow. + ชื่อไฟล์ไอคอนใน art/final/youngleaf-icons-v1/
   * แหวนอำพันใช้ ring.amber (สวมได้ตั้งแต่ G7.14) · ชื่อ ราคา อัตรา = **ค่าทดลอง ยังไม่อนุมัติ**
   */
  hibiscus: "herb.hibiscus",
  bluebell: "herb.bluebell",
  purpleMushroom: "meadow.purple-mushroom",
  youngLeaf: "meadow.young-leaf",
  shellShard: "meadow.shell-shard",
  acornHusk: "meadow.acorn-husk",
  oldCloth: "meadow.old-cloth",
  clearSeed: "meadow.clear-seed",
  dew: "meadow.dew",
  jellyPearl: "meadow.jelly-pearl",
  capChip: "meadow.cap-chip",
  spores: "meadow.spores",
  glassShroom: "meadow.glass-shroom",
  fluff: "meadow.fluff",
  grassBraid: "meadow.grass-braid",
  clover: "meadow.clover",
  wavePebble: "meadow.wave-pebble",
  rainbowShell: "meadow.rainbow-shell",
  streamPearl: "meadow.stream-pearl",
  resin: "meadow.resin",
  jadeWing: "meadow.jade-wing",
  goldAcorn: "meadow.gold-acorn",
  copperButton: "meadow.copper-button",
  campPin: "meadow.camp-pin",
  silverBadge: "meadow.silver-badge",
  amberRing: "ring.amber",
  /** (G4.8 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ตั๋วคืนวิชา: รีเซ็ตแต้มสกิลทั้งหมดเมื่อเลเวลเกิน 30 (data/novice-skills.ts SKILL_RESET) · ทางได้ตั๋วรอ G7.117 */
  skillResetTicket: "ticket.skill-reset",
  statResetCard: "ticket.stat-reset",
  /** (G7.158 เจ้าของสั่ง 31 ธ.ค. 2026) การ์ดที่แจกฟรี: ใช้ได้เหมือนการ์ดซื้อ แต่ติดตัวละคร */
  skillResetTicketBound: "ticket.skill-reset-bound",
  statResetCardBound: "ticket.stat-reset-bound",
  /** (G1.41) การ์ดเปลี่ยนชื่อและสีผม · ใช้ 1 ครั้ง ดู remake-card.ts */
  renameCard: "service.rename-card",
  /** (G7.175 เจ้าของเสนอ 1 ม.ค. 2027) ใบวาปกลับเมือง ติดตัวละคร ใช้แล้วกลับเมืองฟรี (server world/town-scroll.ts) */
  townScroll: "service.town-scroll",
  storageExpansion: "service.storage-expansion",
  bagExpansion: "service.bag-expansion",
  /** (G7.204 เจ้าของสั่ง 2 ม.ค. 2027) หีบของขวัญ: เปิดแล้วได้การ์ดคูณ 4 ใบ (data/gift-chest.ts) ติดตัวละคร */
  giftChest: "use.gift-chest",
  /** (G7.117 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) หยาดรุ่งอรุณ: ล้มแล้วใช้ลุกตรงนั้น (C2S.revive "here" · data/death.ts) · ไม่ใช่ยา กดดื่มไม่ได้ AUTO ไม่ใช้ · ขายที่ร้านพริม */
  dawnDrop: "revive.dawn-drop",
} as const;

export type ItemTypeId = (typeof ITEM)[keyof typeof ITEM];

/**
 * (G7.45 แชมป์ 19 ธ.ค. 2026) ระดับเกรดของชนิดไอเทม · ชื่อรหัสตามมาตรฐาน G7.23 ของ Codex (data/Item/gear-quality-v1/rules.json)
 * common ขาว · uncommon เขียว · rare ฟ้า · epic ม่วง · legendary ส้มทอง (G7.193) มาจากการทอยรายชิ้นของเครื่องประดับเท่านั้น ไม่มีชนิดไอเทมที่เป็นเกรดนี้
 * เกรดอย่างเดียวไม่แสดงอะไร · แสงของตก G7.44 ของ Codex จะอ่านจาก itemGrade() ภายหลัง
 * **ค่าในตารางเป็นข้อเสนอ รอเจ้าของ** ดู coord/item-grades-proposal.md
 */
export type ItemGrade = "common" | "uncommon" | "rare" | "epic" | "legendary";

/** (G7.45) เกรดเรียงจากต่ำไปสูง */
export const ITEM_GRADES: readonly ItemGrade[] = ["common", "uncommon", "rare", "epic", "legendary"];

export interface ItemTypeDef {
  itemTypeId: string;
  name: string;
  /** วางซ้อนในช่องเดียวได้สูงสุดกี่ชิ้น */
  maxStack: number;
  /**
   * (G7.45) เกรดของชนิดนี้ · ไม่มี = ธรรมดา (common) · **ข้อเสนอ รอเจ้าของ**
   * อุปกรณ์: ตาม G7.23 เกรดสุ่มรายชิ้นตอนดรอป (G7.13 ยังไม่ทำ) ช่องนี้จึงเป็นเกรดฐานของชนิด = ธรรมดา
   */
  grade?: ItemGrade;
}

export const ITEM_TYPES: Readonly<Record<string, ItemTypeDef>> = {
  ...BOOST_ITEMS,
  ...Object.fromEntries(FASHION_ITEMS.map(({id:itemTypeId,name})=>[itemTypeId,{itemTypeId,name,maxStack:1,grade:"uncommon" as const}])) ,
  ...Object.fromEntries(FOREST_ITEMS.map(({id:itemTypeId,name,maxStack,grade})=>[itemTypeId,{itemTypeId,name,maxStack,grade}])),

  [ITEM.noviceShirt]: {itemTypeId:ITEM.noviceShirt,name:"เสื้อผ้านักผจญภัยใหม่",maxStack:1},
  [ITEM.novicePants]: {itemTypeId:ITEM.novicePants,name:"กางเกงนักผจญภัยใหม่",maxStack:1},
  [ITEM.starterSword]: { itemTypeId: ITEM.starterSword, name: "ดาบเริ่มต้น", maxStack: 1 },
  [ITEM.starterShield]: { itemTypeId: ITEM.starterShield, name: "โล่เริ่มต้น", maxStack: 1 },

  ...Object.fromEntries(TRAINING.map(({ id, name }) => [id, { itemTypeId: id, name, maxStack: 1 }])),
  [ITEM.leafStaff]: { itemTypeId: ITEM.leafStaff, name: "คทาหยดใบอ่อน", maxStack: 1 },
  [ITEM.oakQuiver]: { itemTypeId: ITEM.oakQuiver, name: "ซองลูกธนูปีกโอ๊ก", maxStack: 1 },
  [ITEM.oakGuard]: { itemTypeId: ITEM.oakGuard, name: "หมวกเกราะอัศวินโอ๊ก", maxStack: 1 },
  [ITEM.sporeSage]: { itemTypeId: ITEM.sporeSage, name: "หมวกเวทสปอร์คราม", maxStack: 1 },
  [ITEM.rangerLeaf]: { itemTypeId: ITEM.rangerLeaf, name: "หมวกพรานปีกใบ", maxStack: 1 },
  [ITEM.shadeDagger]: { itemTypeId: ITEM.shadeDagger, name: "มีดเงาจันทร์", maxStack: 1 },
  [ITEM.shadeOffhand]: { itemTypeId: ITEM.shadeOffhand, name: "มีดเงาจันทร์พู่แดง", maxStack: 1 },
  [ITEM.acornBow]: { itemTypeId: ITEM.acornBow, name: "ธนูปีกด้วงลูกโอ๊ก", maxStack: 1 },
  [ITEM.slimeJelly]: { itemTypeId: ITEM.slimeJelly, name: "เยลลี่สไลม์", maxStack: 99 },
  [ITEM.coin]: { itemTypeId: ITEM.coin, name: "เหรียญ", maxStack: 999_999 },
  // (ร้านยารอบ 2) กองละ 9,999 = ค่าทดลอง ยังไม่อนุมัติ (เจ้าของ: "มีเท่าไหร่ก็ได้" · ถ้าให้ทีมเลือกกลับไป 99)
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, name: "ยาฟื้นพลังขวดเล็ก", maxStack: 9999 },
  [ITEM.hpPotionM]: { itemTypeId: ITEM.hpPotionM, name: "ยาฟื้นพลังขวดกลาง", maxStack: 9999 },
  [ITEM.hpPotionL]: { itemTypeId: ITEM.hpPotionL, name: "ยาฟื้นพลังขวดใหญ่", maxStack: 9999 },
  // ยา MP กองละ 9,999 เท่ายา HP · (G8.31) ค่าทดลอง ยังไม่อนุมัติ
  [ITEM.mpPotionS]: { itemTypeId: ITEM.mpPotionS, name: "ยาฟื้นมานาขวดเล็ก", maxStack: 9999 },
  [ITEM.mpPotionM]: { itemTypeId: ITEM.mpPotionM, name: "ยาฟื้นมานาขวดกลาง", maxStack: 9999 },
  [ITEM.mpPotionL]: { itemTypeId: ITEM.mpPotionL, name: "ยาฟื้นมานาขวดใหญ่", maxStack: 9999 },
  // (อุปกรณ์ ขั้น B) ชิ้นเดียวต่อช่อง ซ้อนไม่ได้ (maxStack 1) · **ค่าทดลอง ยังไม่อนุมัติ** · ชื่อ = label ใน manifest V93 ของ Codex
  [ITEM.travelerSword]: { itemTypeId: ITEM.travelerSword, name: "ดาบนักเดินทาง", maxStack: 1 },
  [ITEM.travelerShield]: { itemTypeId: ITEM.travelerShield, name: "โล่นักเดินทาง", maxStack: 1 },
  [ITEM.travelerOutfit]: { itemTypeId: ITEM.travelerOutfit, name: "เสื้อนักเดินทาง", maxStack: 1 },
  [ITEM.travelerPants]: { itemTypeId: ITEM.travelerPants, name: "กางเกงนักเดินทาง", maxStack: 1 },
  [ITEM.puffcapBook]: { itemTypeId: ITEM.puffcapBook, name: "ตำราสปอร์ปุ๊กปิ๊ก", maxStack: 1 },
  [ITEM.trackerSword]: { itemTypeId: ITEM.trackerSword, name: "ดาบยาวพรานป่า", maxStack: 1 },
  [ITEM.trackerShield]: { itemTypeId: ITEM.trackerShield, name: "โล่พรานป่า", maxStack: 1 },
  [ITEM.trackerOutfit]: { itemTypeId: ITEM.trackerOutfit, name: "เสื้อพรานป่า", maxStack: 1 },
  [ITEM.trackerPants]: { itemTypeId: ITEM.trackerPants, name: "กางเกงพรานป่า", maxStack: 1 },
  [ITEM.azureWolfSword]: { itemTypeId: ITEM.azureWolfSword, name: "ดาบหมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfShield]: { itemTypeId: ITEM.azureWolfShield, name: "โล่หมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfOutfit]: { itemTypeId: ITEM.azureWolfOutfit, name: "เสื้อหมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfPants]: { itemTypeId: ITEM.azureWolfPants, name: "กางเกงหมาป่าคราม", maxStack: 1 },
  [ITEM.moonAlphaSword]: { itemTypeId: ITEM.moonAlphaSword, name: "ดาบจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaShield]: { itemTypeId: ITEM.moonAlphaShield, name: "โล่จ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaOutfit]: { itemTypeId: ITEM.moonAlphaOutfit, name: "เสื้อจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaPants]: { itemTypeId: ITEM.moonAlphaPants, name: "กางเกงจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.leatherCap]: { itemTypeId: ITEM.leatherCap, name: "ผ้าคาดหัวใบโอ๊ก", maxStack: 1 },
  // (G7.21 แชมป์ 15 ธ.ค.) ของดรอปทุ่งใบอ่อน · ชื่อ = label ของ Codex · กองละ 99 แบบเยลลี่ แหวน 1 · **ค่าทดลอง ยังไม่อนุมัติ**
  // (G7.45 ข้อเสนอ รอเจ้าของ) เกรดตามหมวดดรอป: วัตถุดิบ สมุนไพร ของขาย = ธรรมดา · ของสะสม (3%) = เขียว · สมบัติ (0.3%) = ฟ้า · แหวนอำพัน = ม่วง
  ...meadowItems([
    [ITEM.hibiscus, "กลีบชบาแดง"], [ITEM.bluebell, "ดอกระฆังฟ้า"],
    [ITEM.purpleMushroom, "เห็ดม่วง"], [ITEM.youngLeaf, "ใบอ่อน"], [ITEM.shellShard, "เศษกระดองหิน"],
    [ITEM.acornHusk, "เปลือกลูกโอ๊ก"], [ITEM.oldCloth, "เศษผ้าเก่า"],
    [ITEM.clearSeed, "เมล็ดใส"], [ITEM.dew, "หยดน้ำค้าง", "uncommon"], [ITEM.jellyPearl, "ไข่มุกวุ้น", "rare"],
    [ITEM.capChip, "สะเก็ดหมวกเห็ด"], [ITEM.spores, "สปอร์เรืองแสง", "uncommon"], [ITEM.glassShroom, "เห็ดแก้วจิ๋ว", "rare"],
    [ITEM.fluff, "ปุยขนนุ่ม"], [ITEM.grassBraid, "ดอกหญ้าถัก", "uncommon"], [ITEM.clover, "โคลเวอร์สี่แฉก", "rare"],
    [ITEM.wavePebble, "กรวดลายคลื่น"], [ITEM.rainbowShell, "เปลือกหอยลายรุ้ง", "uncommon"], [ITEM.streamPearl, "มุกลำธาร", "rare"],
    [ITEM.resin, "เศษยางไม้"], [ITEM.jadeWing, "ปีกเหลือบเขียว", "uncommon"], [ITEM.goldAcorn, "ลูกโอ๊กทอง", "rare"],
    [ITEM.copperButton, "กระดุมทองแดง"], [ITEM.campPin, "เข็มกลัดค่ายเก่า", "uncommon"], [ITEM.silverBadge, "ตรายามเงิน", "rare"],
  ], 99),
  [ITEM.amberRing]: { itemTypeId: ITEM.amberRing, name: "แหวนอำพัน", maxStack: 1, grade: "epic" },
  // (G4.8) ใช้ครั้งละ 1 ใบ · กองละ 99 แบบของใช้ทั่วไป · ค่าทดลอง
  [ITEM.skillResetTicket]: { itemTypeId: ITEM.skillResetTicket, name: "การ์ดรีแต้มสกิล", maxStack: 99 },
  [ITEM.statResetCard]: { itemTypeId: ITEM.statResetCard, name: "การ์ดรีสเตตัส", maxStack: 99 },
  [ITEM.skillResetTicketBound]: { itemTypeId: ITEM.skillResetTicketBound, name: "การ์ดรีแต้มสกิล (ติดตัว)", maxStack: 99 },
  [ITEM.statResetCardBound]: { itemTypeId: ITEM.statResetCardBound, name: "การ์ดรีสเตตัส (ติดตัว)", maxStack: 99 },
  [ITEM.renameCard]: { itemTypeId: ITEM.renameCard, name: "การ์ดเปลี่ยนชื่อและทรงผม", maxStack: 99 },
  [ITEM.storageExpansion]: { itemTypeId: ITEM.storageExpansion, name: "ใบขยายคลัง", maxStack: 99 },
  [ITEM.bagExpansion]: { itemTypeId: ITEM.bagExpansion, name: "ใบขยายกระเป๋า", maxStack: 99 },
  [ITEM.townScroll]: { itemTypeId: ITEM.townScroll, name: "ใบวาปกลับเมือง", maxStack: 99 }, // (G7.175)
  [ITEM.giftChest]: { itemTypeId: ITEM.giftChest, name: "หีบของขวัญ", maxStack: 99 }, // (G7.204)
  // (G7.117) กองละ 99 = ค่าทดลอง
  [ITEM.dawnDrop]: { itemTypeId: ITEM.dawnDrop, name: "หยาดรุ่งอรุณ", maxStack: 99 },
};

/** (G1.41) ของผูกตัวละคร: ขาย แลก และฝากคลังไม่ได้ (คลังใช้ร่วมกันได้ในอนาคต) */
const CHARACTER_BOUND: ReadonlySet<string> = new Set([ITEM.renameCard, ITEM.skillResetTicketBound, ITEM.statResetCardBound, NEW_YEAR_ANTLERS, SOUL_CROWN, ITEM.townScroll, ITEM.storageExpansion, ITEM.bagExpansion, ITEM.giftChest]);
/** (G7.158) ทุกชนิดที่ติดตัวละคร · เทสต์ character-bound.test.ts ไล่จากรายการนี้ ชนิดใหม่ถูกตรวจเอง */
export const CHARACTER_BOUND_IDS: readonly string[] = [...CHARACTER_BOUND];
export const isCharacterBound = (itemTypeId: string): boolean => CHARACTER_BOUND.has(itemTypeId);

/** (G7.158) การ์ดที่ใช้แทนกันได้ เรียงตามลำดับที่หัก: ใบติดตัวก่อน ใบที่ซื้อมาเก็บไว้ */
export const STAT_RESET_CARDS: readonly string[] = [ITEM.statResetCardBound, ITEM.statResetCard];
export const SKILL_RESET_CARDS: readonly string[] = [ITEM.skillResetTicketBound, ITEM.skillResetTicket];
export const isStatResetCard = (itemTypeId: string | undefined): boolean => itemTypeId !== undefined && STAT_RESET_CARDS.includes(itemTypeId);
export const isSkillResetCard = (itemTypeId: string | undefined): boolean => itemTypeId !== undefined && SKILL_RESET_CARDS.includes(itemTypeId);

/** (G7.21) รายการของดรอปทุ่งใบอ่อน 26 ชิ้น เรียงตามตารางของ Codex */
export const MEADOW_LOOT_ITEM_IDS: readonly string[] = [
  ITEM.hibiscus, ITEM.bluebell, ITEM.purpleMushroom, ITEM.youngLeaf, ITEM.shellShard, ITEM.acornHusk, ITEM.oldCloth,
  ITEM.clearSeed, ITEM.dew, ITEM.jellyPearl, ITEM.capChip, ITEM.spores, ITEM.glassShroom, ITEM.fluff, ITEM.grassBraid,
  ITEM.clover, ITEM.wavePebble, ITEM.rainbowShell, ITEM.streamPearl, ITEM.resin, ITEM.jadeWing, ITEM.goldAcorn,
  ITEM.copperButton, ITEM.campPin, ITEM.silverBadge, ITEM.amberRing,
];

function meadowItems(rows: readonly (readonly [string, string, ItemGrade?])[], maxStack: number): Record<string, ItemTypeDef> {
  return Object.fromEntries(rows.map(([itemTypeId, name, grade]) => [itemTypeId, grade ? { itemTypeId, name, maxStack, grade } : { itemTypeId, name, maxStack }]));
}

/**
 * (G7.45) เกรดของชนิดไอเทม · ฟังก์ชันล้วน ฝั่งเกมเรียกจากรหัสชนิดได้เลย ไม่ต้องเพิ่มข้อมูลในสถานะห้อง
 * ไม่มีเกรดหรือไม่รู้จักรหัส = ธรรมดา · อุปกรณ์ที่สุ่มเกรดรายชิ้นแล้ว (G7.13 ภายหลัง) ให้ใช้เกรดของชิ้นนั้นแทน
 */
export function itemGrade(itemTypeId: string): ItemGrade {
  return ITEM_TYPES[itemTypeId]?.grade ?? "common";
}

/** (G7.105 · G7.30) ดาบและโล่เริ่มต้นที่ตัวละครได้ตอนเข้าเกมในโหมด Novice: ช่องที่สวม → ชนิด
 * เซิร์ฟเวอร์ (sqlite-backend #starterArms) และแผงที่มาของไอเทม (data/item-origins.ts) อ่านตารางนี้ที่เดียว */
export const STARTER_ARMS = [["right-hand", ITEM.starterSword], ["left-hand", ITEM.starterShield]] as const;

/** (G7.116 เจ้าของสั่ง 25 ธ.ค. 2026) ยาเริ่มเกม ได้ครั้งเดียวต่อตัวละคร · เซิร์ฟเวอร์ (sqlite-backend #starterPotions) และแผงที่มาของไอเทมอ่านตารางนี้ที่เดียว · (G7.123 เจ้าของสั่ง 26 ธ.ค.) อย่างละ 20 ขวด เดิม 5 · ตัวที่รับไปแล้วไม่ได้เพิ่ม */
export const STARTER_POTIONS = [[ITEM.hpPotionS, 20], [ITEM.mpPotionS, 20]] as const;

/** (G7.175 เจ้าของเสนอ 1 ม.ค. 2027) ใบวาปกลับเมืองที่แจกครั้งเดียวต่อตัวละคร ทั้งตัวใหม่และตัวเก่า
 * เซิร์ฟเวอร์ (sqlite-backend #starterScrolls) และแผงที่มาของไอเทม (data/item-origins.ts) อ่านค่านี้ที่เดียว */
export const STARTER_SCROLLS = [[ITEM.townScroll, 10]] as const;

/**
 * (G7.106 แชมป์ 24 ธ.ค. 2026) อาวุธ 1 ชิ้นที่ได้ฟรีตอนเปลี่ยนจาก Novice: ของที่มีภาพในมือแล้วและใช้ได้ที่ Lv.10
 * Warrior ใช้ดาบและโล่เริ่มต้นต่อ จึงไม่มีแถว · เซิร์ฟเวอร์ (sqlite-backend #classArm) และแผงที่มาของไอเทมอ่านตารางนี้ที่เดียว
 */
export const CLASS_ARMS: Readonly<Record<string, string>> = { "soul-binder":"sb-gear-requiem-scythe", archer: ITEM.acornBow, cleric: ITEM.leafStaff, mage: ITEM.leafStaff };

/**
 * (G7.120 เจ้าของสั่ง 25 ธ.ค. 2026) ชุดที่ได้และสวมให้ทันทีตอนเปลี่ยนอาชีพ ครั้งเดียวต่อตัวละคร: อาวุธ มือรอง เสื้อ กางเกง
 * เสื้อกางเกงพรานป่าไม่มีภาพสวมของตัวเอง ตัวละครที่มีอาชีพจึงเห็นเป็นชุดประจำอาชีพคลาส 1 ตามหน้าเส้นทางอาชีพ
 * (client art/world/class-costume.ts) · ชุดฝึกหัดและหมาป่าครามมีภาพของตัวเองซึ่งบังชุดประจำอาชีพ · ไอเทมชุดคลาส 1 แยกชิ้นคือ G7.121
 * ค่าพลังต่ำกว่าของดรอป Lv 10 ในป่า (ดาบตัวต่อ ATK 8 · โล่ขอนไม้ DEF 6 · ธนูปีกอำพัน ATK 8 · คทาครีบ MATK 7 · ตำรามอสส์ MP 15)
 * และชิ้นแจกไม่มีออปชันสุ่ม (ของดรอปที่ตรวจแล้วมี) · ราคาขายเท่าของชนิดเดียวกัน: เหรียญอยู่กับตัวละครนั้น ย้ายไปตัวอื่นไม่ได้
 * เซิร์ฟเวอร์ (sqlite-backend #classKit) และแผงที่มาของไอเทม (item-origins) อ่านตารางนี้ที่เดียว
 */
export const CLASS_KITS: Readonly<Record<string, readonly (readonly [EquipSlot, string])[]>> = {
  warrior: [["right-hand", "weapon.training-sword"], ["left-hand", ITEM.travelerShield], ["body", ITEM.trackerOutfit], ["legs", ITEM.trackerPants]],
  assassin: [["right-hand", ITEM.shadeDagger], ["left-hand", ITEM.shadeOffhand], ["body", ITEM.trackerOutfit], ["legs", ITEM.trackerPants]],
  archer: [["right-hand", ITEM.acornBow], ["left-hand", ITEM.oakQuiver], ["body", ITEM.trackerOutfit], ["legs", ITEM.trackerPants]],
  "soul-binder": [["right-hand","sb-gear-requiem-scythe"],["left-hand","sb-gear-requiem-lantern"],["body","sb-gear-requiem-body"],["legs","sb-gear-requiem-legs"]],
  cleric: [["right-hand", ITEM.leafStaff], ["left-hand", ITEM.puffcapBook], ["body", ITEM.trackerOutfit], ["legs", ITEM.trackerPants]],
  mage: [["right-hand", ITEM.leafStaff], ["left-hand", ITEM.puffcapBook], ["body", ITEM.trackerOutfit], ["legs", ITEM.trackerPants]],
};

/**
 * (G7.120) หมวกของชุดอาชีพ ได้พร้อมชุดแต่ลงกระเป๋า ไม่สวมให้: ภาพคลาส 1 ของ Warrior และ Archer ไม่สวมหมวก
 * หมวกเกราะปิดหน้าทั้งหมด หมวกพรานบังผมที่ผู้เล่นเลือก และหมวกสปอร์สีเขียวไม่เข้ากับเสื้อคลุมน้ำเงินของ Mage
 */
export const CLASS_KIT_HATS: Readonly<Record<string, string>> = { "soul-binder":"sb-gear-requiem-head", assassin: ITEM.leatherCap, warrior: ITEM.oakGuard, archer: ITEM.rangerLeaf, cleric: ITEM.sporeSage, mage: ITEM.sporeSage };
