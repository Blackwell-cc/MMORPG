// (G12.35 แชมป์ 31 ธ.ค. 2026) ผู้เล่นจำลองที่เปิด AUTO ในห้องจริง ใช้วัดและทดสอบ AUTO กับบอสทุกตัว
// สมอง AUTO จริงของเครื่องผู้เล่น (scenes/auto-control.ts) + ตัวเดินจริง (ClickMover) + ห้องจริงบนเซิร์ฟเวอร์ · นาฬิกาเดินเอง ไม่ต้องรอเวลาจริง
// ส่วนที่จำลอง: หน้าจอ (หน้าต่าง AUTO และข้อความ) และการส่งท่าแทน FieldScene.huntInput · ไม่มีความช้าของเน็ต
import { registerHooks } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { C2S, S2C, type PartyInvitesEvent, type PartyResult } from "@upclass/shared";
import { ARCHER_SKILL_BOOK, BURST, FIRE_BURST, ROOTS, WING, rangedTrial } from "@upclass/shared/data/archer.ts";
import { CLASS_SKILLS, classOfSkill, skillCooldownMs, skillOf } from "@upclass/shared/data/class-books.ts";
import { keyOf, supports } from "@upclass/shared/data/cleric-plan.ts";
import { LIGHT_EVENT } from "@upclass/shared/data/cleric.ts";
import { EQUIPMENT, allowsEquipment, type EquipmentClass } from "@upclass/shared/data/equipment.ts";
import type { FieldBossDef } from "@upclass/shared/data/field-bosses.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { trialMageAttack, trialMageCooldownId } from "@upclass/shared/data/mage-541.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { expToNextLevel } from "@upclass/shared/data/progression.ts";
import { applyJobExpGain, classStartPoints, decideLearn, jobExpFromBaseExp, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import { noviceRaiseCost, novicePointsEarned } from "@upclass/shared/rules/novice.ts";
import { createServer } from "../../src/app.ts";
import { SKILL_TREE_REFUND, growthLedger } from "../../src/growth/room-growth.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { order as soulOf } from "../../src/rooms/soul/index.mjs";
import { geodeFor, cobraFor, marshalFor, bellFor, bastionFor, dewdropFor, glasswingFor, twinpineFor, calendarFor, type OakBrain } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { newRequestId, until, watch } from "./helpers.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const STUB = "data:text/javascript," + encodeURIComponent(
  "class Quiet{isOpen=false;constructor(){return new Proxy(this,{get:(t,k)=>k in t?t[k]:()=>undefined})}}; export {Quiet as AutoWindow, Quiet as AutoRangeBar};");
registerHooks({ resolve: (spec, ctx, next) => (/\/ui\/auto-(window|range-bar)\.ts$/.test(spec) ? { url: STUB, shortCircuit: true } : next(spec, ctx)) });
const g = globalThis as any;
g.location ??= { search: "" };
class Store {
  private readonly rows = new Map<string, string>();
  get length() { return this.rows.size; }
  key(i: number) { return [...this.rows.keys()][i] ?? null; }
  getItem(k: string) { return this.rows.get(k) ?? null; }
  setItem(k: string, v: string) { this.rows.set(k, v); }
}
const { byId: soulPlan } = (await import("@upclass/shared/data/soul-plan.mjs" as string)) as { byId: Record<string, { cost: number }> };
const client = (f: string) => import(new URL(`../../../client/src/${f}.ts`, import.meta.url).href) as Promise<any>;

export interface Build { level: number; job: NoviceClass; stats: Record<string, number>; skills: Record<string, number>; gear: [string, string][] }
const MAIN: Record<NoviceClass, string> = { novice: "str", warrior: "str", archer: "dex", mage: "int", assassin: "agi", "soul-binder": "int", cleric: "int" };
/** Job ของคนที่เปลี่ยนอาชีพตอนเลเวล 10 แล้วล่ามาถึงเลเวลนี้ */
function jobLevelAt(job: NoviceClass, level: number): number {
  if (job === "novice") return 10;
  let at = { jobLevel: 1, jobExp: 0 };
  for (let l = 10; l < level; l++) at = applyJobExpGain(at.jobLevel, at.jobExp, jobExpFromBaseExp(expToNextLevel(l)), job);
  return at.jobLevel;
}
/** ตัวละครธรรมดาของเลเวลนี้: แต้มสเตตัสครึ่งหนึ่งลงค่าหลัก ครึ่งหนึ่งลง VIT · สกิลเรียนไล่ทีละระดับทุกท่าจนแต้มหมด · ของตามเลเวลไม่มีออปชัน */
export function buildFor(job: NoviceClass, level: number): Build {
  const stats: Record<string, number> = { [MAIN[job]]: 0, vit: 0 };
  let points = novicePointsEarned(level);
  for (;;) {
    const id = Object.keys(stats).sort((a, b) => stats[a]! - stats[b]!)[0]!;
    const cost = noviceRaiseCost(id as never, stats[id]!, 1);
    if (cost > points) break;
    points -= cost;
    stats[id]! += 1;
  }
  let skills: Record<string, number> = {};
  const book = CLASS_SKILLS[job].book, jobLevel = jobLevelAt(job, level);
  // ท่ากดใช้ก่อน แล้วสกิลติดตัว · ระดับละ 1 วนไป (อยากให้ AUTO มีครบทุกท่าที่เลเวลนี้เรียนได้)
  const defs = [...book.values()].sort((a, b) => Number(a.kind === "passive") - Number(b.kind === "passive"));
  for (let more = true; more; ) {
    more = false;
    for (const def of defs) {
      const want = { [def.id]: (skillRanksOf(skills, book.values())[def.id] ?? 0) + 1 };
      const r = decideLearn(jobLevel, skills, want, book, classStartPoints(job === "novice"), job);
      if (r.ok) { skills = r.skillsLearned; more = true; }
    }
  }
  const role = job as EquipmentClass, best = new Map<string, { id: string; level: number }>();
  for (const [id, def] of Object.entries(EQUIPMENT)) {
    if (def.minLevel > level || !["right-hand", "left-hand", "hat", "body", "legs"].includes(def.slot) || !allowsEquipment({ ...def, itemTypeId: id }, role)) continue;
    if (def.minLevel > (best.get(def.slot)?.level ?? -1)) best.set(def.slot, { id, level: def.minLevel });
  }
  return { level, job, stats, skills, gear: [...best].map(([slot, b]) => [slot, b.id]) };
}

export interface Person extends Awaited<ReturnType<typeof enter>> {}
type Spot = { x: number; y: number };

async function enter(a: Arena, build: Build, name: string, at: Spot, opt: { bag?: [string, number][] }) {
  const { services, server, db, room, bossDef } = a;
  const key = newRequestId("auto-" + name);
  const { playerId } = await services.save.loadOrCreatePlayer(key, name);
  const now = Date.now(), n = (k: string) => build.stats[k] ?? 0;
  db.prepare("UPDATE players SET level=?, exp=0, job_id=?, job_level=?, job_exp=0, str_added=?, agi_added=?, dex_added=?, vit_added=?, int_added=? WHERE player_id=?")
    .run(build.level, build.job, jobLevelAt(build.job, build.level), n("str"), n("agi"), n("dex"), n("vit"), n("int"), playerId);
  // จดว่าคืนแต้มผังเก่าไปแล้ว ไม่งั้นเข้าเกมครั้งแรกแต้มสกิลถูกคืนหมด
  await growthLedger().resetSkills!({ playerId, requestId: SKILL_TREE_REFUND, decide: () => ({ ok: true, refunded: 0 }) } as never);
  for (const [id, rank] of Object.entries(build.skills)) db.prepare("INSERT INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)").run(playerId, id, rank, now);
  db.prepare("DELETE FROM equipped_items WHERE player_id=?").run(playerId);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  for (const [slot, item] of build.gear) db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at) VALUES(?,?,?,?,0,?,?)").run(playerId, slot, `${key}-${slot}`, item, now, now);
  for (const r of ["starter-kit:class-kit:v1", "class-skills:from-zero:v1"]) db.prepare("INSERT OR IGNORE INTO applied_rewards(player_id,reward_id,exp_gained,applied_at) VALUES(?,?,0,?)").run(playerId, r, now);
  const stock = opt.bag ?? [[ITEM.hpPotionM, 60], [ITEM.mpPotionM, 60], ["revive.dawn-drop", 40]];
  const restock = () => {
    db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
    for (const [item, qty] of stock) db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(newRequestId(key + "-bag"), playerId, item, qty, now);
  };
  restock();
  await services.world.setLastMap(playerId, bossDef.mapId);
  await services.tutorial.apply(playerId, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
  const p = watch(await server.sdk.joinById(room.roomId, { playerKey: key, name }));
  p.sdk.onMessage("*" as never, (() => {}) as never);
  p.sdk.onMessage(LIGHT_EVENT, () => {});
  const sid = p.sessionId, seat = (room as any).clients.getById(sid);
  const rt = () => (room as any).runtimes.get(sid);
  await until(() => !!rt(), name + " เข้าห้อง");
  Object.assign(rt().state, { x: at.x, y: at.y });
  rt().state.level = build.level;

  const log = {
    downs: [] as number[], damage: 0, sent: {} as Record<string, number>, atBoss: {} as Record<string, number>, basics: 0, rejected: {} as Record<string, number>, healsOnFriend: 0,
    potions: {} as Record<string, number>, bossHits: 0, stops: [] as string[], notes: new Set<string>(), idleMax: 0, idleSum: 0, walkMax: 0, walked: 0, atkGapMax: 0, idleAt: undefined as any,
  };
  let bag: any[] = await services.save.getInventory(playerId);
  const actors = new Map<string, string>();
  // ห้องส่งอะไรถึงคนนี้บ้าง (ผลใช้ของ กระเป๋า คำปฏิเสธ)
  let auto: any, soulSeen: any;
  const { isSoulSkill, soulCastNow, soulOpen, soulReady } = await client("logic/soul-cast");
  const send = seat.send.bind(seat), lastSkill = new Map<string, string>();
  seat.send = (type: any, msg: any, ...rest: any[]) => {
    if (type === S2C.inventory) bag = msg.stacks ?? msg.items;
    // (G12.48) ทางเดียวกับ art/soul/player.mjs: คูลดาวน์ของท่าเลื่อนไป = เพิ่งร่ายสำเร็จ
    if (type === "soul:state") { for (const id of soulCastNow(soulSeen, msg)) auto?.acted({ moveId: id, resolvesAt: msg.t }); soulSeen = structuredClone(msg); }
    if (type === S2C.useItemResult) { if (msg.ok) log.potions[msg.itemTypeId] = (log.potions[msg.itemTypeId] ?? 0) + 1; }
    if (type === S2C.rejected) { const k = `${lastSkill.get(msg.requestId) ?? "?"}: ${msg.reason}`; log.rejected[k] = (log.rejected[k] ?? 0) + 1; const id = lastSkill.get(msg.requestId); if (id && id !== "basic") auto?.refused(id, msg.reason); }
    return send(type, msg, ...rest);
  };
  const { ClickMover } = await client("logic/click-move"), { collisionFor } = await client("logic/map-collision"), { AutoControl } = await client("scenes/auto-control");
  const { skillMoveOf, skillMpOf } = await client("logic/novice-tree"), { shotRange } = await client("logic/archer-reach");
  const walk = new ClickMover({ radius: PLAYER.bodyRadius });
  const layout = MAP_LAYOUTS[bossDef.mapId]!;
  walk.setWorld(collisionFor(bossDef.mapId, layout));
  let route: { id: string; x: number; y: number; until: number } | undefined, seq = 0, input = { x: 0, y: 0 }, castUntil = 0;
  const clericReady = new Map<string, number>();
  const ranks: Record<string, number> = { ...skillRanksOf(build.skills, CLASS_SKILLS[build.job].book.values()) };
  const actives = Object.keys(ranks).filter((id) => ranks[id]! > 0 && skillOf(id)?.kind !== "passive");
  const { HOTBAR_KEYS } = await client("logic/hotbar-items");
  const slots = Object.fromEntries(actives.map((id, i) => [HOTBAR_KEYS[i], { kind: "skill", id }]));
  const clock = () => (room as any).cfg.manualClock.t as number;
  const free = () => { const r = rt(); return !r.buffered && r.actionEndsAt - clock() <= 100; };
  const store = new Store();
  const fire = (msg: any): boolean => {
    const requestId = newRequestId("a");
    lastSkill.set(requestId, msg.skillId ?? "basic");
    const on = msg.skillId ?? "basic";
    log.sent[on] = (log.sent[on] ?? 0) + 1;
    if (msg.targetId === bossDef.type.typeId) log.atBoss[on] = (log.atBoss[on] ?? 0) + 1;
    lastFire = clock();
    (room as any).messages[C2S.attack](seat, { ...msg, requestId, aimX: Math.round(msg.aimX), aimY: Math.round(msg.aimY) });
    return true;
  };
  let lastFire = clock();
  const soulCost = (id: string) => soulPlan[id.slice(5)]?.cost ?? 0;
  const mpOk = (id: string) => rt().growth.mp >= (trialMageAttack(id, ranks[id])?.mp ?? skillOf(id)?.mpCost ?? 0);
  const selfBuffReady = (id: string) => { const s = rt().state; return (id === ROOTS.id ? s.rootsReadyAt : id === BURST.id ? s.burstReadyAt : s.wingReadyAt) <= clock(); };
  const cooled = (id: string): boolean => {
    const r = rt(), t = clock();
    if (isSoulSkill(id)) return soulReady(id, soulCost(id), soulOf(r), t);
    if (classOfSkill(id) === "cleric") return (clericReady.get(id) ?? 0) <= t;
    if (id === WING.id || id === BURST.id || id === ROOTS.id) return selfBuffReady(id);
    return (r.skillReadyAt.get(trialMageCooldownId(id)) ?? r.skillReadyAt.get(skillMoveOf(id)) ?? 0) <= t;
  };
  const rangedReady = (id: string) => (ranks[id] ?? 0) > 0 && mpOk(id) && cooled(id);
  /** ทางเดียวกับ FieldScene.castCleric */
  const castCleric = (id: string, target: Spot & { id?: string }, ally?: string): boolean => {
    if (!free() || !cooled(id) || !mpOk(id)) return false;
    const key = keyOf(id), me = rt().state;
    let targetId: string | undefined, aim: Spot = me;
    if ((supports as readonly string[]).includes(key)) {
      const friend = ally && (key === "blessing" || key === "shield") ? (room as any).state.players.get(ally) : undefined;
      if (friend?.hp > 0) { targetId = ally; aim = friend; log.healsOnFriend += key === "blessing" ? 1 : 0; }
    } else { targetId = target.id; aim = target; if (!targetId) return false; }
    fire({ kind: "skill", skillId: id, aimX: aim.x, aimY: aim.y, ...(targetId ? { targetId } : {}) });
    clericReady.set(id, clock() + skillCooldownMs(id, ranks));
    castUntil = clock() + 1300;
    return true;
  };
  /** ทางเดียวกับ FieldScene.huntInput */
  const act = (order: any, now: number): boolean => {
    const r = rt(), me = r.state;
    if (me.hp <= 0) return false;
    if (order.kind === "buff") {
      const id = order.skill;
      if (id === "novice.breath") return fire({ kind: "skill", skillId: id, aimX: me.x, aimY: me.y });
      if (classOfSkill(id) === "cleric") return castCleric(id, me, order.ally);
      if (rangedTrial(me)) {
        if (me.archerTrial && ARCHER_SKILL_BOOK.has(id) && mpOk(id) && selfBuffReady(id)) return fire({ kind: "skill", skillId: id, aimX: 0, aimY: 0 });
        return !me.archerTrial && free() && rangedReady(id) && fire({ kind: "skill", skillId: id, aimX: me.x, aimY: me.y });
      }
      return free() && r.growth.mp >= skillMpOf(id) && fire({ kind: "skill", skillId: skillMoveOf(id), aimX: me.x, aimY: me.y });
    }
    if (order.kind === "pickup") { void (room as any).messages[C2S.pickup](seat, { requestId: newRequestId("p"), dropId: order.id }); asked.add(order.id); return true; }
    if (order.kind === "approach") {
      if (walk.active && route?.id === order.id && (now < route!.until || Math.hypot(order.point.x - route!.x, order.point.y - route!.y) < 40)) return true;
      route = { id: order.id, x: order.point.x, y: order.point.y, until: now + 500 };
      return walk.start({ x: me.x, y: me.y }, { x: order.point.x, y: order.point.y, stopWithin: order.gap }, now);
    }
    if (route) { walk.cancel("replaced", { x: me.x, y: me.y }, now); route = undefined; }
    if (order.kind !== "attack") return true;
    const t = order.target;
    if (!free()) return true;
    // ทางเดียวกับ FieldScene.castSoul: สกิล Soul Binder ไม่ต่อคิวในห้อง ต้องรอท่าเดิมจบจริง
    if (isSoulSkill(order.skill) && r.actionEndsAt > clock()) return true;
    if (rangedTrial(me)) {
      if (order.skill && classOfSkill(order.skill) === "cleric" && castCleric(order.skill, t)) return true;
      const skill = order.skill && classOfSkill(order.skill) !== "cleric" && rangedReady(order.skill) ? order.skill : undefined;
      if (skill) castUntil = clock() + 1300;
      return fire({ kind: skill ? "skill" : "basic", ...(skill ? { skillId: skill } : {}), targetId: t.id, aimX: t.x, aimY: t.y });
    }
    return fire({ kind: order.skill ? "skill" : "basic", ...(order.skill ? { skillId: order.skill } : {}), targetId: t.id, aimX: t.x, aimY: t.y });
  };
  const asked = new Set<string>();
  const memberIds = () => new Set(a.people.map((q) => q.playerId));
  const hud = new Proxy({}, { get: (_, k) => (k === "notice" ? (m: string) => void log.notes.add(m) : k === "onAuto" ? undefined : () => undefined) });
  auto = new AutoControl({} as never, {
    hud, mapName: (m: string) => m, sites: () => [], sitesReady: () => true, sessionId: () => sid, sendArea: () => true,
    party: { partyId: () => (a.partied ? "party" : undefined), followPos: () => undefined, followingId: () => undefined, isMember: (id: string) => a.partied && memberIds().has(id), windowOpen: false },
    potions: { slots: { entries: () => slots }, autoUse: (item: string) => {
      if (using || (nextUse > clock())) return;
      using = true;
      nextUse = clock() + 300;
      void Promise.resolve((room as any).messages[C2S.useItem](seat, { requestId: newRequestId("u"), itemTypeId: item })).finally(() => { using = false; });
    } },
    read: () => ({ state: (room as any).state, me: rt()?.state, ranks, bag, mp: rt()?.growth.mp, maxMp: rt()?.growth.maxMp ?? 0, connected: true, blocked: false, serverNow: clock() }),
    // (G15.89 G5.252) ทางเดียวกับ art/soul/player.mjs purse: เก็บวิญญาณไว้ให้ท่าที่ถึงคิว
    purse: () => build.job === "soul-binder" ? { have: soulOf(rt()).souls, cost: soulCost, cooled: (id: string) => soulOpen(id, soulOf(rt()), clock()) } : undefined,
    available: (id: string) => isSoulSkill(id) ? cooled(id) : (rt().skillReadyAt.get(id) ?? 0) <= clock() + 80,
    rangedSkillReady: rangedReady, offCooldown: cooled, feet: () => rt()?.state && { x: rt().state.x, y: rt().state.y }, requested: (id: string) => asked.has(id),
    castBusy: () => clock() < castUntil, cancel: () => { walk.cancel("replaced", undefined, clock()); route = undefined; }, act,
  });
  let using = false, nextUse = 0;
  const on = <T,>(f: () => T): T => { g.localStorage = store; return f(); };
  // เกมติ๊กสกิลที่เพิ่งเรียนให้เอง (G5.121)
  on(() => auto.learned(actives));
  const start = () => on(() => { if (!auto.active) auto.press(); });
  let last = { x: at.x, y: at.y }, stillFrom = clock(), legWalk = 0, downAt = 0, wasActive = false;
  const step = async (now: number) => on(() => {
    const me = rt()?.state;
    if (!me) return;
    if (me.hp <= 0) {
      if (!downAt) { downAt = now; log.downs.push(now); }
      auto.tick(now);
      // ลุกตรงที่ล้มใน 5 วินาที แล้วเปิด AUTO ต่อ
      if (now - downAt > 5_000 && !using) { using = true; void Promise.resolve((room as any).messages[C2S.revive](seat, { requestId: newRequestId("r"), mode: "here" })).finally(() => { using = false; }); downAt = now; }
      stillFrom = lastFire = now; legWalk = 0;
      return;
    }
    if (downAt) { downAt = 0; }
    if (!auto.active && wasActive && a.keepOn && !(room as any).isGettingUp(me)) start();
    auto.tick(now);
    if (auto.active) wasActive = true;
    const pos = { x: me.x, y: me.y }, dir = walk.active ? walk.steer(pos, now, pos) : { x: 0, y: 0 };
    if (dir.x !== input.x || dir.y !== input.y) { input = { x: dir.x, y: dir.y }; (room as any).messages[C2S.input](seat, { seq: ++seq, moveX: dir.x, moveY: dir.y }); }
    const moved = Math.hypot(pos.x - last.x, pos.y - last.y);
    last = pos;
    log.walked += moved;
    if (lastFire === now) { stillFrom = now; legWalk = 0; }
    legWalk += moved;
    if (moved > 1) stillFrom = now;
    log.walkMax = Math.max(log.walkMax, Math.round(legWalk));
    log.atkGapMax = Math.max(log.atkGapMax, now - lastFire);
    if (a.boss()?.alive) { if (now - stillFrom > log.idleMax) { log.idleMax = now - stillFrom; log.idleAt = { t: now - a.t0, me: [Math.round(pos.x), Math.round(pos.y)], boss: [Math.round(a.boss()!.state.x), Math.round(a.boss()!.state.y)], mode: (a.boss()!.state as any).mode }; } if (now - stillFrom > 1_500) log.idleSum += 50; }
  });
  return { name, job: build.job, playerId, sid, p, rt, auto, log, start, step, restock: async () => { restock(); bag = await services.save.getInventory(playerId); asked.clear(); },
    setBag: (items: any[]) => { bag = items; }, bag: () => bag, actives, slots, shotRange, store, actors, asked: (requestId: string) => lastSkill.get(requestId), struck: (id: string, hit?: boolean) => auto.struck(id, hit) };
}

export interface Arena {
  room: FieldRoom; bossDef: FieldBossDef; services: any; server: any; db: DatabaseSync; clock: { t: number }; people: Person[]; partied: boolean; keepOn: boolean; t0: number;
  boss(): OakBrain | undefined; add(b: Build, name: string, at?: Spot, opt?: { bag?: [string, number][] }): Promise<Person>; party(): Promise<void>; run(ms: number, each?: (t: number) => void): Promise<void>; close(): Promise<void>;
}

/** ห้องของบอสตัวนี้ พร้อมบอสยืนอยู่ในลาน · seed = เลขสุ่มเดิมทุกครั้ง */
export async function bossArena(bossDef: FieldBossDef, opt: { seed?: number; others?: boolean; site?: number } = {}): Promise<Arena> {
  setNoviceMode(true);
  const dir = mkdtempSync(path(tmpdir(), "auto-boss-")), file = path(dir, "a.sqlite");
  const services = createDurableServices(file, { sqlite: { checkpointWorker: false } } as never) as any;
  const server = await bootFreePort(createServer(services));
  const db = new DatabaseSync(file, { timeout: 5000 });
  const clock = { t: 1_000_000 };
  let s = opt.seed ?? 7;
  const random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  configureFieldRoom({ manualClock: clock, random, monsterBreak: true, arrivalGuardMs: 0, questLevelBands: true });
  const room = (await server.createRoom(roomForMap(bossDef.mapId)!, {})) as unknown as FieldRoom;
  (room as any).autoDispose = false; // เครื่องช้า: ห้องไม่ปิดเองก่อนคนแรกเข้า
  const realNow = performance.now.bind(performance);
  performance.now = () => clock.t;
  if (opt.others === false) { (room as any).monsterBrains.clear(); (room as any).state.monsters.clear(); }
  const id = bossDef.type.typeId;
  if(bossDef.everyMs && opt.site!==undefined){
    // Pin only the spawn draw. Combat RNG and the real map remain unchanged.
    const world=[dewdropFor,glasswingFor,twinpineFor,bastionFor,bellFor,marshalFor,cobraFor,geodeFor].map(f=>f(services)).find(c=>c.boss.type.typeId===id)!;
    world.tickHourly(clock.t,()=>(opt.site!+.5)/bossDef.homes.length);
  }
  const cal = calendarFor(services, id === "guardian-hollowwood", id === "queen-maple", id === "furnace-boar");
  if(!cal.dewdrop && cal.boss.type.typeId===id)cal.defeat(clock.t, room.roomId, () => 0);
  room.advance(60_010);
  const actions = new Map<string, string>(), cast = (room as any).broadcast.bind(room);
  const a: Arena = {
    room, bossDef, services, server, db, clock, people: [], partied: false, keepOn: true, t0: clock.t,
    boss: () => room.monster(id) as OakBrain | undefined,
    async add(b, name, at, o = {}) {
      const home = a.boss()!.home, n = a.people.length;
      const p = await enter(a, b, name, at ?? freeSpot(room, home, 420, n), o);
      a.people.push(p);
      return p;
    },
    async party() {
      const [head, ...rest] = a.people;
      for (const q of rest) {
        let invites: PartyInvitesEvent | undefined;
        q.p.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => { invites = m; });
        const ask = async (who: Person, type: string, body: object) => {
          const done = new Promise<PartyResult>((r) => who.p.sdk.onMessage(S2C.partyResult, r));
          who.p.sdk.send(type, { requestId: newRequestId("party"), ...body });
          const r = await done;
          if (!r.ok) throw new Error("ปาร์ตี้ " + JSON.stringify(r));
        };
        await ask(head!, C2S.partyInvite, { targetName: q.rt().state.name });
        await until(() => !!invites?.invites.length, "คำเชิญ");
        const inv = invites!.invites[0]!;
        await ask(q, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
      }
      a.partied = true;
    },
    async run(ms, each) {
      const before = new Map<string, number>();
      for (const p of a.people) before.set(p.playerId, a.boss()?.damageBy.get(p.playerId) ?? 0);
      for (let t = 0; t < ms; t += 50) {
        for (const p of a.people) await p.step(clock.t);
        room.advance(50);
        const boss = a.boss();
        for (const p of a.people) { const d = boss?.damageBy.get(p.playerId) ?? 0; p.log.damage += Math.max(0, d - before.get(p.playerId)!); before.set(p.playerId, d); }
        await new Promise((r) => setImmediate(r));
        if (t % 30_000 === 0 && t) for (const p of a.people) if (a.keepOn) await p.restock();
        each?.(t + 50);
      }
    },
    async close() {
      performance.now = realNow;
      db.close();
      await server.cleanup();
      await server.shutdown();
      await services.save.close();
      resetFieldRoomConfig();
      setNoviceMode(false);
      rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
    },
  };
  (room as any).broadcast = (type: string, msg: any, ...rest: any[]) => {
    if (type === S2C.action) {
      actions.set(msg.actionId, msg.actorId);
      if (actions.size > 4000) actions.delete(actions.keys().next().value!);
      for (const p of a.people) {
        // ทางเดียวกับ FieldScene.onAction (G5.128): เวท Cleric มาเป็นท่ายิงไม้เท้า รู้ว่าเป็นท่าไหนจากคำขอ
        const spell = msg.actorId === p.sid && msg.requestId ? p.asked(msg.requestId) : undefined;
        if (msg.actorId === p.sid) p.auto.acted(spell && classOfSkill(spell) === "cleric" ? { ...msg, moveId: spell } : msg);
        else if (msg.actorKind === "monster" && msg.targetId === p.sid) p.struck(msg.actorId);
      }
    } else if (type === S2C.hit) {
      const from = actions.get(msg.actionId), p = a.people.find((q) => q.sid === msg.targetId);
      if (p && from && room.monster(from)) { p.struck(from, !msg.dodged); if (from === id && !msg.dodged) p.log.bossHits++; }
    }
    return cast(type, msg, ...rest);
  };
  return a;
}
/** จุดยืนว่างรอบลาน ห่าง r */
function freeSpot(room: FieldRoom, home: Spot, r: number, n: number): Spot {
  for (let i = 0; i < 24; i++) {
    const a = Math.PI / 2 + n * 0.5 + (i * Math.PI) / 12, p = { x: home.x + r * Math.cos(a), y: home.y + r * Math.sin(a) };
    if (!(room as any).cfg.collision || clearAt((room as any).cfg.collision, p)) return p;
  }
  return { x: home.x + r, y: home.y };
}
import { isBlocked } from "@upclass/shared/rules/collision.ts";
const clearAt = (w: any, p: Spot) => p.x > 40 && p.y > 40 && p.x < w.width - 40 && p.y < w.height - 40 && !isBlocked(w, p.x, p.y, PLAYER.bodyRadius + 6);
void FIRE_BURST;
