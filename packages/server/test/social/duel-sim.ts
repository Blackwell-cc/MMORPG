// (G11.98 แชมป์ 31 ธ.ค. 2026) คู่ซ้อมอัตโนมัติสำหรับวัดเวลาจบประลอง · ใช้โดย tools/duel-time.mts และ duel-time.test.ts
import { CLASS_SKILLS, SKILL_CLASSES, castableSkills, SUPPORT_SKILLS, HEAL_SKILLS } from "@upclass/shared/data/class-books.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { classStartPoints, decideLearn, skillPointsEarned } from "@upclass/shared/rules/growth.ts";
import { distance } from "@upclass/shared/rules/geometry.ts";
import { Bench, STEP, statsAt, type Hero } from "./duel-bench.ts";

export const LEVELS = [10, 20, 30, 40, 50] as const;
export const JOBS = SKILL_CLASSES;
/** spread = ลงแต้มไล่ทุกสกิลทีละระดับ · focus = ดันสกิลต้นสายให้เต็มก่อน */
export type Build = "spread" | "focus";
export const median = (list: readonly number[]) => { const s = [...list].sort((a, b) => a - b), i = s.length >> 1; return s.length % 2 ? s[i]! : (s[i - 1]! + s[i]!) / 2; };

const ARMOUR: Record<number, readonly string[]> = {
  10: ["hw-moss-crown", "hw-fin-collar", "hw-burr-knees"], 20: ["fs-maple-band", "fs-slate-vest", "fs-slate-legs"],
  30: ["cc-crest", "cc-coat", "cc-legs"], 40: ["ag-crest", "ag-coat", "ag-legs"],
};
const soulSet = (name: string) => ["scythe", "lantern", "head", "body", "legs"].map((part) => `sb-gear-${name}-${part}`);
const HANDS: Partial<Record<NoviceClass, Record<number, readonly string[]>>> = {
  novice: { 10: ["weapon.tracker-sword", "offhand.tracker-shield"] },
  warrior: { 10: ["hw-wasp-foil", "hw-log-buckler"], 20: ["fs-ember-blade", "fs-tide-wall"], 30: ["cc-saber", "cc-wall"], 40: ["ag-saber", "ag-wall"] },
  mage: { 10: ["hw-fin-staff", "hw-mossring-book"], 20: ["fs-ember-staff", "fs-tide-book"], 30: ["cc-staff", "cc-book"], 40: ["ag-staff", "ag-book"] },
  cleric: { 10: ["hw-fin-staff", "hw-mossring-book"], 20: ["fs-ember-staff", "fs-tide-book"], 30: ["cc-staff", "cc-book"], 40: ["wr-bell-scepter", "wr-hymnal"] },
  "soul-binder": { 10: soulSet("bud"), 20: soulSet("solar"), 30: soulSet("censer"), 40: soulSet("hart") },
  archer: { 10: ["hw-amberwing-bow", "offhand.oakwing-quiver"], 20: ["fs-ember-bow", "fs-ember-quiver"], 30: ["cc-bow", "cc-guard-quiver"], 40: ["ag-bow", "wr-oat-quiver"] },
  assassin: { 10: ["hw-wasp-dagger", "hw-wasp-dagger-off"], 20: ["fs-ember-dagger", "fs-ember-dagger-off"], 30: ["cc-dagger", "cc-dagger-off"], 40: ["ag-dagger", "ag-dagger-off"] },
};
/** ชุดของเลเวลนั้น · Lv 50 = ชุดเนินเหมย Lv 45 (สูงสุดในเกมตอนนี้) */
function gearAt(job: NoviceClass, level: number): readonly string[] {
  if (job === "soul-binder") return level >= 45 ? soulSet("plum") : HANDS[job]![level]!; // ชุดของอาชีพนี้มีครบห้าชิ้น
  if (level >= 45 && job !== "novice") return [0, 1, 2, 3, 4].map((n) => `pr-${job}-${n}`);
  return [...(HANDS[job]?.[level] ?? HANDS[job]?.[10] ?? []), ...(ARMOUR[level] ?? ARMOUR[40]!)];
}

function learn(job: NoviceClass, level: number, build: Build): Record<string, number> {
  const { book } = CLASS_SKILLS[job];
  const bonus = job === "novice" ? 0 : classStartPoints(false) + (job === "mage" ? skillPointsEarned(Math.min(level, GROWTH.skillPoints.mageExtraUntilJob), job) : 0);
  const order = [...castableSkills(job), ...[...book.values()].filter((s) => s.kind === "passive")];
  let learned: Record<string, number> = {};
  const raise = (id: string) => {
    const def = book.get(id)!, d = decideLearn(level, learned, { [id]: def.startRank + (learned[id] ?? 0) + 1 }, book, bonus, job === "novice" ? undefined : job);
    if (d.ok) learned = d.skillsLearned;
    return d.ok;
  };
  for (let any = true; any; ) { any = false; for (const s of order) { if (!raise(s.id)) continue; any = true; if (build === "focus") break; } }
  return learned;
}
const heroes = new Map<string, Hero>();
export function heroAt(job: NoviceClass, level: number, build: Build): Hero {
  const key = `${job} ${level} ${build}`;
  let h = heroes.get(key);
  if (!h) heroes.set(key, (h = { job, level, ranks: learn(job, level, build), stats: statsAt(job, level), gear: gearAt(job, level) }));
  return h;
}

/** mulberry32: ผลซ้ำได้ตามเมล็ด */
export function rng(seed: number) {
  let a = seed * 0x9e3779b9 | 0;
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const MELEE = new Set<NoviceClass>(["novice", "warrior", "assassin", "soul-binder"]);
/** ผู้เล่นอัตโนมัติ: เดินเข้าระยะ ใช้บัฟ รักษาเมื่อเลือดต่ำกว่า 60% ใช้สกิลคูลดาวน์ยาวก่อน แล้วตีปกติ */
export function pilot(b: Bench, sid: "a" | "b", h: Hero) {
  const rt = b.rt(sid), foe = b.rt(sid === "a" ? "b" : "a").state, p = rt.state, foeId = sid === "a" ? "b" : "a";
  const retry = new Map<string, number>();
  const all = castableSkills(h.job).filter((s) => (h.ranks[s.id] ?? 0) + s.startRank > 0);
  const cd = (id: string) => CLASS_SKILLS[h.job].cooldownMs(id, h.ranks);
  const attacks = all.filter((s) => s.kind === "active" && !SUPPORT_SKILLS.has(s.id) && s.id !== "warrior.rally").sort((x, y) => cd(y.id) - cd(x.id));
  const heals = all.filter((s) => HEAL_SKILLS.has(s.id));
  const buffs = all.filter((s) => !attacks.includes(s) && !heals.includes(s));
  return () => {
    const seat = b.seats.get(sid)!, d = distance(p, foe), want = MELEE.has(h.job) ? 50 : 330;
    rt.move = d > want ? { x: (foe.x - p.x) / d, y: (foe.y - p.y) / d } : { x: 0, y: 0 };
    if (!seat.ready(b.now) || seat.stunUntil > b.now || rt.buffered || b.now < rt.actionEndsAt) return;
    const life = seat.self.hp / seat.self.maxHp;
    const use = (id: string, targetId?: string) => {
      if ((retry.get(id) ?? 0) > b.now || rt.growth.mp < CLASS_SKILLS[h.job].book.get(id)!.mpCost) return false;
      const reason = b.rejected(b.attack(sid, { kind: "skill", skillId: id, ...(targetId ? { targetId } : {}) }));
      retry.set(id, b.now + (reason ? 300 : 0));
      return !reason;
    };
    if (life < 0.6) for (const s of heals) if (use(s.id)) return;
    for (const s of buffs) if (use(s.id)) return;
    for (const s of attacks) if ((!MELEE.has(h.job) || d <= 90 || s.id === "warrior.thrust" || s.id === "assassin.lunge") && use(s.id, foeId)) return;
    if (d <= (MELEE.has(h.job) ? 90 : 400)) b.attack(sid, { kind: "basic", targetId: foeId });
  };
}

export function duel(a: Hero, c: Hero, seed: number) {
  const b = new Bench("field", a, c, rng(seed), 150).begin();
  const pa = pilot(b, "a", a), pc = pilot(b, "b", c);
  const start = b.spar.start;
  while (b.spar.winner === null && b.now < start + 200_000) {
    if (seed % 2) { pa(); pc(); } else { pc(); pa(); }
    b.tick();
    if (b.sent.length > 4000) b.sent.length = 0;
  }
  return { seconds: (b.spar.done! - start) / 1000, by: b.spar.by!, winner: b.spar.winner, hp: b.spar.fighters.map((f) => f.hp / f.maxHp), steps: STEP };
}
