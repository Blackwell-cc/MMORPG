// G5.34 • The planner and the live board share the first skill and its rank curve.
import { meetsMastery } from "@upclass/shared/rules/growth.ts";
import { ARCHER_SKILL_BOOK, ARCHER_VOLLEY, PULSE, PULSE_MP, PULSE_TARGETS, pulseInterval, MARK, markPercent, SIGHT, ROOTS, ROOT_GUARD, rootShieldPct, DEW, DEW_RESTORE, dewInterval, THORNS, ARCHER_THORNS, THORN_BLOOM, thornPercent, SEED, SEED_POD, seedPercent, burstDurationMs, BURST, FIRE_BURST, burstPercent, EMBER, emberPercent, RAIN, ARCHER_RAIN, FIRE_RAIN, rainPercent, ARCHER_BRAND, BRAND, FIRE_BRAND, brandPercent, WING, WING_TIME, wingPercent, ARCHER_PIERCE, PIERCE, PIERCE_PATH, piercePercent, TEMPEST, ARCHER_TEMPEST, STORM, tempestPercent, VOLLEY, VOLLEY_ECHO, volleyPercent } from "@upclass/shared/data/archer.ts";

export const ARCHER_PATHS = [
  ["volley", "pierce", "wing", "tempest"],
  ["brand", "rain", "ember", "burst"],
  ["seed", "thorns", "dew", "roots"],
] as const;
export const ARCHER_SHARED = ["sight", "mark", "quiver"] as const;
export const ARCHER_IDS = [...ARCHER_SHARED, ...ARCHER_PATHS.flat()];
export type ArcherId = (typeof ARCHER_IDS)[number];
export const ELEMENTS = ["wind", "fire", "plant"] as const;
export function archerElement(id: ArcherId) {
  const index = ARCHER_PATHS.findIndex(path => path.some(key => key === id));
  return ELEMENTS[index] ?? "shared";
}

export type ArcherPlan = Readonly<Record<ArcherId, number>>;

type ArcherSkill = {
  name: string;
  kind: "กดใช้" | "บัฟ" | "ติดตัว";
  max: number;
  cost: number;
  cooldown: number;
  effect: string;
  value: (rank: number) => string;
};

const main = { kind: "กดใช้", max: 10, cost: VOLLEY.mpCost, cooldown: 0 } as const;
const group = { ...main, cost: PIERCE.mpCost, cooldown: 1.2 };
const passive = { kind: "ติดตัว", max: 3, cost: 0, cooldown: 0 } as const;
const buff = { kind: "บัฟ", max: 3, cost: WING.mpCost, cooldown: 10 } as const;

// Same rank curves as the G5.37 planner. Percent damage uses one normal white arrow as its base.
export const ARCHER_SKILLS: Record<ArcherId, ArcherSkill> = {
  sight: { ...passive, name: SIGHT.name, max: SIGHT.maxRank,
    effect: "เมื่อถือธนู เพิ่ม DEX และระยะยิงของศรปกติกับทุกสกิลโจมตี โดยไม่ขยายวงโจมตี",
    value: r => `DEX +${r}  ·  ระยะยิง +${r}%` },
  mark: { ...passive, name: MARK.name, max: MARK.maxRank,
    effect: "ยิงสกิลหลักหรือหมู่ใส่ตัวเดิม ชุดที่ 4 แรงขึ้นเฉพาะเป้าหลัก เปลี่ยนเป้าหรือพลาดเริ่มใหม่",
    value: r => `ชุดที่ 4 บวก ${markPercent(r)}% ของศรปกติ` },
  quiver: { ...passive, name:PULSE.name, max:PULSE.maxRank, cost:PULSE.mpCost,
    effect: `ศรผ่าแนว ฝนศรสีชาด หรือหนามบานสะพรั่ง โดนศัตรูต่างตัวอย่างน้อย ${PULSE_TARGETS} ตัว นับ 1 ชุด สลับธาตุได้`,
    value: r => `คืน ${PULSE_MP} MP ทุก ${pulseInterval(r)} ชุดที่เข้าเงื่อนไข` },
  volley: { ...main, name: VOLLEY.name, max: VOLLEY.maxRank, cost: VOLLEY.mpCost, cooldown: ARCHER_VOLLEY.cooldownMs / 1000,
    effect: `ยิง 3 ดอก ศรแรกแตกใส่อีก ${VOLLEY_ECHO.targets} ตัวในระยะ ${VOLLEY_ECHO.reach} ที่ยิงถึง ตัวละ ${VOLLEY_ECHO.fraction*100}% ของทั้งชุด`,
    value: r => `ดอกละ ${volleyPercent(r)}%  ·  รวม ${volleyPercent(r)*3}%` },
  pierce: { ...group, name: PIERCE.name, max: PIERCE.maxRank, cost: PIERCE.mpCost, cooldown: ARCHER_PIERCE.cooldownMs / 1000,
    effect: `ยิงศรลมกว้าง ${PIERCE_PATH.halfWidth*2} หน่วย ทะลุสูงสุด ${PIERCE_PATH.targets} ตัว โดนตัวละ 1 ครั้ง หยุดเมื่อชนกำแพง`,
    value: r => `ดาเมจ ${piercePercent(r)}% ต่อเป้า` },
  wing: { ...buff, name: WING.name, max: WING.maxRank, cost: WING.mpCost, cooldown: WING_TIME.cooldownMs/1000,
    effect: `เพิ่มระยะยิงและความเร็วเดิน ${WING_TIME.durationMs/1000} วินาที กดระหว่างยิงได้โดยไม่เสียจังหวะ`,
    value: r => `ระยะยิงและความเร็วเดิน +${wingPercent(r)}%` },
  tempest: { ...group, name:TEMPEST.name, max:TEMPEST.maxRank, cost:TEMPEST.mpCost, cooldown:ARCHER_TEMPEST.cooldownMs/1000,
    effect: `ยิงศรสร้างพายุ ณ จุดที่เล็ง รัศมี ${STORM.radius} หน่วย โจมตีสูงสุด ${STORM.targets} ตัว 3 ระลอกแล้วระเบิดปิดท้าย ออกจากวงจะหลบได้`,
    value: r => `${tempestPercent(r,0)}% × 3 + ${tempestPercent(r,STORM.pulses)}%` },
  brand: { ...main, name:BRAND.name, max:BRAND.maxRank, cost:BRAND.mpCost, cooldown:ARCHER_BRAND.cooldownMs/1000,
    effect: `ระเบิดเมื่อกระทบ รัศมี ${FIRE_BRAND.radius} หน่วย รวมสูงสุด ${FIRE_BRAND.targets} ตัว รอบข้างรับ ${FIRE_BRAND.splashPct}% ของเป้าหลัก ติดรอยไหม้ ${FIRE_BRAND.markMs/1000} วิ`,
    value: r => `เป้าหลัก ${brandPercent(r)}% · รอบข้าง ${+(brandPercent(r)*FIRE_BRAND.splashPct/100).toFixed(1)}%` },
  rain: { ...group, name:RAIN.name, max:RAIN.maxRank, cost:RAIN.mpCost, cooldown:ARCHER_RAIN.cooldownMs/1000,
    effect: `ฝนศรตก ${FIRE_RAIN.waves} ระลอก ห่างกัน ${FIRE_RAIN.intervalMs/1000} วิ ณ จุดเล็ง รัศมี ${FIRE_RAIN.radius} หน่วย สูงสุด ${FIRE_RAIN.targets} ตัว คิดจากศรปกติ`,
    value: r => `${FIRE_RAIN.waves} × ${rainPercent(r)}%  ·  รวม ${FIRE_RAIN.waves*rainPercent(r)}% ต่อเป้า` },
  ember: { ...passive, name: EMBER.name, max: EMBER.maxRank, cost: EMBER.mpCost,
    effect: "ศรตีตราหรือฝนศรสีชาดโดนเป้าที่มีรอยไหม้ของเราอยู่ก่อน เพิ่มดาเมจ 1 ครั้งต่อเป้าต่อชุด",
    value: r => `บวก ${emberPercent(r)}% ของศรปกติ` },
  burst: { ...buff, name:BURST.name, max:BURST.maxRank, cost:BURST.mpCost, cooldown:FIRE_BURST.cooldownMs/1000,
    effect: `ยิงปกติแรงขึ้น ${FIRE_BURST.basicBonusPct}% ยิงมอนตายด้วยท่าใดก็ได้ ระเบิดใส่มอนใกล้สุด ${FIRE_BURST.targets} ตัว สูงสุด 1 ครั้ง/วิ`,
    value: r => `${burstDurationMs(r)/1000} วิ · ระเบิด ${burstPercent(r)}%` },
  seed: { ...main, name: SEED.name, cost:SEED.mpCost, max:SEED.maxRank,
    effect: `แตกใส่ศัตรูใกล้เป้าอีก ${SEED_POD.targets-1} ตัว ฝังเมล็ด ${SEED_POD.markMs/1000} วิ ยิงซ้ำต่อเวลาได้ เมล็ดของผู้ยิงคนเดียวกันไม่ซ้อน`,
    value: r => `เป้าหลัก ${seedPercent(r)}% · รอบข้าง ${seedPercent(r)*SEED_POD.splashPct/100}%` },
  thorns: { ...group, name:THORNS.name, cost:THORNS.mpCost, max:THORNS.maxRank, cooldown:ARCHER_THORNS.cooldownMs/1000,
    effect: `หนามแตกใส่ศัตรูรวมสูงสุด ${THORN_BLOOM.targets} ตัว ใช้เมล็ดของเราบนเป้าหลัก 1 เมล็ดเพิ่มดาเมจทั้งกลุ่ม`,
    value: r => `ปกติ ${thornPercent(r,false)}% · มีเมล็ด ${thornPercent(r,true)}%` },
  dew: { ...passive, name:DEW.name, max:DEW.maxRank, cost:DEW.mpCost,
    effect: `ศรฝังเมล็ดหรือหนามบานสะพรั่งโดนหลายตัวนับ 1 ชุด ครบแล้วฟื้น HP ${DEW_RESTORE.hpPct}% ของค่าสูงสุด และ MP ${DEW_RESTORE.mp}`,
    value: r => `ฟื้นทุก ${dewInterval(r)} ชุดที่โดน` },
  roots: { ...buff, kind: "กดใช้", name:ROOTS.name, max:ROOTS.maxRank, cost:ROOTS.mpCost, cooldown:ROOT_GUARD.cooldownMs/1000,
    effect: `ตรึงมอนใกล้ตัว ${ROOT_GUARD.targets} ตัว ${ROOT_GUARD.holdMs/1000} วิ มอนยังตีได้ บอสต้านราก ได้โล่ ${ROOT_GUARD.shieldMs/1000} วิแม้ไม่มีเป้า`,
    value: r => `โล่ ${rootShieldPct(r)}% ของ HP สูงสุด` },
};

export const ARCHER_BASES = ARCHER_PATHS.map(path => path[0]);
const areas = ARCHER_PATHS.map(path => path[1]);
const supports = ARCHER_PATHS.map(path => path[2]);
// (G5.92) ระดับเริ่มอ่านจากตารางเดียวกับเซิร์ฟเวอร์ · ทุกท่าเริ่ม 0 (เดิมท่าหลักทั้งสามได้ Lv 1 ฟรี)
const STARTS = new Map([...ARCHER_SKILL_BOOK.values()].map(s => [s.codexId, s.startRank]));
export const start = (id: ArcherId) => STARTS.get(id) ?? 0;
export function initialPlan(): ArcherPlan {
  return Object.fromEntries(ARCHER_IDS.map(id => [id, start(id)])) as ArcherPlan;
}

export function spent(plan: ArcherPlan): number {
  return ARCHER_IDS.reduce((sum, id) => sum + Math.max(0, plan[id] - start(id)), 0);
}

export interface Requirement {
  /** Short label on the path. A shared gate can refer to a group rather than one source. */
  label: string;
  text: string;
  met: boolean;
  candidates: readonly ArcherId[];
}

export function requirements(id: ArcherId, plan: ArcherPlan): Requirement[] {
  const at = (key: ArcherId, n: number): Requirement => ({
    label: `Lv. ${n}`, text: `${ARCHER_SKILLS[key].name} Lv.${n}`, met: plan[key] >= n, candidates: [key],
  });
  const some = (keys: readonly ArcherId[], n: number, kind: string): Requirement => ({
    label: `${kind} Lv.${n}`, text: `${kind}ใดก็ได้ Lv.${n}`, met: keys.some(key => plan[key] >= n), candidates: keys,
  });
  if (id === "sight") return [some(ARCHER_BASES, SIGHT.needsAny.rank, "ท่าหลัก")];
  if (id === "mark") return [at("sight", MARK.needs.rank), {
    label: "หลัก 5 หรือ 3+3", text: "ท่าหลัก 1 สาย Lv.5 หรือ 2 สายอย่างละ Lv.3",
    met: meetsMastery(MARK.mastery.paths, ARCHER_BASES.map(key => plan[key])),
    candidates: ARCHER_BASES,
  }];
  if (id === "quiver") return [
    some(areas, PULSE.needsAny.rank, "ท่าหมู่"),
    some(supports, PULSE.mastery.paths[0].rank, "สกิลเสริม"),
  ];
  for (const [first, area, supportId, special] of ARCHER_PATHS) {
    if (id === area) return [at(first, id === RAIN.codexId ? RAIN.needs.rank : id === THORNS.codexId ? THORNS.needs.rank : PIERCE.needs.rank)];
    if (id === supportId) return [at(first, id === WING.codexId ? WING.needs.rank : id === EMBER.codexId ? EMBER.needs.rank : DEW.needs.rank)];
    if (id === ROOTS.codexId) return [at("thorns",ROOTS.needs.rank), at("dew",ROOTS.alsoNeeds.rank)];
    if (id === BURST.codexId) return [at("rain",BURST.needs.rank), at("ember",BURST.alsoNeeds.rank)];
    if (id === special) return id === TEMPEST.codexId ? [at(area,TEMPEST.needs.rank), at(supportId,TEMPEST.alsoNeeds.rank)] : [at(area, 1), at(supportId, 1)];
  }
  return [];
}

export const available = (plan: ArcherPlan, id: ArcherId) => requirements(id, plan).every(item => item.met);

export function planBlock(plan: ArcherPlan, id: ArcherId, delta: 1 | -1, budget: number): string {
  if (delta === 1) {
    if (plan[id] >= ARCHER_SKILLS[id].max) return "เต็มระดับแล้ว";
    if (!available(plan, id)) return "ยังขาดเงื่อนไข";
    if (spent(plan) >= budget) return "แต้มทดลองหมด";
  } else {
    if (plan[id] <= start(id)) return "ไม่มีแต้มให้คืน";
    const next = { ...plan, [id]: plan[id] - 1 };
    const blocked = ARCHER_IDS.find(key => next[key] > 0 && !available(next, key));
    if (blocked) return `ต้องคืนแต้ม “${ARCHER_SKILLS[blocked].name}” ก่อน`;
  }
  return "";
}
