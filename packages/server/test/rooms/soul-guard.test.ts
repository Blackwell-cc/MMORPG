// (G6.231 แชมป์ 2 ม.ค. 2027) เจ้าของสั่ง: มอนตีทหารกระดูกก่อนตีเรา เมื่ออยู่ใกล้ทหารกว่าหรือทหารตีมัน · เจอเราก่อนก็ตีเรา
// ห้องจริง มอนทุกชนิดที่เกิดในแมพ ไม่มีรายชื่อเขียนมือ
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C } from "@upclass/shared";
import { FIELD_BOSSES } from "@upclass/shared/data/field-bosses.ts";
import { roomForMap } from "@upclass/shared/data/world.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { bossArena, buildFor } from "./auto-player.ts";
import { cast, order } from "../../src/rooms/soul/index.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
// แมพของเครื่องเกมจริงเปิดด้วยสวิตช์ · ไม่มีสวิตช์ = ใช้แมพที่เปิดอยู่เสมอ
const openDefs = FIELD_BOSSES.filter((b) => b.open && roomForMap(b.mapId));
const def = openDefs.find((b) => b.type.typeId === "crystal-geode") ?? openDefs[0]!;

/** ห้องที่มีมอนตัวเดียวของแต่ละชนิดสู้อยู่ ตัวอื่นยืนนิ่งไกล ๆ */
async function arena(run: (x: { room: any; p: any; o: any; kinds: any[]; one: (m: any) => void; step: (ms: number, each?: () => void) => void; struck: string[] }) => void | Promise<void>) {
  const a = await bossArena(def, { seed: 5, others: true });
  try {
    const room = a.room as any, kinds = new Map<string, any>();
    for (const m of room.monsterBrains.values()) if (m.def.typeId !== def.type.typeId && !m.def.boss && !kinds.has(m.def.typeId)) kinds.set(m.def.typeId, m);
    const first = [...kinds.values()][0], p = await a.add(buildFor("soul-binder", 20), "Bones", { x: first.state.x, y: first.state.y }), o = order(p.rt()) as any;
    const struck: string[] = [], send = room.broadcast.bind(room);
    room.broadcast = (type: string, msg: any, ...rest: any[]) => { if (type === S2C.hit && msg.targetId === p.sid && !msg.dodged) struck.push(msg.actionId); return send(type, msg, ...rest); };
    let only: any;
    const step = (ms: number, each?: () => void) => {
      for (let t = 0; t < ms; t += 50) {
        for (const m of room.monsterBrains.values()) { m.state.hp = m.state.maxHp; if (m !== only) m.state.stunUntil = a.clock.t + 500; }
        p.rt().state.hp = p.rt().state.maxHp;
        each?.();
        room.advance(50);
      }
    };
    await run({ room, p, o, kinds: [...kinds.values()], one: (m) => { only = m; struck.length = 0; }, step, struck });
  } finally { await a.close(); }
}
/** จุดยืนห่างมอน 200 ที่มองเห็นมัน ไม่จมกำแพงถ้ำ */
function apart(room: any, m: any) {
  for (let i = 0; i < 32; i++) {
    const a = Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * (Math.PI / 16), p = { x: m.state.x + 200 * Math.cos(a), y: m.state.y + 200 * Math.sin(a) };
    if (!isBlocked(room.cfg.collision, p.x, p.y, 16) && lineOfSight(room.cfg.sight, p, m.state) && lineOfSight(room.cfg.collision, p, m.state)) return p;
  }
  return { x: m.state.x - 200, y: m.state.y };
}
/** ยืนที่เดิม ถอยเมื่อมอนเข้ามาใกล้ (ท่าที่กินพื้นที่โดนคนที่ยืนข้างทหารได้ตามปกติ) */
const keepBack = (room: any, m: any, me: any) => () => { if (Math.hypot(me.x - m.state.x, me.y - m.state.y) < 140) Object.assign(me, apart(room, m)); };
const summon = (x: any) => { Object.assign(x.o, { souls: 3, units: [] }); x.o.ready.keeper = 0; x.p.rt().actionEndsAt = 0; x.p.rt().growth.mp = 500; assert.equal(cast(x.room, x.p.rt(), { skillId: "soul.keeper" }), undefined); };

test("every kind of monster fights the bone soldier that hits it, and leaves the player alone", async () => {
  await arena((x) => {
    assert.ok(x.kinds.length >= 3);
    for (const m of x.kinds) {
      const me = x.p.rt().state;
      Object.assign(m.state, { x: m.home.x, y: m.home.y, stunUntil: 0 });
      Object.assign(me, apart(x.room, m));
      x.one(m);
      summon(x);
      const unit = x.o.units[0]!, full = unit.hp, back = keepBack(x.room, m, me);
      let lost = 0;
      // ทหารสู้กับตัวที่เราสนใจ ไม่ใช่ตัวอื่นที่ยืนนิ่งใกล้กว่า
      x.step(9000, () => { back(); Object.assign(x.o, { lock: m.id, generation: m.spawnSeq }); lost = Math.max(lost, full - unit.hp); unit.hp = Math.max(unit.hp, 1); });
      assert.ok(lost > 0, `${m.def.typeId}: ไม่ตีทหารกระดูก`);
      assert.equal(m.targetSession, x.p.sid, `${m.def.typeId}: เป้าหลักยังเป็นเจ้าของทหาร`);
      assert.ok(x.struck.length === 0, `${m.def.typeId}: ตีผู้เล่น ${x.struck.length} ครั้ง ทั้งที่ทหารสู้อยู่`);
    }
  });
});

test("a monster next to the player ignores a soldier far behind; when the soldier falls it turns to the player", async () => {
  await arena((x) => {
    const m = x.kinds[0]!, me = x.p.rt().state;
    const near = () => { Object.assign(me, { x: m.home.x - 40, y: m.home.y }); };
    near();
    Object.assign(m.state, { x: m.home.x, y: m.home.y, stunUntil: 0 });
    x.one(m);
    summon(x);
    const unit = x.o.units[0]!, full = unit.hp, back = keepBack(x.room, m, me);
    m.provoke?.(x.p.sid);
    m.damageBy.set(x.p.playerId, 5);
    x.step(7000, () => { near(); Object.assign(unit, { x: me.x - 300, y: me.y, strike: null }); });
    assert.ok(x.struck.length > 0, "มอนอยู่ติดเรา: ตีเรา");
    assert.equal(unit.hp, full, "ทหารอยู่ไกล: ไม่โดน");
    // ทหารเข้ามารับแทน แล้วล้ม
    unit.until = x.room.now + 60_000;
    x.struck.length = 0;
    x.step(8000, back);
    assert.ok(unit.hp < full, "ทหารเข้ามาสู้: มอนหันไปตีทหาร");
    // มอนที่ไล่ไม่ถึงหรือเดินตามจนสุดระยะจะเลิกสู้และกลับบ้านเองเป็นปกติ (ปูกรวดในทุ่งใบอ่อน) ให้เริ่มสู้ใหม่ที่บ้านของมัน
    const again = () => { if (m.targetSession) return; Object.assign(m.state, { x: m.home.x, y: m.home.y }); near(); m.passiveUntilHit = false; m.provoke?.(x.p.sid); m.damageBy.set(x.p.playerId, 5); };
    again();
    unit.hp = 1;
    x.step(9000, () => { back(); if (x.o.units.length) Object.assign(unit, { x: m.state.x - 40, y: m.state.y }); });
    assert.equal(x.o.units.length, 0, "เลือดหมด ทหารหายไป");
    again();
    x.struck.length = 0;
    x.step(6000, near);
    assert.ok(x.struck.length > 0, "ไม่มีทหารแล้ว: กลับมาตีเรา");
    assert.equal(m.soldier, null);
  });
});
