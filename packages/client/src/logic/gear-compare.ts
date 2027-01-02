// (G7.129 · แชมป์ 27 ธ.ค. เจ้าของสั่ง) ชี้อุปกรณ์แล้วเทียบกับชิ้นที่ใส่อยู่: ตัวตัดสินว่าชิ้นไหนดีกว่า
// ไม่บวกตัวเลขบนไอเทมเอง: ถอดชิ้นเดิม ใส่ชิ้นที่ชี้ แล้วคิดค่าพลังของตัวละครใหม่ทั้งตัวด้วยสูตรเดียวกับเซิร์ฟเวอร์
//   activeGearTotals (ของที่อาชีพนี้ใช้ได้ ตีบวก ออปชั่น โบนัสเซต) → stat-preview.ts combatWithGear (noviceCombat)
// - ไม่มีค่าไหนลดและมีค่าที่เพิ่ม = ดีกว่า · กลับกัน = ด้อยกว่า
// - มีทั้งเพิ่มและลด: % พลังตี + % ความทน ห่างเกิน 2 = ดีกว่า/ด้อยกว่าโดยรวม · ไม่เกิน = เด่นคนละด้าน
// - ค่าที่เซิร์ฟเวอร์ยังไม่ใช้ (novice-live.ts) ไม่ใช้ตัดสิน และแถวนั้นบอกว่า "ยังไม่มีผล"
// ไม่มีไอเทมถือสองมือในเกม (HAND_RULES ใน data/equipment.ts: ชิ้นหนึ่งใช้ช่องเดียว) จึงเปลี่ยนทีละช่อง
// (G7.205) เครื่องประดับมี 2 ช่อง: เทียบกับชิ้นที่จะถูกแทนจริง (accessorySlot) แล้วส่งช่องนั้นไปกับคำขอสวม
// ตรรกะล้วน (ไม่มี DOM) · วาดที่ ui/item-compare-view.ts · คิดตอนชี้ และครั้งเดียวต่อชิ้นสำหรับเครื่องหมาย ▲
import { SIGHT, sightBonus } from "@upclass/shared/data/archer.ts";
import { activeEquipment, equipmentOf, holdsBow, isAccessorySlot, type AccessorySlot, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import { SETS } from "@upclass/shared/data/field-catalog.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { CombatStatsView } from "@upclass/shared/rules/derived-stats.ts";
import { activeGearTotals, emptyGearTotals, gearCombat, type GearTotals, type WornGear } from "@upclass/shared/rules/gear-stats.ts";
import { gearSets, type SetKey } from "@upclass/shared/rules/gear-sets.ts";
import { accessorySlotFor, offence, powerOf, toughness } from "@upclass/shared/rules/gear-power.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import { equipStateOf } from "./equip.ts";
import type { ItemCardLine } from "./item-card.ts";
import { noviceLive, noviceOptionLive } from "./novice-live.ts";
import { combatWithGear, previewInSync, signed, type PreviewSource } from "./stat-preview.ts";
import { TH } from "./text-th.ts";

/** ของที่สวมอยู่หนึ่งช่อง (EquippedLine) */
export interface CompareWorn extends WornGear {
  stackId?: string;
  name: string;
}

export interface CompareContext {
  equipped: readonly CompareWorn[];
  equipmentClass?: EquipmentClass;
  level?: number;
  /** ค่าพลังจากเซิร์ฟเวอร์ · ยังไม่มา = เทียบได้แค่ค่าบนชิ้น ไม่ตัดสิน */
  source?: Omit<PreviewSource, "gear"> & { sightDex?: number };
}

export type RowTone = "up" | "down" | "same" | "off";
export interface CompareRow {
  key: string;
  label: string;
  /** "–" = ชิ้นนี้ไม่มีค่านี้ */
  left: string;
  right: string;
  chip: { text: string; tone: RowTone };
}

export type VerdictKind = "better" | "worse" | "better-overall" | "worse-overall" | "mixed" | "same";
export interface Verdict {
  kind: VerdictKind;
  tone: "up" | "down" | "mixed" | "same";
  /** "▲ ดีกว่าที่ใส่อยู่": มีสัญลักษณ์และคำเสมอ ไม่ใช้สีอย่างเดียว */
  title: string;
  /** ค่าของตัวละครที่เปลี่ยนจริง รวมไม่เกิน 4 ค่า */
  gains: string[];
  losses: string[];
}

export interface GearCompare {
  slot: string;
  /** ไม่มี = ช่องนี้ยังไม่ได้ใส่อะไร */
  worn?: CompareWorn;
  /** ชิ้นที่ใส่อยู่เป็นของอาชีพอื่น (เซิร์ฟเวอร์ไม่นับค่า) */
  wornInactive: boolean;
  rows: CompareRow[];
  verdict?: Verdict;
  /** โบนัสเซตที่ได้หรือเสีย */
  sets: { text: string; tone: "up" | "down" }[];
  /** เลเวลยังไม่ถึง: "ใส่ได้ที่ Lv. 10" */
  levelNote?: string;
}

const T = TH.compare;
/** พลังตี + ความทนห่างกันเกินนี้ (%) ถึงบอกว่าดีกว่าหรือด้อยกว่าโดยรวม */
export const OVERALL_MARGIN = 2;
export const MAX_CHANGES = 4;

type ValueKey = keyof typeof T.values;
type Values = Partial<Record<ValueKey, number>>;
/** ค่าที่ขึ้นก่อนเสมอ แล้วจึงเป็นค่าที่เปลี่ยนมากที่สุดที่เหลือ */
const MAIN: readonly ValueKey[] = ["atk", "matk", "maxHp", "def"];
const COMBAT: readonly ValueKey[] = ["atk", "matk", "maxHp", "def", "mdef", "maxMp", "critPct", "critDamagePct", "attackSpeedPct", "dodgePct", "penetrationPct", "magicPenetrationPct", "castSpeedPct"];
const BONUS = ["damage", "guard", "break"] as const;
const PCT = new Set<ValueKey>(["critPct", "critDamagePct", "attackSpeedPct", "dodgePct", "penetrationPct", "magicPenetrationPct", "castSpeedPct", ...BONUS]);
const round = (n: number): number => Math.round(n * 100) / 100;

/** ตีด้วยพลังโจมตีเวท: Mage และ Cleric (G7.156 เดิม Cleric ถูกเทียบด้วยพลังโจมตี ไม้เท้าที่แรงกว่าจึงไม่บอกว่าดีกว่า) */
const isMage = (ctx: CompareContext): boolean => {
  if (ctx.source?.combat.profile !== "novice") return ctx.equipmentClass === "mage";
  const job = noviceClassOf(ctx.source.jobId);
  return job === "mage" || job === "cleric";
};

/** ค่าของตัวละครที่มีผลในเกมจริงกับอาชีพนี้ */
function liveValues(combat: CombatStatsView, gear: GearTotals, mage: boolean): Values {
  const novice = combat.profile === "novice";
  const out: Values = {};
  for (const k of COMBAT) {
    const v = combat[k as keyof CombatStatsView];
    if (typeof v !== "number" || k === (mage ? "atk" : "matk") || k === (mage ? "penetrationPct" : "magicPenetrationPct") || (novice ? !noviceLive(k) : k === "mdef")) continue;
    out[k] = v;
  }
  for (const k of BONUS) if (!novice || noviceOptionLive(k)) out[k] = (gear.bonus?.[k] ?? 0) / 100;
  return out;
}

const gainPct = (after: number, before: number): number => (before > 0 ? (after / before - 1) * 100 : 0);

interface Change { key: ValueKey; delta: number; size: number }

/** ไม่เกิน 4 ค่า: โจมตี เลือด ป้องกัน แล้วค่าที่เปลี่ยนมากสุด · มีทั้งได้และเสีย = เห็นทั้งสองฝั่งเสมอ */
function pickChanges(all: readonly Change[]): Change[] {
  const main = MAIN.flatMap((k) => all.filter((c) => c.key === k));
  const rest = all.filter((c) => !MAIN.includes(c.key)).sort((a, b) => b.size - a.size);
  const order = [...main, ...rest];
  const shown = order.slice(0, MAX_CHANGES);
  for (const side of [-1, 1]) {
    const first = order.find((c) => Math.sign(c.delta) === side);
    if (first && !shown.includes(first)) shown[shown.length - 1] = first;
  }
  return shown;
}

const changeText = (c: Change): string => `${T.values[c.key]} ${signed(c.delta)}${PCT.has(c.key) ? "%" : ""}`;

const TITLES: Record<VerdictKind, { tone: Verdict["tone"]; title: string }> = {
  better: { tone: "up", title: T.better },
  worse: { tone: "down", title: T.worse },
  "better-overall": { tone: "up", title: T.betterOverall },
  "worse-overall": { tone: "down", title: T.worseOverall },
  mixed: { tone: "mixed", title: T.mixed },
  same: { tone: "same", title: T.same },
};

export function judge(before: Values, after: Values, level: number, empty = false): Verdict {
  const all: Change[] = [];
  for (const key of Object.keys(after) as ValueKey[]) {
    const from = before[key] ?? 0, delta = round(after[key]! - from);
    if (delta) all.push({ key, delta, size: Math.abs(PCT.has(key) ? delta : gainPct(from + delta, from) || delta) });
  }
  const up = all.some((c) => c.delta > 0), down = all.some((c) => c.delta < 0);
  let kind: VerdictKind = "same";
  if (up && down) {
    const score = gainPct(offence(after, level), offence(before, level)) + gainPct(toughness(after), toughness(before));
    kind = score > OVERALL_MARGIN ? "better-overall" : score < -OVERALL_MARGIN ? "worse-overall" : "mixed";
  } else if (up || down) kind = up ? "better" : "worse";
  const shown = pickChanges(all);
  return {
    kind,
    ...TITLES[kind],
    ...(empty ? { title: kind === "better" ? T.betterThanNone : kind === "same" ? T.sameAsNone : TITLES[kind].title } : {}),
    gains: shown.filter((c) => c.delta > 0).map(changeText),
    losses: shown.filter((c) => c.delta < 0).map(changeText),
  };
}

/**
 * ค่าที่ชิ้นเดียวให้ (ตีบวก ออปชั่น และพลังเฉพาะของเครื่องประดับ G7.195) จากฟังก์ชันเดียวกับเซิร์ฟเวอร์
 * ชิ้นเดียวไม่มีทางครบขั้นของเซต โบนัสเซตจึงไม่ปนมาในแถว
 */
function pieceTotals(line: { itemTypeId?: string; quality?: WornGear["quality"]; forgeLevel?: number } | undefined, role: EquipmentClass): GearTotals {
  const slot = line?.itemTypeId && equipmentOf(line.itemTypeId)?.slot;
  if (!line?.itemTypeId || !slot) return emptyGearTotals();
  return activeGearTotals([{ slot, itemTypeId: line.itemTypeId, ...(line.quality ? { quality: line.quality } : {}), ...(line.forgeLevel ? { forgeLevel: line.forgeLevel } : {}) }], role);
}

const ROW_BONUS = ["crit", "damage", "break", "guard"] as const;
/** แถวเดียวกันลำดับเดียวกันสองฝั่ง · เฉพาะค่าที่มีอย่างน้อยหนึ่งชิ้น */
function compareRows(left: GearTotals, right: GearTotals, novice: boolean): CompareRow[] {
  const rows: CompareRow[] = [];
  const add = (key: string, label: string, a: number, b: number, unit = "", live = true): void => {
    if (!a && !b) return;
    const text = (n: number): string => (n ? `${round(n)}${unit}` : T.none);
    const delta = round(b - a);
    const chip: CompareRow["chip"] = !delta ? { text: T.equal, tone: "same" }
      : !live ? { text: T.pending, tone: "off" }
      : { text: `${delta > 0 ? "▲" : "▼"} ${Math.abs(delta)}${unit}`, tone: delta > 0 ? "up" : "down" };
    rows.push({ key, label, left: text(a), right: text(b), chip });
  };
  for (const k of ["atk", "matk", "def", "mdef", "hp", "mp"] as const) add(k, T.rows[k], left[k], right[k], "", k !== "mdef" || !novice || noviceLive("mdef"));
  for (const id of STAT_IDS) add(id, id.toUpperCase(), left.stats[id], right.stats[id]);
  for (const k of ROW_BONUS) add(k, T.rows[k], (left.bonus?.[k] ?? 0) / 100, (right.bonus?.[k] ?? 0) / 100, "%", !novice || noviceOptionLive(k));
  return rows;
}

/** โบนัสเซตที่ให้อยู่: เซตไหน ครบกี่ชิ้น (ขั้นสูงสุดที่ถึง) */
function setNow(worn: readonly WornGear[], role: EquipmentClass): { key: SetKey; tier: number } | undefined {
  const s = gearSets(worn, "maple", role);
  if (!s.active) return undefined;
  return { key: s.active, tier: Math.max(...SETS[s.active].tiers.filter((t) => s.counts[s.active!] >= t.count).map((t) => t.count)) };
}

function setChange(before: ReturnType<typeof setNow>, after: ReturnType<typeof setNow>): GearCompare["sets"] {
  const out: GearCompare["sets"] = [];
  if (before && before.key !== after?.key) out.push({ text: T.setLost(SETS[before.key].name), tone: "down" });
  if (after && after.key !== before?.key) out.push({ text: T.setGained(SETS[after.key].name, after.tier), tone: "up" });
  if (before && after && before.key === after.key && before.tier !== after.tier) {
    out.push(after.tier > before.tier ? { text: T.setGained(SETS[after.key].name, after.tier), tone: "up" } : { text: T.setDropped(SETS[after.key].name, after.tier), tone: "down" });
  }
  return out;
}

export type CompareLine = ItemCardLine & { stackId?: string };

/** ตัวเทียบของชุดที่ใส่อยู่ตอนนี้ · สร้างใหม่เมื่อของที่สวม เลเวล อาชีพ หรือสเตตัสเปลี่ยน (compareKey) */
export class GearComparer {
  private readonly role: EquipmentClass;
  private readonly mage: boolean;
  private readonly marks = new Map<string, boolean>();
  private base: { totals: GearTotals; values?: Values; set: ReturnType<typeof setNow> } | undefined;

  constructor(private readonly ctx: CompareContext) {
    this.role = ctx.equipmentClass ?? "warrior";
    this.mage = isMage(ctx);
  }

  /** ค่าตอนนี้ · values ไม่มี = ค่าในเครื่องยังไม่ตรงกับเซิร์ฟเวอร์ (ข้อมูลเพิ่งเปลี่ยน) จึงไม่ตัดสิน */
  private now(): NonNullable<GearComparer["base"]> {
    if (this.base) return this.base;
    const { source, equipped } = this.ctx;
    const totals = activeGearTotals(equipped, this.role);
    const synced = !!source?.combat.live && previewInSync({ ...source, gear: gearCombat(totals) });
    return (this.base = { totals, set: setNow(equipped, this.role), ...(synced ? { values: liveValues(source.combat, totals, this.mage) } : {}) });
  }

  /**
   * เทียบชิ้นที่ชี้กับชิ้นที่ใส่อยู่ในช่องเดียวกัน
   * undefined = กล่องเดียวแบบเดิม: ไม่ใช่อุปกรณ์ · อาชีพนี้ใส่ไม่ได้ · ยังไม่รู้อาชีพ · ชี้ชิ้นที่ใส่อยู่เอง
   */
  compare(line: CompareLine): GearCompare | undefined {
    const { ctx, role } = this;
    if (!ctx.equipmentClass) return undefined;
    const eq = equipStateOf(line.itemTypeId, ctx.level, role, !!line.quality);
    if (eq.kind !== "ok" && eq.kind !== "low") return undefined;
    if (ctx.equipped.some((e) => (line.stackId && line.stackId === e.stackId) || (line.quality && line.quality.instanceId === e.quality?.instanceId))) return undefined;
    const slot = this.accessorySlot(line) ?? eq.slot;
    const worn = ctx.equipped.find((e) => e.slot === slot);
    const wornInactive = !!worn && !activeEquipment(slot, worn.itemTypeId, role);
    const next: WornGear[] = [
      ...ctx.equipped.filter((e) => e.slot !== slot),
      { slot, itemTypeId: line.itemTypeId!, ...(line.quality ? { quality: line.quality } : {}), ...(line.forgeLevel ? { forgeLevel: line.forgeLevel } : {}) },
    ];
    const base = this.now();
    const verdict = base.values && judge(base.values, this.valuesWith(next, slot), ctx.source!.level, !worn || wornInactive);
    return {
      slot,
      ...(worn ? { worn } : {}),
      wornInactive,
      rows: compareRows(pieceTotals(wornInactive ? undefined : worn, role), pieceTotals(line, role), ctx.source?.combat.profile === "novice"),
      ...(verdict ? { verdict } : {}),
      sets: setChange(base.set, setNow(next, role)),
      ...(eq.kind === "low" ? { levelNote: T.level(eq.minLevel) } : {}),
    };
  }

  /** (G7.205) ช่องที่เครื่องประดับชิ้นนี้จะลง กติกาเดียวกับเซิร์ฟเวอร์ · ของอย่างอื่น = undefined */
  accessorySlot(line: CompareLine): AccessorySlot | undefined {
    const { itemTypeId, quality } = line, { source } = this.ctx;
    if (!itemTypeId || !isAccessorySlot(equipmentOf(itemTypeId)?.slot)) return undefined;
    return accessorySlotFor(this.ctx.equipped, { itemTypeId, quality }, (worn) => (source?.combat.live ? powerOf(this.valuesWith(worn, "accessory-1"), source.level) : [0, 0]));
  }

  /** ค่าของตัวละครเมื่อเปลี่ยนของในช่อง slot จนสวมชุด next */
  private valuesWith(next: readonly WornGear[], slot: string): Values {
    const source = this.ctx.source!, from = this.now().totals;
    const to = activeGearTotals(next, this.role);
    const stats = { ...source.stats };
    for (const id of STAT_IDS) stats[id] += to.stats[id] - from.stats[id];
    // เนตรเวหา (Archer ทาง Novice): DEX นับเมื่อถือธนูเท่านั้น (room-growth.ts sightDex)
    if (slot === "right-hand" && this.role === "archer" && source.combat.profile === "novice") {
      const bow = next.find((w) => w.slot === slot)?.itemTypeId;
      stats.dex += (holdsBow(bow, this.role) ? sightBonus(source.skillRanks[SIGHT.id] ?? 0) : 0) - (source.sightDex ?? 0);
    }
    return liveValues(combatWithGear(source, stats, to), to, this.mage);
  }

  /** เครื่องหมาย ▲ ในรายการของ: ใส่ได้ตอนนี้ และดีกว่าที่ใส่อยู่ (คิดครั้งเดียวต่อชิ้น) */
  upgrade(line: CompareLine | undefined): boolean {
    if (!line?.itemTypeId) return false;
    const key = `${line.itemTypeId}|${line.forgeLevel ?? 0}|${line.quality?.instanceId ?? ""}`;
    let on = this.marks.get(key);
    if (on === undefined) {
      const c = this.compare(line);
      on = !!c && !c.levelNote && c.verdict?.tone === "up";
      this.marks.set(key, on);
    }
    return on;
  }
}

/** ข้อมูลที่ทำให้ผลเทียบเปลี่ยน · เท่าเดิม = ใช้ตัวเทียบเดิม (มานาและ EXP ที่เปลี่ยนบ่อยไม่อยู่ในนี้) */
export function compareKey(ctx: CompareContext): string {
  const s = ctx.source;
  return JSON.stringify([
    ctx.level, ctx.equipmentClass,
    ctx.equipped.map((e) => [e.slot, e.itemTypeId, e.forgeLevel ?? 0, e.quality?.instanceId ?? "", e.stackId ?? ""]),
    s && [s.level, s.jobId, s.stats, s.skillRanks, s.combat, s.sightDex ?? 0],
  ]);
}
