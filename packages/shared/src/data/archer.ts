import { SKILL_STEP_RANK, type SkillDef } from "./growth.ts";
import type { MoveDef } from "./moves.ts";

// G5.31 • timings and dimensions from the approved Archer stage 6 trial.
export const ARCHER_RANGE = 500;
export const ARCHER_SPEED = 1380;
export const ARCHER_SCALE = .228 * 1.23;
export const SHAFT = 211 * ARCHER_SCALE;
export const ARCHER_BASIC = {
  moveId: "archer.basic", name: "ลูกศรแสงขาว", actor: "player",
  targeting: "lock", telegraphed: false,
  durationMs: 640, cooldownMs: 640,
  beats: [{ atMs: 355, damage: 17, reach: ARCHER_RANGE, push: 0, hitStopMs: 0, lunge: 0 }],
} as const satisfies MoveDef;

// G5.34 • Wind volley. One MP payment and three separate release beats per cast.
export const VOLLEY = {
  id: "archer.volley", codexId: "volley", name: "สามศรไล่เงา", kind: "active",
  startRank: 0, maxRank: 10, needs: null, mpCost: 6, inGame: true,
} as const satisfies SkillDef;
// G5.34 • One cast, one straight wind arrow. Only the acquisition uses the lock range.
export const PIERCE = {
  id: "archer.pierce", codexId: "pierce", name: "ศรผ่าแนว", kind: "active",
  startRank: 0, maxRank: 10, needs: {skillId: VOLLEY.id, rank: SKILL_STEP_RANK}, mpCost: 10, inGame: true,
} as const satisfies SkillDef;
// G5-c46 • self buff, independent of an arrow already being drawn.
export const WING = {
  id:"archer.wing", codexId:"wing", name:"ปีกหนุนศร", kind:"buff",
  startRank:0, maxRank:5, needs:{skillId:VOLLEY.id,rank:SKILL_STEP_RANK},
  mpCost:8, inGame:true,
} as const satisfies SkillDef;
export const WING_TIME = { durationMs:60_000, cooldownMs:60_000 } as const;
// (G5.111 28 ธ.ค. 2026) 5 ระดับ · ระดับสูงสุดยังได้ +15% เท่าเดิม
export const wingPercent = (rank:number) => 3 * Math.max(0, Math.min(rank,WING.maxRank));
export function wingFactor(p:{wingUntil?:number; wingRank?:number}, now:number) {
  return (p.wingUntil ?? 0) > now ? 1 + wingPercent(p.wingRank ?? 0) / 100 : 1;
}

/** (G4.38 28 ธ.ค. 2026) คูลดาวน์ 3 วินาที (เดิม 1.2): ยิงทะลุ 4 ตัวถี่เกินไป ทำให้ช่วง Lv 10–20 ล่าเร็วกว่าอีกสองอาชีพ */
export const ARCHER_PIERCE = {
  ...ARCHER_BASIC, moveId: PIERCE.id, name: PIERCE.name, durationMs: 600, cooldownMs: 3000,
  beats: [{ ...ARCHER_BASIC.beats[0], atMs: 305, reach: 760 }],
} as const satisfies MoveDef;
export const PIERCE_PATH = { speed: 1770, halfWidth: 72, nose: 32, targets: 4, height: 34 } as const;
/** (G4.38 28 ธ.ค. 2026) 144% ที่ระดับ 1 เพิ่มระดับละ 14% ถึง 270% ที่ระดับ 10 (เดิม 180% +10%) */
export const piercePercent = (rank: number) => 130 + 14 * Math.max(1, Math.min(rank, PIERCE.maxRank));
// (G4.38 28 ธ.ค. 2026) ฐานดาเมจของทุกท่า Archer ไม่ปัดเศษที่นี่ (ปัดแล้วครึ่งหนึ่งของระดับได้ดาเมจเท่ากัน) · ห้องปัดครั้งเดียวหลังคูณค่าพลัง
export const pierceDamage = (rank: number) => ARCHER_BASIC.beats[0].damage * piercePercent(rank) / 100;

// The arrow fixes the eye of the storm at release. Damage and visuals share this timeline.
export const TEMPEST = {
  id:"archer.tempest", codexId:"tempest", name:"ศรพายุเวหา", kind:"active",
  startRank:0, maxRank:5, needs:{skillId:PIERCE.id,rank:SKILL_STEP_RANK}, alsoNeeds:{skillId:WING.id,rank:SKILL_STEP_RANK},
  mpCost:18, inGame:true,
} as const satisfies SkillDef;
export const ARCHER_TEMPEST = {
  ...ARCHER_PIERCE, moveId:TEMPEST.id, name:TEMPEST.name, cooldownMs:8000,
} as const satisfies MoveDef;
export const STORM = { radius:190, targets:6, intervalMs:220, pulses:3, flightSpeed:1500 } as const;
export const tempestPercent = (rank:number, index:number) =>
  (50 + 9 * Math.max(1, Math.min(rank, TEMPEST.maxRank))) * (index === STORM.pulses ? 3 : 1);
export const tempestDamage = (rank:number, index:number) =>
  ARCHER_BASIC.beats[0].damage * tempestPercent(rank,index) / 100;

// G5-c49 • Detonate once at contact. Count the primary in the explosion cap.
export const BRAND = {
  id:"archer.brand", codexId:"brand", name:"ศรตีตรา", kind:"active",
  startRank:0, maxRank:10, needs:null, mpCost:10, inGame:true,
} as const satisfies SkillDef;
export const ARCHER_BRAND = {
  ...ARCHER_BASIC, moveId:BRAND.id, name:BRAND.name, durationMs:600, cooldownMs:2000,
  beats:[{...ARCHER_BASIC.beats[0],atMs:305}],
} as const satisfies MoveDef;
export const FIRE_BRAND = { radius:90, targets:4, splashPct:60, markMs:3000 } as const;
// (G4.38 28 ธ.ค. 2026) แรงขึ้นและมานา 14 → 10: เดิมคุ้มมานาแค่ครึ่งของสามศรไล่เงา
export const brandPercent = (rank:number) => 145 + 9 * Math.max(1, Math.min(rank,BRAND.maxRank));
export const brandDamage = (rank:number, splash=false) =>
  ARCHER_BASIC.beats[0].damage * brandPercent(rank)/100 * (splash ? FIRE_BRAND.splashPct/100 : 1);

// G5-c55 • A fixed target and a shared timeline for the room and renderer.
export const RAIN = {
  id:"archer.rain", codexId:"rain", name:"ฝนศรสีชาด", kind:"active",
  startRank:0, maxRank:10, needs:{skillId:BRAND.id,rank:SKILL_STEP_RANK}, mpCost:10, inGame:true,
} as const satisfies SkillDef;
export const ARCHER_RAIN = {
  ...ARCHER_BRAND, moveId:RAIN.id, name:RAIN.name, cooldownMs:1200,
} as const satisfies MoveDef;
export const FIRE_RAIN = { radius:180, targets:4, flightMs:440, intervalMs:380, waves:3 } as const;
export const rainPercent = (rank:number) => 38 + 3 * Math.max(1,Math.min(rank,RAIN.maxRank));
// Split the ordinary arrow roll *after* level, equipment and this hit's crit.
// Cumulative rounding keeps a full noncritical cast within half a point of its total.
export function rainDamage(rank:number, index:number, arrowDamage:number) {
  const scaled = arrowDamage * rainPercent(rank);
  return Math.round(scaled * (index+1) / 100) - Math.round(scaled * index / 100);
}

// G5.55 • Reignite a pre-existing personal brand once per victim per cast.
export const EMBER = {
  id:"archer.ember", codexId:"ember", name:"เชื้อใต้เถ้า", kind:"passive",
  startRank:0, maxRank:5, needs:{skillId:BRAND.id,rank:SKILL_STEP_RANK}, mpCost:0, inGame:true,
} as const satisfies SkillDef;
export const emberPercent = (rank:number) => rank>0 ? 2 + 6 * Math.min(rank,EMBER.maxRank) : 0;

// All Archer shots can trigger the finisher. Its own blast never triggers a second blast.
const burstSeconds = [5,6,7,8,10] as const;
export const BURST = {
  id:"archer.burst", codexId:"burst", name:"เพลิงส่งท้าย", kind:"buff",
  startRank:0, maxRank:burstSeconds.length, needs:{skillId:RAIN.id,rank:SKILL_STEP_RANK}, alsoNeeds:{skillId:EMBER.id,rank:SKILL_STEP_RANK},
  mpCost:8, inGame:true,
} as const satisfies SkillDef;
export const burstDurationMs = (rank:number) => (burstSeconds[rank-1] ?? 0)*1000;
export const FIRE_BURST = {cooldownMs:16_000, basicBonusPct:10, intervalMs:1000, radius:200, targets:3} as const;
export const burstPercent = (rank:number) => rank > 0 ? 25 + 10 * Math.min(rank,BURST.maxRank) : 0;

// G5.63 • Base skill in the plant branch. Each shooter can refresh one seed per victim.
export const SEED = {
  id:"archer.seed", codexId:"seed", name:"ศรฝังเมล็ด", kind:"active",
  startRank:0, maxRank:10, needs:null, mpCost:6, inGame:true,
} as const satisfies SkillDef;
export const ARCHER_SEED = {
  ...ARCHER_BRAND, moveId:SEED.id, name:SEED.name, cooldownMs:0,
} as const satisfies MoveDef;
export const SEED_POD = {radius:145, targets:3, splashPct:50, markMs:3000} as const;
export const seedPercent = (rank:number) => 84+5*Math.max(1,Math.min(rank,SEED.maxRank));

// G5.64 • One normal-arrow roll per victim. The main target supplies one seed for the whole cast.
export const THORNS = {
  id:"archer.thorns", codexId:"thorns", name:"หนามบานสะพรั่ง", kind:"active",
  startRank:0, maxRank:10, needs:{skillId:SEED.id,rank:SKILL_STEP_RANK}, mpCost:10, inGame:true,
} as const satisfies SkillDef;
export const ARCHER_THORNS = {
  ...ARCHER_SEED, moveId:THORNS.id, name:THORNS.name, cooldownMs:1200,
} as const satisfies MoveDef;
export const THORN_BLOOM = {radius:190, targets:4} as const;
export const thornPercent = (rank:number,combo:boolean) =>
  (combo ? 105 : 75) + 6 * Math.max(1,Math.min(rank,THORNS.maxRank));

// G5.65 • Count confirmed plant casts, not individual monsters.
export const DEW = {
  id:"archer.dew", codexId:"dew", name:"น้ำค้างเลี้ยงชีพ", kind:"passive",
  startRank:0, maxRank:5, needs:{skillId:SEED.id,rank:SKILL_STEP_RANK}, mpCost:0, inGame:true,
} as const satisfies SkillDef;
export const DEW_RESTORE = {hpPct:2,mp:2} as const;
export const dewInterval = (rank:number) => rank>0 ? 10-Math.min(rank,DEW.maxRank) : 0;

// G5.66 • An instant defensive cast around the Archer. The shield is independent of target count.
export const ROOTS = {
  id:"archer.roots", codexId:"roots", name:"รากโอบกาย", kind:"buff",
  startRank:0, maxRank:5, needs:{skillId:THORNS.id,rank:SKILL_STEP_RANK}, alsoNeeds:{skillId:DEW.id,rank:SKILL_STEP_RANK},
  mpCost:8, inGame:true,
} as const satisfies SkillDef;
export const ROOT_GUARD = {radius:220, targets:4, holdMs:1500, shieldMs:4000, cooldownMs:10000} as const;
export const rootShieldPct = (rank:number) => rank>0 ? 2+2*Math.min(rank,ROOTS.maxRank) : 0;

// G5.68 • One investment in any starter unlocks Sight. Only Wing changes movement speed.
export const SIGHT = {
  id:"archer.sight", codexId:"sight", name:"เนตรเวหา", kind:"passive",
  startRank:0, maxRank:5, needs:null, needsAny:{skillIds:[VOLLEY.id,BRAND.id,SEED.id],rank:SKILL_STEP_RANK},
  mpCost:0, inGame:true,
} as const satisfies SkillDef;
export const sightBonus = (rank:number) => Math.max(0, Math.min(SIGHT.maxRank, Math.trunc(rank)));
type BowStats = Parameters<typeof wingFactor>[0] & {sightRank?:number};
export const archerRangeFactor = (p:BowStats, now:number) =>
  (Math.round(100 * wingFactor(p, now)) + sightBonus(p.sightRank ?? 0)) / 100;
export const archerRange = (p:BowStats, now:number) => Math.round(ARCHER_RANGE * archerRangeFactor(p, now));

// G5.70 • Each main or area skill counts once, independent of projectiles and victims.
export const MARK = {
  id:"archer.mark", codexId:"mark", name:"หมายหัว", kind:"passive",
  startRank:0, maxRank:5, needs:{skillId:SIGHT.id,rank:SKILL_STEP_RANK},
  mastery:{skillIds:SIGHT.needsAny.skillIds,paths:[{count:1,rank:SKILL_STEP_RANK}]},
  mpCost:0, inGame:true,
} as const satisfies SkillDef;
export const MARK_SETS = 4;
export const markPercent = (rank:number) => 20 * Math.max(0, Math.min(rank, MARK.maxRank));
export const MARK_MOVES: ReadonlySet<string> = new Set([...MARK.mastery.skillIds, PIERCE.id, RAIN.id, THORNS.id]);

// G5.73 • One area skill and one support, from any two paths or the same path.
export const PULSE = {
  id:"archer.quiver", codexId:"quiver", name:"ชีพจรนักล่า", kind:"passive",
  startRank:0, maxRank:5, needs:null, mpCost:0, inGame:true,
  needsAny:{skillIds:[PIERCE.id,RAIN.id,THORNS.id],rank:SKILL_STEP_RANK},
  mastery:{skillIds:[WING.id,EMBER.id,DEW.id],paths:[{count:1,rank:SKILL_STEP_RANK}]},
} as const satisfies SkillDef;
export const PULSE_TARGETS = 3;
// (G5.111 28 ธ.ค. 2026) 5 ระดับ: คืนมานาเฉลี่ยต่อชุด 0.25 → 1.5 ดีขึ้นทุกระดับ
const PULSE_RANKS = [{every:4,mp:1},{every:4,mp:2},{every:3,mp:2},{every:3,mp:3},{every:2,mp:3}] as const;
const pulseRank = (rank:number) => rank>0 ? PULSE_RANKS[Math.min(rank,PULSE.maxRank)-1] : undefined;
export const pulseInterval = (rank:number) => pulseRank(rank)?.every ?? 0;
export const pulseMp = (rank:number) => pulseRank(rank)?.mp ?? 0;
export const PULSE_MOVES: ReadonlySet<string> = new Set(PULSE.needsAny.skillIds);

export const ARCHER_SKILL_BOOK: ReadonlyMap<string, SkillDef> = new Map<string, SkillDef>([
  [VOLLEY.id, VOLLEY], [PIERCE.id, PIERCE], [WING.id, WING], [TEMPEST.id, TEMPEST], [BRAND.id, BRAND], [RAIN.id, RAIN], [EMBER.id, EMBER], [BURST.id, BURST], [SEED.id, SEED], [THORNS.id, THORNS], [DEW.id, DEW], [ROOTS.id, ROOTS],
  [SIGHT.id, SIGHT], [MARK.id, MARK], [PULSE.id, PULSE],
]);
export const ARCHER_VOLLEY = {
  // (G5.109 เจ้าของสั่ง 27 ธ.ค. 2026) คูลดาวน์ 2 วินาทีจากเริ่มร่าย · มีคูลดาวน์แล้วความเร็วโจมตีไม่ย่นท่านี้ (attack-speed.ts speedsUp)
  ...ARCHER_BASIC, moveId: VOLLEY.id, name: VOLLEY.name, durationMs: 600, cooldownMs: 2000,
  beats: [240, 316, 392].map(atMs => ({ ...ARCHER_BASIC.beats[0], atMs })),
} as const satisfies MoveDef;

export const VOLLEY_ECHO = { reach: 320, targets: 2 } as const;
/** (G4.38 28 ธ.ค. 2026) ศรที่แตกใส่ตัวข้าง ๆ: 29% ของสามดอกที่ระดับ 1 ถึง 65% ที่ระดับ 10 (เดิม 65% ทุกระดับ ทำให้ช่วง Lv 10 ล่าเร็วกว่าอาชีพอื่น) */
export const volleyEchoPct = (rank: number) => 25 + 4 * Math.max(1, Math.min(rank, VOLLEY.maxRank));
// (G4.38 28 ธ.ค. 2026) +2% ต่อดอกต่อระดับ (เดิม +1% และปัดเศษจนระดับคู่ได้ดาเมจเท่าระดับคี่ก่อนหน้า)
export const volleyPercent = (rank: number) => 30 + 2 * Math.max(1, Math.min(rank, VOLLEY.maxRank));
export function volleyDamage(rank: number, index: number) {
  const each = ARCHER_BASIC.beats[0].damage * volleyPercent(rank) / 100;
  return index >= ARCHER_VOLLEY.beats.length ? each * 3 * volleyEchoPct(rank) / 100 : each;
}

export function rangedTrial(p?: { mageTrial?: boolean; archerTrial?: boolean }) {
  return !!(p?.mageTrial || p?.archerTrial);
}
