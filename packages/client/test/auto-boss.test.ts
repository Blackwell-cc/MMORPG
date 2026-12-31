// (G12.35) AUTO เมื่อบอสทุ่งตีเรา: ค่าเริ่มต้น = แบบที่ออนไลน์อยู่ · fight = ตีกลับ · leave = เดินออกจากลาน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GUARDIAN_ID } from "@upclass/shared/data/guardian.ts";
import { OAK_ID } from "@upclass/shared/data/oakheart.ts";
import { AUTO_DEFAULT, huntOrder } from "../src/logic/auto-hunt.ts";
import { AUTO_BOSS, BOSS_ARENA, BOSS_AWAY_MS, BOSS_CLEAR, BOSS_HOMES, BossAway, autoBossMode, isFieldBoss } from "../src/logic/auto-boss.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const me = { x: 0, y: 0 };
const mob = (id: string, typeId: string, x: number) => ({ id, typeId, hp: 100, maxHp: 100, x, y: 0 });
const boss = (o: object = {}) => ({ id: OAK_ID, typeId: OAK_ID, hp: 900, maxHp: 1000, x: 1300, y: 1600, mode: "chase", ...o });
const pick = (o: Partial<Parameters<typeof huntOrder>[0]>, hitting: string[] = []) => {
  const r = huntOrder({ me, anchor: me, config: { ...AUTO_DEFAULT, targets: ["slime.leaf"] }, mage: false, mobs: [], drops: [], ready: [], avoid: () => false, clear: () => true, threat: (id) => hitting.includes(id), ...o });
  return r.kind === "attack" ? r.target.id : r.kind;
};

test("nothing set = the rule that is online today", () => {
  assert.equal(AUTO_BOSS, "ignore");
  for (const raw of [undefined, "", "1", "on"]) assert.equal(autoBossMode(raw), "ignore");
  assert.equal(autoBossMode("fight"), "fight");
  assert.equal(autoBossMode("leave"), "leave");
  for (const id of Object.keys(BOSS_HOMES)) assert.equal(pick({ mobs: [mob("b", id, 60)] }, ["b"]), "wait", id);
});

test("fight: a boss is a target only while it hits us, never first", () => {
  for (const id of Object.keys(BOSS_HOMES)) {
    assert.equal(pick({ fightBoss: true, mobs: [mob("b", id, 60)] }), "wait", id);
    assert.equal(pick({ fightBoss: true, mobs: [mob("b", id, 60)] }, ["b"]), "b", id);
  }
});

test("leave: walks out of the arena, hunts nothing inside, and ends when the boss is calm, dead or long out of sight", () => {
  const a = new BossAway(), home = { x: 1330, y: 1640 }, at = { x: 1200, y: 1640 }, yes = () => true;
  a.update([boss()], () => false, 0);
  assert.equal(a.step(at, yes, yes), undefined, "a boss that does not hit us is ignored");
  a.update([boss()], () => true, 0);
  assert.deepEqual(a.home, home);
  const goal = a.step(at, yes, yes)!;
  assert.ok(Math.hypot(goal.x - home.x, goal.y - home.y) > BOSS_ARENA);
  assert.equal(a.step(at, yes, yes), goal, "keeps the same way out");
  a.fail();
  assert.notDeepEqual(a.step(at, yes, yes), goal, "a blocked way is not tried again");
  assert.equal(a.step({ x: home.x + BOSS_CLEAR, y: home.y }, yes, yes), undefined, "outside");
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 60)], off: (p) => p.x > 50 }), "wait", "no target inside the arena");
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 60)], off: (p) => p.x > 50 }, ["s"]), "s", "one that hits us at the edge is fought");
  assert.equal(pick({ mobs: [mob("s", "slime.leaf", 400)], off: (p) => p.x > 50 }, ["s"]), "wait", "but we do not walk back in for it");
  a.update([boss()], () => false, 10_000);
  assert.ok(a.home, "others still fight it");
  a.update([], () => false, 10_000 + BOSS_AWAY_MS);
  assert.ok(a.home);
  a.update([], () => false, 10_001 + BOSS_AWAY_MS);
  assert.equal(a.home, undefined);
  for (const end of [boss({ hp: 0, mode: "dead" }), boss({ hp: 1000, mode: "idle" })]) {
    a.update([boss()], () => true, 0);
    a.update([end], () => false, 9000);
    assert.equal(a.home, undefined);
  }
});

test("arena centres match the server, and every boss type is known", () => {
  const server = read("../../server/src/rooms/oakheart.ts");
  const spots = /clearings = (\[[^\]]+\])/.exec(server)![1]!.replace(/([xy]):/g, '"$1":');
  assert.deepEqual(BOSS_HOMES[OAK_ID], JSON.parse(spots));
  assert.match(server, /distance\(p,this\.home\)<=800/);
  assert.ok(isFieldBoss(GUARDIAN_ID) && !isFieldBoss("slime.leaf"));
});

test("wiring: a stop in the middle of a boss fight leaves the arena first, in both new rules", () => {
  const src = read("../src/scenes/auto-control.ts");
  assert.match(src, /AUTO_BOSS === "leave" \|\| \(AUTO_BOSS === "fight" && r\.ending\)/);
  assert.match(src, /fightBoss:AUTO_BOSS === "fight" && !r\.ending/);
  assert.match(read("../vite.config.ts"), /process\.env\.UPCLASS_AUTO_BOSS/);
});
