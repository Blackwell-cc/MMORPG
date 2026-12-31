// (G12.29 เจ้าของสั่ง 30 ธ.ค. 2026) AUTO สู้กลับมอนที่กำลังตีเรา แม้ไม่ติ๊กชนิดนั้น
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_DEFAULT, FIELD_UNITS_PER_METRE, THREAT_MARGIN, THREAT_REACH, huntOrder, type AutoChoice, type HuntOrder } from "../src/logic/auto-hunt.ts";
import { THREAT_MS, ThreatWatch } from "../src/logic/auto-live.ts";

const me = { x: 0, y: 0 };
const mob = (id: string, x: number, o: object = {}) => ({ id, typeId: "slime.leaf", hp: 100, maxHp: 100, x, y: 0, ...o });
const only = (o: Partial<AutoChoice> = {}): AutoChoice => ({ ...AUTO_DEFAULT, targets: ["slime.leaf"], ...o });
const ask = (o: Partial<Parameters<typeof huntOrder>[0]>, hitting: string[] = []) => huntOrder({ me, anchor: me, config: only(), mage: false, mobs: [], drops: [],
  ready: [], avoid: () => false, clear: () => true, threat: (id) => hitting.includes(id), ...o });
const goal = (o: HuntOrder) => o.kind === "attack" ? o.target.id : o.kind === "approach" || o.kind === "pickup" ? o.id : o.kind;
const goblin = (id: string, x: number, o: object = {}) => mob(id, x, { typeId: "goblin.rookie", ...o });

test("a monster hitting us is attacked though its kind is not ticked; the same monster in peace is left alone", () => {
  assert.equal(goal(ask({ mobs: [goblin("g", 100)] })), "wait");
  const order = ask({ mobs: [goblin("g", 100)] }, ["g"]);
  assert.equal(order.kind, "attack");
  assert.equal(goal(order), "g");
  assert.equal(goal(ask({ mobs: [goblin("g", 300)] }, ["g"])), "g", "a ranged attacker is walked to");
});

test("also when another player is on it and 'leave their monsters' is on", () => {
  const hurt = [mob("s", 100, { hp: 40 })];
  assert.equal(goal(ask({ mobs: hurt, contested: () => true })), "wait");
  assert.equal(goal(ask({ mobs: hurt, contested: () => true }, ["s"])), "s");
});

test("a little outside the ring counts, far away does not, with or without a ring", () => {
  const radius = 5 * FIELD_UNITS_PER_METRE, config = only({ radius: 5, back: false });
  const edge = { x: radius, y: 0 };
  const at = (x: number, c = config) => goal(ask({ me: edge, config: c, mobs: [goblin("g", x)] }, ["g"]));
  assert.equal(at(radius + THREAT_MARGIN - 1), "g");
  assert.equal(at(radius + THREAT_MARGIN + 1), "wait");
  assert.equal(at(radius + THREAT_REACH - 1, only({ roam: true })), "g");
  assert.equal(at(radius + THREAT_REACH + 1, only({ roam: true })), "wait", "it gave up and walked home: no long chase");
});

test("order: the wounded one we fight, then who hits us (nearest first), then the quest, then the nearest", () => {
  const near = mob("near", 50), quest = mob("quest", 400, { level: 3 }), a = goblin("a", 220), b = goblin("b", 180);
  const mobs = [near, quest, a, b], hunt = { typeId: "slime.leaf", minLevel: 3 };
  const wounded = mob("mine", 300, { hp: 20 });
  assert.equal(goal(ask({ mobs: [...mobs, wounded], quest: hunt, focus: "mine" }, ["a", "b"])), "mine");
  assert.equal(goal(ask({ mobs, quest: hunt }, ["a", "b"])), "b");
  assert.equal(goal(ask({ mobs: [mob("near", 50, { level: 1 }), quest], quest: hunt })), "quest");
  assert.equal(goal(ask({ mobs })), "near");
});

test("a target not yet touched gives way to who hits us; two attackers do not make us switch back and forth", () => {
  const mobs = [mob("full", 60), goblin("a", 90), goblin("b", 100)];
  assert.equal(goal(ask({ mobs, focus: "full" })), "full");
  assert.equal(goal(ask({ mobs, focus: "full" }, ["a", "b"])), "a");
  assert.equal(goal(ask({ mobs, focus: "b" }, ["a", "b"])), "b");
});

test("no walk to loot while something hits us, in both loot modes; loot under our feet is still taken", () => {
  const far = [{ id: "coin", x: -200, y: 0, gear: false, left: 1000 }];
  for (const lootAfter of [false, true]) {
    const config = only({ lootAfter });
    assert.equal(goal(ask({ config, drops: far, mobs: [goblin("g", 100)] })), "coin");
    assert.equal(goal(ask({ config, drops: far, mobs: [goblin("g", 100)] }, ["g"])), "g");
    assert.equal(ask({ config, drops: [{ id: "coin", x: 5, y: 0, gear: false }], mobs: [goblin("g", 100)] }, ["g"]).kind, "pickup");
  }
});

test("never an unticked field boss, a monster AUTO gave up on, or a dead one", () => {
  for (const typeId of ["guardian-hollowwood", "oakheart-slime", "queen-maple"]) assert.equal(goal(ask({ mobs: [mob("boss", 100, { typeId })] }, ["boss"])), "wait");
  assert.equal(goal(ask({ mobs: [goblin("g", 100)], avoid: () => true }, ["g"])), "wait");
  assert.equal(goal(ask({ mobs: [goblin("g", 100, { hp: 0 })] }, ["g"])), "wait");
});

test("who hit us is remembered for 5 s after the last blow, longer only while we fight it, and never after it dies", () => {
  const w = new ThreatWatch();
  assert.equal(w.has("a", 0), false);
  w.struck("a", 1000);
  assert.equal(w.has("a", 1000 + THREAT_MS - 1), true);
  assert.equal(w.has("a", 1000 + THREAT_MS), false);
  w.hold("a", 1000 + THREAT_MS);
  assert.equal(w.has("a", 1000 + THREAT_MS), false, "forgotten stays forgotten");
  w.struck("a", 1000);
  w.hold("a", 5000);
  assert.equal(w.has("a", 9000), true);
  w.hold("never", 5000);
  assert.equal(w.has("never", 5000), false);
  w.keep((id) => id !== "a", 5000);
  assert.equal(w.has("a", 5000), false, "dead: the next one with the same id starts clean");
});

test("wiring: both the wind-up aimed at us and the blow itself reach AUTO", () => {
  const field = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(field, /if \(e\.actorKind === "monster" && e\.targetId === this\.link\.sessionId\) this\.auto\.struck\(e\.actorId\);/);
  assert.match(field, /if \(striker !== undefined && this\.monsters\.has\(striker\)\) this\.auto\.struck\(striker, !e\.dodged\);/);
});
