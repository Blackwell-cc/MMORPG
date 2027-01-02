// (G5.249 แชมป์ 2 ม.ค. 2027) ค่าที่คำอธิบายสกิล Soul Binder สัญญาไว้ต้องมีผลจริง และคนรอบข้างเห็นทหารกับท่า
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
// @ts-expect-error ตารางสกิลของ Codex ไม่มีไฟล์ชนิดข้อมูล
import { byId } from "@upclass/shared/data/soul-plan.mjs";
import { cycleWalk, edgeRate } from "@upclass/shared/data/soul-timing.mjs";
import { seatCombatStats } from "../../src/growth/combat-stats.ts";
import { order } from "../../src/rooms/soul/index.mjs";
import { Bench, statsAt, type Hero, type Place } from "./duel-bench.ts";

/* eslint-disable @typescript-eslint/no-explicit-any */
const ranks = (skip: string[] = []) => Object.fromEntries([...CLASS_SKILLS["soul-binder"].book.values()].filter((s) => !skip.includes(s.id)).map((s) => [s.id, s.maxRank]));
const soul = (skip?: string[]): Hero => ({ job: "soul-binder", level: 40, ranks: ranks(skip), stats: statsAt("soul-binder", 40) });
const warrior: Hero = { job: "warrior", level: 40, ranks: {}, stats: statsAt("warrior", 40) };
const rtOf = (b: Bench, sid: string): any => b.room(sid)["runtimes"].get(sid)!;
const skill = (b: Bench, id: string) => b.rejected(b.attack("a", { kind: "skill", skillId: id, targetId: "b" }));
const walk = (b: Bench, sid: string, x: number, ms = 300) => {
  const rt = rtOf(b, sid), from = rt.state.x;
  rt.move = { x, y: 0 }; b.run(ms); rt.move = { x: 0, y: 0 };
  return Math.abs(rt.state.x - from);
};
const near = (a: number, b: number, why: string) => assert.ok(Math.abs(a - b) < 0.02, `${why}: ${a.toFixed(3)} ≠ ${b}`);

test("the shared factors are the numbers in the skill descriptions", () => {
  for (let r = 1; r <= 5; r++) {
    assert.match((byId as any).edge.value(r), new RegExp(`เร็ว \\+${Math.round((edgeRate(r) - 1) * 100)}%`));
    assert.match((byId as any).cycle.value(r), new RegExp(`\\+${Math.round((cycleWalk(r) - 1) * 100)}%`));
  }
});

for (const place of ["field", "town"] as Place[]) {
  test(`${place}: Dark Edge speeds up normal attacks, and stops when it ends`, () => {
    const rate = (edge: number | null) => {
      const b = new Bench(place, soul(), warrior, () => 0.3, 60).begin(), o = order(rtOf(b, "a"));
      if (edge !== null) o.edge = { at: b.now, until: b.now + edge, rank: 5 } as any;
      b.attack("a", { kind: "basic", targetId: "b" });
      const e = b.sent.filter((s) => s.type === "action" && s.msg.actorId === "a").at(-1)!.msg;
      return { rate: e.rate ?? 1, busy: rtOf(b, "a").actionEndsAt - b.now };
    };
    const plain = rate(null), fast = rate(5000);
    near(fast.rate / plain.rate, edgeRate(5), "อัตราท่า");
    near(plain.busy / fast.busy, edgeRate(5), "เวลาท่า");
    assert.equal(rate(0).rate, plain.rate, "บัฟหมดแล้วกลับเท่าเดิม");
  });

  test(`${place}: Cycle speeds up walking, grasp slows the rival by the written 25%`, () => {
    const b = new Bench(place, soul(), warrior, () => 0.3, 200).begin(), o = order(rtOf(b, "a"));
    const plain = walk(b, "a", -1);
    o.cycle = { at: b.now, until: b.now + 4000, rank: 5 } as any;
    near(walk(b, "a", -1) / plain, cycleWalk(5), "เดินเร็วขึ้น");
    const free = walk(b, "b", 1);
    assert.equal(skill(b, "soul.grasp"), undefined);
    const seat = b.seats.get("b")!;
    for (let i = 0; i < 20 && seat.soulSlowUntil <= b.now; i++) b.run(50);
    assert.ok(seat.soulSlowUntil > b.now + 400, "ต้องติดช้า");
    near(walk(b, "b", 1) / free, 0.75, "คู่ประลองช้าลง 25%");
    seat.slowUntil = b.now + 2000;
    near(walk(b, "b", 1) / free, 0.65, "ท่าที่แรงกว่ามีผลท่าเดียว ไม่คูณกัน");
  });

  test(`${place}: Afterlife Sight takes its points off the rival's chance to dodge`, () => {
    const foe: Hero = { job: "assassin", level: 40, ranks: {}, stats: statsAt("assassin", 40) };
    const pct = (() => { const b = new Bench(place, soul(), foe); return seatCombatStats(b.rt("b").growth, 40).dodgePct ?? 0; })();
    assert.ok(pct > 3, `หลบ ${pct}%`);
    const dodged = (skip: string[], roll: number) => {
      const b = new Bench(place, soul(["soul.keeper", ...skip]), foe, () => roll, 60).begin();
      b.attack("a", { kind: "basic", targetId: "b" });
      b.run(900);
      const hits = b.sent.filter((s) => s.type === "hit" && s.msg.targetId === "b");
      assert.ok(hits.length, "ต้องมีผลฮิต");
      return hits[0]!.msg.dodged === true;
    };
    const roll = (pct - 1) / 100;
    assert.equal(dodged(["soul.sight"], roll), true);
    assert.equal(dodged([], roll), false, "ระดับเต็มลดโอกาสหลบ");
  });

  test(`${place}: people nearby are sent the soldier and the spells, then one last empty note`, () => {
    const b = new Bench(place, soul(), warrior, () => 0.3, 200), person = (b as any).people;
    b.clients.push(...["a", "b", "c"].map((sid) => person.get(sid)));
    const sent: { msg: any; except: string[] }[] = [];
    if (place === "field") (b.arena as any).broadcast = (type: string, msg: any, opt?: any) => { if (type === "soul:view") sent.push({ msg: structuredClone(msg), except: (opt?.except ?? []).map((c: any) => c.sessionId) }); };
    b.begin();
    const views = () => place === "field" ? sent : b.sent.filter((s) => s.type === "soul:view").map((s) => ({ msg: s.msg, except: [] as string[] }));
    b.run(2000);
    assert.equal(views().length, 0, "ไม่มีอะไรให้ดู = ไม่ส่ง");
    assert.equal(skill(b, "soul.keeper"), undefined);
    b.run(2000);
    const seen = views();
    assert.ok(seen.length >= 5 && seen.length <= 12, `${seen.length} ข้อความใน 2 วิ`);
    const last = seen.at(-1)!;
    assert.equal(last.msg.sid, "a");
    assert.equal(last.msg.units.length, 1);
    assert.ok(last.msg.units[0].max > 0 && last.msg.units[0].hp > 0);
    for (const key of ["mp", "souls", "points", "ready", "alerts", "r"]) assert.ok(!(key in last.msg), key + " เป็นของเจ้าของ");
    if (place === "field") assert.deepEqual(last.except, ["a"], "เจ้าของมี soul:state แล้ว");
    Object.assign(order(rtOf(b, "a")), { units: [], events: [], ward: null, edge: null, cycle: null });
    order(rtOf(b, "a")).marks.clear();
    const before = views().length;
    b.run(3000);
    assert.equal(views().length, before + 1);
    assert.deepEqual(Object.keys(views().at(-1)!.msg).sort(), ["sid", "t"]);
  });
}

test("field: someone far away gets nothing", () => {
  const b = new Bench("field", soul(), warrior, () => 0.3, 200), people = (b as any).people;
  b.clients.push(...["a", "b", "c"].map((sid) => people.get(sid)));
  let except: string[] = [];
  (b.arena as any).broadcast = (type: string, _m: any, opt?: any) => { if (type === "soul:view") except = opt.except.map((c: any) => c.sessionId); };
  (b.arena as any).fieldLayout = { ...(b.arena as any).fieldLayout, width: 20000, height: 20000 };
  b.begin();
  Object.assign(b.outsider.state, { x: 15000, y: 15000 });
  skill(b, "soul.keeper");
  b.run(500);
  assert.deepEqual(except.sort(), ["a", "c"]);
});
