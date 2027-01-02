// (G11.131 แชมป์ 2 ม.ค. 2027) Soul Binder ในการประลอง: วิญญาณเริ่มเท่ากัน เก็บจากคอมโบ ทหาร โล่ และคืนของเดิมเมื่อจบ
// ทุกท่าเข้าคู่ประลองคนเดียว หักมานา คูลดาวน์ และไม่แตะคนนอก ตรวจใน duel-skills.test.ts (ไล่จากทะเบียนอาชีพ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { finishSpar } from "../../src/social/sparring.ts";
import { order } from "../../src/rooms/soul/index.mjs";
import { Bench, statsAt, type Hero, type Place } from "./duel-bench.ts";

const ranks = (skip: string[] = []) => Object.fromEntries([...CLASS_SKILLS["soul-binder"].book.values()].filter((s) => !skip.includes(s.id)).map((s) => [s.id, s.maxRank]));
const soul = (skip?: string[]): Hero => ({ job: "soul-binder", level: 40, ranks: ranks(skip), stats: statsAt("soul-binder", 40) });
const warrior: Hero = { job: "warrior", level: 40, ranks: {}, stats: statsAt("warrior", 40) };
const PLACES: Place[] = ["field", "town"];
const rtOf = (b: Bench, sid: string) => b.room(sid)["runtimes"].get(sid)!;
const soulOf = (b: Bench, sid: string) => order(rtOf(b, sid));
const use = (b: Bench, sid: string, id: string) => b.rejected(b.attack(sid, { kind: "skill", skillId: id, targetId: sid === "a" ? "b" : "a" }));
/** ตีปกติต่อเนื่อง */
const swing = (b: Bench, sid: string, ms: number) => b.run(ms, () => { if (b.now >= rtOf(b, sid).actionEndsAt) b.attack(sid, { kind: "basic", targetId: sid === "a" ? "b" : "a" }); });

for (const place of PLACES) {
  test(`${place}: everyone starts with 2 souls and gets the old count back, nothing summoned stays`, () => {
    for (const had of [0, 7]) {
      const b = new Bench(place, soul(), warrior, () => 0.3, 60);
      b.run(50);
      const o = soulOf(b, "a");
      Object.assign(o, { souls: had, spent: 3 });
      b.begin();
      assert.equal(o.souls, 2);
      assert.equal(o.spent, 0);
      o.souls = 1;
      assert.equal(use(b, "a", "soul.recall"), "busy", "1 ดวงยังไม่พอ");
      o.souls = 2;
      assert.equal(use(b, "a", "soul.keeper"), undefined);
      b.run(600);
      assert.equal(o.souls, 1);
      assert.equal(o.units.length, 1);
      finishSpar(b.spar, "draw", "surrender", b.now);
      b.run(100);
      assert.deepEqual([o.units, o.events, o.ward, o.edge, o.marks.size], [[], [], null, null, 0]);
      b.close();
      b.run(100);
      assert.equal(o.souls, had);
      assert.equal(o.spent, 3);
    }
  });

  test(`${place}: the third combo strike fills the lantern, at most one soul in 4 s (G5.252)`, () => {
    const b = new Bench(place, soul(), warrior, () => 0.3, 60).begin(), o = soulOf(b, "a"), foe = b.seats.get("b")!.self;
    const gains: number[] = [];
    let last = o.souls;
    for (let i = 0; i < 20; i++) { foe.hp = foe.maxHp; swing(b, "a", 1000); if (o.souls > last) gains.push(b.now); last = o.souls; }
    assert.ok(gains.length >= 2 && gains.length <= 5, `${gains.length} ดวงใน 20 วิ`);
    gains.slice(1).forEach((t, i) => assert.ok(t - gains[i]! >= 4000, "ถี่เกินไป"));
  });

  test(`${place}: the bone ward takes the rival's blows, then its shards hit only the rival`, () => {
    const b = new Bench(place, soul(), { ...warrior, ranks: {} }, () => 0.3, 60).begin(), me = b.seats.get("a")!.self, foe = b.seats.get("b")!.self, o = soulOf(b, "a");
    assert.equal(use(b, "a", "soul.ward"), undefined);
    b.run(1250);
    assert.equal(o.ward?.hp, Math.ceil(b.rt("a").state.maxHp * 0.16), "โล่ Lv. 5 = 16% ของเลือดสูงสุด");
    const full = o.ward!.hp = 100_000, // หนาพอรับหลายที จะได้เห็นว่าเลือดไม่ลด
      hp = me.hp, outside = [b.outsider.state.hp, b.monster.state.hp];
    swing(b, "b", 300);
    assert.ok(o.ward!.hp < full, "โล่ต้องรับดาเมจ");
    assert.equal(me.hp, hp);
    o.ward!.hp = 1; // ทีต่อไปแตก
    const rival = foe.hp;
    swing(b, "b", 900);
    assert.equal(o.ward, null);
    assert.ok(foe.hp < rival, "เศษโล่ต้องโดนคู่ประลอง");
    assert.ok(rival - foe.hp <= Math.floor(foe.maxHp * SPAR.actionCap));
    assert.deepEqual([b.outsider.state.hp, b.monster.state.hp], outside);
  });

  test(`${place}: Dark Edge strengthens the third strike, and a stun breaks the chant`, () => {
    const total = (edge: boolean) => {
      const b = new Bench(place, soul(["soul.keeper"]), warrior, () => 0.3, 60).begin(), foe = b.seats.get("b")!.self;
      if (edge) assert.equal(use(b, "a", "soul.edge"), undefined);
      b.run(1300);
      const hp = foe.hp;
      swing(b, "a", 3000);
      return hp - foe.hp;
    };
    assert.ok(total(true) > total(false));
    const b = new Bench(place, soul(), warrior, () => 0.3, 60).begin(), o = soulOf(b, "a"), mp = rtOf(b, "a").growth.mp;
    use(b, "a", "soul.edge");
    b.run(300);
    b.seats.get("a")!.stunUntil = b.now + 500;
    b.run(1500);
    assert.equal(o.edge, null);
    assert.equal(o.souls, 2);
    assert.ok(rtOf(b, "a").growth.mp >= mp, "ท่าที่ถูกขัดไม่เสียมานา");
  });

  test(`${place}: the hook pulls the rival closer and never out of the ring`, () => {
    const b = new Bench(place, soul(), warrior, () => 0.3, 400).begin(), me = b.rt("a").state, foe = b.rt("b").state;
    assert.equal(use(b, "a", "soul.hook"), undefined);
    b.run(500);
    const gap = Math.hypot(me.x - foe.x, me.y - foe.y);
    assert.ok(gap < 130 && gap > 60, `ห่าง ${gap}`);
    assert.ok(b.seats.get("b")!.inside(foe));
  });
}
