// (G11.97 G11.98 แชมป์ 31 ธ.ค. 2026) สนามจำลองประลอง: ใช้โค้ดต่อสู้จริงทั้งหมด ไม่เปิดเครือข่าย ไม่มีเซฟ เดินนาฬิกาเอง
// - "field" = FieldRoom ห้องเดียวกันทั้งสองคน มีมอนและเพื่อนยืนข้าง ๆ (ไว้ตรวจว่าไม่โดนคนนอก)
// - "town"  = DummyBout คนละสนาม แบบที่ TownRoom.combatOf สร้างตอนประลองในเมือง
// ตัวละครเป็นทางเดียวกับออนไลน์ (Novice profile) ผ่าน createRuntime ของห้องจริง
import { getServices, setServices, type ServerServices } from "../../src/services.ts";
import { C2S, FIRST_MAP } from "@upclass/shared";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { novicePointsEarned, noviceRaiseCost } from "@upclass/shared/rules/novice.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import type { StatBlock, StatId } from "@upclass/shared";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { currentFieldRoomConfig } from "../../src/rooms/config.ts";
import { FieldRoom, type PlayerRuntime } from "../../src/rooms/FieldRoom.ts";
import { MonsterBrain } from "../../src/rooms/monsters.ts";
import { DummyBout } from "../../src/town/dummy-bout.ts";
import { LinkWatcher } from "../../src/world/links.ts";
import { DuelSeat, advanceSpar, createSpar } from "../../src/social/sparring.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Place = "field" | "town";
export interface Hero { job: NoviceClass; level: number; jobLevel?: number; ranks: Record<string, number>; stats?: Partial<StatBlock>; gear?: readonly string[] }
export interface Sent { to: string; type: string; msg: any }

const LAYOUT: MapLayout = { ...FIRST_MAP, links: [], spawn: { x: 1000, y: 800, clearRadius: 0 }, paintedInGround: true, props: [] };
const WORLD = emptyCollisionWorld(LAYOUT.width, LAYOUT.height);
export const STEP = 50;

// (G7.163) ห้องจริงอ่านแฟชั่นจากบริการตอนสร้างตัวละคร · สังเวียนนี้ไม่มีไฟล์บันทึก จึงใช้บริการว่าง
try { getServices(); } catch { setServices({} as ServerServices); }
class Arena extends FieldRoom {
  protected override readonly fieldLayout: any = LAYOUT;
  constructor(private readonly host: Bench) {
    super();
    this.now = host.now;
    this.rng = host.random;
    this.clients = host.clients;
    this.exits = new LinkWatcher(LAYOUT.id, LAYOUT);
    this.cfg = { ...currentFieldRoomConfig(), manualClock: host.clock, random: host.random, collision: WORLD, sight: WORLD, areaEvents: false, nearMonsters: false };
  }
  protected override duelOf(sid: string) { return this.host.seats.get(sid); }
  override broadcast(type: any, msg?: any): void { this.host.sent.push({ to: "*", type: String(type), msg }); }
  tick(now: number, dt: number) {
    this.now = now;
    for (const rt of this.runtimes.values()) { this.flushBuffered(rt); this.updatePlayer(rt, dt); }
    this.resolveDueHits();
  }
}

export class Bench {
  readonly clock = { t: 1_000_000 };
  readonly sent: Sent[] = [];
  readonly seats = new Map<string, DuelSeat>();
  readonly rts = new Map<string, PlayerRuntime>();
  private readonly people = new Map<string, any>();
  readonly clients: any = Object.assign([], { getById: (sid: string) => this.people.get(sid) });
  readonly arena: Arena;
  readonly bouts = new Map<string, DummyBout>();
  readonly spar: ReturnType<typeof createSpar>;
  readonly outsider: PlayerRuntime;
  readonly monster: MonsterBrain;

  constructor(readonly place: Place, a: Hero, b: Hero, readonly random: () => number = () => 0.5, readonly gap = 120) {
    setNoviceMode(true);
    this.arena = new Arena(this);
    const at = { x: 1000, y: 800 };
    this.spawn("a", a, at.x, at.y);
    this.spawn("b", b, at.x + gap, at.y);
    this.outsider = this.spawn("c", { job: "novice", level: 30, ranks: {} }, at.x + gap, at.y + 40);
    this.monster = new MonsterBrain("wild", { ...SLIME_LEAF, maxHp: 1_000_000 }, { x: at.x + gap + 30, y: at.y - 20 }, this.arena as any, null, undefined, false);
    if (place === "field") {
      for (const rt of this.rts.values()) this.arena["runtimes"].set(rt.sessionId, rt);
      this.arena["monsterBrains"].set("wild", this.monster);
    } else for (const rt of this.rts.values()) this.bouts.set(rt.sessionId, this.bout(rt));
    const view = (sid: string) => { const rt = this.rts.get(sid)!; return { sessionId: sid, playerId: rt.playerId, maxHp: rt.state.maxHp, x: rt.state.x, y: rt.state.y } as any; };
    this.spar = createSpar(this.now, view("a"), view("b"));
  }
  get now() { return this.clock.t; }
  rt(sid: string) { return this.rts.get(sid)!; }
  room(sid: string): FieldRoom { return this.place === "field" ? this.arena : this.bouts.get(sid)!; }

  private bout(rt: PlayerRuntime) {
    return new DummyBout(rt as any, {
      duelOf: (sid) => this.seats.get(sid), opponent: (sid) => this.bouts.get(sid),
      dummy: { x: 1150, y: 790 }, layout: LAYOUT, collision: WORLD, random: this.random, manualClock: this.clock,
      exits: this.arena["exits"], clients: this.clients, show: (type, msg) => this.sent.push({ to: "*", type, msg }),
    }, this.now);
  }
  private spawn(sid: string, h: Hero, x: number, y: number) {
    const statsAdded = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0, ...h.stats };
    const equipped = (h.gear ?? []).map((itemTypeId, i) => ({ slot: equipmentOf(itemTypeId)!.slot, itemTypeId, stackId: `${sid}-${i}` }));
    const rt = this.arena["createRuntime"](sid, {
      playerId: `player-${sid}`, name: sid, level: h.level, exp: 0, equipped, transferTicket: null,
      mageTrial: h.job === "mage" || h.job === "cleric", clericTrial: h.job === "cleric", archerTrial: h.job === "archer", assassinTrial: h.job === "assassin",
      growth: { jobId: h.job === "novice" ? "novice" : h.job, jobLevel: h.jobLevel ?? h.level, jobExp: 0, record: { statsAdded, skillsLearned: { ...h.ranks } } },
    } as any);
    rt.state.x = x; rt.state.y = y;
    this.rts.set(sid, rt);
    this.people.set(sid, { sessionId: sid, send: (type: string, msg: any) => this.sent.push({ to: sid, type, msg }) });
    return rt;
  }

  /** เริ่มประลองและข้ามนับถอยหลัง */
  begin() {
    const s = createSpar(this.now, { sessionId: "a", maxHp: this.rt("a").state.maxHp, x: this.rt("a").state.x, y: this.rt("a").state.y } as any,
      { sessionId: "b", maxHp: this.rt("b").state.maxHp, x: this.rt("b").state.x, y: this.rt("b").state.y } as any);
    Object.assign(this.spar, s);
    this.seats.set("a", new DuelSeat(this.spar, 0));
    this.seats.set("b", new DuelSeat(this.spar, 1));
    this.run(SPAR.countdown + STEP);
    return this;
  }
  /** ปิดประลองแบบห้องจริง: ที่นั่งหายไป */
  close() { this.seats.clear(); }
  tick() {
    this.clock.t += STEP;
    if (this.seats.size) advanceSpar(this.spar, this.now);
    if (this.place === "field") this.arena.tick(this.now, STEP / 1000);
    else for (const bout of this.bouts.values()) bout.tick(this.now, STEP / 1000);
  }
  run(ms: number, each?: () => void) { for (let t = 0; t < ms; t += STEP) { this.tick(); each?.(); } }
  private seq = 0;
  attack(sid: string, msg: Record<string, unknown>) {
    const requestId = `r-${sid}-${++this.seq}`;
    const foe = this.rt(sid === "a" ? "b" : "a").state;
    this.room(sid)["messages"][C2S.attack](this.people.get(sid), { requestId, aimX: foe.x, aimY: foe.y, ...msg });
    return requestId;
  }
  rejected(requestId: string): string | undefined {
    return this.sent.find((s) => s.type === "rejected" && s.msg.requestId === requestId)?.msg.reason;
  }
}

/** แต้มสเตตัสตามเลเวล: ค่าหลัก 2 ส่วน VIT 1 ส่วน (แบบเดียวกับ tools/farm-fair-sim.mts) */
export function statsAt(job: NoviceClass, level: number): Partial<StatBlock> {
  const total = novicePointsEarned(level), out: Partial<Record<StatId, number>> = {};
  let left = total;
  for (const [id, share] of [[CLASS_PROFILES[job].main, 2 / 3], ["vit", 1]] as [StatId, number][]) {
    let added = 0;
    for (let cost = noviceRaiseCost(id, 0, 1); cost <= Math.min(left, total * share); ) {
      const next = noviceRaiseCost(id, 0, added + 1);
      if (next > Math.min(left, total * share)) break;
      added++; cost = next;
    }
    left -= noviceRaiseCost(id, 0, added);
    out[id] = added;
  }
  return out;
}
