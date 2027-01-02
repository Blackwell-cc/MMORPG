import { FOREST_GEAR as liveGear } from "@upclass/shared/data/field-catalog.ts";
// ชุดบนตัว Warrior V99g (แชมป์ · G16.8 · 15 ธ.ค. 2026) · ฟังก์ชันล้วน ภาพอย่างเดียว ไม่ตัดสินอะไรในเกม
// ของที่สวม (ช่อง → รหัสไอเทม) → บิตชิ้นของชุด V99g ที่ wardrobe.mjs ของ Codex รับ
//   บิต 1 เสื้อ · 2 กางเกง · 4 มือขวา (ดาบ) · 8 มือซ้าย (โล่) = ชิ้นหมาป่าคราม · บิต 0 = ชิ้นเริ่มต้นของช่องนั้น
// G7.56 เพิ่มบิตแยกของคาดหัว เสื้อ และกางเกง 03 โดยไม่เปลี่ยนบิตมือหรือสถานะเกม
import { fashionGear, readFashion, NEW_YEAR_ANTLERS } from "@upclass/shared/fashion.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { EQUIP_SLOTS, equipmentOf, type EquipSlot } from "@upclass/shared/data/equipment.ts";
import type { PlayerView } from "@upclass/shared";
import {hasNovicePiece, NOVICE_LOOK} from "../art/world/novice-equipment-flags.mjs";

/** ช่องสวม → รหัสไอเทมที่สวมอยู่ (ไม่มี = ไม่ได้สวม) */
export type WornGear = Partial<Record<EquipSlot, string>>;

export const LOOK_BIT = { body: 1, legs: 2, "right-hand": 4, "left-hand": 8 } as const;

/** ชิ้นหมาป่าคราม V99g ของแต่ละช่อง (ตารางฝั่งเกม) */
const WOLF_PIECE: Readonly<Partial<Record<EquipSlot, string>>> = {
  body: ITEM.azureWolfOutfit,
  legs: ITEM.azureWolfPants,
  "right-hand": ITEM.azureWolfSword,
  "left-hand": ITEM.azureWolfShield,
};

export const OUTFIT_03 = { head: 16, body: 32, legs: 64, shield: 128 } as const;
// Visual flags are client-local. G7.72 socket() and shieldSocket() use the same bits.
export const MEADOW_HANDS = { bow: 1024, staff: 2048, book: 4096 } as const;
export const MEADOW_HAND_MASK = MEADOW_HANDS.bow | MEADOW_HANDS.staff | MEADOW_HANDS.book;
export const TRACKER = { sword: 256, shield: 512 } as const;
export const OUTFIT_03_MASK = OUTFIT_03.head | OUTFIT_03.body | OUTFIT_03.legs | OUTFIT_03.shield;

// The low 13 flags still feed the shared rig. Number each slot independently
// (including empty), using a mixed radix so a new head or bow cannot alias its neighbour.
export const FOREST_GEAR = liveGear;
const fields = ["head","body","legs","right-hand","left-hand"] as const;
// Bits 0..12 are rig flags, 32..36 are Novice and Meadow. Split the
// main-hand index across the remaining low bits and pages above bit 36.
// Never pass page, off-hand or wardrobe values through a bitwise operator.
const pageUnit = 2 ** 37;
let pageSize = 0;
let stride = 2 ** 13;
const slotCodes = new Map<string,{stride:number;radix:number}>();
for(const slot of fields){
  const radix=(slot === "head" ? 3 : slot==="body" || slot==="legs" ? 3 : 1)+FOREST_GEAR.filter(i=>i.slot===slot).length;
  slotCodes.set(slot,{stride,radix});
  if(slot==="right-hand"){
    pageSize=Math.floor(2**32 / stride);
    if(!pageSize) throw Error("Field clothing digits overlap Novice");
    stride=pageUnit*Math.ceil(radix/pageSize);
  }else stride*=radix;
}
// A training garment occupies its own slot. Use the last digit in that
// slot, instead of reserving two independent high flags for impossible pairs.
function trainingDigit(slot:"body"|"legs"){
  const {stride,radix}=slotCodes.get(slot)!;
  return (radix-1)*stride;
}
export const trainingOn=(bits:number,slot:"body"|"legs")=>{
  const {stride,radix}=slotCodes.get(slot)!;
  return Math.floor((bits>>>0)/stride)%radix===radix-1;
};
// Stock weapons without a dedicated sprite still need an occupied slot.
// Above all mixed-radix values so decoding the forest/Novice bits stays exact.
export const stockMain = stride;
export const stockOff = stride * 2;
export const hasMain = (bits:number) => !!(bits & (4|TRACKER.sword|MEADOW_HANDS.staff|MEADOW_HANDS.bow)) || Math.floor(bits/stockMain)%2===1;
// A quiver rides on the back. It never closes the far hand.
export const hasOff = (bits:number) => !!(bits & (8|TRACKER.shield|OUTFIT_03.shield|MEADOW_HANDS.book)) || Math.floor(bits/stockOff)%2===1;
// A stock garment and an illustrated one cannot occupy the same slot. Reserve
// the penultimate clothing digits for stock, leaving the last digits for training.
function stockDigit(slot:"body"|"legs"){
  const {stride,radix}=slotCodes.get(slot)!;
  return (radix-2)*stride;
}
export const stockBody = stockDigit("body");
export const stockLegs = stockDigit("legs");
export function stockOn(bits:number,slot:"body"|"legs"){
  const {stride,radix}=slotCodes.get(slot)!;
  return Math.floor((bits>>>0)/stride)%radix===radix-2;
}
if(4*stride>Number.MAX_SAFE_INTEGER)throw Error("Equipment art exceeds safe integer space");
// Last head digit belongs to Bron's padded cap. Other slots retain their own radix.
const headCode = slotCodes.get("head")!;
// Above the two novice flags. Keep these out of signed bitwise operations.
const meadowHats = [ITEM.oakGuard, ITEM.sporeSage, ITEM.rangerLeaf] as const;
const headUnit = 2 ** 34, quiverUnit = 2 ** 36;
export const meadowHatOn = (bits:number) => meadowHats[Math.floor(bits / headUnit) % 4 - 1];
export const quiverOn = (bits:number) => Math.floor(bits / quiverUnit) % 2 === 1;
export const TRAINING_CAP = "hat.training-cap";
export const trainingCapOn = (bits: number) =>
  Math.floor((bits >>> 0) / headCode.stride) % headCode.radix === headCode.radix - 2;
export const antlersOn = (bits:number) => Math.floor((bits>>>0)/headCode.stride)%headCode.radix===headCode.radix-1;
export const fieldCodes = FOREST_GEAR.map((i,j)=>{
  const {stride,radix}=slotCodes.get(i.slot)!;
  const index=1+FOREST_GEAR.slice(0,j).filter(other=>other.slot===i.slot).length;
  if(i.slot==="right-hand"){
    const page=Math.floor(index/pageSize), low=index%pageSize;
    const pages=Math.ceil(radix/pageSize);
    return {value:low*stride,high:page*pageUnit, matches:(bits:number)=>
      Math.floor((bits>>>0)/stride)===low && Math.floor(bits/pageUnit)%pages===page};
  }
  const off=i.slot==="left-hand";
  return {value:off?0:index*stride,high:off?index*stride:0, matches:(bits:number)=>
    Math.floor((off ? bits : bits >>> 0)/stride)%radix===index};
});

const guardianDagger = fieldCodes[FOREST_GEAR.findIndex(i=>i.id==="guardian-dagger")]!;
export const guardianDaggerOn = (bits:number)=>guardianDagger.matches(bits);
const guardianStaff = fieldCodes[FOREST_GEAR.findIndex(i=>i.id==="guardian-staff")]!;
export const guardianStaffOn = (bits:number)=>guardianStaff.matches(bits);

/** ของที่สวม → บิตชุด V99g · ไอเทมที่ไม่ใช่อุปกรณ์ของช่องนั้นไม่นับ */
export function lookBits(gear: WornGear | undefined): number {
  if (!gear) return 0;
  let bits = 0;
  for (const slot of Object.keys(LOOK_BIT) as (keyof typeof LOOK_BIT)[]) {
    const id = gear[slot];
    if (!id || equipmentOf(id)?.slot !== slot) continue;
    if (WOLF_PIECE[slot] === id) bits |= LOOK_BIT[slot];
  }
  if (gear["right-hand"] === ITEM.acornBow) bits |= MEADOW_HANDS.bow;
  if (gear["right-hand"] === ITEM.leafStaff) bits |= MEADOW_HANDS.staff;
  if (gear["left-hand"] === ITEM.puffcapBook) bits |= MEADOW_HANDS.book;
  if (gear["right-hand"] === ITEM.trackerSword) bits |= TRACKER.sword;
  if (gear["left-hand"] === ITEM.trackerShield) bits |= TRACKER.shield;
  if (gear["left-hand"] === ITEM.travelerShield) bits |= OUTFIT_03.shield;
  if (gear.head === TRAINING_CAP) bits += (headCode.radix - 2) * headCode.stride + OUTFIT_03.head;
  if (gear.head === NEW_YEAR_ANTLERS) bits += (headCode.radix - 1) * headCode.stride + OUTFIT_03.head;
  if (gear.head === ITEM.leatherCap) bits |= OUTFIT_03.head;
  if (gear.body === ITEM.travelerOutfit) bits |= OUTFIT_03.body;
  if (gear.legs === ITEM.travelerPants) bits |= OUTFIT_03.legs;
  let high=0;
  FOREST_GEAR.forEach((item,index)=>{
    if (gear[item.slot] !== item.id) return;
    high += fieldCodes[index]!.high;
    bits += fieldCodes[index]!.value;
    switch(item.kind){
      case "sword": bits |= TRACKER.sword;break;
      case "shield": bits |= TRACKER.shield;break;
      case "bow": bits |= MEADOW_HANDS.bow;break;
      case "staff": bits |= MEADOW_HANDS.staff;break;
      case "dagger": case "offDagger": break;
      case "quiver": break;
      case "spellbook": bits |= MEADOW_HANDS.book;break;
      default:
        if (item.slot === "head" || item.slot === "body" || item.slot === "legs") bits |= OUTFIT_03[item.slot];
        break;
    }
  });

  // Flag ORs above produce signed int32. Preserve bit 31 before adding the separate Novice flags.
  bits >>>= 0;
  if (gear.body === ITEM.noviceShirt) bits += NOVICE_LOOK.body;
  if (gear.legs === ITEM.novicePants) bits += NOVICE_LOOK.legs;

  bits += headUnit * (1 + meadowHats.findIndex(id => id === gear.head));
  if (gear["left-hand"] === ITEM.oakQuiver) bits += quiverUnit;
  let extra=0;
  if(gear.body==="top.training-shirt"){ bits+=OUTFIT_03.body; bits+=trainingDigit("body"); }
  if(gear.legs==="bottom.training-pants"){ bits+=OUTFIT_03.legs; bits+=trainingDigit("legs"); }
  const main = equipmentOf(gear["right-hand"] ?? "");
  const off = equipmentOf(gear["left-hand"] ?? "");
  if(main?.slot==="right-hand" && main.hand && !hasMain(bits))extra+=stockMain;
  if(off?.slot==="left-hand" && (off.hand==="shield" || off.hand==="offDagger") && !hasOff(bits))extra+=stockOff;
  for(const [slot,unit] of [["body",stockBody],["legs",stockLegs]] as const){
    const drawn = bits & (LOOK_BIT[slot]|OUTFIT_03[slot]) || hasNovicePiece(bits,slot);
    if(!drawn && equipmentOf(gear[slot] ?? "")?.slot===slot) extra+=unit;
  }
  return bits + high + extra;
}

/** ของที่สวมของเรา (equipped จาก InventorySnapshot) → ช่อง → รหัส */
export function gearOfEquipped(list: ReadonlyArray<{ slot: string; itemTypeId: string }>): WornGear {
  const out: WornGear = {};
  for (const e of list) if ((EQUIP_SLOTS as readonly string[]).includes(e.slot)) out[e.slot as EquipSlot] = e.itemTypeId;
  return out;
}

/**
 * ของที่ผู้เล่นคนอื่นสวม จาก PlayerView.gear (GearView · MapSchema<string> ของทีม B · G7.16)
 * อ่านแบบกันพัง: ไม่มีฟิลด์ (เซิร์ฟเวอร์รุ่นก่อน โหมดจำลอง) หรือไม่ใช่ Map = undefined (ใช้ชุดเริ่มต้น)
 */
export function gearOfRemote(p: Pick<PlayerView, "gear"|"fashion"|"novice"|"archerTrial"|"mageTrial"|"assassinTrial"|"clericTrial"> | null | undefined): WornGear | undefined {
  const gear = p?.gear;
  if (!gear || typeof gear.get !== "function") return undefined;
  const out: WornGear = {};
  for (const slot of EQUIP_SLOTS) {
    const id = gear.get(slot);
    if (typeof id === "string" && id) out[slot] = id;
  }
  return fashionGear(out, readFashion(p?.fashion), equipmentClassOf(p ?? {}));
}
