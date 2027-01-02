import { FIELD_GEAR } from "./field-catalog.ts";
import { ACCESSORY_GRADES, OPTION_VALUE_WEIGHTS, OPTION_VALUES, OPTION_WEIGHTS, accessoryOf, optionFactor } from "./accessories.ts";
// G7.83. G7.24 normal meadow sources. Rime Lion and accessories use all five tiers.
// (G7.193) Accessories roll all five in rollAccessoryQuality. Names and colours are those of data/Item/gear-quality-v1/rules.json.
import { ITEM } from "./items.ts";
import { classHatRole, equipmentOf } from "./equipment.ts";
import { MEADOW_ATTRIBUTES } from "./training.ts";

export const MEADOW_GRADES = {
  common: { name: "ธรรมดา", color: "#dbe1eb", count: 0 },
  uncommon: { name: "ดี", color: "#72df94", count: 1 },
  rare: { name: "หายาก", color: "#69baff", count: 2 },
  epic: { name: "ยอดเยี่ยม", color: "#c18cff", count: 3 },
  legendary: { name: "ตำนาน", color: "#ffb748", count: 3 },
} as const;
export const OPTIONS = {
  hp: { name: "HP สูงสุด", unit: "", values: [4, 6, 8] },
  mp: { name: "MP สูงสุด", unit: "", values: [3, 4, 5] },
  damage: { name: "ดาเมจ", unit: "bp", values: [35, 55, 75] },
  crit: { name: "โอกาสคริติคอล", unit: "bp", values: [25, 40, 55] },
  break: { name: "ลดโล่มอนเพิ่ม", unit: "bp", values: [60, 90, 120] },
  guard: { name: "ลดดาเมจที่ได้รับ", unit: "bp", values: [20, 30, 40] },
} as const;
export const CAPS = {
  hp: 100,
  mp: 65,
  damage: 500,
  crit: 400,
  break: 650,
  guard: 300,
} as const;
const weights = {
  "right-hand": { damage: 35, crit: 30, break: 25, mp: 10 },
  "left-hand": { hp: 35, guard: 35, break: 20, mp: 10 },
  body: { hp: 40, guard: 30, mp: 20, damage: 10 },
  legs: { hp: 30, crit: 30, guard: 20, mp: 20 },
  head: { mp: 30, hp: 30, crit: 25, damage: 15 },
} as const;
type OptionId = keyof typeof OPTIONS;
export type Grade = keyof typeof MEADOW_GRADES;
export interface Quality {
  version: 1;
  instanceId: string;
  grade: Grade;
  options: { id: OptionId; value: number }[];
}

export const mainWeapon = (id: string) => id === ITEM.trackerSword || id === ITEM.acornBow || id === ITEM.leafStaff;
const forest = new Map<string, typeof FIELD_GEAR[number]>(FIELD_GEAR.map(i=>[i.id,i]));
export const meadowLevel = (id: string) => forest.get(id)?.level ?? (classHatRole(id) || equipmentOf(id)?.hand ? 10 : 5);
export function optionText(o: Quality["options"][number]) {
  const def = OPTIONS[o.id];
  return def.name + " +" + (def.unit === "bp" ? o.value / 100 + "%" : o.value);
}

function draw(weights: number[], rng: () => number) {
  let cursor = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) if ((cursor -= weights[i]!) < 0) return i;
  throw new RangeError("Invalid quality roll");
}

/**
 * (G7.193) One roll for the 31 accessories of the register, undefined for everything else.
 * The first draw picks the grade. Each option then uses two draws: which one (never the same twice), and small, middle or large.
 * The orange power is not part of the result: rules/gear-stats.ts reads it from the grade. Pieces saved earlier are never rolled again.
 */
export function rollAccessoryQuality(itemTypeId: string, instanceId: string, rng: () => number): Quality | undefined {
  const def = accessoryOf(itemTypeId);
  if (!def) return;
  const grade = ACCESSORY_GRADES[draw(ACCESSORY_GRADES.map((g) => g.weight), rng)]!;
  const pool = Object.entries(OPTION_WEIGHTS[def.category]) as [OptionId, number][];
  const factor = optionFactor(def.level);
  const options: Quality["options"] = [];
  for (let i = 0; i < grade.options; i++) {
    const [id] = pool.splice(draw(pool.map(([, w]) => w), rng), 1)[0]!;
    options.push({ id, value: Math.round(OPTION_VALUES[id]![draw([...OPTION_VALUE_WEIGHTS], rng)]! * factor) });
  }
  return { version: 1, instanceId, grade: grade.id, options };
}

// Called on the server after one item has won. A bow is held on the left but rolls weapon options.
export function rollMeadowQuality(itemTypeId: string, instanceId: string, rng: () => number): Quality | undefined {
  if (!Object.hasOwn(MEADOW_ATTRIBUTES, itemTypeId)) return;
  return rollQuality(itemTypeId,instanceId,rng,mainWeapon(itemTypeId),false);
}

export function rollForestQuality(itemTypeId:string, instanceId:string, rng:()=>number):Quality|undefined {
  const def=forest.get(itemTypeId);
  if(!def || def.slot==="accessory-1")return; // (G7.193) accessories: rollAccessoryQuality only
  return rollQuality(itemTypeId,instanceId,rng,def.kind==="bow"||def.kind==="staff"||def.kind==="sword"||def.kind==="dagger"||def.kind==="axe",true);
}

/**
 * (G7.199) The grade of anything a monster or boss drops, undefined for things without one. An item is in one list at most, so the order does not matter.
 * It does not ask which map: gear of a new map gets its grade by itself. Six maps used to be missing from a list of names.
 */
export const rollDropQuality = (itemTypeId: string, instanceId: string, rng: () => number): Quality | undefined =>
  rollAccessoryQuality(itemTypeId, instanceId, rng) ?? rollForestQuality(itemTypeId, instanceId, rng) ?? rollMeadowQuality(itemTypeId, instanceId, rng);

function rollQuality(itemTypeId:string,instanceId:string,rng:()=>number,main:boolean,woods:boolean):Quality {
  const grade = itemTypeId.startsWith("fg-warrior-") || itemTypeId.startsWith("sv-assassin-") || itemTypeId.startsWith("ec-berserker-") || itemTypeId.startsWith("wc-lion-") || itemTypeId.startsWith("wc-drake-") || itemTypeId.startsWith("cw-gale-") || itemTypeId.startsWith("cw-thunder-")
    ? ACCESSORY_GRADES[draw(ACCESSORY_GRADES.map(g=>g.weight),rng)]!.id
    : (["common","uncommon","rare"] as const)[draw(woods ? [60,25,15] : main ? [55,25,20] : [65,25,10], rng)]!;
  const slot = main ? "right-hand" : equipmentOf(itemTypeId)!.slot;
  if (!Object.hasOwn(weights,slot)) throw new Error("Fashion items do not roll combat gear quality");
  const pool = Object.entries(itemTypeId==="wtfb-cuirass" || itemTypeId==="fsq-cuirass" || itemTypeId==="guardian-cuirass" || itemTypeId==="oakheart-cuirass" ? {hp:40,guard:30,break:20,damage:10} : weights[slot as keyof typeof weights]) as [OptionId, number][];
  const options: Quality["options"] = [];
  const factor = meadowLevel(itemTypeId) >= 15 ? 1.5 : meadowLevel(itemTypeId) === 10 ? 1.25 : 1;
  for (let i = 0; i < MEADOW_GRADES[grade].count; i++) {
    const [id] = pool.splice(draw(pool.map(([, w]) => w),rng),1)[0]!;
    const tier = draw([6500,3000,500],rng);
    options.push({ id, value: Math.round(OPTIONS[id].values[tier]! * factor) });
  }
  return { version: 1, instanceId, grade, options };
}
