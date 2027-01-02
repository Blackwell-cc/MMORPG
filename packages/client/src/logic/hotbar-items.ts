import { KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
import { playerSlot } from "./player-slot.ts";
// ร้านยารอบ 2: ช่องลัด 3–7 ใส่ยาที่ผู้เล่นลากมาเอง · เพิ่มโดยหัวหน้า 14 ธันวาคม 2026 (เจ้าของเลือก)
// ตรรกะล้วน (ไม่แตะ DOM) ทดสอบได้ใน node: ช่องไหนรับอะไร หน้าช่อง (จำนวน จาง คูลดาวน์) และจำไว้ในเครื่องนี้ (localStorage)
// ยาหมดแล้วช่องยังจำไว้แต่จาง · จำตามตัวละครบนเซิร์ฟเวอร์เป็นงานทีหลัง
//
// (ลูกทีม ง เฟส 2 สกิลบนแถบลัด 14 ธ.ค. · หัวหน้าอนุมัติแผน) แถบลัด (G2.27: 2 หน้า หน้าละ 10 ช่อง ปุ่ม 1–9 และ 0) ตามแบบ V48 ของ Codex
// - ช่องหนึ่งมีของได้อย่างเดียว: ยาหรือสกิล ช่องไหนก็ได้ (G2.12 เจ้าของสั่ง 25 ธ.ค. เลิกจำกัดยาไว้ 3–7)
// - สกิลที่วางได้ = เรียนแล้ว เป็นท่ากดใช้ (active / buff ไม่ใช่ติดตัว) และมีในเกมแล้ว (วันนี้มีแค่ดาบกวาด)
// - ค่าเริ่มต้น (G2.12 เจ้าของสั่ง 25 ธ.ค.): ช่อง 1 = ฟันฉับ (Warrior ได้ดาบกวาดเมื่อรู้ผัง) · 7 = ยาฟื้นพลังขวดเล็ก · 8 = ยาฟื้นมานาขวดเล็ก
//   ผู้เล่นที่มีที่เก็บเดิม (ร้านยารอบ 2 ช่อง 3–7) ได้ยาที่เคยวางไว้ ไม่ได้ยาค่าเริ่มต้นเพิ่ม · กดเลข 1 ใช้ช่อง 1 (เลิกปุ่ม Q)
// - (G2.20 เจ้าของสั่ง 27 ธ.ค.) ทุกอาชีพลากสกิลออกจากแถบ และวางยาหรือสกิลอื่นทับสกิลได้ · เอาออกแล้วไม่กลับมาเอง ลากกลับจากหน้าต่างสกิล (K)
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NOVICE_PUSH, NOVICE_SLASH } from "@upclass/shared/rules/novice-skills.ts";
import { VOLLEY, PIERCE, WING, TEMPEST, BRAND, RAIN, BURST, SEED, THORNS, ROOTS } from "@upclass/shared/data/archer.ts";
import { castableSkills, CLASS_SKILLS, classOfSkill, skillOf, type SkillRanks } from "@upclass/shared/data/class-books.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { WARRIOR_BASH, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { cooldownFace, type CooldownFace } from "../art/hud/hud-math.ts";
import { BAR_KEYS, type BarKey, barKeyOf, barPageOf, barSlot, cleanHotbar, HOTBAR_SLOTS, type BarPage, type HotbarEvent, type HotbarSave, type HotbarSlotKey } from "@upclass/shared/hotbar.ts";
import { countOf } from "./potion.ts";

/**
 * (เฟส 2) ช่องทั้งหมดของแถบลัด · (G2.27 เจ้าของสั่ง 30 ธ.ค. 2026) 10 ช่องต่อหน้า (1–9 และ 0) สองหน้า
 * ช่องหน้า 1 = เลขปุ่ม · ช่องหน้า 2 = "b" + เลขปุ่ม · ของอย่างเดียวกันอยู่ได้หน้าละช่อง
 */
export const HOTBAR_KEYS = HOTBAR_SLOTS;
export type HotbarKey = HotbarSlotKey;

/** ชื่อช่องในข้อความถึงผู้เล่น: "3" หรือ "3 หน้า 2" */
export function slotText(key: string): string {
  return barPageOf(key) === 1 ? `${barKeyOf(key)} หน้า 2` : key;
}

/** ช่องที่ใส่ยาได้ · (G2.12 เจ้าของสั่ง 25 ธ.ค.) ทุกช่อง (เดิมร้านยารอบ 2 ใช้แค่ 3–7) */
export const ITEM_SLOT_KEYS = HOTBAR_KEYS;
export type ItemSlotKey = HotbarKey;
/** ช่องของที่เก็บเดิม (ร้านยารอบ 2 เก็บแค่ 3–7) · อ่านที่เก็บเดิมด้วยช่องเหล่านี้เท่านั้น ของในช่องอื่นของที่เก็บเดิมเป็นค่าเสีย */
const OLD_ITEM_SLOT_KEYS = ["3", "4", "5", "6", "7"] as const;

/** ที่เก็บเดิมของร้านยารอบ 2 (เฉพาะยา 3–7) · เฟส 2 อ่านครั้งเดียวตอนยังไม่มีที่เก็บใหม่ ไม่เขียนทับ ไม่ลบ */
export const HOTBAR_ITEMS_KEY = "upclass.hotbarItems";
/** (เฟส 2) ที่เก็บใหม่: ทุกช่อง ทั้งยาและสกิล (ในเครื่องนี้ แบบเดียวกับขนาด HUD) */
export const HOTBAR_LAYOUT_KEY = "upclass.hotbar";
/** (G2.12) ยาเริ่มต้นที่เติมช่อง 7 8 ไปแล้ว (รายการรหัสยา JSON) · ในเครื่องนี้ แบบเดียวกับแถบ */
export const HOTBAR_STARTER_KEY = "upclass.hotbar.starterPotions";
/**
 * (G2.13) ช่องสกิลของผังที่เพิ่งออกไป (Warrior / Novice) ในเครื่องนี้ { ช่อง: รหัสสกิล } · แถบเก็บต่อเบราว์เซอร์
 * เบราว์เซอร์เดียวมีหลายตัวละครคนละผัง: กลับมาผังเดิมได้ช่องเดิมคืน
 */
export const HOTBAR_TREE_KEY = (tree: "warrior" | "novice") => `upclass.hotbar.tree.${tree}`;
/** (G2.27) หน้าที่เปิดค้างไว้ในเครื่องนี้ (เซิร์ฟเวอร์จำตามตัวละครอีกชั้น) */
export const HOTBAR_PAGE_KEY = "upclass.hotbar.page";
/** (G2.13) ผังที่แถบนี้ใช้ล่าสุด: ตัวละครคนละผังเข้ามา = สลับผัง แม้แถบไม่มีสกิลของผังเดิมเหลือ */
export const HOTBAR_TREE_LAST_KEY = "upclass.hotbar.tree.last";

/**
 * สกิลที่อยู่ช่อง 1 ตอนเริ่ม · (G2.12 เจ้าของสั่ง 25 ธ.ค.) ฟันฉับ ของ Novice (ตัวละครใหม่เป็น Novice)
 * ตัวผัง Warrior ได้ดาบกวาดแทนตอน growth แรก (syncTree) · เดิมเป็นดาบกวาด (warrior.skill1)
 */
export const DEFAULT_SKILL_ID = NOVICE_SLASH;
/** (G2.12) ยาบนแถบของผู้เล่นใหม่: ช่อง 7 ยาฟื้นพลังขวดเล็ก ช่อง 8 ยาฟื้นมานาขวดเล็ก · ยาหมด = ช่องจางแต่ยังจำไว้ */
export const DEFAULT_POTIONS: Readonly<Partial<Record<HotbarKey, string>>> = { "7": ITEM.hpPotionS, "8": ITEM.mpPotionS };
/** (G2.12) สกิลคู่ที่ใช้ท่าเดียวกัน: ผัง Warrior → ผัง Novice (เซิร์ฟเวอร์ทีม H นับดาบกวาดเป็นฟันฉับ กระแทกโล่เป็นโล่ผลัก) */
const NOVICE_OF_WARRIOR: Readonly<Record<string, string>> = { [WARRIOR_SKILL1.moveId]: NOVICE_SLASH, [WARRIOR_BASH.moveId]: NOVICE_PUSH };

export function isItemSlotKey(key: string): key is ItemSlotKey {
  return (ITEM_SLOT_KEYS as readonly string[]).includes(key);
}

export function isHotbarKey(key: string): key is HotbarKey {
  return (HOTBAR_KEYS as readonly string[]).includes(key);
}

/** ของที่กดใช้จากแถบได้: ยา และใบวาปกลับเมือง (G7.175) */
const usable = (itemTypeId: string): boolean => consumableOf(itemTypeId) !== undefined || itemTypeId === ITEM.townScroll;

/** วางของชนิดนี้ที่ช่องนี้ได้ไหม: ช่องของแถบ และของที่กดใช้ได้ (ยา ใบวาป) */
export function canAssign(key: string, itemTypeId: string | undefined): key is ItemSlotKey {
  return isItemSlotKey(key) && typeof itemTypeId === "string" && usable(itemTypeId);
}

/**
 * (เฟส 2) สกิลนี้วางบนแถบลัดได้ไหม: มีในเกมแล้ว เป็นท่ากดใช้ (ไม่ใช่ติดตัว)
 * ranks = ระดับจากเซิร์ฟเวอร์ (S2C.growth) · ยังไม่รู้ = ไม่ตัดสินเรื่องเรียนแล้วหรือยัง · รู้แล้วต้องมากกว่า 0
 */
export function isPlaceableSkill(skillId: string | undefined, ranks?: Readonly<Record<string, number>>, archer = false): boolean {
  // (G5.82) สกิล Novice (novice.*) วางได้ทุกตัวละคร · ดูว่าเรียนแล้วจาก ranks เหมือนอาชีพอื่น
  // (G5.128) ทุกอาชีพจากตารางกลาง data/class-books.ts · แถบ Archer ไม่รับสกิล Warrior แถบอื่นไม่รับสกิล Archer (แบบเดิม)
  const def = classOfSkill(skillId) === (archer ? "warrior" : "archer") ? undefined : skillOf(skillId);
  if (!def || !def.inGame || def.kind === "passive") return false;
  return ranks === undefined || (ranks[def.id] ?? 0) > 0;
}

export type ItemSlots = Partial<Record<ItemSlotKey, string>>;

/** (เฟส 2) ของในช่องหนึ่ง: ยา (รหัสของ) หรือสกิล (รหัสสกิล = รหัสท่า) */
export type HotbarEntry = { kind: "item"; id: string } | { kind: "skill"; id: string };
/** (G5.77) อาชีพที่แถบลัดต้องรู้จากเซิร์ฟเวอร์ (Archer และ Mage ที่ได้จากการเปลี่ยนอาชีพ Novice) */
export type HotbarJob = Exclude<HotbarSave["job"], "base">;

/**
 * (G5.128 เจ้าของสั่ง 30 ธ.ค. 2026) อาชีพที่เคยเปิดให้เล่นโดยแถบยังไม่รู้จัก → ชื่ออาชีพที่แถบเคยถูกจำไว้แทน
 * สกิลที่เรียนไปแล้วลงช่องว่างให้ครั้งเดียวตอนเข้าเกม · เซิร์ฟเวอร์จำแถบเป็นอาชีพนี้แล้ว = ไม่ทำอีก สกิลที่ผู้เล่นเอาออกเองจึงไม่กลับมา
 */
const FILL_ONCE: Readonly<Partial<Record<HotbarJob, HotbarSave["job"]>>> = { cleric: "mage" };

/**
 * (G5.77 แชมป์) อาชีพของแถบลัดจากสถานะและค่าเติบโตของเซิร์ฟเวอร์ ไม่ใช่ URL
 * เปลี่ยนอาชีพจาก Novice แล้วหน้าเกมโหลดใหม่ด้วย URL เดิม (?entry=1&slot=…) จึงไม่มี ?archer=1 หรือ ?mage=1
 */
export function hotbarJob(
  growth: { jobId?: string; combat?: { profile?: string } } | undefined,
  me?: { archerTrial?: boolean; mageTrial?: boolean; clericTrial?: boolean },
): HotbarJob | undefined {
  // (G5.128) Cleric ในห้องเป็น mageTrial ด้วย (ใช้ท่ายิงเวทร่วมกัน) ต้องดูก่อน Mage ไม่งั้นได้แถบของ Mage
  if (growth?.jobId === "soul-binder") return "soul-binder";
  if (growth?.jobId === "cleric" || me?.clericTrial) return "cleric";
  if (me?.archerTrial) return "archer";
  if (me?.mageTrial) return "mage";
  const job = growth?.combat?.profile === "novice" ? growth.jobId : undefined;
  return job === "archer" || job === "mage" || job === "assassin" ? job : undefined;
}
export type HotbarLayout = Partial<Record<HotbarKey, HotbarEntry>>;

/** ทำไมวางยาที่ช่องนี้ไม่ได้ (ให้ฉากเลือกข้อความ) */
export type AssignBlock = "not-usable" | "potion-keys";

/** หน้าช่องที่ HUD วาด */
export interface ItemSlotFace {
  key: ItemSlotKey;
  itemTypeId: string;
  /** จำนวนในกระเป๋าทั้งหมด (ทุกกอง) */
  count: number;
  /** ยาหมด: ช่องยังจำไว้แต่จาง */
  dim: boolean;
  cooldown: CooldownFace;
}

/** (เฟส 2) หน้าช่องสกิลที่ HUD วาด */
export interface SkillSlotFace {
  key: HotbarKey;
  skillId: string;
  /** ชื่อไทยจากตารางสกิล */
  name: string;
  /** ยังไม่ได้เรียน (ระดับ 0 หลังรีเซ็ต) = จาง กดแล้วไม่ส่ง */
  dim: boolean;
  cooldown: CooldownFace;
}

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

function defaultStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** ของชนิดนี้อยู่ช่องนี้ได้ไหม (ไม่ดูว่าเรียนแล้วหรือยัง ใช้ตอนย้าย/สลับ) */
function fits(key: HotbarKey, e: HotbarEntry): boolean {
  return e.kind === "item" ? isItemSlotKey(key) : true;
}

const sameEntry = (a: HotbarEntry | undefined, b: HotbarEntry) => a !== undefined && a.kind === b.kind && a.id === b.id;

/**
 * แถบลัดทั้งสองหน้า (ชื่อคลาสเดิมจากร้านยารอบ 2 ให้โค้ดเดิมใช้ต่อได้) · ทุกการเปลี่ยนบันทึกทันที
 * อ่าน/เขียนไม่ได้ = ใช้ได้ในหน้านี้ แต่ไม่จำ
 */
export class HotbarItems {
  private slots: HotbarLayout;
  private readonly introduced = new Set<string>();
  /** (G5.77) อาชีพจากเซิร์ฟเวอร์ ตั้งผ่าน setJob เท่านั้น · ช่องจาก ?archer=1 / ?mage=1 ไม่ใช้ */
  private job?: HotbarJob;
  get archer() { return this.slot.startsWith("archer.") || this.job === "archer"; }

  /**
   * (G5.77 แชมป์) ตัวละครที่เปลี่ยนอาชีพเป็น Archer หรือ Mage แล้ว: ใช้แถบของอาชีพนั้น
   * ช่องจาก ?archer=1 หรือ ?mage=1 (ตัวลองชุด ตัวทดลอง) ใช้แบบเดิมทุกอย่าง ไม่เปลี่ยน
   * แถบเก็บแยกที่ upclass.hotbar.job.<อาชีพ>.<ช่อง> ที่เก็บเดิม upclass.hotbar ของ Warrior และ Novice ไม่ถูกเขียนทับ
   * ครั้งแรกเริ่มจากแถบเดิม: เก็บยาทุกช่อง และสกิลของอาชีพนี้ ทิ้งสกิล Warrior ที่ใช้ไม่ได้ (เช่นดาบกวาดช่อง 1)
   * (G5.92) สกิลอาชีพเริ่ม 0: ไม่เติมสกิลลงแถบเอง ผู้เล่นลากไอคอนจากหน้าต่างสกิลลงช่องเอง (ยาที่วางไว้อยู่ต่อ)
   * ตัว ?archer=1 ยังเติมเองด้วย syncArcher แบบเดิม (ไม่ผ่าน setJob)
   * คืน true เมื่อเปลี่ยนแถบ
   */
  setJob(job: HotbarJob | undefined): boolean {
    if (!job || this.rangedSlot || this.job === job) return false;
    const carried = this.slots;
    this.job = job;
    this.introduced.clear();
    let raw: string | null | undefined;
    try {
      raw = this.storage?.getItem(this.layoutKey);
    } catch {
      raw = undefined;
    }
    if (parseObject(raw)) {
      this.slots = this.readJob(raw, job);
      return true;
    }
    const { book } = CLASS_SKILLS[job];
    const next: HotbarLayout = {};
    for (const k of HOTBAR_KEYS) {
      const e = carried[k];
      if (e && (e.kind === "item" || (book.has(e.id) && book.get(e.id)?.kind!=="passive"))) next[k] = e;
    }
    this.slots = next;
    this.save();
    return true;
  }

  // Only auto-fill once per unlock. Keep moved/removed skills and never replace a potion.
  // (G5.92 เจ้าของสั่ง 25 ธ.ค. 2026) Archer จากการเปลี่ยนอาชีพ (setJob) ไม่ได้สกิลลงแถบเอง ผู้เล่นลากจากหน้าต่างสกิลเอง
  // เติมเองเฉพาะตัวลองชุด ?archer=1 แบบเดิม
  syncArcher(ranks:Readonly<Record<string,number>>) {
    if (!this.archer || this.job === "archer" || !ranks[VOLLEY.id]) return;
    let changed = false;
    // Learnable skills outnumber the first eight slots. Try the key beside Seed first, then 9, 0 and page 2 (G2.27).
    const preferred = [VOLLEY,PIERCE,WING,TEMPEST,BRAND,RAIN,BURST,SEED,THORNS,ROOTS];
    preferred.forEach(({id},i) => {
      if (!ranks[id] || this.introduced.has(id)) return;
      if (!this.keyOfSkill(id)) {
        const eight = BAR_KEYS.slice(0, 8);
        const base = eight[i] ?? (id===ROOTS.id ? "6" : "7");
        const k = !this.slots[base] ? base : eight.reverse().find(key=>!this.slots[key]) ?? HOTBAR_KEYS.find(key=>!this.slots[key]);
        if (!k) return;
        this.slots[k] = {kind:"skill",id};
      }
      this.introduced.add(id);
      changed = true;
    });
    if (changed) this.save();
  }
  /**
   * (G5.79 แชมป์ 23 ธ.ค.) เดิม: Mage ที่เปลี่ยนอาชีพจาก Novice (setJob("mage")) ได้สกิลที่เรียนแล้ววางเองครั้งเดียวในช่องว่าง
   */
  // (G5.92 เจ้าของสั่ง 25 ธ.ค. 2026) ยกเลิกการวางเอง: สกิลอาชีพเริ่มที่ 0 ผู้เล่นลงแต้มแล้วลากไอคอนลงช่อง 1–8 เอง
  syncMage(ranks: Readonly<Record<string, number>>): boolean {
    // Only the local Mage previews use this temporary shortcut. Do not save the preview layout.
    if (import.meta.env?.DEV && typeof location !== "undefined") {
      const params = new URLSearchParams(location.search);
      const review=params.get("fireReview");
      const single=(review==="1" && params.get("port")==="2681") || (params.get("board")==="1" && params.get("port")==="2686");
      const pillar=review==="pillar" && params.get("port")==="2683";
      const earth=params.get("earth")==="1" && params.get("port")==="2685";
      const showcase=params.get("showcase")==="1" && params.get("port")==="2687";
      const elements=params.get("elements")==="1" && params.get("port")==="2684";
      if (params.get("mage")==="1" && (single || pillar || elements || earth || showcase)) {
        let changed=false;
        const spells=showcase ? ["fire.advanced","ice.advanced","lightning.advanced","earth.advanced","fire.1","ice.1","lightning.1","earth.1"] : earth ? ["earth.1","earth.2"] : elements ? ["ice.1","ice.2","lightning.1","lightning.2"] : pillar ? ["fire.1","fire.2"] : ["fire.1"];
        for(const [index,spell] of spells.entries()) {
          const key=HOTBAR_KEYS[index]!;
          const id="mage541."+spell;
          if (!ranks[id] || this.slots[key] || this.keyOfSkill(id) || this.introduced.has(id)) continue;
          this.slots[key]={kind:"skill",id};
          this.introduced.add(id);
          changed=true;
        }
        return changed;
      }
    }
    return false;
  }

  /**
   * (G2.12 แชมป์ 25 ธ.ค. เจ้าของสั่ง) แถบของผัง Novice ใช้สกิล Novice · แถบของผัง Warrior ใช้สกิล Warrior
   * tree = growth.skillTree จากเซิร์ฟเวอร์ (ไม่มี = ผังเดิม Warrior) · แถบอาชีพ Archer/Mage (setJob) ตัวลองชุด ผัง archer/mage ไม่เปลี่ยน
   * ผัง Novice: ดาบกวาด → ฟันฉับ กระแทกโล่ → โล่ผลัก ในช่องเดิม · สกิล Warrior อื่นใช้ไม่ได้ (class-locked) เอาออก
   *   ยังไม่มีฟันฉับบนแถบ = ฟันฉับลงช่องแรกที่เพิ่งว่าง (Novice เก่าที่สกิล Warrior ค้างในช่องได้ฟันฉับแทน)
   * ผัง Warrior: (G5.92) สกิล Novice ทุกท่าออกจากแถบ ช่องว่างไว้ ไม่แปลงเป็นสกิล Warrior และไม่วางดาบกวาดให้ (เดิมแปลงกลับกัน)
   * ไม่แตะยา · คืน true เมื่อแถบเปลี่ยน (บันทึกแล้ว)
   * (G2.13 หัวหน้าสั่ง) แถบเก็บต่อเบราว์เซอร์ ไม่ใช่ต่อตัวละคร: Warrior กับ Novice ในเบราว์เซอร์เดียวเคยลบสกิลของกันจนเหลือแค่คู่ที่แปลงได้
   *   ก่อนเอาสกิลของผังที่ออกไปออก: จำช่องสกิลของผังนั้นไว้ (HOTBAR_TREE_KEY ต่อผัง) · กลับเข้าผังเดิม: คืนสกิลที่จำไว้
   *   เฉพาะช่องที่ว่าง สกิลที่ยังไม่อยู่บนแถบ และเรียนแล้วตาม ranks (ไม่รู้ ranks = ไม่ดูข้อนี้) · ไม่ทับของที่ผู้เล่นวางใหม่
   *   สลับผังจริง = ผังล่าสุดที่จำไว้ (HOTBAR_TREE_LAST_KEY) ต่างจากตอนนี้ · ไม่เคยจำ (แถบก่อน G2.13) = มีสกิลของอีกผังบนแถบ
   *   สกิลที่ผู้เล่นเอาออกเองไม่กลับมาเอง (G2.20 รวมฟันฉับ โล่ผลักตอนสลับผังกลับมา: มีที่จำของ Novice แล้ว = แปลงและวางเฉพาะท่าที่จำไว้) · สกิลของอีกผังที่หลงมาในผังเดียวกัน: เอาออกและเติมลงที่จำ (ไม่ทับที่จำเดิม)
   *   ไม่มีที่จำ (เปลี่ยนอาชีพ Novice → Warrior ครั้งแรก) = แบบเดิม · ที่เก็บเสียหรือเต็ม = ใช้ได้ต่อ แค่ไม่จำ
   */
  syncTree(tree: string | undefined, ranks?: Readonly<Record<string, number>>): boolean {
    if (tree === "assassin") {
      let changed = false;
      for (const key of HOTBAR_KEYS) {
        const entry = this.slots[key];
        if (entry?.kind === "skill" && (!KNIFE_MOVES.has(entry.id) || !ranks?.[entry.id])) {
          delete this.slots[key];
          changed = true;
        }
      }
      // Keep the playtest auto-fill out of saved characters.
      if (this.job === "assassin") {
        if (changed) this.save();
        return changed;
      }
      for (const id of KNIFE_MOVES.keys()) {
        if (!ranks?.[id]) {this.introduced.delete(id);continue;}
        if (this.introduced.has(id)) continue;
        const empty=HOTBAR_KEYS.find(k=>!this.slots[k]);
        if (!this.keyOfSkill(id) && empty) {
          this.slots[empty]={kind:"skill",id};
          changed=true;
        }
        this.introduced.add(id);
      }
      if (changed) this.save();
      return changed;
    }
    if (this.job || this.rangedSlot || this.archer) return false;
    const novice = tree === "novice";
    if (!novice && tree !== undefined && tree !== "warrior") return false;
    // (G5.92 เจ้าของสั่ง 25 ธ.ค. 2026) เข้าผัง Warrior: สกิล Novice ออกจากแถบ ไม่แปลงเป็นสกิล Warrior และไม่วางดาบกวาดให้
    // (สกิลอาชีพเริ่มที่ 0 ผู้เล่นลงแต้มแล้วลากเอง) · กลับเข้าผัง Novice ยังแปลงเป็นฟันฉับ โล่ผลักแบบเดิม
    const swap: Readonly<Record<string, string>> = novice ? NOVICE_OF_WARRIOR : {};
    const foreign = (id: string) => (novice ? SKILL_BY_ID.has(id) : NOVICE_SKILL_BOOK.has(id));
    const main = NOVICE_SLASH;
    const back = novice ? "novice" : "warrior";
    const other = novice ? "warrior" : "novice";
    // (G2.20) เคยจัดแถบผัง Novice แล้ว: วางให้เฉพาะท่าที่อยู่บนแถบตอนออกจากผัง ท่าที่ผู้เล่นลากออกไม่กลับมา
    const mine = novice && this.knowsTree("novice") ? Object.values(this.readTree("novice")) : undefined;
    const wanted = (id: string) => !mine || mine.includes(id);
    const leaving: Partial<Record<HotbarKey, string>> = {};
    for (const k of HOTBAR_KEYS) {
      const e = this.slots[k];
      if (e?.kind === "skill" && foreign(e.id)) leaving[k] = e.id;
    }
    const last = this.readLastTree();
    const switched = last ? last !== back : Object.keys(leaving).length > 0;
    if (last !== back) this.writeLastTree(back);
    if (!switched && Object.keys(leaving).length === 0) return false;
    // ที่จำของผังที่ออกไป: สลับผัง = แถบตอนนี้ · ผังเดียวกัน (สกิลหลงมา) = ที่จำเดิมเติมช่องที่หลงมา
    const before = JSON.stringify(this.slots);
    const kept = switched ? {} : this.readTree(other);
    const leavingIds = new Set(Object.values(leaving));
    for (const k of Object.keys(kept) as HotbarKey[]) if (leaving[k] || leavingIds.has(kept[k]!)) delete kept[k];
    this.writeTree(other, { ...kept, ...leaving });
    const freed: HotbarKey[] = [];
    for (const k of Object.keys(leaving) as HotbarKey[]) {
      const to = swap[leaving[k]!];
      delete this.slots[k];
      if (to && wanted(to) && !this.keyOfSkill(to, barPageOf(k))) this.slots[k] = { kind: "skill", id: to };
      else freed.push(k);
    }
    // ผังที่กลับเข้ามา: ช่องเดิมของสกิลที่จำไว้ (ช่องว่างเท่านั้น) · ใช้แล้วลบที่จำ (ครั้งหน้าที่ออกจากผังนี้จำใหม่)
    if (switched) {
      const own = (id: string) => (novice ? NOVICE_SKILL_BOOK.has(id) : SKILL_BY_ID.has(id));
      for (const [k, id] of Object.entries(this.readTree(back)) as [HotbarKey, string][]) {
        if (this.slots[k] || !own(id) || this.keyOfSkill(id, barPageOf(k)) || !isPlaceableSkill(id, ranks)) continue;
        this.slots[k] = { kind: "skill", id };
      }
      this.writeTree(back, {});
    }
    const empty = freed.find((k) => !this.slots[k]);
    if (novice && empty && wanted(main) && !this.keyOfSkill(main)) this.slots[empty] = { kind: "skill", id: main };
    if (JSON.stringify(this.slots) === before) return false;
    this.save();
    return true;
  }

  /** (G2.13) ผังล่าสุดของแถบนี้ · ไม่มี/เสีย/อ่านไม่ได้ = undefined (ดูจากสกิลบนแถบแบบเดิม) */
  private readLastTree(): "warrior" | "novice" | undefined {
    try {
      const v = this.storage?.getItem(HOTBAR_TREE_LAST_KEY);
      return v === "warrior" || v === "novice" ? v : undefined;
    } catch {
      return undefined;
    }
  }

  private writeLastTree(tree: "warrior" | "novice"): void {
    try {
      this.storage?.setItem(HOTBAR_TREE_LAST_KEY, tree);
    } catch {
      // ไม่จำ: ครั้งหน้าดูจากสกิลบนแถบแบบเดิม
    }
  }

  /** (G2.20) เคยจำแถบของผังนี้ไหม ({} = เคย และไม่มีสกิล) */
  private knowsTree(tree: "warrior" | "novice"): boolean {
    try {
      return parseObject(this.storage?.getItem(HOTBAR_TREE_KEY(tree))) !== undefined;
    } catch {
      return false;
    }
  }

  /** (G2.13) ช่องสกิลที่จำไว้ของผังนี้ · ไม่มี/เสีย/อ่านไม่ได้ = ว่าง */
  private readTree(tree: "warrior" | "novice"): Partial<Record<HotbarKey, string>> {
    let data: Record<string, unknown> | undefined;
    try {
      data = parseObject(this.storage?.getItem(HOTBAR_TREE_KEY(tree)));
    } catch {
      return {};
    }
    const out: Partial<Record<HotbarKey, string>> = {};
    for (const [k, id] of Object.entries(data ?? {})) if (isHotbarKey(k) && typeof id === "string") out[k] = id;
    return out;
  }

  /** (G2.13) จำ ({} = ลบที่จำ) · เขียนไม่ได้ (โหมดส่วนตัว พื้นที่เต็ม) = ไม่จำ */
  private writeTree(tree: "warrior" | "novice", slots: Partial<Record<HotbarKey, string>>): void {
    try {
      this.storage?.setItem(HOTBAR_TREE_KEY(tree), JSON.stringify(slots));
    } catch {
      // ไม่จำ: แถบยังใช้ได้
    }
  }

  /**
   * (G2.12 แชมป์ 25 ธ.ค. หัวหน้าสั่ง) เซิร์ฟเวอร์ใส่ยาเริ่มต้น (STARTER_POTIONS) ในกระเป๋าครั้งเดียวต่อตัวละคร ทั้งตัวใหม่และตัวเดิม
   * ยาขวดเล็กแต่ละชนิดที่เห็นในกระเป๋าครั้งแรก: ลงช่องค่าเริ่มต้น (HP ช่อง 7 MP ช่อง 8) เมื่อช่องนั้นว่างและยาชนิดนั้นยังไม่อยู่บนแถบ
   * ไม่แทนของที่ผู้เล่นวางไว้ · ชนิดละครั้งเดียว (จำในเครื่องนี้) ผู้เล่นเอาออกแล้วไม่กลับมาเอง · แถบตัวลองชุด (?archer=1 ?mage=1) ไม่เติม
   * ฉากเรียกทุกเฟรมจาก updateSlots: ทำครบแล้ว = คืนทันที · คืน true เมื่อแถบเปลี่ยน (บันทึกแล้ว)
   */
  fillStarterPotions(bag: readonly { itemTypeId?: string; qty: number }[]): boolean {
    if (this.rangedSlot) return false;
    const done = (this.starterSeen ??= this.readStarterSeen());
    const todo = (Object.entries(DEFAULT_POTIONS) as [HotbarKey, string][]).filter(([, id]) => !done.has(id));
    if (todo.length === 0) return false;
    let changed = false;
    let seen = false;
    for (const [key, id] of todo) {
      if (countOf(bag, id) <= 0) continue;
      done.add(id);
      seen = true;
      if (this.slots[key] || HOTBAR_KEYS.some((k) => sameEntry(this.slots[k], { kind: "item", id }))) continue;
      this.slots[key] = { kind: "item", id };
      changed = true;
    }
    if (seen) {
      try {
        this.storage?.setItem(HOTBAR_STARTER_KEY, JSON.stringify([...done]));
      } catch {
        // เขียนไม่ได้ = จำในหน้านี้เท่านั้น
      }
    }
    if (changed) this.save();
    return changed;
  }

  // ---- (G2.26 เจ้าของสั่ง 29 ธ.ค. 2026) แถบอยู่ค่าล่าสุดเสมอ: เซิร์ฟเวอร์จำให้ทีละตัวละคร ----
  // เข้าเกมใหม่ เปลี่ยนลิงก์ เปลี่ยนเครื่อง = แถบเดิม · ที่จำในเบราว์เซอร์ยังใช้แสดงก่อนคำตอบมาถึง

  /** ผู้เล่นจัดแถบเองในหน้านี้แล้ว (ไม่ใช่ที่เกมเติมให้) */
  private touched = false;
  private room: { event?: HotbarEvent; ranks: boolean; synced: boolean; known?: SkillRanks; send?: (layout: HotbarSave) => void } = { ranks: false, synced: false };

  /** (G2.27) หน้าที่เปิดอยู่: เลขบนแป้นพิมพ์ใช้ช่องของหน้านี้ */
  private open: BarPage = 0;
  private pageTouched = false;
  get page(): BarPage {
    return this.open;
  }

  /** ผู้เล่นเลือกหน้า · คืน true เมื่อเปลี่ยน */
  setPage(page: BarPage): boolean {
    if (page === this.open) return false;
    this.open = page;
    this.pageTouched = true;
    this.savePage();
    this.sendNow();
    return true;
  }

  private savePage(): void {
    try {
      this.storage?.setItem(HOTBAR_PAGE_KEY, String(this.open));
    } catch {
      // ไม่จำ: ใช้ได้ในหน้านี้
    }
  }

  private readPage(): BarPage {
    try {
      return this.storage?.getItem(HOTBAR_PAGE_KEY) === "1" ? 1 : 0;
    } catch {
      return 0;
    }
  }

  /** ฉากต่อสายส่งแถบให้เซิร์ฟเวอร์ (ส่งหลังเซิร์ฟเวอร์ตอบแถบที่จำไว้แล้วเท่านั้น) */
  connect(send: (layout: HotbarSave) => void): void {
    this.room.send = send;
  }

  /** S2C.hotbar ตอนเข้าห้องและต่อใหม่ · คืน true เมื่อแถบเปลี่ยน */
  fromServer(event: HotbarEvent): boolean {
    this.room.event = event;
    return this.settle();
  }

  /** S2C.growth มาแล้ว (รู้อาชีพ เรียก setJob แล้ว) · ranks = ระดับสกิลตอนนี้ */
  jobKnown(ranks?: SkillRanks): boolean {
    if (ranks) this.room.known = ranks;
    if (this.room.ranks) return false;
    this.room.ranks = true;
    return this.settle();
  }

  private settle(): boolean {
    const { event, ranks, synced } = this.room;
    if (!event || !ranks) return false;
    delete this.room.event;
    const layout = synced ? undefined : cleanHotbar(event.layout);
    this.room.synced = true;
    if (!synced && this.fillOnce(layout)) return true;
    // เคยจำของอาชีพนี้ และยังไม่ได้จัดเองในหน้านี้ = ใช้ของเซิร์ฟเวอร์ · นอกนั้นส่งแถบตอนนี้ไปเก็บ
    if (!layout || layout.job !== this.saveJob || this.touched) {
      // (G2.27) ตัวละครที่เซิร์ฟเวอร์ยังไม่เคยจำแถบเริ่มหน้า 1: เลขหน้าในเบราว์เซอร์อาจเป็นของตัวละครอื่น จะเจอหน้า 2 ว่าง
      if (!synced && !layout && !this.pageTouched && this.open !== 0) {
        this.open = 0;
        this.savePage();
      }
      this.sendNow();
      return false;
    }
    if (this.pageTouched) this.sendNow();
    else if (this.open !== (layout.page ?? 0)) {
      this.open = layout.page ?? 0;
      this.savePage();
    }
    for (const id of layout.starter ?? []) (this.starterSeen ??= this.readStarterSeen()).add(id);
    const next = parseHotbar(JSON.stringify(layout.slots), this.archer) ?? {};
    // (G4.48) รีเซ็ตแล้วหลุดก่อนแถบบันทึก: สกิลในผังนี้ที่เซิร์ฟเวอร์บอกว่าระดับ 0 ไม่กลับขึ้นแถบ
    for (const [key, e] of Object.entries(next) as [HotbarKey, HotbarEntry][]) if (e.kind === "skill" && this.room.known?.[e.id] === 0) delete next[key];
    if (JSON.stringify(next) === JSON.stringify(this.entries())) return false;
    this.slots = next;
    this.save();
    return true;
  }

  /** (G5.128) สกิลที่เพิ่งลงแถบให้ย้อนหลัง · ฉากอ่านครั้งเดียวเพื่อบอกผู้เล่น */
  private filled: string[] = [];
  takeFilled(): string[] {
    const ids = this.filled;
    this.filled = [];
    return ids;
  }

  /**
   * (G5.128) เข้าเกมครั้งแรกหลังแถบรู้จักอาชีพนี้ (FILL_ONCE): ของบนแถบที่เซิร์ฟเวอร์เคยจำไว้ในชื่ออาชีพเก่า (ยา) อยู่ช่องเดิม
   * แล้วสกิลที่เรียนแล้วทุกท่าลงช่องว่างตามลำดับของอาชีพ · ไม่ทับของเดิม · ส่งแถบกลับในชื่ออาชีพนี้ ครั้งหน้าจึงใช้แถบที่จำไว้ตามปกติ
   */
  private fillOnce(layout: HotbarSave | undefined): boolean {
    const job = this.job;
    const was = job && FILL_ONCE[job];
    if (!job || !was || layout?.job === job) return false;
    if (layout?.job === was && !this.touched) {
      const own: HotbarLayout = {};
      for (const [key, e] of Object.entries(parseHotbar(JSON.stringify(layout.slots)) ?? {}) as [HotbarKey, HotbarEntry][]) {
        if (e.kind === "item" || CLASS_SKILLS[job].book.has(e.id)) own[key] = e;
      }
      this.slots = own;
      for (const id of layout.starter ?? []) (this.starterSeen ??= this.readStarterSeen()).add(id);
    }
    for (const { id } of castableSkills(job)) {
      if (!isPlaceableSkill(id, this.room.known ?? {}) || this.keyOfSkill(id)) continue;
      const key = HOTBAR_KEYS.find((k) => !this.slots[k]);
      if (!key) break;
      this.slots[key] = { kind: "skill", id };
      this.filled.push(id);
    }
    this.save();
    return true;
  }

  private get saveJob(): HotbarSave["job"] {
    return this.job ?? (this.archer ? "archer" : this.slot.startsWith("mage.") ? "mage" : this.slot.startsWith("assassin.") ? "assassin" : "base");
  }

  private sendNow(): void {
    if (!this.room?.synced) return;
    this.room.send?.({ job: this.saveJob, slots: this.entries(), starter: [...(this.starterSeen ??= this.readStarterSeen())], ...(this.open === 1 ? { page: 1 } : {}) });
  }

  /**
   * (G4.48 เจ้าของสั่ง 31 ธ.ค. 2026) รีเซ็ตแต้มแล้ว (ระดับ 1 ขึ้นไป → 0): สกิลนั้นออกจากทุกช่อง ยาอยู่ที่เดิม
   * เซิร์ฟเวอร์ต้องบอกระดับ 0 มาตรง ๆ: ข้อมูลที่ไม่มีสกิลนั้น (เช่นยังมาไม่ครบ) ไม่ทำให้แถบหาย
   * จำช่องเดิมไว้ในหน้านี้: เรียนกลับมาแล้วช่องยังว่าง = กลับช่องเดิมทุกหน้า · คืน true เมื่อแถบเปลี่ยน
   */
  forget(before: Readonly<Record<string, number>>, after: Readonly<Record<string, number>>): boolean {
    const dropped = new Set<string>();
    for (const key of HOTBAR_KEYS) {
      const e = this.slots[key];
      if (e?.kind !== "skill" || (before[e.id] ?? 0) <= 0 || after[e.id] !== 0) continue;
      this.homes.set(e.id, [...(dropped.has(e.id) ? this.homes.get(e.id)! : []), key]);
      dropped.add(e.id);
      delete this.slots[key];
    }
    if (!dropped.size) return false;
    this.touched = true;
    this.save();
    return true;
  }
  private readonly homes = new Map<string, readonly HotbarKey[]>();

  /**
   * (G5.121 เจ้าของสั่ง 29 ธ.ค. 2026) เพิ่งเรียนสกิล (ระดับ 0 → 1 ขึ้นไป): ลงช่องว่างแรกเอง · ไม่ทับของที่วางไว้
   * แทน G5.92 (25 ธ.ค. ให้ลากเอง) · เอาออกเองแล้วอัปต่อ = ไม่กลับมา · แถบเต็ม = คืนชื่อใน full ให้ฉากบอกผู้เล่น
   */
  learned(before: Readonly<Record<string, number>>, after: Readonly<Record<string, number>>): { fresh: string[]; placed: { key: HotbarKey; id: string }[]; full: string[] } {
    const fresh = Object.keys(after).filter((id) => (before[id] ?? 0) <= 0 && after[id]! > 0 && isPlaceableSkill(id, after, this.archer));
    const placed: { key: HotbarKey; id: string }[] = [];
    const full: string[] = [];
    for (const id of fresh) {
      if (this.keyOfSkill(id)) continue;
      const homes = (this.homes.get(id) ?? []).filter((k) => !this.slots[k]);
      const key = homes[0] ?? HOTBAR_KEYS.find((k) => !this.slots[k]);
      if (!key) {
        full.push(id);
        continue;
      }
      for (const k of [key, ...homes]) this.slots[k] = { kind: "skill", id };
      placed.push({ key, id });
    }
    if (placed.length) {
      this.touched = true;
      this.save();
    }
    return { fresh, placed, full };
  }

  private starterSeen?: Set<string>;

  private readStarterSeen(): Set<string> {
    try {
      const v: unknown = JSON.parse(this.storage?.getItem(HOTBAR_STARTER_KEY) ?? "[]");
      return new Set(Array.isArray(v) ? v.filter((id): id is string => typeof id === "string") : []);
    } catch {
      return new Set();
    }
  }

  constructor(
    private readonly storage: Storage | undefined = defaultStorage(),
    private readonly slot = typeof location === "undefined" ? "" : playerSlot(),
  ) {
    this.slots = this.load();
    this.open = this.readPage();
  }

  /** รหัสยาในช่อง (ช่องสกิล/ว่าง = undefined) · แบบเดิมของร้านยารอบ 2 */
  get(key: string): string | undefined {
    const e = isHotbarKey(key) ? this.slots[key] : undefined;
    return e?.kind === "item" ? e.id : undefined;
  }

  /** (เฟส 2) ของในช่อง ไม่ว่ายาหรือสกิล */
  entry(key: string): HotbarEntry | undefined {
    const e = isHotbarKey(key) ? this.slots[key] : undefined;
    return e ? { ...e } : undefined;
  }

  /** (เฟส 2) ทุกช่องที่มีของ */
  entries(): HotbarLayout {
    const out: HotbarLayout = {};
    for (const k of HOTBAR_KEYS) {
      const e = this.slots[k];
      if (e) out[k] = { ...e };
    }
    return out;
  }

  /** เฉพาะช่องยา (แบบเดิมของร้านยารอบ 2) */
  all(): ItemSlots {
    const out: ItemSlots = {};
    for (const k of ITEM_SLOT_KEYS) {
      const e = this.slots[k];
      if (e?.kind === "item") out[k] = e.id;
    }
    return out;
  }

  /** (เฟส 2) ช่องแรกที่มีสกิลนี้ · (G2.27) page = ดูเฉพาะหน้านั้น */
  keyOfSkill(skillId: string, page?: BarPage): HotbarKey | undefined {
    return HOTBAR_KEYS.find((k) => (page === undefined || barPageOf(k) === page) && sameEntry(this.slots[k], { kind: "skill", id: skillId }));
  }

  /** (G2.27) ช่องบนหน้าที่เปิดอยู่ของปุ่มเลขนี้ */
  slotOfKey(key: BarKey): HotbarKey {
    return barSlot(this.open, key);
  }

  /** ของชิ้นนี้อยู่ได้หน้าละช่อง: เหลือเฉพาะช่อง keep ของหน้านั้น */
  private onlyAt(keep: HotbarKey): void {
    const e = this.slots[keep];
    if (e) for (const k of HOTBAR_KEYS) if (k !== keep && barPageOf(k) === barPageOf(keep) && sameEntry(this.slots[k], e)) delete this.slots[k];
  }

  /** วางยาที่ช่องนี้ไม่ได้เพราะอะไร · undefined = วางได้ */
  assignBlock(key: string, itemTypeId: string | undefined): AssignBlock | undefined {
    if (typeof itemTypeId !== "string" || !usable(itemTypeId)) return "not-usable";
    if (!isItemSlotKey(key)) return "potion-keys";
    return undefined;
  }

  /** วางยาที่ช่อง · วางไม่ได้ = false ไม่เปลี่ยนอะไร · ชนิดเดียวกันอยู่ช่องอื่นอยู่แล้ว = ย้ายมาช่องนี้ · ทับของเดิมในช่อง */
  assign(key: string, itemTypeId: string): boolean {
    if (this.assignBlock(key, itemTypeId) !== undefined || !isItemSlotKey(key)) return false;
    this.slots[key] = { kind: "item", id: itemTypeId };
    this.onlyAt(key);
    this.touched = true;
    this.save();
    return true;
  }

  /**
   * (เฟส 2) วางสกิลที่ช่อง (ลากจากหน้าต่างสกิล หรือ hook ทดสอบ) · สกิลนี้อยู่ช่องอื่น = ย้ายมา
   * ทับยาหรือสกิลอื่นในช่องได้ · ranks ดูหัวข้อ isPlaceableSkill
   */
  placeSkill(key: string, skillId: string, ranks?: Readonly<Record<string, number>>): boolean {
    if (!isHotbarKey(key) || !isPlaceableSkill(skillId, ranks, this.archer)) return false;
    const e: HotbarEntry = { kind: "skill", id: skillId };
    if (sameEntry(this.slots[key], e)) return true;
    this.slots[key] = e;
    this.onlyAt(key);
    this.touched = true;
    this.save();
    return true;
  }

  /** ย้ายของจากช่อง from ไปช่อง to · ช่อง to มีของอยู่ = สลับกัน · ยาและสกิลอยู่ได้ทุกช่อง 1–8 */
  move(from: string, to: string): boolean {
    if (!isHotbarKey(from) || !isHotbarKey(to) || from === to) return false;
    const moving = this.slots[from];
    if (!moving) return false;
    const other = this.slots[to];
    if (!fits(to, moving) || (other && !fits(from, other))) return false;
    this.slots[to] = moving;
    if (other) this.slots[from] = other;
    else delete this.slots[from];
    this.onlyAt(to);
    this.onlyAt(from);
    this.touched = true;
    this.save();
    return true;
  }

  /** เอาของออกจากช่อง (ยาหรือสกิล ทุกอาชีพ · G2.20) */
  clear(key: string): boolean {
    if (!isHotbarKey(key)) return false;
    if (!this.slots[key]) return false;
    delete this.slots[key];
    this.touched = true;
    this.save();
    return true;
  }

  /**
   * หน้าช่องยาทุกช่องที่มียา · คูลดาวน์ตามกลุ่ม (ยา HP ทุกขนาดใช้ร่วมกัน)
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) readyAt ส่งเป็นฟังก์ชันต่อชนิดได้ (ยา MP กลุ่ม "mp" แยกจากยา HP) · ตัวเลขเดียว = ทุกช่องเท่ากัน (แบบเดิม)
   */
  faces(bag: readonly { itemTypeId?: string; qty: number }[], serverNow: number, readyAt: number | ((itemTypeId: string) => number)): ItemSlotFace[] {
    return ITEM_SLOT_KEYS.flatMap((key) => {
      const itemTypeId = this.get(key);
      if (!itemTypeId) return [];
      const count = countOf(bag, itemTypeId);
      const total = consumableOf(itemTypeId)?.cooldownMs ?? 0;
      const ready = typeof readyAt === "function" ? readyAt(itemTypeId) : readyAt;
      return [{ key, itemTypeId, count, dim: count <= 0, cooldown: cooldownFace(ready - serverNow, total) }];
    });
  }

  /** (เฟส 2) หน้าช่องสกิลทุกช่องที่มีสกิล · cooldownOf = คูลดาวน์ของสกิลนั้นตอนนี้ */
  skillFaces(cooldownOf: (skillId: string) => CooldownFace, ranks?: Readonly<Record<string, number>>): SkillSlotFace[] {
    return HOTBAR_KEYS.flatMap((key) => {
      const e = this.slots[key];
      if (e?.kind !== "skill") return [];
      const name = skillOf(e.id)?.name ?? e.id;
      return [{ key, skillId: e.id, name, dim: ranks !== undefined && (ranks[e.id] ?? 0) <= 0, cooldown: cooldownOf(e.id) }];
    });
  }

  private get rangedSlot() { return /^(mage|archer)\./.test(this.slot); }

  private get layoutKey() {
    if (this.job) return `${HOTBAR_LAYOUT_KEY}.job.${this.job}.${this.slot || "main.default"}`;
    return this.rangedSlot || this.slot.startsWith("assassin.") ? HOTBAR_LAYOUT_KEY + "." + this.slot : HOTBAR_LAYOUT_KEY;
  }

  /** สกิลที่เคยลงแถบเองแล้ว (เฉพาะของอาชีพนี้) · แถบที่บันทึกก่อนมีช่องนี้ = ว่าง */
  private readIntroduced(raw: string | null | undefined, book: ReadonlyMap<string, unknown>): void {
    const seen = parseObject(raw)?.introduced;
    if (Array.isArray(seen)) for (const id of seen) {
      if (typeof id === "string" && book.has(id)) this.introduced.add(id);
    }
  }

  /** (G5.79 G5.128) แถบของอาชีพที่บันทึกไว้ในเครื่องนี้ · แถบเก่าก่อน G5.79 ไม่มี introduced ยังอ่านได้ */
  private readJob(raw: string | null | undefined, job: HotbarJob): HotbarLayout {
    this.readIntroduced(raw, CLASS_SKILLS[job].book);
    return parseHotbar(raw, job === "archer") ?? {};
  }

  private load(): HotbarLayout {
    let raw: string | null | undefined;
    let old: string | null | undefined;
    try {
      raw = this.storage?.getItem(this.layoutKey);
      if (this.slot.startsWith("assassin.")) {
        this.readIntroduced(raw, CLASS_SKILLS.assassin.book);
        return parseHotbar(raw) ?? defaultHotbar(undefined);
      }
      if (this.archer) return this.readJob(raw, "archer");
      if (this.rangedSlot) return parseHotbar(raw) ?? {};
      if (raw === null || raw === undefined) old = this.storage?.getItem(HOTBAR_ITEMS_KEY);
    } catch {
      return this.rangedSlot ? {} : defaultHotbar(undefined);
    }
    return parseHotbar(raw) ?? defaultHotbar(old);
  }

  private save(): void {
    this.sendNow();
    try {
      const remember = this.slot.startsWith("assassin.") || this.archer || !!this.job;
      this.storage?.setItem(this.layoutKey, JSON.stringify(remember ? {...this.slots,introduced:[...this.introduced]} : this.slots));
    } catch {
      // เขียนไม่ได้ (โหมดส่วนตัว พื้นที่เต็ม) = ใช้ได้ในหน้านี้ แต่ไม่จำ
    }
  }
}

/** อ่านค่าที่บันทึกไว้แบบเดิม (ร้านยารอบ 2) · ช่องหรือของที่ใส่ไม่ได้ (เช่นรหัสเก่า) ทิ้งไป */
export function parseItemSlots(raw: string | null | undefined): ItemSlots {
  const data = parseObject(raw);
  if (!data) return {};
  const out: ItemSlots = {};
  for (const key of OLD_ITEM_SLOT_KEYS) {
    const v = data[key];
    if (typeof v === "string" && canAssign(key, v)) out[key] = v;
  }
  return out;
}

/**
 * (เฟส 2) ค่าเริ่มต้น: ช่อง 1 = สกิลเริ่มต้น + ยาจากที่เก็บเดิม (ที่เก็บเดิมมีแค่ช่อง 3–7)
 * (G2.12) ผู้เล่นใหม่จริง (ไม่มีที่เก็บเดิมเลย) ได้ยาขวดเล็กช่อง 7 และ 8 ด้วย · ผู้เล่นเก่าที่ย้ายจากที่เก็บเดิมได้ยาที่ตัวเองวางไว้เท่านั้น
 */
export function defaultHotbar(oldItemsRaw: string | null | undefined): HotbarLayout {
  const out: HotbarLayout = { "1": { kind: "skill", id: DEFAULT_SKILL_ID } };
  for (const [key, id] of Object.entries(parseItemSlots(oldItemsRaw)) as [ItemSlotKey, string][]) out[key] = { kind: "item", id };
  if (oldItemsRaw === null || oldItemsRaw === undefined) {
    for (const [key, id] of Object.entries(DEFAULT_POTIONS) as [HotbarKey, string][]) out[key] ??= { kind: "item", id };
  }
  return out;
}

/**
 * (เฟส 2) อ่านที่เก็บใหม่ · อ่านไม่ออกเลย = undefined (ใช้ค่าเริ่มต้นแทน)
 * ช่องผิด ของที่อยู่ช่องนั้นไม่ได้ สกิลที่วางไม่ได้ และของซ้ำ (เก็บช่องแรก) ทิ้งไป
 */
export function parseHotbar(raw: string | null | undefined, archer = false): HotbarLayout | undefined {
  const data = parseObject(raw);
  if (!data) return undefined;
  const out: HotbarLayout = {};
  const seen = new Set<string>();
  for (const key of HOTBAR_KEYS) {
    const v = data[key];
    if (typeof v !== "object" || v === null) continue;
    const { kind, id } = v as { kind?: unknown; id?: unknown };
    if (typeof id !== "string") continue;
    const ok = kind === "item" ? canAssign(key, id) : kind === "skill" ? isPlaceableSkill(id,undefined,archer) : false;
    const once = `${barPageOf(key)}:${kind}:${id}`;
    if (!ok || seen.has(once)) continue;
    seen.add(once);
    out[key] = { kind, id } as HotbarEntry;
  }
  return out;
}

function parseObject(raw: string | null | undefined): Record<string, unknown> | undefined {
  if (!raw) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  return typeof data === "object" && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : undefined;
}
