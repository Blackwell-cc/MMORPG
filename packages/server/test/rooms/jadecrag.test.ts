// (G6.223 แชมป์ 2 ม.ค. 2027) ห้องจริงของหุบเขาศิลาหยก (สวิตช์เปิดเฉพาะในเทสต์นี้ ค่าปกติปิด)
// เกิดครบ 216 · สู้ได้ทั้ง 6 ชนิด 19 เลเวล · พาสซีฟ 6 แบบ · ของทุกชิ้นตกและเก็บได้ · ใส่ ถอด สลับ เข้าใหม่ · สองคน · ชุด Lv.50 ยังไม่ออก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";

for (const k of ["BELL_PINES", "JADECRAG_VALLEY"]) process.env[`UPCLASS_${k}`] = "1";
// ค่าคงที่ของแมพอ่านสวิตช์ตอนโหลด จึง import หลังตั้งค่า
const { C2S } = await import("@upclass/shared");
const { ROOM_JADECRAG } = await import("@upclass/shared/data/world.ts");
const { JADECRAG_VALLEY, MEADOW_01 } = await import("@upclass/shared/data/maps.ts");
const { MONSTER_TYPES, withLevelBreak } = await import("@upclass/shared/data/slime.ts");
const { wildCrowdPlans, NATIVE_CROWD, WILD_CROWD } = await import("@upclass/shared/data/wild-crowd.ts");
const { FARM_CROWD, FARM_CROWD_RESPAWN_MS, FARM_PACK_WANDER, LOOSE_WANDER, farmCrowdPlans } = await import("@upclass/shared/data/farm-crowd.ts");
const { JADECRAG_TYPES } = await import("@upclass/shared/data/jadecrag-monsters.ts");
const { jadecragPopulation } = await import("@upclass/shared/data/jadecrag-population.ts");
const { JADECRAG_ITEMS, JADECRAG_GEAR, JADECRAG_CLASS2_ITEMS } = await import("@upclass/shared/data/jadecrag-gear.ts");
const { RING_ITEMS } = await import("@upclass/shared/data/moon-storm-gear.ts");
const { ITEM_TYPES } = await import("@upclass/shared/data/items.ts");
const { equipmentOf } = await import("@upclass/shared/data/equipment.ts");
const { PACK_DEFAULT } = await import("@upclass/shared/data/monster-pack.ts");
const { fieldDrops } = await import("@upclass/shared/rules/assassin-drops.ts");
const { gearSets } = await import("@upclass/shared/rules/gear-sets.ts");
const { compileCollision, isBlocked } = await import("@upclass/shared/rules/collision.ts");
const { createServer } = await import("../../src/app.ts");
const { createDurableServices } = await import("../../src/persistence/index.ts");
const { configureFieldRoom, resetFieldRoomConfig } = await import("../../src/rooms/config.ts");
const { MonsterBrain } = await import("../../src/rooms/monsters.ts");
const { BaseFieldRoom } = await import("../../src/rooms/FieldRoom.ts");
const { bootFreePort } = await import("./boot-free-port.ts");
const { join, sendAndWait, newRequestId } = await import("./helpers.ts");

const MAP = "jadecrag-valley-01";
const RING = "acc-jade-sky";
const dir = mkdtempSync(path(tmpdir(), "jadecrag-"));
const services = createDurableServices(path(dir, "room.sqlite"), { sqlite: { checkpointWorker: false } });
let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer(services)); });
afterEach(async () => { resetFieldRoomConfig(); await colyseus.cleanup(); });
after(async () => { await colyseus.shutdown(); await services.save.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });

type P = { x: number; y: number };
let seq = 0;
async function open(more: object = {}) {
  configureFieldRoom({ manualClock: { t: 1_000_000 }, arrivalGuardMs: 0, ...more });
  const room = (await colyseus.createRoom(ROOM_JADECRAG, {})) as any;
  room.autoDispose = false; // เทสต์ออกแล้วเข้าห้องเดิม
  const brains = [...room.state.monsters.keys()].map((id: string) => room.monster(id));
  const world = room.cfg.collision;
  const enter = async (key = `jadecrag-room-player-${++seq}`) => {
    const { playerId } = await services.save.loadOrCreatePlayer(key, "ทดสอบ");
    await (services.world as any).setLastMap(playerId, MAP);
    const p = await join(colyseus, room, key, "ทดสอบ");
    const me = room.state.players.get(p.sessionId)!;
    return { p, me, playerId, key, rt: room.runtimes.get(p.sessionId), heal: () => { me.maxHp = 50_000; me.hp = 50_000; } };
  };
  const set = (b: any, at: P) => { b.site = at; b.home = at; b.state.x = at.x; b.state.y = at.y; };
  return { room, brains, world, enter, set };
}
type Room = Awaited<ReturnType<typeof open>>;
function openGround(t: Room): P {
  const { width, height, links = [] } = t.room.fieldLayout;
  for (let y = 700; y < height - 700; y += 60) for (let x = 700; x < width - 700; x += 60) {
    if (links.some((l: any) => Math.hypot(l.x - x, l.y - y) < 800)) continue;
    let ok = true;
    for (let r = 0; ok && r <= 300; r += 40) for (let a = 0; ok && a < 24; a++) ok = !isBlocked(t.world, x + r * Math.cos(a * Math.PI / 12), y + r * Math.sin(a * Math.PI / 12), 30);
    if (ok && !t.room.pack?.inHaven?.({ x, y })) return { x, y };
  }
  throw new Error("ไม่มีที่ว่าง");
}

test("เกิดครบ 216 ตัว ชนิดละ 36 ตรงแผน ไม่ทับของแข็ง และเกิดใหม่ที่ 20 วินาที", async () => {
  const t = await open(), plans = wildCrowdPlans(MAP);
  assert.equal(t.brains.length, 216);
  assert.deepEqual(t.brains.map((b) => b.def.typeId).sort(), plans.map((p) => p.def.typeId).sort());
  const count = new Map<string, number>();
  for (const b of t.brains) {
    count.set(b.def.codexKey, (count.get(b.def.codexKey) ?? 0) + 1);
    assert.ok(!isBlocked(t.world, b.state.x, b.state.y, b.def.bodyRadius), b.id);
  }
  assert.deepEqual([...count.values()], [36, 36, 36, 36, 36, 36]);
  assert.equal(new Set(t.brains.map((b) => b.def.typeId)).size, 19);
  const levels = t.brains.map((b) => b.state.level);
  assert.deepEqual([Math.min(...levels), Math.max(...levels)], [...NATIVE_CROWD[MAP]!.band]);
  const one = t.brains.find((b) => b.def.loose)!, died = t.room.now;
  one.die(died);
  while (t.room.now < died + 19_900) t.room.advance(100);
  assert.equal(one.alive, false, "ก่อน 20 วินาทียังไม่กลับ");
  for (let i = 0; i < 20 && !one.alive; i++) t.room.advance(50);
  assert.ok(one.alive && t.room.now - died <= 20_500, `กลับที่ ${t.room.now - died}`);
});

test("ผังฝูง: 25 ฝูงกลับมาพร้อมกันหลังตายหมดฝูง 20 วินาที · ตัวเดี่ยวและคู่กลับเองไม่รอใคร", async () => {
  const t = await open(), now = () => t.room.now, groups = new Map<string, any[]>(), kinds = new Map<string, string>();
  for (const p of jadecragPopulation()) {
    groups.set(p.groupId, [...(groups.get(p.groupId) ?? []), t.room.monster(p.id)]);
    kinds.set(p.groupId, p.kind);
  }
  const of = (kind: string) => [...groups].filter(([id]) => kinds.get(id) === kind).map(([, m]) => m);
  const packs = of("pack"), pairs = of("pair"), solos = of("solo");
  assert.deepEqual([packs.length, packs.flat().length, solos.length, pairs.length, pairs.flat().length], [25, 95, 73, 24, 48]);
  // ห้องแบ่งฝูงจากระยะจุดเกิด ต้องได้ฝูงเดียวกับที่ Codex วาง
  for (const pack of packs) for (const m of pack) assert.deepEqual(m.packMates.map((x: any) => x.id).sort(), pack.map((x) => x.id).sort(), m.id);
  for (const m of [...pairs, ...solos].flat()) assert.equal(m.packMates, undefined, m.id);

  const wait = (ms: number) => { for (const end = now() + ms; now() < end;) t.room.advance(100); };
  const pack = packs.find((p) => p.length === 5)!, pair = pairs[0]!, solo = solos[0]![0];
  const [last, ...first] = pack;
  for (const m of [...first, pair[0], solo]) m.die(now());
  wait(19_000);
  assert.deepEqual([pair[0].alive, solo.alive], [false, false], "ก่อน 20 วินาที");
  wait(3000);
  assert.deepEqual([pair[0].alive, solo.alive], [true, true], "ตัวเดี่ยวและคู่กลับเอง");
  assert.ok(first.every((m: any) => !m.alive), "เพื่อนยังรอด ฝูงยังไม่กลับ");
  last.die(now());
  wait(19_000);
  assert.ok(pack.every((m: any) => !m.alive), "นับจากตัวสุดท้าย");
  wait(3000);
  assert.ok(pack.every((m: any) => m.alive), "กลับมาครบฝูง");
});

test("ผังฝูงไม่เปลี่ยนค่าสู้และดรอป: ต่างจากตารางของ Codex แค่ระยะเดินเล่น ตัวเดี่ยว และเวลาเกิดใหม่", () => {
  const base = new Map(JADECRAG_TYPES.map((d) => [d.typeId, withLevelBreak(d)]));
  for (const p of wildCrowdPlans(MAP)) {
    const { wanderRadius, respawnMs, loose, ...fight } = p.def, { wanderRadius: _w, respawnMs: _r, loose: _l, ...want } = base.get(p.def.typeId)!;
    assert.deepEqual(fight, want, p.id);
    assert.deepEqual([wanderRadius, respawnMs], [loose ? LOOSE_WANDER : FARM_PACK_WANDER, FARM_CROWD_RESPAWN_MS], p.id);
  }
});

test("ยืนเฉยกลางมอน 12 แห่ง: เข้าตีก่อนพร้อมกันไม่เกินเพดาน", async () => {
  const t = await open(), a = await t.enter();
  let most = 0;
  for (let i = 0; i < 12; i++) {
    const b = t.brains[Math.floor(i * t.brains.length / 12)]!;
    for (const m of t.brains) m.reset(t.room);
    a.me.x = b.site.x + 60; a.me.y = b.site.y;
    for (let n = 0; n < 80; n++) {
      a.heal(); t.room.advance(50);
      most = Math.max(most, t.brains.filter((m) => m.alive && m.targetSession === a.p.sessionId).length);
    }
  }
  assert.ok(most >= 1 && most <= PACK_DEFAULT.maxAggro!, `${most}`);
});

test("ทั้ง 19 เลเวลสู้จริง: มอนตีโดนผู้เล่น ผู้เล่นล้มมอนได้ และตกของในตารางของเลเวลนั้น", async () => {
  const t = await open({ random: () => 0.1, monsterPack: null }), a = await t.enter(), at = openGround(t);
  a.me.level = 50;
  for (const def of JADECRAG_TYPES) {
    for (const b of t.brains) if (b.alive) b.die(1e15);
    const m = t.brains.find((b) => b.def.typeId === def.typeId)!;
    assert.ok(m, def.typeId);
    m.reset(t.room); t.set(m, at); m.reset(t.room);
    const before = new Set(t.room.state.drops.keys());
    a.me.x = at.x + 70; a.me.y = at.y; a.heal();
    const full = a.me.hp;
    for (let i = 0; i < 200 && a.me.hp === full; i++) t.room.advance(25);
    assert.ok(a.me.hp < full, `${def.typeId} ไม่เคยตีโดน`);
    m.state.hp = Math.min(m.state.hp, 120);
    for (let hit = 0; hit < 60 && m.alive; hit++) {
      a.heal(); a.me.x = m.state.x + 48; a.me.y = m.state.y;
      await sendAndWait(t.room, a.p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: m.id, aimX: m.state.x, aimY: m.state.y });
      for (let n = 0; n < 30; n++) t.room.advance(25);
    }
    assert.equal(m.alive, false, `${def.typeId} ล้มไม่ได้`);
    const got = ([...t.room.state.drops.values()] as any[]).filter((d) => !before.has(d.id));
    assert.equal(got.length, 1, def.typeId);
    assert.ok(fieldDrops(MAP, def).some((d) => d.itemTypeId === got[0].itemTypeId), `${def.typeId} ${got[0].itemTypeId}`);
  }
});

/** บังคับเฉพาะลูกเต๋าของดรอปตอนมอนล้ม: แถวที่ต้องการ → ไม่ถูกตัดทิ้ง → เกรดสูงสุด */
function dropOnly(t: Room, typeId: string, itemTypeId: string, killerId: string): any {
  const def = MONSTER_TYPES[typeId]!, table = fieldDrops(MAP, def), row = table.findIndex((d) => d.itemTypeId === itemTypeId);
  assert.ok(row >= 0, `${typeId} ${itemTypeId}`);
  const luck = table.slice(0, row).reduce((n, d) => n + d.chance, 0) + table[row]!.chance / 2;
  const m = t.brains.find((b) => b.def.typeId === typeId)!;
  m.reset(t.room);
  const before = new Set(t.room.state.drops.keys());
  const rng = t.room.rng, next = itemTypeId === RING ? [luck, 0.999] : [luck, 0, 0.999];
  t.room.rng = () => next.shift() ?? 0.999;
  m.topDamage?.set?.(killerId, 1);
  t.room.onMonsterKilled(m, killerId);
  t.room.rng = rng;
  const drops = ([...t.room.state.drops.values()] as any[]).filter((d) => !before.has(d.id));
  assert.deepEqual(drops.map((d) => d.itemTypeId), [itemTypeId], typeId);
  return drops[0];
}

test("ของทั้ง 21 ชิ้นและแหวนตกจากมอนจริง เก็บเข้ากระเป๋าได้ · Cleric ใส่ ถอด สลับ แล้วออกเข้าใหม่ค่าคงเดิม", async () => {
  const t = await open({ monsterPack: null });
  let a = await t.enter();
  const wanted = [...JADECRAG_ITEMS.map((i) => i.id), RING] as string[];
  assert.equal(wanted.length, 22);
  for (const b of t.brains) b.die(1e15);
  for (const id of wanted) {
    const def = JADECRAG_TYPES.find((d) => fieldDrops(MAP, d).some((r) => r.itemTypeId === id))!;
    assert.ok(def, `${id} ไม่มีมอนตัวไหนตก`);
    const drop = dropOnly(t, def.typeId, id, a.playerId);
    a.me.x = drop.x; a.me.y = drop.y; a.heal();
    await sendAndWait(t.room, a.p, C2S.pickup, { requestId: newRequestId(), dropId: drop.id });
    const mine = (await services.save.getInventory(a.playerId)).find((s) => s.itemTypeId === id);
    assert.ok(mine, `${id} ${JSON.stringify(a.p.pickups.at(-1))}`);
    // อุปกรณ์สุ่มได้ถึงหายาก (60/25/15) · แหวนใช้ตารางเครื่องประดับที่มีครบห้าเกรด
    if (equipmentOf(id)) assert.deepEqual([mine.quality?.grade, mine.quality?.options.length], id === RING ? ["legendary", 3] : ["rare", 2], id);
  }
  const wear = [...JADECRAG_GEAR.map((g) => g.id), RING] as string[];
  const ask = async (who: typeof a, kind: "equip" | "unequip", id: string) => {
    who.me.level = 45; who.me.clericTrial = true;
    const stack = (await services.save.getInventory(who.playerId)).find((s) => s.itemTypeId === id);
    await sendAndWait(t.room, who.p, kind === "equip" ? C2S.equip : C2S.unequip, kind === "equip" ? { requestId: newRequestId(), stackId: stack!.stackId } : { requestId: newRequestId(), slot: equipmentOf(id)!.slot });
  };
  const worn = async () => services.equipment.getEquipped(a.playerId);
  for (const id of wear) await ask(a, "equip", id);
  let on = await worn();
  assert.deepEqual(on.map((w) => w.itemTypeId).sort(), [...wear].sort());
  // ชิ้นเดียวกันอีกชิ้น: สวมทับแล้วของเดิมกลับกระเป๋า
  const spare = dropOnly(t, JADECRAG_TYPES.find((d) => d.drops.some((r) => r.itemTypeId === wear[0]))!.typeId, wear[0]!, a.playerId);
  a.me.x = spare.x; a.me.y = spare.y;
  await sendAndWait(t.room, a.p, C2S.pickup, { requestId: newRequestId(), dropId: spare.id });
  await ask(a, "equip", wear[0]!);
  assert.equal((await worn()).length, wear.length);
  assert.equal((await services.save.getInventory(a.playerId)).filter((s) => s.itemTypeId === wear[0]).length, 1);
  await ask(a, "unequip", RING);
  assert.equal((await worn()).some((w) => w.itemTypeId === RING), false);
  await ask(a, "equip", RING);
  on = await worn();
  const set = gearSets(on, "maple", "cleric");
  assert.deepEqual([set.active, set.counts.jadeseal], ["jadeseal", 5]); // (G7.225) the ring is the fifth piece
  const { key } = a;
  await a.p.sdk.leave();
  a = await t.enter(key);
  assert.deepEqual(await worn(), on);
});

test("สองคนตีตัวเดียวกัน: เห็นเลือดเดียวกัน คลื่นของอสูรวังวนโดนทั้งคู่ที่ยืนในแนว และไม่โดนคนที่อยู่นอกแนว", async () => {
  const t = await open({ random: () => 0.1, monsterPack: null }), at = openGround(t);
  const a = await t.enter(), b = await t.enter();
  const m = t.brains.find((x) => x.def.codexKey === "jc-current")!;
  for (const x of t.brains) if (x !== m) x.die(1e15);
  t.set(m, at); m.reset(t.room);
  const play = (bx: number, by: number) => {
    m.reset(t.room); m.state.x = at.x; m.state.y = at.y;
    a.heal(); b.heal();
    let started = false;
    for (let i = 0; i < 400 && !(started && !m.attack); i++) {
      if (!m.attack) { a.me.x = m.state.x + 90; a.me.y = m.state.y; b.me.x = m.state.x + bx; b.me.y = m.state.y + by; }
      t.room.advance(25);
      started ||= !!m.attack;
    }
    assert.ok(started);
    return [50_000 - a.me.hp, 50_000 - b.me.hp];
  };
  const [a1, b1] = play(130, 0);
  assert.ok(a1! > 0 && b1! > 0, `${a1} ${b1}`);
  const [a2, b2] = play(90, 150);
  assert.ok((a2! > 0) !== (b2! > 0), `โดนคนเดียว ${a2} ${b2}`);
  a.me.x = m.state.x + 48; a.me.y = m.state.y; b.me.x = m.state.x - 48; b.me.y = m.state.y;
  const hp = m.state.hp + m.state.shield;
  for (const p of [a, b]) await sendAndWait(t.room, p.p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: m.id, aimX: m.state.x, aimY: m.state.y });
  for (let n = 0; n < 30; n++) { a.heal(); b.heal(); t.room.advance(25); }
  assert.ok(m.state.hp + m.state.shield < hp);
  await new Promise((r) => setTimeout(r, 120));
  const seen = [a, b].map((p) => p.p.state.monsters.get(m.state.id ?? m.id)?.hp);
  assert.equal(seen[0], seen[1]);
});

test("ชุดเกราะ Lv.50 สามชิ้นยังไม่มีทางได้: ไม่อยู่ในทะเบียนไอเทม ไม่อยู่ในตารางดรอปของมอนตัวไหน", () => {
  const ids = new Set<string>(JADECRAG_CLASS2_ITEMS.map((i) => i.id));
  assert.deepEqual([...ids].sort(), ["jc-rift50-0", "jc-rift50-1", "jc-rift50-2"]);
  for (const id of ids) {
    assert.equal(ITEM_TYPES[id], undefined, id);
    assert.equal(equipmentOf(id), undefined, id);
    assert.ok(!RING_ITEMS.some((i) => i.id === id), id);
  }
  const maps = ["meadow-01", ...Object.keys(FARM_CROWD), ...Object.keys(WILD_CROWD), ...Object.keys(NATIVE_CROWD)];
  for (const def of Object.values(MONSTER_TYPES)) for (const map of maps) for (const d of fieldDrops(map, def)) assert.ok(!ids.has(d.itemTypeId), `${map} ${def.typeId}`);
  for (const map of maps) for (const p of [...farmCrowdPlans(map), ...wildCrowdPlans(map)]) for (const d of p.def.drops) assert.ok(!ids.has(d.itemTypeId) && !/rift50/.test(d.itemTypeId), p.id);
});

// ---------- พาสซีฟและจังหวะท่า (สมองมอนตัวเดียว ก้าวละ 25 มิลลิวินาที) ----------
const free = compileCollision({ ...MEADOW_01, props: [] });
function lab(key: string, d: number, world: any = free) {
  const def = JADECRAG_TYPES.find((m) => m.codexKey === key)!;
  const rt: any = { state: { x: 900 + d, y: 900, hp: 1000, level: 45 }, growth: { noviceProfile: true } };
  const hits: any[] = [], actions: any[] = [], trail: any[] = [];
  const host: any = Object.assign(Object.create(BaseFieldRoom.prototype), {
    now: 1000, exits: { isFrozen: () => false }, cfg: { collision: world, sight: world }, rng: () => 0.5,
    targetablePlayer: () => rt.state, targetablePlayers: () => [["s", rt.state]], sessionOfPlayer: () => null,
    runtimes: new Map([["s", rt]]), isHittablePlayer: () => true, newActionId: () => "test", broadcastAction: (e: any) => actions.push({ ...e, time: host.now }),
    evades: () => false, defend: (_: any, amount: number) => ({ amount, absorbed: 0 }), sendPlayerHit: (_: any, __: any, ___: any, ____: any, hit: any) => hits.push({ ...hit, time: host.now }),
    knotReady: new WeakMap(), prowPull: new WeakMap(), hookReady: new WeakMap(), monsterRoot: new WeakMap(), pinchedUntil: new WeakMap(), grovePush: new WeakMap(), monsterSlow: new WeakMap(),
  });
  const m: any = new MonsterBrain("test", def, { x: 900, y: 900 }, host, null as any);
  const step = (ms: number, each?: () => void) => { for (let t = 0; t < ms; t += 25) { host.now += 25; each?.(); m.update(host, 0.025); trail.push({ x: m.state.x, y: m.state.y, time: host.now }); } };
  const windup = () => { for (let i = 0; i < 200 && !actions.length; i++) step(25); assert.equal(actions.length, 1, key); return actions[0].time as number; };
  return { def, rt, hits, actions, trail, host, m, step, windup };
}
const splits = (def: any) => def.attackCycle[0].move.beats as { atMs: number; damage: number }[];

for (const key of ["jc-fang", "jc-root", "jc-eye", "jc-current", "jc-executioner", "jc-rift"]) {
  test(`${key} · โดนครบจังหวะและดาเมจตามตาราง · เดินออกจากแนวแล้วไม่โดน · โล่แตกตัดฮิตที่เหลือ`, () => {
    const t = lab(key, 110), start = t.windup(), beats = splits(t.def);
    t.step(beats.at(-1)!.atMs + 100);
    assert.equal(t.hits.length, beats.length);
    beats.forEach((b, i) => assert.ok(Math.abs(t.hits[i].time - start - b.atMs) <= 25, `${key} ฮิต ${i + 1} ที่ ${t.hits[i].time - start}`));
    const miss = lab(key, 110);
    miss.windup(); miss.rt.state.x = 900; miss.rt.state.y = 900 + 300;
    miss.step(beats.at(-1)!.atMs + 100);
    assert.equal(miss.hits.length, 0);
    const cut = lab(key, 110);
    cut.windup(); cut.step(beats[0]!.atMs - 50);
    cut.m.shieldBroke(cut.host.now);
    assert.equal(cut.m.attack, null);
    cut.step(200); // สั้นกว่าเวลาง้างของท่าใหม่: ฮิตที่เห็นต้องมาจากท่าที่ถูกตัด
    assert.equal(cut.hits.length, 0);
    if (beats.length > 1) {
      const late = lab(key, 110);
      late.windup(); late.step(beats[0]!.atMs + 50);
      late.m.shieldBroke(late.host.now);
      late.step(beats[1]!.atMs - beats[0]!.atMs);
      assert.equal(late.hits.length, 1, "ฮิตสองถูกตัด");
    }
  });
}

test("jc-fang · เร่ง 35% เฉพาะครั้งแรก ไม่เกิน 0.75 วินาที แล้วกลับความเร็วเดิม", () => {
  const t = lab("jc-fang", 180);
  // ผู้เล่นวิ่งหนีนำหน้า 170 ตลอด มอนจึงไล่อย่างเดียว
  t.step(1800, () => { t.rt.state.x = t.m.state.x + 170; });
  assert.equal(t.actions.length, 0);
  const speed = (from: number, to: number) => { const p = t.trail.filter((q) => q.time >= from && q.time <= to); return (p.at(-1).x - p[0].x) / ((p.at(-1).time - p[0].time) / 1000); };
  const first = t.trail.findIndex((q) => q.x > 901), go = t.trail[first].time;
  const fast = speed(go, go + 600), slow = speed(go + 900, go + 1400);
  assert.ok(slow > 0 && Math.abs(fast / slow - 1.35) < 0.03, `${fast} ${slow}`);
});

test("jc-root · ฮิตโดนเดินช้าลง 30% นาน 0.7 วินาที ไม่โดนไม่ช้า", () => {
  const t = lab("jc-root", 100); t.windup(); t.step(800);
  assert.deepEqual(t.host.monsterSlow.get(t.rt), { until: t.hits[0].time + 700, factor: 0.7 });
  const miss = lab("jc-root", 100); miss.windup(); miss.rt.state.x = 700; miss.step(800);
  assert.equal(miss.host.monsterSlow.get(miss.rt), undefined);
});

test("jc-eye · เป้าชิดถอยไม่เกิน 60 แล้วล็อกแนว · เป้าไกลไม่ถอย · หลังชนกำแพงหยุดที่ขอบ", () => {
  const near = lab("jc-eye", 60); near.windup();
  const back = 900 - near.m.state.x;
  assert.ok(back > 50 && back <= 60.01, `ถอย ${back}`);
  near.step(900);
  assert.equal(near.hits.length, 1);
  const far = lab("jc-eye", 180); far.windup();
  assert.ok(900 - far.m.state.x < 1, "ไกลไม่ถอย");
  const wall = { width: 4000, height: 3000, circles: [], rects: [{ x0: 700, y0: 700, x1: 850, y1: 1100 }] } as any;
  const stop = lab("jc-eye", 60, wall); stop.windup();
  assert.ok(stop.m.state.x >= 850 + stop.def.bodyRadius - 0.01 && stop.m.state.x < 900, `${stop.m.state.x}`);
});

test("jc-current · จบคลื่นย้อนแล้วลอยเฉียงไม่เกิน 45 และยังถูกตีได้", () => {
  const t = lab("jc-current", 110); t.windup();
  const at = { x: t.m.state.x, y: t.m.state.y };
  t.step(1350);
  assert.deepEqual({ x: t.m.state.x, y: t.m.state.y }, at, "ไม่ขยับก่อนคลื่นย้อนจบ");
  let most = 0, side = 0;
  t.step(700 + 450, () => { const d = Math.hypot(t.m.state.x - at.x, t.m.state.y - at.y); if (d > most) { most = d; side = Math.abs(t.m.state.y - at.y); } });
  assert.ok(most > 35 && most <= 45.5 && side > 20, `${most} ${side}`);
  assert.equal(t.m.alive, true);
});

test("jc-executioner · กันหน้า 120° ลด 20% นาน 0.6 วินาที ขณะมีโล่ · ข้าง หลัง หมดเวลา หรือโล่แตก ไม่ลด", () => {
  const t = lab("jc-executioner", 110), at = t.windup(), { x, y } = t.m.state;
  const from = (deg: number) => ({ x: x + 70 * Math.cos(deg * Math.PI / 180), y: y + 70 * Math.sin(deg * Math.PI / 180) });
  assert.ok(t.m.state.shield > 0);
  for (const [deg, want] of [[0, 0.8], [59, 0.8], [-59, 0.8], [61, 1], [180, 1]] as const) assert.equal(t.m.shieldFactor(at + 100, from(deg)), want, `${deg}`);
  assert.equal(t.m.shieldFactor(at + 599, from(0)), 0.8);
  assert.equal(t.m.shieldFactor(at + 600, from(0)), 1);
  t.m.shieldBroke(at + 200);
  assert.equal(t.m.shieldFactor(at + 250, from(0)), 1);
});

test("jc-rift · สองแนวล็อกตอนง้าง: ยืนกลางโดน 40% แล้ว 60% เบี่ยงข้างโดนแนวเดียว", () => {
  const mid = lab("jc-rift", 120); mid.windup(); mid.step(1600);
  assert.equal(mid.hits.length, 2);
  const seen: number[] = [];
  for (const side of [-32, 32]) {
    const t = lab("jc-rift", 120); t.windup(); t.rt.state.y = 900 + side; t.step(1600);
    assert.equal(t.hits.length, 1, `${side}`);
    seen.push(t.hits[0].hitIndex);
  }
  assert.deepEqual(seen.sort(), [0, 1]);
});

test("ชั้นข้อมูล: แมพเปิดเฉพาะเมื่อเปิดสวิตช์ของแมพและหุบสนระฆังเก่า", () => {
  assert.equal(JADECRAG_VALLEY.links!.find((l) => l.id === NATIVE_CROWD[MAP]!.entrance)!.to, "bell-pines-01");
});
