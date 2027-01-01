// (G6.104 แชมป์ ทีม H 31 ธ.ค. 2026) ท่าตีมอนเนินเหมย: โดนตรงเวลาที่ภาพแตะ หลบได้ ไม่ทะลุหิน และสตันยกเลิกท่าเหมือนมอนอื่น
import test from "node:test";
import assert from "node:assert/strict";
import { MonsterBrain } from "../../src/rooms/monsters.ts";
import { BaseFieldRoom } from "../../src/rooms/FieldRoom.ts";
import { PLUM_SPECIES, PLUM_TYPES } from "@upclass/shared/data/plum-ridge-monsters.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { RigClock } from "../../../client/src/art/world/youngleaf-look.ts";
import { plumMotionFrame } from "../../../client/src/art/world/plum-motion.ts";

const TICK = 25;
const open = compileCollision({ ...MEADOW_01, props: [] });
const from = { x: 900, y: 900 };
/** ห้องจำลองที่ใช้กฎตัดสินโดนของห้องจริง · step(ห้อง, ผู้เล่น, ท่าที่ประกาศ) เรียกทุกรอบหลังมอนคิด */
function fight(def, { d, sight = open, ms = 1600, step }) {
  const target = { state: { x: from.x + d, y: from.y, hp: 100000, level: def.level }, growth: { noviceProfile: true } };
  const hits = [], actions = [];
  const host = Object.assign(Object.create(BaseFieldRoom.prototype), {
    now: 1000, cfg: { collision: open, sight }, rng: () => .5,
    targetablePlayer: () => target.state, targetablePlayers: () => [["s", target.state]], sessionOfPlayer: () => null,
    runtimes: new Map([["s", target]]), isHittablePlayer: () => true, newActionId: () => "a" + actions.length,
    broadcastAction: (e) => actions.push(e), evades: () => false, defend: (_, amount) => ({ amount, absorbed: 0 }),
    sendPlayerHit: (_, __, ___, ____, hit) => hits.push({ ...hit, at: host.now }),
    pinchedUntil: new WeakMap(), grovePush: new WeakMap(), monsterSlow: new WeakMap(),
  });
  const brain = new MonsterBrain("t", def, from, host, null);
  // ผีเสื้อกับหอยทากเห็นผู้เล่นที่ 200 และ 170 แต่ออกท่าได้ไกลกว่านั้น: ให้สู้กันอยู่แล้วเหมือนโดนยิงก่อน
  brain.engage("s");
  for (let t = 0; t < ms; t += TICK) {
    host.now += TICK;
    brain.update(host, TICK / 1000);
    step?.(host, target.state, actions, brain);
  }
  return { hits, actions, brain, host };
}
const first = (s) => MONSTER_TYPES[PLUM_TYPES.find((m) => m.codexKey === s.key).typeId];

test("ดาเมจลงตรงเวลาที่เซิร์ฟเวอร์ประกาศ และภาพเปลี่ยนเป็นท่าแตะที่เวลาเดียวกัน", () => {
  for (const s of PLUM_SPECIES) {
    const def = first(s), { hits, actions } = fight(def, { d: s.trigger - 10 });
    assert.equal(hits.length, 1, s.key);
    const a = actions[0];
    assert.equal(a.resolvesAt - a.startedAt, s.windup, s.key);
    assert.ok(a.area, `${s.key} มีวงเตือน`);
    assert.ok(hits[0].at >= a.resolvesAt && hits[0].at < a.resolvesAt + TICK, `${s.key} ${hits[0].at} ควรเป็น ${a.resolvesAt}`);
    const clock = new RigClock(def.shield.stunMs);
    clock.onAction(a.actionId, a.startedAt, a.resolvesAt);
    const frame = (t) => { const [pose, u] = clock.pose(t); return plumMotionFrame(pose, u, false, t / 1000); };
    assert.equal(frame(a.startedAt + 10), 3, `${s.key} ง้าง`);
    assert.equal(frame(a.resolvesAt - 1), 3, `${s.key} ก่อนโดน`);
    assert.equal(frame(a.resolvesAt + 1), 4, `${s.key} ตอนโดน`);
  }
});

test("เดินหลบด้วยความเร็วเดินปกติทันทุกตัว ทั้งจากระยะไกลสุดและยืนชิด ถึงเริ่มขยับช้า 100 มิลลิวินาที", () => {
  const ways = { ถอย: { x: 1, y: 0 }, ออกข้าง: { x: 0, y: 1 } };
  for (const s of PLUM_SPECIES) for (const d of [s.trigger - 5, 55]) {
    const safe = Object.entries(ways).filter(([, dir]) => {
      const { hits, actions } = fight(first(s), {
        d, ms: s.windup + 200,
        step: (host, p, sent) => {
          if (!sent.length || host.now < sent[0].startedAt + 100) return;
          p.x += dir.x * PLAYER.walkSpeed * TICK / 1000;
          p.y += dir.y * PLAYER.walkSpeed * TICK / 1000;
        },
      });
      assert.equal(actions.length, 1, s.key);
      return hits.length === 0;
    }).map(([name]) => name);
    assert.ok(safe.length >= 1, `${s.key} จากระยะ ${d} หลบไม่พ้นทั้งถอยและออกข้าง`);
  }
});

test("มีหินคั่นไม่โดน แม้มอนไกล (ผีเสื้อ 345 หอยทาก 310) จะออกท่า", () => {
  for (const s of PLUM_SPECIES) {
    const d = s.trigger - 10, mid = from.x + d / 2;
    const sight = { width: open.width, height: open.height, circles: [], rects: [{ x0: mid - 12, x1: mid + 12, y0: from.y - 90, y1: from.y + 90 }] };
    const { hits, actions } = fight(first(s), { d, sight });
    assert.ok(actions.length >= 1, s.key);
    assert.equal(hits.length, 0, `${s.key} ตีทะลุหิน`);
  }
});

test("โล่แตกกลางท่าง้าง: ท่าถูกยกเลิก ยืนนิ่งจนหมดสตัน · เวลาสตันและโบนัสอยู่ในช่วงของมอนแมพอื่น", () => {
  const others = Object.values(MONSTER_TYPES).filter((t) => t.shield && !t.boss && !t.typeId.startsWith("hollow.pr-"));
  const range = (f) => [Math.min(...others.map(f)), Math.max(...others.map(f))];
  const [lo, hi] = range((t) => t.shield.stunMs), [bLo, bHi] = range((t) => t.shield.bonusPct);
  for (const s of PLUM_SPECIES) {
    const def = first(s);
    assert.ok(def.shield.stunMs >= lo && def.shield.stunMs <= hi && def.shield.bonusPct >= bLo && def.shield.bonusPct <= bHi, s.key);
    let brokeAt = 0;
    const { hits, actions, host } = fight(def, {
      d: s.trigger - 10, ms: s.windup + def.shield.stunMs,
      step: (h, _p, sent, brain) => {
        if (brokeAt || !sent.length || h.now < sent[0].startedAt + 100) return;
        brokeAt = h.now;
        brain.stun(h.now + def.shield.stunMs);
      },
    });
    assert.ok(brokeAt > 0 && host.now > actions[0].resolvesAt, s.key);
    assert.equal(hits.length, 0, `${s.key} สตันแล้วยังตีโดน`);
    assert.ok(actions.slice(1).every((a) => a.startedAt >= brokeAt + def.shield.stunMs), `${s.key} ออกท่าระหว่างสตัน`);
  }
});
