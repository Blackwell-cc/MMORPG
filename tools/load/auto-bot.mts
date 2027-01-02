// (G18.70 แชมป์ ทีม H 25 ธ.ค. 2026) AUTO ของบอททดสอบโหลด (bots.mts --auto on): เลือกเป้าด้วย huntOrder ตัวเดียวกับเกม
// (client/src/logic/auto-hunt.ts ค่าเริ่ม AUTO_DEFAULT: รัศมี 15 เมตร ตีทุกชนิด ไม่แย่งมอนที่คนอื่นตีอยู่ เก็บของที่ตก)
// ทุก 140 ms เหมือน scenes/auto-control.ts · สกิล Novice ฟันฉับ (ท่า warrior.skill1) เมื่อคูลดาวน์ครบและมานาพอ (มานาจาก S2C.growth)
// ไม่งั้นตีธรรมดา · ห้องส่งเฉพาะมอนใกล้ตัว (state.nearMonsters) = ส่ง C2S.autoArea ด้วย AreaSync ของเกม (ซ้ำทุก 5 วินาที)
// ต่างจากเกม: ไม่มียา (บอทไม่มียา ล้มแล้วกลับเมืองตาม bots.mts) ไม่เช็กเส้นสายตาและลำธาร ไม่ถอยหลัง เดินตรงเข้าหาจุด
import { AUTO_DEFAULT, AreaSync, autoArea, distance, huntOrder, isHuntSkill, type HuntOrder } from "../../packages/client/src/logic/auto-hunt.ts";
import { skillMoveOf, skillMpOf } from "../../packages/client/src/logic/novice-tree.ts";
import { dropClaim, dropHidden } from "../../packages/client/src/logic/world-rules.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { CLASS_SKILLS, skillCooldownMs } from "@upclass/shared/data/class-books.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { NOVICE_SKILL_BOOK } from "@upclass/shared/data/novice-skills.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";

/** รอบตัดสินใจของ AUTO ในเกม (auto-control.ts r.next = now + 140) */
export const AUTO_TICK_MS = 140;
/** มอนที่ถูกตีแล้วมีผู้เล่นอื่นใกล้เท่านี้ = มีคนสู้อยู่ (auto-control.ts CONTEST_RADIUS) */
export const CONTEST_RADIUS = 420;
/** สกิลที่บอท Novice เรียนแล้วตั้งแต่สร้างตัวละคร (startRank 1) */
export const AUTO_SKILLS: readonly string[] = [...NOVICE_SKILL_BOOK.values()].filter((s) => s.kind === "active" && s.startRank > 0 && s.move).map((s) => s.id);
/** ตีธรรมดาห่างกันเท่านี้ (เท่ากับบอทเดิม 600–900 ms) */
const BASIC_GAP_MS = 600;

type Vec = { x: number; y: number };
export type AutoMob = Vec & { id: string; typeId: string; level?: number; hp: number; maxHp: number; shield?: number; shieldMax?: number; mode?: string };
export type AutoDrop = Vec & { id: string; itemTypeId: string; priorityOwnerId: string; priorityUntil: number; priorityParty: string; personal: boolean };
export type AutoMe = Vec & { id: string; hp: number };
export type AutoPlayer = Vec & { id: string; hp: number };

/** ภาพของห้องที่ AUTO ใช้ในรอบหนึ่ง */
export interface AutoView {
  me: AutoMe;
  anchor: Vec;
  mobs: AutoMob[];
  drops: AutoDrop[];
  others: AutoPlayer[];
  serverNow: number;
  near: boolean;
}

/** สิ่งที่บอทต้องส่ง (bots.mts แปลงเป็นข้อความ) */
export type AutoAct =
  | { kind: "move"; x: number; y: number }
  | { kind: "stop" }
  | { kind: "attack"; target: AutoMob; skillId?: string }
  | { kind: "pickup"; dropId: string }
  | { kind: "area"; area: { x: number; y: number; r: number } | undefined };

/** (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) อาชีพและระดับสกิลของบอท (seed-bots.mts) · ไม่ใส่ = Novice ฟันฉับแบบเดิม */
export type BotKit = { job: NoviceClass; ranks: Readonly<Record<string, number>> };
const RANGED: readonly NoviceClass[] = ["archer", "mage", "cleric", "soul-binder"];
/** ท่าโจมตีของอาชีพนี้ที่บอทเรียนแล้ว · ไม่รวมบัฟ ฮีล และสกิลติดตัว */
function attacksOf(kit: BotKit): { id: string; send: string; reach: number }[] {
  const ranged = RANGED.includes(kit.job);
  return [...CLASS_SKILLS[kit.job].book.values()].flatMap((s) => {
    if (s.kind === "passive" || !(kit.ranks[s.id]! > 0) || !(skillCooldownMs(s.id, kit.ranks) > 0) || !isHuntSkill(s.id)) return [];
    const send = ranged ? s.id : skillMoveOf(s.id), move = getMove(send);
    return ranged ? [{ id: s.id, send, reach: Number.POSITIVE_INFINITY }] : move ? [{ id: s.id, send, reach: skillReach(move) }] : [];
  });
}

export class AutoPilot {
  private readonly attacks: ReturnType<typeof attacksOf>;
  private busyUntil = 0;
  /** จำนวนรอบที่ AUTO สั่งแต่ละอย่าง (ดูว่าบอทได้สู้จริงไหม) */
  readonly orders: Record<string, number> = {};
  constructor(private readonly kit?: BotKit) {
    this.attacks = kit ? attacksOf(kit) : [];
  }
  private mp: number | undefined;
  private focus: string | undefined;
  private readonly ready = new Map<string, number>();
  private nextBasic = 0;
  private readonly avoid = new Map<string, number>();
  private readonly area = new AreaSync();

  /** S2C.growth (มานาจริงของเซิร์ฟเวอร์) */
  growth(e: { mp?: number } | undefined): void {
    if (typeof e?.mp === "number") this.mp = e.mp;
  }

  /** ห้องใหม่ (ล้มแล้วกลับมา ย้ายแมพ): ส่งพื้นที่ล่าอีกครั้ง ลืมเป้าเดิม */
  reset(): void {
    this.area.invalidate();
    this.focus = undefined;
    this.avoid.clear();
  }

  step(view: AutoView, now: number): AutoAct[] {
    const acts: AutoAct[] = [];
    // (G18.171) เกมติ๊กมอนทุกชนิดของแมพที่อยู่ให้เอง · ค่าเริ่มมีแต่ชนิดของทุ่งใบอ่อน บอทในแมพอื่นจึงเคยยืนเฉย
    const config = this.kit ? { ...AUTO_DEFAULT, targets: [...new Set(view.mobs.map((m) => m.typeId))] } : AUTO_DEFAULT;
    // เกมส่งพื้นที่เฉพาะห้องที่ส่งมอนใกล้ตัว (connection.ts sendAutoArea) · ห้องอื่นไม่ส่ง
    this.area.push(autoArea(config, view.anchor), now, (a) => view.near && (acts.push({ kind: "area", area: a }), true), view.near);
    for (const [id, until] of this.avoid) if (until <= now) this.avoid.delete(id);
    const kit = this.kit;
    const ready = kit ? this.attacks.filter((s) => now >= (this.ready.get(s.id) ?? 0) && this.mp !== undefined && this.mp >= skillMpOf(s.id, kit.ranks))
      .sort((a, b) => (this.ready.get(a.id) ?? 0) - (this.ready.get(b.id) ?? 0)).map((s) => ({ id: s.send, reach: s.reach })) : AUTO_SKILLS.flatMap((id) => {
      const moveId = skillMoveOf(id);
      const move = getMove(moveId);
      return move && now >= (this.ready.get(id) ?? 0) && this.mp !== undefined && this.mp >= skillMpOf(id, undefined) ? [{ id: moveId, reach: skillReach(move) }] : [];
    });
    const drops = view.drops
      .filter((d) => !dropHidden(d, view.me.id) && dropClaim(d, view.me.id, view.serverNow) !== "other")
      .map((d) => ({ id: d.id, x: d.x, y: d.y, gear: false }));
    const order: HuntOrder = huntOrder({
      me: view.me, anchor: view.anchor, mage: kit?.job === "mage" || kit?.job === "cleric", ...(kit?.job === "archer" ? { archer: true } : {}), config, mobs: view.mobs, drops, ready, focus: this.focus,
      avoid: (id) => this.avoid.has(id), clear: () => true,
      contested: (m) => view.others.some((o) => distance(o, m) < CONTEST_RADIUS),
    });
    const what = order.kind === "attack" ? (order.skill ? "skill" : "basic") : order.kind;
    this.orders[what] = (this.orders[what] ?? 0) + 1;
    if (order.kind === "attack") this.focus = order.target.id;
    else if (this.focus && !view.mobs.some((m) => m.id === this.focus)) this.focus = undefined;
    if (order.kind === "pickup") {
      this.avoid.set(order.id, now + 3500);
      acts.push({ kind: "stop" }, { kind: "pickup", dropId: order.id });
    } else if (order.kind === "approach") {
      const d = distance(view.me, order.point);
      acts.push(d > order.gap ? { kind: "move", x: order.point.x - view.me.x, y: order.point.y - view.me.y } : { kind: "stop" });
    } else if (order.kind === "attack") {
      acts.push({ kind: "stop" });
      const own = this.attacks.find((s) => s.send === order.skill);
      if (kit && now < this.busyUntil) return acts;
      if (kit && own) {
        this.ready.set(own.id, now + skillCooldownMs(own.id, kit.ranks) + 60);
        this.busyUntil = now + 700;
        if (this.mp !== undefined) this.mp -= skillMpOf(own.id, kit.ranks);
        acts.push({ kind: "attack", target: order.target, skillId: own.send });
        return acts;
      }
      const novice = order.skill ? AUTO_SKILLS.find((id) => skillMoveOf(id) === order.skill) : undefined;
      if (novice) {
        this.ready.set(novice, now + (NOVICE_SKILL_BOOK.get(novice)?.cooldownMs ?? 1000));
        if (this.mp !== undefined) this.mp -= skillMpOf(novice, undefined);
        acts.push({ kind: "attack", target: order.target, skillId: order.skill });
      } else if (now >= this.nextBasic) {
        this.nextBasic = now + BASIC_GAP_MS + Math.random() * 300;
        acts.push({ kind: "attack", target: order.target });
      }
    } else acts.push({ kind: "stop" });
    return acts;
  }
}
