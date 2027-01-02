// (G11.97 แชมป์ 31 ธ.ค. 2026) ไล่ทุกสกิลที่กดได้ของทุกอาชีพจากทะเบียนจริง (class-books.ts) ในประลอง ทั้งทุ่งและเมือง
// สกิลหรืออาชีพใหม่ที่ลงทะเบียนจะถูกตรวจเอง · ท่าที่ตั้งใจให้ไม่มีดาเมจต้องใส่เหตุผลใน NO_DAMAGE
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_SKILLS, SKILL_CLASSES, SUPPORT_SKILLS, castableSkills, skillCooldownMs } from "@upclass/shared/data/class-books.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { finishSpar } from "../../src/social/sparring.ts";
import { order as soulState } from "../../src/rooms/soul/index.mjs";
import { Bench, statsAt, type Place } from "./duel-bench.ts";

/** ท่าโจมตีที่ไม่ทำดาเมจโดยตั้งใจ: เรียกพลังยั่วมอน ในประลองได้แค่โล่ของตัวเอง · ปราการกระดูกตีตอนโล่แตกเท่านั้น (soul-duel.test.ts) */
const NO_DAMAGE = new Set(["warrior.rally", "soul.ward"]);
const CONTROLS: Record<string, "stunUntil" | "rootUntil" | "slowUntil" | "soulSlowUntil"> = {
  "novice.push": "stunUntil", "warrior.bash": "stunUntil", "warrior.quake": "stunUntil",
  "mage541.ice.1": "slowUntil", "mage541.ice.2": "stunUntil", "mage541.ice.advanced": "slowUntil",
  "archer.roots": "rootUntil", "cleric.temple": "slowUntil",
  "soul.grasp": "soulSlowUntil", "soul.rend": "soulSlowUntil",
};
const PLACES: Place[] = ["field", "town"];

function arena(place: Place, job: NoviceClass) {
  const ranks = Object.fromEntries([...CLASS_SKILLS[job].book.values()].map((s) => [s.id, s.maxRank]));
  const b = new Bench(place, { job, level: 40, ranks, stats: statsAt(job, 40) }, { job: "warrior", level: 40, ranks: {}, stats: statsAt("warrior", 40) }, () => 0.3, 60).begin();
  const a = b.rt("a"), me = b.seats.get("a")!, foe = b.seats.get("b")!;
  a.growth.mp = a.growth.maxMp;
  me.self.hp = Math.round(me.self.maxHp / 2);
  foe.self.hp = Math.round(foe.self.maxHp * 0.9);
  if (job === "soul-binder") soulState(b.room("a")["runtimes"].get("a")!).souls = 5; // พอจ่ายทุกท่า · จำนวนตอนเริ่มจริงตรวจใน soul-duel.test.ts
  const real = () => [a, b.rt("b"), b.outsider, b.monster].map((x) => x.state.hp);
  /** ของที่ท่าเสริมพลังทิ้งไว้: ช่องในสถานะ ธงรบ หรือโล่แสง */
  const aura = (sid: "a" | "b") => {
    const room = b.room(sid), rt = room["runtimes"].get(sid)!, wards = (room as unknown as { wards: Map<unknown, unknown> }).wards; // ในเมืองช่องต่อสู้เป็นของสนามส่วนตัว
    return JSON.stringify([Object.entries((rt.state as unknown as { toJSON(): object }).toJSON()).filter(([k, v]) => /Until|Shield|guardDef/.test(k) && v), [...rt.banners], wards.has(rt), soulState(rt).ward?.until, soulState(rt).edge?.until]);
  };
  return { b, a, me, foe, real, aura };
}
const cast = (b: Bench, id: string) => b.attack("a", { kind: "skill", skillId: id, ...(SUPPORT_SKILLS.has(id) ? {} : { targetId: "b" }) });
const each = (run: (place: Place, job: NoviceClass, id: string, cost: number) => void) => {
  for (const place of PLACES) for (const job of SKILL_CLASSES) for (const s of castableSkills(job)) run(place, job, s.id, skillMpCost(s.id, s.maxRank));
};

test("every class skill works in a duel: accepted, paid, lands or helps, and touches nobody else", () => {
  let checked = 0;
  each((place, job, id, cost) => {
    const where = `${place} ${id}`, { b, a, me, foe, real, aura } = arena(place, job);
    const before = real(), hp = foe.self.hp, mine = me.self.hp, quiet = aura("a"), rival = aura("b"), mp = a.growth.mp;
    const request = cast(b, id);
    let paid = 0, helped = false, held = false;
    b.run(6500, () => {
      paid = Math.max(paid, mp - a.growth.mp);
      helped ||= aura("a") !== quiet || me.self.hp > mine;
      held ||= !!CONTROLS[id] && foe[CONTROLS[id]] > b.now;
      if (SUPPORT_SKILLS.has(id)) assert.equal(aura("b"), rival, `${where} must not help the rival`);
    });
    assert.equal(b.rejected(request), undefined, where);
    assert.equal(paid, cost, `${where} mana`);
    const kind = CLASS_SKILLS[job].book.get(id)!.kind, dealt = hp - foe.self.hp;
    if (kind === "active" && !SUPPORT_SKILLS.has(id) && !NO_DAMAGE.has(id)) {
      assert.ok(dealt > 0, `${where} damage`);
      // ทหารกระดูกฟันเองทุก 1.3 วิ แต่ละครั้งเป็นคนละท่า: ไม่เกิน 5 ครั้งในช่วงที่ดู
      assert.ok(dealt <= Math.floor(foe.self.maxHp * SPAR.actionCap) * (id === "soul.keeper" ? 5 : 1), `${where} dealt ${dealt}`);
    } else assert.ok(helped || dealt > 0, `${where} has no effect`);
    if (CONTROLS[id]) assert.ok(held, `${where} ${CONTROLS[id]}`);
    assert.ok(foe.self.hp <= hp, `${where} healed the rival`);
    assert.deepEqual(real(), before, `${where} touched real HP`);
    checked++;
  });
  assert.ok(checked >= 2 * 50, `only ${checked}`);
});

test("cooldown holds in a duel", () => {
  let checked = 0;
  each((place, job, id) => {
    const { b, a } = arena(place, job), seat = b.room("a")["runtimes"].get("a")!, ranks = CLASS_SKILLS[job].book;
    const cd = skillCooldownMs(id, Object.fromEntries([...ranks.values()].map((s) => [s.id, s.maxRank])));
    const from = b.now;
    cast(b, id);
    b.run(100);
    b.run(Math.max(0, seat.actionEndsAt - b.now)); // ในเมืองจังหวะท่าอยู่ที่สนามส่วนตัว
    if (from + cd - b.now < 700) return;
    a.growth.mp = a.growth.maxMp;
    assert.equal(b.rejected(cast(b, id)), "cooldown", `${place} ${id}`);
    checked++;
  });
  assert.ok(checked >= 40, `only ${checked}`);
});

test("a heal or shield aimed at the rival never helps the rival", () => {
  for (const place of PLACES) for (const id of SUPPORT_SKILLS) {
    const job = SKILL_CLASSES.find((j) => CLASS_SKILLS[j].book.has(id))!;
    const { b, foe, aura } = arena(place, job), hp = foe.self.hp, was = aura("b");
    b.attack("a", { kind: "skill", skillId: id, targetId: "b" });
    b.run(3000, () => { assert.ok(foe.self.hp <= hp, id); assert.equal(aura("b"), was, id); });
  }
});

test("nothing cast before the result hurts or heals anyone afterwards", () => {
  each((place, job, id) => {
    const where = `${place} ${id}`, { b, real } = arena(place, job), before = real();
    cast(b, id);
    b.run(300);
    finishSpar(b.spar, "draw", "surrender", b.now);
    const hp = b.spar.fighters.map((f) => f.hp);
    b.run(SPAR.result);
    assert.equal(b.rejected(cast(b, id)), "busy", where);
    b.close();
    b.run(8000);
    assert.deepEqual(b.spar.fighters.map((f) => f.hp), hp, `${where} duel HP`);
    // เลือดจริงไม่ลด (ฟื้นเองตามปกติได้)
    real().forEach((now, i) => assert.ok(now >= before[i]!, `${where} real HP ${i}`));
  });
});
