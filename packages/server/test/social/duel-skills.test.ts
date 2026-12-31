// (G11.97 แชมป์ 31 ธ.ค. 2026) ไล่ทุกสกิลที่กดได้ของทุกอาชีพจากทะเบียนจริง (class-books.ts) ในประลอง ทั้งทุ่งและเมือง
// สกิลหรืออาชีพใหม่ที่ลงทะเบียนจะถูกตรวจเอง · ท่าที่ตั้งใจให้ไม่มีดาเมจต้องใส่เหตุผลใน NO_DAMAGE
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_SKILLS, SKILL_CLASSES, SUPPORT_SKILLS, castableSkills, skillCooldownMs } from "@upclass/shared/data/class-books.ts";
import type { NoviceClass } from "@upclass/shared/data/novice.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { finishSpar } from "../../src/social/sparring.ts";
import { Bench, statsAt, type Place } from "./duel-bench.ts";

/** ท่าโจมตีที่ไม่ทำดาเมจโดยตั้งใจ: เรียกพลังยั่วมอน ในประลองได้แค่โล่ของตัวเอง */
const NO_DAMAGE = new Set(["warrior.rally"]);
const CONTROLS: Record<string, "stunUntil" | "rootUntil" | "slowUntil"> = {
  "novice.push": "stunUntil", "warrior.bash": "stunUntil", "warrior.quake": "stunUntil",
  "mage541.ice.1": "slowUntil", "mage541.ice.2": "stunUntil", "mage541.ice.advanced": "slowUntil",
  "archer.roots": "rootUntil", "cleric.temple": "slowUntil",
};
const PLACES: Place[] = ["field", "town"];

function arena(place: Place, job: NoviceClass) {
  const ranks = Object.fromEntries([...CLASS_SKILLS[job].book.values()].map((s) => [s.id, s.maxRank]));
  const b = new Bench(place, { job, level: 40, ranks, stats: statsAt(job, 40) }, { job: "warrior", level: 40, ranks: {}, stats: statsAt("warrior", 40) }, () => 0.3, 60).begin();
  const a = b.rt("a"), me = b.seats.get("a")!, foe = b.seats.get("b")!;
  a.growth.mp = a.growth.maxMp;
  me.self.hp = Math.round(me.self.maxHp / 2);
  foe.self.hp = Math.round(foe.self.maxHp * 0.9);
  const real = () => [a, b.rt("b"), b.outsider, b.monster].map((x) => x.state.hp);
  /** ของที่ท่าเสริมพลังทิ้งไว้: ช่องในสถานะ ธงรบ หรือโล่แสง */
  const aura = (sid: "a" | "b") => {
    const room = b.room(sid), rt = room["runtimes"].get(sid)!, wards = (room as unknown as { wards: Map<unknown, unknown> }).wards; // ในเมืองช่องต่อสู้เป็นของสนามส่วนตัว
    return JSON.stringify([Object.entries((rt.state as unknown as { toJSON(): object }).toJSON()).filter(([k, v]) => /Until|Shield|guardDef/.test(k) && v), [...rt.banners], wards.has(rt)]);
  };
  return { b, a, me, foe, real, aura };
}
const cast = (b: Bench, id: string) => b.attack("a", { kind: "skill", skillId: id, ...(SUPPORT_SKILLS.has(id) ? {} : { targetId: "b" }) });
const each = (run: (place: Place, job: NoviceClass, id: string, cost: number) => void) => {
  for (const place of PLACES) for (const job of SKILL_CLASSES) for (const s of castableSkills(job)) run(place, job, s.id, s.mpCost);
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
      assert.ok(dealt <= Math.floor(foe.self.maxHp * SPAR.actionCap), `${where} dealt ${dealt}`);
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
    const { b, a } = arena(place, job), ranks = CLASS_SKILLS[job].book;
    const cd = skillCooldownMs(id, Object.fromEntries([...ranks.values()].map((s) => [s.id, s.maxRank])));
    const from = b.now;
    cast(b, id);
    b.run(100);
    b.run(Math.max(0, a.actionEndsAt - b.now));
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

test("a duel shield is shown as the duel HP it really stops, and goes away when it ends", () => {
  for (const place of PLACES) for (const id of ["cleric.shield", "warrior.rally", "archer.roots"]) {
    const job = SKILL_CLASSES.find((j) => CLASS_SKILLS[j].book.has(id))!, where = `${place} ${id}`;
    const { b, me, foe } = arena(place, job);
    assert.equal(me.self.shield, undefined, where);
    cast(b, id);
    let top = 0;
    b.run(1500, () => { top = Math.max(top, me.self.shield ?? 0); });
    assert.ok(top > 0 && top < me.self.maxHp * SPAR.pvpMultiplier + 1, `${where} ${top}`);
    assert.equal(foe.self.shield, undefined, where);
    if (id === "cleric.shield") {
      const aid = b.sent.find((s) => s.msg?.kind === "aid" && s.msg.id === id)!.msg;
      assert.equal(aid.value, top, where);
      // คู่ตี: โล่ลด เลือดประลองไม่ลดจนกว่าโล่หมด
      const hp = me.self.hp;
      b.attack("b", { kind: "basic", targetId: "a" });
      b.run(1200);
      assert.equal(me.self.hp, hp, where);
      const hit = b.sent.find((s) => s.msg?.targetId === "a" && s.msg.absorbed)!.msg;
      assert.ok(hit.absorbed <= top && me.self.shield! < top, where);
    }
    b.run(30_000);
    assert.equal("shield" in me.self, false, where);
  }
});
