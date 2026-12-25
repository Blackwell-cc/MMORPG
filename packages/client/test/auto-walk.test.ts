// นำทางบทสอน G10.20 (แชมป์ 16 ธ.ค.): เลือกจุดเดินตามชนิดเป้า ข้ามแมพผ่านประตู หยุด/จบตามสัญญากับทีม C และ A
import { test } from "node:test";
import assert from "node:assert/strict";
import type { MapLink } from "@upclass/shared/data/maps.ts";
import type { ClickMoveRecord, ClickMoveStop, ClickMoveTarget } from "../src/logic/click-move.ts";
import { WalkPickup } from "../src/logic/walk-pickup.ts";
import { AutoWalk, ENTRY_RETRY_MS, ENTRY_WAIT_MS, GATE_EDGE_PX, GATE_WAIT_MS, WAIT_FRAME_CAP_MS, planLeg, type AutoWalkEnd, type AutoWalkHost, type AutoWalkTarget } from "../src/scenes/auto-walk.ts";

const link = (id: string, x: number, y: number, to: string): MapLink => ({ id, label: id, x, y, radius: 50, arrive: { x, y: y + 100 }, to });

/** ฉากปลอม: แมพ ตำแหน่ง NPC มอน ของตก และบันทึกการเดิน/คุย */
function fakeHost(over: Partial<AutoWalkHost> = {}) {
  const st = {
    map: "town-01",
    me: { x: 100, y: 100 },
    transferring: false,
    canWalk: true,
    walks: [] as { target: ClickMoveTarget; rec: ClickMoveRecord }[],
    stops: 0,
    talks: [] as string[],
    walkOk: true,
  };
  const host: AutoWalkHost = {
    mapId: () => st.map,
    canWalk: () => st.canWalk,
    transferring: () => st.transferring,
    me: () => st.me,
    links: () => (st.map === "town-01" ? [link("meadow-gate", 500, 0, "meadow-01")] : [link("town-gate", 600, 50, "town-01")]),
    npcs: () => (st.map === "town-01" ? [{ id: "guild", x: 300, y: 300 }] : []),
    monsters: () =>
      st.map === "meadow-01"
        ? [
            { id: "m1", typeId: "slime.leaf", x: 900, y: 900, alive: true },
            { id: "m2", typeId: "slime.leaf", x: 200, y: 200, alive: true },
            { id: "m3", typeId: "slime.leaf", x: 120, y: 120, alive: false },
            { id: "m4", typeId: "bun", x: 110, y: 110, alive: true },
          ]
        : [],
    monsterPos: (id) => (id === "m2" ? { x: 210, y: 210 } : undefined),
    drops: () => [
      { id: "d1", itemTypeId: "jelly", x: 150, y: 150, mine: false },
      { id: "d2", itemTypeId: "jelly", x: 700, y: 700, mine: true },
    ],
    walk: (target, now) => {
      if (!st.walkOk) return undefined;
      const rec: ClickMoveRecord = { at: now, kind: target.kind ?? "ground", from: st.me, clicked: { x: target.x, y: target.y }, planMs: 0, ...(target.id ? { id: target.id } : {}) };
      st.walks.push({ target, rec });
      return rec;
    },
    stopWalk: () => {
      st.stops++;
    },
    interact: (npcId) => {
      st.talks.push(npcId);
    },
    ...over,
  };
  return { st, host };
}

function setup(over: Partial<AutoWalkHost> = {}) {
  const f = fakeHost(over);
  const aw = new AutoWalk(f.host);
  const ends: AutoWalkEnd[] = [];
  aw.onAutoWalkEnd = (w) => ends.push(w);
  /** ตัวเดินตามคลิกหยุดการเดินล่าสุดด้วยเหตุนี้ */
  const stop = (why: ClickMoveStop, now = 0) => {
    const rec = f.st.walks[f.st.walks.length - 1]!.rec;
    rec.stop = why;
    aw.onClickStop(rec, now);
  };
  return { ...f, aw, ends, stop };
}

/** เรียก update ทุก 16 ms ตั้งแต่หลัง from ถึง to */
function frames(aw: AutoWalk, from: number, to: number) {
  for (let t = from + 16; t <= to; t += 16) aw.update(t);
}

test("ชนิดเป้าของทีม A (มี x y linkId เพิ่ม) ใช้กับตัวนำทางได้ตรง ๆ", () => {
  const fromServer = { kind: "gate" as const, mapId: "town-01", toMapId: "meadow-01", linkId: "meadow-gate", x: 500, y: 0 };
  const t: AutoWalkTarget = fromServer;
  const { aw, st } = setup();
  assert.equal(aw.startAutoWalk(t), true);
  assert.equal(st.walks[0]!.target.id, "meadow-gate");
});

test("เริ่มไม่ได้: ของในกระเป๋า เดินไม่ได้ตอนนี้ ไม่มีเป้า หรือหาทางไม่ได้ → false ไม่เดิน", () => {
  const a = setup();
  assert.equal(a.aw.startAutoWalk({ kind: "bag", itemTypeId: "sword" }), false);
  const b = setup();
  b.st.canWalk = false;
  assert.equal(b.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" }), false);
  const c = setup();
  assert.equal(c.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "nobody" }), false);
  const d = setup();
  d.st.walkOk = false;
  assert.equal(d.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" }), false);
  for (const s of [a, b, c, d]) {
    assert.equal(s.aw.autoWalking, false);
    assert.deepEqual(s.ends, [], "ไม่ได้เริ่ม = ไม่แจ้งจบ");
  }
});

test("NPC แมพเดียวกัน: หยุดในระยะคุย ถึงแล้วขอคุยครั้งเดียว (เปิดบทพูดเท่านั้น) จบ arrived", () => {
  const { aw, st, ends, stop } = setup();
  assert.equal(aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" }), true);
  assert.equal(aw.autoWalking, true);
  const w = st.walks[0]!.target;
  assert.equal(w.kind, "npc");
  assert.ok(w.stopWithin! > 0 && w.stopWithin! < 140);
  stop("arrived");
  assert.deepEqual(st.talks, ["guild"]);
  assert.deepEqual(ends, ["arrived"]);
  assert.equal(aw.autoWalking, false);
});

test("เป้าอีกแมพ: เดินเข้าประตูก่อน ถึงแมพใหม่แล้วเดินต่อเอง · ระหว่างย้ายไม่นับว่าติด", () => {
  const { aw, st, ends, stop } = setup();
  st.map = "meadow-01";
  assert.equal(aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" }), true);
  assert.equal(st.walks[0]!.target.id, "town-gate");
  stop("transfer", 10);
  st.transferring = true;
  aw.update(20);
  aw.update(10 + GATE_WAIT_MS + 500);
  assert.equal(aw.autoWalking, true, "กำลังย้ายแมพ: รอ ไม่หมดเวลา");
  st.transferring = false;
  st.map = "town-01";
  aw.onMapChanged("town-01", 30);
  aw.update(40);
  assert.equal(st.walks.length, 2);
  assert.equal(st.walks[1]!.target.id, "guild");
  stop("arrived", 50);
  assert.deepEqual(st.talks, ["guild"]);
  assert.deepEqual(ends, ["arrived"]);
  assert.equal(aw.log.at(-1)!.hops, 1);
});

test("เป้าคือประตู: ถึงแมพปลายทางแล้วจบ arrived · ประตูไม่พาไปภายในเวลา = blocked", () => {
  const a = setup();
  a.aw.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" });
  a.stop("arrived", 0);
  a.st.map = "meadow-01";
  a.aw.onMapChanged("meadow-01", 5);
  a.aw.update(10);
  assert.deepEqual(a.ends, ["arrived"]);
  assert.equal(a.st.walks.length, 1);

  const b = setup();
  b.aw.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" });
  b.stop("arrived", 0);
  frames(b.aw, 0, GATE_WAIT_MS - 100);
  assert.equal(b.aw.autoWalking, true);
  frames(b.aw, GATE_WAIT_MS - 100, GATE_WAIT_MS + 100);
  assert.deepEqual(b.ends, ["blocked"]);
});

test("G2.16 พุ่งระหว่างรอประตู: หลุดออกนอกวง = เดินกลับเข้าไปครั้งเดียว · ยังอยู่ในวง = รอต่อ", () => {
  const run = (me: { x: number; y: number }) => {
    const s = setup();
    s.aw.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" });
    s.st.me = { x: 500, y: 0 };
    s.stop("arrived");
    s.aw.dashed();
    s.st.me = me;
    s.aw.update(16);
    return s;
  };
  const out = run({ x: 500, y: 180 });
  assert.equal(out.st.walks.length, 2);
  assert.equal(out.aw.waiting, false);
  assert.equal(out.aw.autoWalking, true);
  assert.equal(run({ x: 500, y: 20 }).st.walks.length, 1);
});

test("หยุด: WASD/คลิกขวา/บทพูด/ล้ม = cancelled · ติดหรือไม่มีทาง = blocked · แจ้งครั้งเดียว", () => {
  for (const [why, end] of [
    ["keys", "cancelled"],
    ["replaced", "cancelled"],
    ["dialog", "cancelled"],
    ["down", "cancelled"],
    ["disconnected", "cancelled"],
    ["blocked", "blocked"],
    ["no-route", "blocked"],
  ] as const) {
    const s = setup();
    s.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" });
    s.stop(why);
    assert.deepEqual(s.ends, [end], why);
    assert.deepEqual(s.st.talks, [], `${why}: ไม่ขอคุย`);
    s.aw.update(1000);
    assert.deepEqual(s.ends, [end]);
  }
});

test("ปุ่มหยุดของตัวติดตาม: หยุดตัวเดินตามคลิกด้วย แจ้ง cancelled ครั้งเดียว · เรียกซ้ำไม่มีผล", () => {
  const { aw, st, ends } = setup();
  aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" });
  aw.stopAutoWalk();
  aw.stopAutoWalk();
  assert.equal(st.stops, 1);
  assert.deepEqual(ends, ["cancelled"]);
  assert.equal(aw.autoWalking, false);
});

test("ย้ายแมพที่นำทางไม่ได้สั่ง (ตาย/กลับเมือง) = cancelled", () => {
  const { aw, ends } = setup();
  aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" });
  aw.onMapChanged("meadow-01", 5);
  assert.deepEqual(ends, ["cancelled"]);
});

test("มอน: ตัวที่ยังอยู่ใกล้สุดของชนิดนั้น ตามตำแหน่งใหม่ หยุดในระยะตี · ไม่มีตัวอยู่ = ไปที่ที่ตาย · ไม่มีเลย = ไปไม่ได้", () => {
  const { st, host } = fakeHost();
  st.map = "meadow-01";
  const leg = planLeg({ kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" }, host)!;
  assert.equal(leg.walk.id, "m2", "m3 ใกล้กว่าแต่ตายแล้ว · m4 คนละชนิด");
  assert.equal(leg.walk.kind, "monster");
  assert.deepEqual(leg.walk.follow!(), { x: 210, y: 210 });
  const deadOnly = planLeg({ kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" }, {
    ...host,
    monsters: () => [{ id: "m3", typeId: "slime.leaf", x: 120, y: 120, alive: false }],
  })!;
  assert.equal(deadOnly.walk.id, "m3");
  assert.equal(deadOnly.walk.kind, "ground");
  assert.equal(planLeg({ kind: "monster", mapId: "meadow-01", typeId: "wolf" }, host), undefined);
});

test("ของตก: ของเราก่อน (ไกลกว่าก็ตาม) หยุดในระยะเดินเก็บ · ไม่มีของชนิดนั้น = ไปไม่ได้", () => {
  const { aw, st, host, ends, stop } = setup();
  const leg = planLeg({ kind: "drops", mapId: "town-01", itemTypeId: "jelly" }, host)!;
  assert.equal(leg.walk.id, "d2");
  const feet = { x: leg.walk.x - leg.walk.stopWithin!, y: leg.walk.y };
  assert.equal(new WalkPickup().next(1000, feet, [...host.drops()]), "d2");
  assert.equal(planLeg({ kind: "drops", mapId: "town-01", itemTypeId: "gem" }, host), undefined);
  aw.startAutoWalk({ kind: "drops", mapId: "town-01", itemTypeId: "jelly" });
  stop("arrived");
  assert.deepEqual(ends, ["arrived"]);
  assert.deepEqual(st.talks, []);
});

// (G10.20) ตัวเดินตามคลิกหยุดการเดินเดิมด้วย replaced ทันทีที่เริ่มเดินใหม่ (ก่อน walk คืนค่า)
// เริ่มนำทางใหม่ระหว่างที่นำทางเดิมยังเดินอยู่ หรือระหว่างผู้เล่นคลิกเดินเอง: การเดินใหม่ต้องไม่ถูกหยุดตาม
test("restart mid-walk: the old leg's replaced stop arrives during walk() and does not end the new auto-walk", () => {
  let aw!: AutoWalk;
  let prev: ClickMoveRecord | undefined;
  const f = fakeHost();
  const inner = f.host.walk;
  f.host.walk = (target, now) => {
    if (prev && prev.stop === undefined) {
      prev.stop = "replaced";
      aw.onClickStop(prev, now);
    }
    const rec = inner(target, now) as ClickMoveRecord | undefined;
    prev = rec;
    return rec;
  };
  aw = new AutoWalk(f.host);
  const ends: AutoWalkEnd[] = [];
  aw.onAutoWalkEnd = (w) => ends.push(w);
  // ผู้เล่นกำลังคลิกเดินเอง (ไม่ใช่การเดินของตัวนำทาง)
  prev = { at: 0, kind: "ground", from: { x: 0, y: 0 }, clicked: { x: 1, y: 1 }, planMs: 0 };
  assert.equal(aw.startAutoWalk({ kind: "npc", npcId: "guild", mapId: "town-01" }), true);
  assert.deepEqual(ends, [], "the player's own replaced walk is not ours");
  // เริ่มนำทางใหม่ขณะที่ขาแรกยังเดิน
  assert.equal(aw.startAutoWalk({ kind: "gate", mapId: "town-01", toMapId: "meadow-01" }), true);
  assert.deepEqual(ends, ["cancelled"], "only the first auto-walk ended");
  assert.equal(aw.autoWalking, true);
  // ขาใหม่ถึงที่หมาย: จบด้วยการถึงตามปกติ
  const rec = f.st.walks.at(-1)!.rec;
  rec.stop = "arrived";
  aw.onClickStop(rec, 10);
  assert.equal(aw.autoWalking, true, "gate leg waits for the map change");
  f.st.map = "meadow-01";
  aw.update(20);
  assert.deepEqual(ends, ["cancelled", "arrived"]);
});

// (G10.67) ประตู: จุดหมายต้องไม่หายก่อนห้องย้ายแมพ
const toMeadow = { kind: "gate", mapId: "town-01", toMapId: "meadow-01" } as const;

test("G10.67 A: the room moves us 3.1 s after we reach the gate, in normal frames or in one long frame: still arrived", () => {
  for (const longFrame of [false, true]) {
    const s = setup();
    s.aw.startAutoWalk(toMeadow);
    s.stop("arrived", 0);
    if (longFrame) s.aw.update(3100);
    else frames(s.aw, 0, 3100);
    assert.equal(s.aw.waiting, true);
    assert.deepEqual(s.ends, [], longFrame ? "one long frame" : "normal frames");
    s.st.map = "meadow-01";
    s.aw.onMapChanged("meadow-01", 3110);
    s.aw.update(3116);
    assert.deepEqual(s.ends, ["arrived"]);
  }
  const hang = setup();
  hang.aw.startAutoWalk(toMeadow);
  hang.stop("arrived", 0);
  hang.aw.update(60_000);
  assert.deepEqual(hang.ends, [], "one frame counts at most WAIT_FRAME_CAP_MS");
  assert.ok(WAIT_FRAME_CAP_MS < GATE_WAIT_MS);
});

test("G10.67 B: blocked at the ring edge waits for the room, blocked far from the gate ends at once", () => {
  const s = setup();
  s.aw.startAutoWalk(toMeadow);
  const gate = s.host.links().find((l) => l.to === "meadow-01")!;
  s.host.me = () => ({ x: gate.x, y: gate.y + (gate.radius ?? 0) + GATE_EDGE_PX - 1 });
  s.stop("blocked", 0);
  assert.equal(s.aw.waiting, true);
  assert.deepEqual(s.ends, []);
  s.st.map = "meadow-01";
  s.aw.onMapChanged("meadow-01", 200);
  s.aw.update(210);
  assert.deepEqual(s.ends, ["arrived"]);

  const never = setup();
  never.aw.startAutoWalk(toMeadow);
  never.host.me = s.host.me;
  never.stop("blocked", 0);
  frames(never.aw, 0, GATE_WAIT_MS + 100);
  assert.deepEqual(never.ends, ["blocked"], "a closed gate still ends, after the limit");

  const far = setup();
  far.aw.startAutoWalk(toMeadow);
  far.host.me = () => ({ x: gate.x, y: gate.y + (gate.radius ?? 0) + GATE_EDGE_PX + 1 });
  far.stop("blocked", 0);
  assert.deepEqual(far.ends, ["blocked"]);
});

/** ข้ามจากทุ่งเข้าเมืองเพื่อไปหา NPC จนถึงเฟรมที่ห้องย้ายเสร็จ */
function crossToGuild() {
  const s = setup();
  s.st.map = "meadow-01";
  s.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" });
  s.stop("transfer", 0);
  s.st.map = "town-01";
  s.aw.onMapChanged("town-01", 10);
  return s;
}

test("G10.67 C: walking not allowed or no route on the first frames after arrival: the next leg starts once it can", () => {
  const s = crossToGuild();
  s.st.canWalk = false;
  s.aw.update(20);
  s.aw.update(36);
  assert.equal(s.aw.autoWalking, true);
  s.st.canWalk = true;
  s.aw.update(52);
  assert.equal(s.st.walks.length, 2);
  assert.equal(s.aw.waiting, false);
  assert.equal(s.aw.log.at(-1)!.hops, 1, "one gate counted once");
  s.stop("arrived", 60);
  assert.deepEqual(s.ends, ["arrived"]);

  const r = crossToGuild();
  r.st.walkOk = false;
  r.aw.update(20);
  assert.deepEqual(r.ends, []);
  r.st.walkOk = true;
  r.aw.update(20 + ENTRY_RETRY_MS - 1);
  assert.equal(r.aw.waiting, true, "not every frame");
  r.aw.update(20 + ENTRY_RETRY_MS);
  assert.equal(r.aw.waiting, false);
  r.stop("arrived", 400);
  assert.deepEqual(r.ends, ["arrived"]);

  const never = crossToGuild();
  never.st.canWalk = false;
  never.aw.update(20);
  frames(never.aw, 20, 20 + ENTRY_WAIT_MS + 100);
  assert.deepEqual(never.ends, ["blocked"], "bounded");
  assert.equal(never.aw.log.at(-1)!.stop, "no-leg");
});

test("G10.67 waiting at the gate: the player's stop ends it at once and the later map change starts nothing", () => {
  const s = setup();
  s.st.map = "meadow-01";
  s.aw.startAutoWalk({ kind: "npc", mapId: "town-01", npcId: "guild" });
  assert.equal(s.aw.waiting, false, "walking, not waiting");
  s.stop("arrived", 0);
  s.aw.update(16);
  assert.equal(s.aw.waiting, true);
  s.aw.stopAutoWalk();
  assert.deepEqual([s.aw.waiting, s.aw.autoWalking], [false, false]);
  s.st.map = "town-01";
  s.aw.onMapChanged("town-01", 30);
  frames(s.aw, 30, 500);
  assert.deepEqual(s.ends, ["cancelled"]);
  assert.equal(s.st.walks.length, 1);
});

test("G10.67 waiting at the gate but the room puts us on another map: cancelled at once", () => {
  const s = setup();
  s.aw.startAutoWalk(toMeadow);
  s.stop("arrived", 0);
  s.st.map = "forest-01";
  s.aw.onMapChanged("forest-01", 20);
  assert.deepEqual(s.ends, ["cancelled"]);
  assert.equal(s.aw.autoWalking, false);
});
