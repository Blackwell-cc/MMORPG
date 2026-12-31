// (G18.12 แชมป์ · 25 ธ.ค. 2026) ภาพสกิลของ Archer และ Mage ที่จ่ายแค่ครั้งแรก เตรียมใต้จอโหลด (ต่อจาก first-use-warm.ts)
//
// ภาพของสองอาชีพนี้อยู่ในตัววาดที่ห้องขับด้วยเหตุการณ์ (ArcherArt MageArt และตัวเสริม) · ที่นี่สร้างตัววาดชุดของตัวเอง
// ป้อนเหตุการณ์ปลอมแบบเดียวกับที่ world.ts ได้จากห้อง (ร่าย ยิง โดนเป้า) แล้ววาดตามลำดับชั้นของ world.ts
// ตัวละครและมอนเป็นตัวของเกม (WarriorView SlimeView) ไม่อยู่ในโลก ไม่มีเสียง · ผู้ยิงอยู่ซ้าย เป้าอยู่ขวาของกลางจอ
// ภาพยังโหลดไม่เสร็จ (ชุดท่า Archer ภาพชั้น Mage แผ่นภาพมอน) = งานยังไม่พร้อม คิวไม่รอ
import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { ARCHER_VOLLEY, BRAND, PIERCE, RAIN, SEED, TEMPEST, THORNS, VOLLEY } from "@upclass/shared/data/archer.ts";
import { DAGGERS, KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
import { CLERIC_BASIC, type LightFx, SOLAR_PATH } from "@upclass/shared/data/cleric.ts";
import { type Id as ClericSkill, radius as CLERIC_RADIUS, spellId } from "@upclass/shared/data/cleric-plan.ts";
import { MAGE_BASIC } from "@upclass/shared/data/mage.ts";
import { trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { classGear } from "../logic/class-change.ts";
import type { WarmJob } from "../logic/first-use-warm.ts";
import { lookBits } from "../logic/warrior-look.ts";
import { ArcherArt } from "./world/archer-art.ts";
import { BurstArt } from "./world/archer-burst.ts";
import { DewArt } from "./world/archer-dew.ts";
import { EmberArt } from "./world/archer-fire.ts";
import { MarkArt } from "./world/archer-mark.ts";
import { HunterPulseArt } from "./world/archer-pulse.ts";
import { RootArt } from "./world/archer-roots.ts";
import * as assassin from "./world/assassin-art.ts";
import { KnifeFlights } from "./world/assassin-flights.ts";
import { breakShadow, statusGlyph } from "./world/assassin-fx.ts";
import type { WorldImages } from "./world/assets.ts";
import { cueSpell, loaded as clericLoaded, ready as clericReady } from "./world/cleric-art.ts";
import { clericArt, slowBadge } from "./world/cleric-full.ts";
import { seal } from "./world/cleric-runes.ts";
import { arrow as solarArrow, descending, flash, stamp, verdict } from "./world/cleric-solar.ts";
import {affinity} from "./world/mage-aura.ts";
import { paintMageCast, paintMageGround, paintMageImpact, paintMageStatus } from "./world/mage-battle-fx.ts";
import { MageArt } from "./world/mage-art.ts";
import type { SlimeView } from "./world/slime.ts";
import { UNIT } from "./world/units.ts";
import { makeAction, WarriorView } from "./world/warrior.ts";

/** ที่วาด: ctx ตั้งหน่วยเดโมแล้ว (0, 0) = กลางจอ · now = วินาทีเดียวกับ world.ts */
export interface ClassStage {
  ctx: CanvasRenderingContext2D;
  now: number;
}
type Job = WarmJob<ClassStage>;
type Ctx = CanvasRenderingContext2D;

/** = NAME_FONT ใน world.ts (ป้ายคำของ Archer) */
const NAME_FONT = '"Prompt", "Leelawadee UI", "Noto Sans Thai", Tahoma, sans-serif';
/** พิกัดโลก (พิกเซล) ของผู้ใช้สกิลและเป้า ใกล้กลางจอ (ไกลเกินจอ Chrome ข้ามการวาด การ์ดจอไม่ได้เตรียม) */
const HERO = { x: -120, y: 30 };
const AIM = { x: 120, y: 0 };

function job(key: string, draw: (st: ClassStage) => void, ready: () => boolean): Job {
  return {
    key,
    ready,
    run: (st) => {
      st.ctx.save();
      try {
        draw(st);
      } finally {
        st.ctx.restore();
      }
    },
  };
}

interface Cast {
  hero: WarriorView;
  target: SlimeView;
  monsters: Map<string, SlimeView>;
}

/** ผู้ใช้สกิลและเป้าของชุดหนึ่ง (เป้าใหม่ทุกครั้งที่วาด: เลือดเต็มยังไม่ตาย) */
function cast(heroId: string, target: () => SlimeView, now: number, gearBits: number): Cast {
  const hero = new WarriorView(heroId, true);
  hero.setGear(gearBits);
  hero.moveTo(HERO.x, HERO.y, now - 1);
  const t = target();
  t.moveTo(AIM.x, AIM.y, now - 1);
  t.setHp(80, 100);
  return { hero, target: t, monsters: new Map([[t.id, t]]) };
}

const action = (actorId: string, moveId: string, actionId: string, targetId: string, startedAt: number, resolveMs: number): ActionEvent => ({
  actionId, actorId, actorKind: "player", moveId, startedAt, resolvesAt: startedAt + resolveMs, targetId,
});

// ---------- ตัวของอาชีพ (G5.91) ----------

/** หน้าตาของตัวเราหลังเปลี่ยนอาชีพ: ของที่สวม (บิตของ lookBits) หัว และชุดเริ่มต้น */
export interface BodyLook {
  bits: number;
  appearance?: string;
  starterOutfit?: boolean;
}

/**
 * ตัวละครยืนของอาชีพหนึ่งพร้อมของที่จะสวมจริง วาดด้วยตัววาดเดียวกับ world.drawWarrior
 * เปลี่ยนอาชีพสด: เฟรมที่สลับชุดเป็นครั้งแรกที่ตัวของ Archer/Mage ถูกวาด (ภาพขึ้นการ์ดจอ ชุดผ้าที่เตรียมครั้งแรก)
 */
export function bodyJob(cls: "warrior" | "archer" | "mage", img: WorldImages, look: BodyLook, calm: boolean): Job {
  const heroId = `warm:body:${cls}`;
  const art = cls === "archer" ? new ArcherArt() : cls === "mage" ? new MageArt() : undefined;
  art?.set(heroId, true);
  const hero = new WarriorView(heroId, true);
  hero.setGear(look.bits);
  hero.starterOutfit = look.starterOutfit === true;
  hero.look.set(look.appearance || undefined);
  return job(`body:${cls}`, (st) => {
    hero.moveTo(0, 30, st.now);
    if (art) art.draw(st.ctx, img, hero, st.now, calm, new Map());
    else hero.draw(st.ctx, img, hero.frame(st.now), st.now, hero.x, hero.y, calm);
  }, () => (art?.ready() ?? true) && !hero.look.loading);
}

// ---------- Archer ----------

/**
 * งานของ Archer: ยิงปกติ สามศร ศรผ่าแนว ศรพายุ ฝนไฟ ศรไฟ ศรเมล็ด ศรหนาม บัฟปีก/ไฟ ระเบิดไฟ ไฟลาม ฟื้นค่า ตราล่า
 * ชีพจรนักล่า รากผูก/โล่ราก · target = ตัวมอนของเกม (ชนิดในแมพ) ใช้เป็นเป้าและตรวจภาพพร้อม
 */
export function archerJobs(img: WorldImages, calm: boolean, target: () => SlimeView): Job[] {
  const art = new ArcherArt();
  const burst = new BurstArt();
  const ember = new EmberArt();
  const pulse = new HunterPulseArt();
  const dew = new DewArt();
  const mark = new MarkArt();
  const roots = new RootArt();
  const heroId = "warm:archer";
  // Warm the equipped cast path that the class kit uses in the real game.
  const gearBits = lookBits(classGear("archer", {}));
  // set() เริ่มโหลดชุดท่าและภาพของ Archer (ครั้งเดียวต่อหน้า) · ผู้เล่นเป็น Archer: โลกโหลดชุดเดียวกันอยู่แล้ว
  art.set(heroId, true);
  const probe = target();
  const ready = () => art.ready() && probe.artReady();
  let n = 0;
  const id = (name: string) => `warm:archer:${name}:${++n}`;

  /** ลำดับชั้นเดียวกับ world.render: พื้น → ตัว → ชั้นหน้า → ป้ายคำ */
  const pass = (c: Ctx, s: Cast, now: number, captions = false) => {
    const players = new Map([[s.hero.id, s.hero]]);
    art.stormGround(c, now, calm);
    burst.ground(c, now, calm);
    dew.draw(c, now, calm, players, true);
    art.ground(c, s.hero, now, calm);
    roots.monster(c, s.target, now, calm, false);
    roots.player(c, s.hero, now, calm, false);
    s.target.tick(now);
    s.target.draw(c, img, now);
    art.draw(c, img, s.hero, now, calm, s.monsters);
    roots.monster(c, s.target, now, calm, true);
    roots.player(c, s.hero, now, calm, true);
    art.front(c, now, calm, s.monsters);
    ember.draw(c, now, calm);
    mark.impact(c, s.monsters, now, calm);
    burst.draw(c, now, calm);
    dew.draw(c, now, calm, players, false);
    if (captions) {
      mark.label(c, s.monsters, now, calm, 1, NAME_FONT, s.hero, true);
      const fire = ember.caption(c, now, calm, s.hero, NAME_FONT, true);
      const gain = dew.caption(c, now, calm, s.hero, NAME_FONT, true, false);
      pulse.draw(c, now, calm, s.hero, NAME_FONT, true, Math.max(24, fire ?? 0, gain ?? 0));
    }
  };
  const bolt = (s: Cast, actionId: string, start: number, extra: Partial<MageBoltEvent> = {}): MageBoltEvent => ({
    projectile: "arrow", actionId, actorId: s.hero.id, targetId: s.target.id, x: HERO.x + 30, y: HERO.y - 50, launchedAt: start * 1000, ...extra,
  });
  /** ร่าย → ปล่อยศร → โดนเป้า แต่ละช่วงวาดหนึ่งรอบ */
  const shot = (moveId: string, extra: (s: Cast) => Partial<MageBoltEvent>, contact?: (s: Cast) => Parameters<ArcherArt["contact"]>[5] | undefined, hits = 1) =>
    (st: ClassStage) => {
      const t = st.now;
      const s = cast(heroId, target, t, gearBits);
      art.set(heroId, true);
      const a = id(moveId);
      art.cast(action(heroId, moveId, a, s.target.id, t - 0.3, 360), t - 0.3);
      pass(st.ctx, s, t);
      for (let i = 0; i < hits; i++) art.launch(bolt(s, a, t - 0.05, { arrowIndex: i, ...extra(s) }), t - 0.05, s.monsters);
      pass(st.ctx, s, t + 0.04);
      for (let i = 0; i < hits; i++) art.contact(a, t + 0.08, s.monsters, i, s.target.id, contact?.(s));
      pass(st.ctx, s, t + 0.12);
      pass(st.ctx, s, t + 0.3);
      art.cancel(heroId);
    };
  const fire = (s: Cast, finisher: boolean) => ({ x: s.target.wx, y: s.target.wy, casterId: heroId, remaining: 3000, finisher });
  const jobs: Job[] = [
    job("archer:basic", shot("archer.basic", () => ({})), ready),
    job("archer:volley", (st) => {
      shot(VOLLEY.id, () => ({}), undefined, 3)(st);
      // แตกกิ่ง (จังหวะเกินสามศร)
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("fork");
      art.launch(bolt(s, a, st.now - 0.05, { arrowIndex: ARCHER_VOLLEY.beats.length }), st.now - 0.05, s.monsters);
      art.contact(a, st.now, s.monsters, ARCHER_VOLLEY.beats.length, s.target.id);
      pass(st.ctx, s, st.now + 0.06);
    }, ready),
    job("archer:pierce", shot(PIERCE.id, () => ({ pierce: { x: HERO.x + 30, y: HERO.y - 40, dx: 1, dy: 0, length: 520 } })), ready),
    // (G18.80) ศรหยุดกลางจอแล้วจาง: แสง (bloom) และหัวศรถูกตัดด้วยกรอบของลำศรขณะจาง (ศรยาว 520 จางตอนปลายพ้นจอ
    //   Chrome ไม่ต้องตัด จึงไม่เคยสร้างงานวาดแบบนี้ ศรครั้งแรกในเกมค้าง 160–200 ms) · ใกล้ = ลำสั้นกว่าหัวศร (ชนมอนตัวที่ 4 ใกล้ตัว)
    job("archer:pierce-mid", shot(PIERCE.id, () => ({ pierce: { x: HERO.x + 30, y: HERO.y - 40, dx: 0.92, dy: -0.39, length: 240 } })), ready),
    job("archer:pierce-near", shot(PIERCE.id, () => ({ pierce: { x: HERO.x + 30, y: HERO.y - 40, dx: 0.8, dy: 0.6, length: 80 } })), ready),
    job("archer:tempest", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("tempest");
      art.cast(action(heroId, TEMPEST.id, a, s.target.id, st.now - 0.3, 400), st.now - 0.3);
      art.launch(bolt(s, a, st.now - 0.1, { tempest: { x: AIM.x, y: AIM.y, flightMs: 500 } }), st.now - 0.1, s.monsters);
      for (const dt of [0, 0.35, 0.8]) pass(st.ctx, s, st.now + dt);
      art.cancel(heroId);
    }, ready),
    job("archer:rain", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("rain");
      art.cast(action(heroId, RAIN.id, a, s.target.id, st.now - 0.3, 400), st.now - 0.3);
      art.launch(bolt(s, a, st.now - 0.1, { rain: { x: AIM.x, y: AIM.y, flightMs: 440 } }), st.now - 0.1, s.monsters);
      for (const dt of [0, 0.3, 0.7]) pass(st.ctx, s, st.now + dt);
      art.cancel(heroId);
    }, ready),
    job("archer:brand", (st) => {
      shot(BRAND.id, () => ({ fireArrow: true }), (s) => fire(s, false))(st);
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("brand-finish");
      art.launch(bolt(s, a, st.now - 0.05, { fireArrow: true }), st.now - 0.05, s.monsters);
      art.contact(a, st.now, s.monsters, 0, s.target.id, fire(s, true));
      pass(st.ctx, s, st.now + 0.1);
    }, ready),
    job("archer:seed", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("seed");
      art.cast(action(heroId, SEED.id, a, s.target.id, st.now - 0.3, 400), st.now - 0.3);
      pass(st.ctx, s, st.now);
      art.launch(bolt(s, a, st.now - 0.05, { seedArrow: true }), st.now - 0.05, s.monsters);
      pass(st.ctx, s, st.now + 0.03);
      art.contact(a, st.now + 0.06, s.monsters, 0, s.target.id, undefined, { x: s.target.wx, y: s.target.wy, remaining: 3000, own: true });
      for (const dt of [0.1, 0.5]) pass(st.ctx, s, st.now + dt);
      art.cancel(heroId);
    }, ready),
    job("archer:thorns", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const a = id("thorns");
      art.cast(action(heroId, THORNS.id, a, s.target.id, st.now - 0.3, 400), st.now - 0.3);
      art.launch(bolt(s, a, st.now - 0.05, { thornArrow: true }), st.now - 0.05, s.monsters);
      pass(st.ctx, s, st.now);
      const thorns = { x: s.target.wx, y: s.target.wy, tx: s.target.wx, ty: s.target.wy, combo: true, casterId: heroId };
      for (const i of [0, 1]) art.contact(a, st.now + 0.05, s.monsters, i, s.target.id, undefined, undefined, thorns, true);
      for (const dt of [0.1, 0.45]) pass(st.ctx, s, st.now + dt);
      art.cancel(heroId);
    }, ready),
    // บัฟปีกหนุนศรและไฟติดตัว (ขณะยืนและขณะร่าย)
    job("archer:buffs", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      art.set(heroId, true, 30_000, 9_000, 3);
      pass(st.ctx, s, st.now);
      art.cast(action(heroId, BRAND.id, id("buff"), s.target.id, st.now - 0.2, 400), st.now - 0.2);
      pass(st.ctx, s, st.now);
      art.cancel(heroId);
      art.set(heroId, true);
    }, ready),
    // ระเบิดไฟรอบตัว ไฟลาม ฟื้นค่า ตราล่า ชีพจรนักล่า พร้อมป้ายคำ
    job("archer:passives", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const t = st.now;
      burst.ignite(s.hero.x, s.hero.y, t - 0.12);
      burst.contact(s.target.x, s.target.y, t - 0.06);
      ember.ignite(id("ember"), 25, true, s.target.x, s.target.y, t - 0.1);
      dew.restore({ casterId: heroId, hp: 14, mp: 3 }, t - 0.1);
      mark.track(s.target.id, 3);
      mark.confirm(s.target.id, { casterId: heroId, count: 3, bonusPct: 30, x: s.target.wx, y: s.target.wy }, s.target, t - 0.1);
      pulse.confirm({ casterId: heroId, count: 3, every: 3, mp: 2 }, t - 0.1);
      pass(st.ctx, s, t, true);
      pass(st.ctx, s, t + 0.3, true);
    }, ready),
    // รากผูกมอนและโล่รากของเรา (รวมตอนโล่โดนตี)
    job("archer:roots", (st) => {
      const s = cast(heroId, target, st.now, gearBits);
      const t = st.now;
      roots.setRoot(s.target, 1500, t - 0.2);
      roots.setShield(s.hero, 4000, 40, t - 0.3);
      pass(st.ctx, s, t);
      roots.setShield(s.hero, 3600, 22, t);
      pass(st.ctx, s, t + 0.05);
      roots.setShield(s.hero, 0, 0, t);
      roots.setRoot(s.target, 0, t);
    }, ready),
  ];
  return jobs;
}

// ---------- Mage ----------

/** สกิลที่ใช้ได้จริงของ Mage (ไม่รวมสกิลติดตัว) */
export const MAGE_WARM_SPELLS: readonly string[] = MAGE_SKILLS.filter((s) => s.kind !== "passive" && trialMageAttack(s.id)).map((s) => s.id);
/** "mage541.fire.1" → "fire" */
const elementOf = (spellId: string): string => spellId.split(".")[1] ?? spellId;
/** ทิศของลูกพลัง (เรเดียน): ตรงแกน และเอียงขึ้น/ลง */
const BOLT_ANGLES = [0, 0.35, -0.5, 2.6] as const;

/**
 * (G18.119) ลูกพลังที่เพิ่งออกจากคทา หลายทิศ (Mage และ Cleric)
 * หางของลูกถูกกรอบตัดไว้ไม่ให้ยาวเกินทางที่บินมา: กรอบตัดโดนภาพจริงเฉพาะช่วงแรกที่บิน (ลูกที่บินไกลแล้ว Chrome ข้ามกรอบ)
 * อยู่ในงานตีปกติ ไม่แยกงาน (เหตุผลเดียวกับ CLERIC_SCHOOLS) · การวาดไล่สีในกรอบตัดเป็นตัววาดอีกชุด · trace มือถือ: ตีครั้งแรกค้าง 0.31–0.54 วินาทีเพราะไม่มีใครวาดช่วงนี้ไว้ก่อน
 */
function youngBolts(st: ClassStage, art: MageArt, heroId: string, calm: boolean, sun: boolean): void {
  const born = st.now - 0.012;
  const none = new Map<string, SlimeView>();
  for (const [i, angle] of BOLT_ANGLES.entries()) {
    const from = { x: -90 + i * 50, y: 0 };
    art.launch({
      actionId: `${heroId}:young:${i}`, actorId: heroId, targetId: "", ...from, launchedAt: born * 1000,
      air: { x: from.x + Math.cos(angle) * 400, y: from.y + Math.sin(angle) * 400 },
    }, born);
  }
  // หลายระยะ: สะเก็ดเล็ก ๆ ในหางต้องมีสักเม็ดคาบเส้นกรอบ จึงได้ตัววาดครบ
  for (const dt of [0, 0.006, 0.012, 0.019, 0.027, 0.036, 0.05]) art.front(st.ctx, st.now + dt, calm, none);
  // ลูกที่ยังบินอยู่ไม่ค้างไปถึงงานถัดไป (คำสั่งเดียวกับตอนผู้เล่นออกจากห้อง)
  art.set(heroId, false);
  art.set(heroId, true, sun);
}
const MAGE_STATUSES = ["burn", "chill", "freeze", "shock", "stagger", "stun"] as const;

/** งานของ Mage: ตัวร่ายกับลูกพลังเวท ทุกเวทในสมุด (วงพื้น ตัวร่าย จุดโดน) และสถานะบนมอนทุกชนิด */
export function mageJobs(img: WorldImages, calm: boolean, target: () => SlimeView): Job[] {
  const art = new MageArt();
  const heroId = "warm:mage";
  const gearBits = lookBits(classGear("mage", {}));
  art.set(heroId, true);
  const probe = target();
  const ready = () => art.ready() && probe.artReady();
  let n = 0;
  const body = (c: Ctx, s: Cast, now: number) => {
    s.target.tick(now);
    s.target.draw(c, img, now);
    art.draw(c, img, s.hero, now, calm, s.monsters);
    art.front(c, now, calm, s.monsters);
  };
  const jobs: Job[] = [
    // ตัวร่าย (ชาร์จที่ปลายไม้) ลูกพลังเวทลอย และจุดระเบิด
    job("mage:basic", (st) => {
      youngBolts(st, art, heroId, calm, false);
      const t = st.now;
      const s = cast(heroId, target, t, gearBits);
      const a = `warm:mage:basic:${++n}`;
      art.cast(action(heroId, MAGE_BASIC.moveId, a, s.target.id, t - 0.25, 400), t - 0.25);
      body(st.ctx, s, t);
      art.launch({ actionId: a, actorId: heroId, targetId: s.target.id, x: HERO.x + 40, y: HERO.y - 70, launchedAt: (t - 0.05) * 1000 }, t - 0.05);
      body(st.ctx, s, t + 0.03);
      art.contact(a, t + 0.06, s.monsters);
      body(st.ctx, s, t + 0.1);
      art.cancel(heroId);
    }, ready),
  ];
  // เวททุกบท: ช่วงร่าย ก่อนลง หลังลง และระลอกสุดท้าย (world.render: วงพื้น → ตัวร่าย → จุดโดน)
  // งานละธาตุ (เหตุผลเดียวกับ CLERIC_SCHOOLS)
  const paintSpell = (st: ClassStage, spellId: string): void => {
    const spell = trialMageAttack(spellId)!;
    const beats = spell.move.beats.map((b) => b.atMs);
    const impact = beats[0] ?? 500;
    const last = Math.max(beats.at(-1) ?? impact, impact);
    const c = st.ctx;
    const origin = { x: HERO.x, y: HERO.y };
    const aim = { x: AIM.x, y: AIM.y };
    const tip = { x: HERO.x + 52, y: HERO.y - 65 };
    c.save();
    c.scale(1 / UNIT, 1 / UNIT);
    for (const elapsed of [120, impact - 60, impact + 90, last + 260]) {
      affinity(c,spellId,5,origin,elapsed,impact,calm);
      paintMageGround(c, spellId, origin, aim, elapsed, impact, spell.size, beats, calm);
      paintMageCast(c, spellId, tip, origin, aim, elapsed, impact, spell.size, beats, spell.rank, calm);
    }
    for (const age of [40, 260]) paintMageImpact(c, spellId, aim, { x: HERO.x, y: HERO.y - 56 }, calm ? 180 : age, spell.size);
    c.restore();
  };
  for (const element of new Set(MAGE_WARM_SPELLS.map(elementOf))) {
    jobs.push(job(`mage:${element}`, (st) => { for (const id of MAGE_WARM_SPELLS) if (elementOf(id) === element) paintSpell(st, id); }, () => true));
  }
  jobs.push(job("mage:status", (st) => {
    const c = st.ctx;
    c.save();
    c.scale(1 / UNIT, 1 / UNIT);
    for (const kind of MAGE_STATUSES) for (const age of [80, 900]) paintMageStatus(c, kind, { x: AIM.x, y: AIM.y }, age, 1800 - age);
    c.restore();
  }, () => true));
  return jobs;
}

// ---------- Cleric (G18.119) ----------

/**
 * สกิลกดใช้ของ Cleric เก้าท่า (ท่าติดตัวแสดงผลผ่านท่าเหล่านี้) · งานละธาตุ
 * ไม่แยกงานละท่า: การ์ดจอสร้างตัววาดของงานเดียวกันพร้อมกัน จอโหลดจึงรอน้อยกว่า
 */
export const CLERIC_SCHOOLS = {
  light: ["lance", "verdict", "sun"],
  water: ["stream", "blessing", "tide"],
  earth: ["rupture", "shield", "temple"],
} as const satisfies Record<string, readonly ClericSkill[]>;

/** เหตุการณ์แสงของแต่ละท่าหลังร่ายจบ (ชนิดที่ห้องส่งจริง: server/rooms/cleric-light.ts) · at = จุดของเป้า */
function clericBeats(key: ClericSkill, at: { x: number; y: number }, hero: { x: number; y: number }): LightFx[] {
  const base = { actor: "warm:cleric", id: spellId(key), action: "warm" };
  const pulse = (size: number, index: number, id: ClericSkill = key): LightFx => ({ ...base, id: spellId(id), kind: "pulse", point: at, size, index });
  const strike = (combo = false): LightFx => ({ ...base, kind: "strike", target: "warm:foe", combo, mark: false, point: at });
  const aid = (value: number, seconds = 0, bonus = "", id: ClericSkill = key): LightFx => ({ ...base, id: spellId(id), kind: "aid", point: hero, target: "warm:cleric", value, seconds, bonus });
  switch (key) {
    case "sun": return [pulse(CLERIC_RADIUS.sun, 0), pulse(CLERIC_RADIUS.sun, 2), strike(), strike(true), aid(12, 0, "ตราลงทัณฑ์", "seal")];
    case "stream": return [strike(), { ...base, kind: "drain", point: hero, target: "warm:cleric", sources: [at] }, aid(24)];
    case "blessing": return [aid(120), aid(8, 0, "", "mercy")];
    case "tide": return [pulse(CLERIC_RADIUS.tide, -1), pulse(CLERIC_RADIUS.tide, 0), strike(), aid(64)];
    case "rupture": return [pulse(CLERIC_RADIUS.rupture, 0), strike()];
    case "shield": return [aid(90, 8), pulse(CLERIC_RADIUS.heart, 0, "heart"), aid(0, 0, "", "heart")];
    case "temple": return [pulse(CLERIC_RADIUS.temple, 0), strike()];
    default: return [];
  }
}

/**
 * งานของ Cleric: ท่าตีปกติ (ชาร์จ ลูกแสงบิน แตก) และเก้าท่า (ตัวร่าย วงร่าย ผลที่จุดโดน ฮีล โล่) ด้วยตัววาดเดียวกับเกม
 * เดิมแผนเตรียมภาพนับ Cleric เป็น Mage (ใช้ mageTrial ร่วมกัน) เลยเตรียมเวทของ Mage แทน และของ Cleric จ่ายตอนใช้ครั้งแรก
 */
export function clericJobs(img: WorldImages, calm: boolean, target: () => SlimeView): Job[] {
  // ภาพของ Cleric ใช้ร่วมกันทั้งหน้า · โหลดพลาดตรงนี้ = งานไม่พร้อม คิวข้ามไป (โลกลองโหลดใหม่เอง)
  void clericReady().catch(() => undefined);
  const art = new MageArt();
  const heroId = "warm:cleric";
  const gearBits = lookBits(classGear("cleric", {}));
  art.set(heroId, true, true);
  const probe = target();
  const ready = () => clericLoaded() && probe.artReady();
  let n = 0;
  const body = (c: Ctx, s: Cast, now: number) => {
    s.target.tick(now);
    s.target.draw(c, img, now);
    art.draw(c, img, s.hero, now, calm, s.monsters);
    art.front(c, now, calm, s.monsters);
  };
  const jobs: Job[] = [
    job("cleric:basic", (st) => {
      youngBolts(st, art, heroId, calm, true);
      const t = st.now;
      const s = cast(heroId, target, t, gearBits);
      const a = `warm:cleric:basic:${++n}`;
      art.cast(action(heroId, CLERIC_BASIC.moveId, a, s.target.id, t - 0.25, 400), t - 0.25);
      body(st.ctx, s, t);
      art.launch({ actionId: a, actorId: heroId, targetId: s.target.id, x: HERO.x + 40, y: HERO.y - 70, launchedAt: (t - 0.05) * 1000 }, t - 0.05);
      body(st.ctx, s, t + 0.03);
      art.contact(a, t + 0.06, s.monsters);
      body(st.ctx, s, t + 0.1);
      art.cancel(heroId);
      // แสงแตกหมดในงานนี้: งานถัดไปเริ่มที่เวลาก่อนมันแตก อายุติดลบแล้วตัววาดของ Cleric คิดเลขไม่ได้
      art.front(st.ctx, t + 1, calm, s.monsters);
    }, ready),
  ];
  const spell = (st: ClassStage, key: ClericSkill): void => {
    const c = st.ctx;
    const t = st.now;
    const s = cast(heroId, target, t, gearBits);
    const a = `warm:cleric:${key}:${++n}`;
    const hero = { x: HERO.x, y: HERO.y };
    const at = { x: AIM.x, y: AIM.y - 35 };
    const ms = 420;
    const e: LightFx = { kind: "cast", actor: heroId, id: spellId(key), action: a, ms, cd: 1000, focus: [] };
    // ตัวร่ายท่านี้ (แสงที่ปลายคทาตามธาตุ)
    cueSpell(e);
    art.cast(action(heroId, CLERIC_BASIC.moveId, a, s.target.id, t - 0.3, ms), t - 0.3);
    body(c, s, t);
    art.cancel(heroId);
    c.save();
    c.scale(1 / UNIT, 1 / UNIT);
    for (const age of [140, ms + 120]) for (const front of [false, true]) clericArt(c, e, age, calm, hero, undefined, front, true, true);
    for (const beat of clericBeats(key, at, hero)) {
      for (const age of [90, 420]) for (const front of [false, true]) clericArt(c, beat, age, calm, hero, hero, front, true, true);
    }
    if (key === "lance") {
      const from = { x: HERO.x + 40, y: HERO.y - 70 };
      for (const [d, dx, dy] of [[90, 1, 0], [200, 0.94, 0.34]] as const) {
        solarArrow(c, { x: from.x + dx * d, y: from.y + dy * d + 16, angle: Math.atan2(dy, dx), d, origin: from }, (d / SOLAR_PATH.speed) * 1000, calm);
      }
      for (const age of [60, 260]) flash(c, at, age, calm);
      for (const left of [SOLAR_PATH.markMs - 120, 900]) stamp(c, { x: AIM.x, y: AIM.y, cy: at.y }, left, calm);
    }
    if (key === "verdict") {
      for (const u of [0.35, 0.85]) descending(c, { x: AIM.x, y: AIM.y }, u, calm);
      for (const combo of [false, true]) {
        c.save();
        c.translate(at.x, at.y + 28);
        c.globalAlpha *= 0.8;
        seal(c, "light", combo ? 69 : 45, calm ? 0 : -0.2);
        c.restore();
        for (const age of [70, 320]) verdict(c, at, age, combo, calm);
      }
    }
    if (key === "rupture" || key === "temple") slowBadge(c, AIM.x - 55, AIM.y - 80);
    c.restore();
  };
  for (const [school, keys] of Object.entries(CLERIC_SCHOOLS)) {
    jobs.push(job(`cleric:${school}`, (st) => { for (const key of keys) spell(st, key); }, ready));
  }
  return jobs;
}

// ---------- Assassin (G18.119) ----------

/**
 * งานของ Assassin: ตีปกติ ทุกท่ากดใช้ (วงพื้น ตัวละคร แสงหน้า) มีดที่ขว้าง กองพิษ ตราและพิษบนมอน
 * เดิมเตรียมแค่ภาพตัวละคร (jobArtReady) ส่วนแสงของท่าจ่ายตอนใช้ครั้งแรก
 */
export function assassinJobs(img: WorldImages, calm: boolean, target: () => SlimeView): Job[] {
  // ภาพของ Assassin ใช้ร่วมกันทั้งหน้า · โหลดพลาดตรงนี้ = งานไม่พร้อม คิวข้ามไป
  void assassin.ready().catch(() => undefined);
  const heroId = "warm:assassin";
  const gearBits = lookBits(classGear("assassin", {}));
  const probe = target();
  const ready = () => assassin.loaded() && probe.artReady();
  const angle = Math.atan2(AIM.y - HERO.y, AIM.x - HERO.x);

  const strike = (st: ClassStage, moveId: string, kind: "basic" | "skill", ages: readonly number[], dash = false): void => {
    const c = st.ctx;
    const t = st.now;
    const s = cast(heroId, target, t, gearBits);
    s.target.tick(t);
    s.target.draw(c, img, t);
    assassin.set(s.hero, true, moveId === DAGGERS.step.id);
    if (dash) assassin.blink(s.hero, { x: HERO.x, y: HERO.y, toX: AIM.x, toY: AIM.y }, t - 0.12);
    for (const ms of ages) {
      const a = makeAction({ moveId, kind, angle, startAt: t - ms / 1000, own: true });
      if (a) s.hero.startAction(a);
      assassin.ground(c, s.hero, t, calm);
      assassin.paint(c, s.hero, t, calm);
    }
    assassin.set(s.hero, false);
  };

  const jobs: Job[] = [job("assassin:basic", (st) => strike(st, "assassin.basic", "basic", [90, 260, 420]), ready)];
  // งานละธาตุ (เหตุผลเดียวกับ CLERIC_SCHOOLS)
  for (const element of ["wind", "poison", "dark"] as const) {
    jobs.push(job(`assassin:${element}`, (st) => {
      for (const [moveId, move] of KNIFE_MOVES) {
        if (move.element !== element) continue;
        const beats = move.beats.map((b) => b.atMs);
        const first = beats[0] ?? 150;
        const last = beats.at(-1) ?? first;
        strike(st, moveId, "skill", [first * 0.6, first + 40, last + 80], moveId === DAGGERS.lunge.id || moveId === DAGGERS.night.id);
      }
    }, ready));
  }
  // มีดลม มีดพิษ และขวดพิษที่ลอยไป แล้วแตกเป็นกองพิษ · ตรา/พิษบนมอน และตราแตก
  jobs.push(job("assassin:flights", (st) => {
    const c = st.ctx;
    const t = st.now;
    const flights = new KnifeFlights();
    const none = new Map<string, { wx: number; wy: number; alive: boolean }>();
    for (const [i, kind] of (["gust", "mist", "maze"] as const).entries()) {
      for (const index of [0, 1]) {
        flights.launch({
          actionId: `warm:assassin:${kind}:${index}`, actorId: heroId, targetId: "", x: HERO.x, y: HERO.y - 40 + i * 30, launchedAt: (t - 0.05) * 1000,
          knifeFlight: { kind, x: AIM.x - index * 40, y: AIM.y + i * 20, flightMs: 180, index },
        }, t - 0.05);
      }
    }
    for (const dt of [0, 0.1, 0.25, 0.9]) for (const ground of [true, false]) flights.paint(c, t + dt, ground, calm, none);
    const x = AIM.x / UNIT;
    const y = AIM.y / UNIT;
    for (const age of [0.1, 1.4]) for (const mark of [false, true]) statusGlyph(c, x - (mark ? 0 : 53), y - (mark ? 56 : 0), mark, age, 3 - age);
    for (const u of [0.2, 0.7]) breakShadow(c, x, y, u, calm);
  }, () => true));
  return jobs;
}
