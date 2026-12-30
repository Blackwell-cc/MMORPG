// (G12.30 เจ้าของสั่ง 30 ธ.ค. 2026) พื้นที่ล่าแบบ "ยืนอยู่กับที่": ไม่เดินเลยทุกกรณี
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_DEFAULT, AUTO_SAVE_VERSION, autoArea, autoChoice, autoLoad, autoSaved, huntOrder, huntingSkills, movesCaster, type AutoChoice } from "../src/logic/auto-hunt.ts";
import { huntRing } from "../src/logic/hunt-ring.ts";
import type { HotbarLayout } from "../src/logic/hotbar-items.ts";

const me = { x: 0, y: 0 };
const mob = (id: string, x: number, o: object = {}) => ({ id, typeId: "slime.leaf", hp: 100, maxHp: 100, x, y: 0, ...o });
const hold = (o: Partial<AutoChoice> = {}): AutoChoice => ({ ...AUTO_DEFAULT, hold: true, ...o });
type Input = Parameters<typeof huntOrder>[0];
const ask = (o: Partial<Input>) => huntOrder({ me, anchor: me, config: hold(), mage: false, mobs: [], drops: [], ready: [], avoid: () => false, clear: () => true, ...o });

test("melee: hits what the sword reaches, waits for the rest, never walks to it", () => {
  assert.equal(ask({ mobs: [mob("a", 120)] }).kind, "attack");
  assert.equal(ask({ mobs: [mob("a", 140)] }).kind, "wait");
  const skill = ask({ mobs: [mob("a", 200)], ready: [{ id: "warrior.skill1", reach: 250 }] });
  assert.equal(skill.kind === "attack" && skill.skill, "warrior.skill1", "a longer skill reaches further");
  assert.equal(ask({ mobs: [mob("a", 120)], clear: () => false }).kind, "wait", "behind a rock");
});

test("a nearer monster in reach is taken instead of a target that walked away or hits us from afar", () => {
  const mobs = [mob("far", 300, { hp: 20 }), mob("near", 90)];
  const order = ask({ mobs, focus: "far", threat: (id) => id === "far" });
  assert.equal(order.kind === "attack" && order.target.id, "near");
  const back = ask({ mobs: [mob("g", 100, { typeId: "goblin.rookie" }), mob("near", 60)], config: hold({ targets: ["slime.leaf"] }), threat: (id) => id === "g" });
  assert.equal(back.kind === "attack" && back.target.id, "g", "G12.29 still counts for who we can reach");
});

test("whatever happens around us, the order is never a walk", () => {
  // สุ่มแบบคงที่ (LCG) 4,000 ฉาก ทุกอาชีพ ทุกตัวเลือก
  let seed = 7;
  const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const bit = () => rnd(97) % 2 === 0;
  let attacks = 0;
  for (let i = 0; i < 4000; i++) {
    const kind = rnd(4);
    const mobs = Array.from({ length: rnd(6) }, (_, k) => mob("m" + k, rnd(900) - 450, { y: rnd(500) - 250, hp: 1 + rnd(100), mode: bit() ? "chase" : "idle", typeId: bit() ? "slime.leaf" : "goblin.rookie" }));
    const drops = Array.from({ length: rnd(4) }, (_, k) => ({ id: "d" + k, x: rnd(800) - 400, y: rnd(400) - 200, gear: bit(), left: rnd(40000) }));
    const order = ask({
      anchor: { x: rnd(800), y: 0 }, mobs, drops, mage: kind === 1, archer: kind === 2, melee: kind === 3 ? 122 : undefined,
      config: hold({ basic: bit(), lootAfter: bit(), back: bit(), fair: bit(), targets: ["slime.leaf"] }),
      ready: bit() ? [{ id: "s", reach: kind === 1 || kind === 2 ? Number.POSITIVE_INFINITY : 100 + rnd(300) }] : [],
      ...(bit() ? { focus: "m0" } : {}), clear: () => i % 5 !== 0, threat: (id) => id === "m1", quest: { typeId: "slime.leaf" }, collecting: bit() ? "must" : undefined,
      sites: [{ id: "site:0", typeId: "slime.leaf", x: 900, y: 0 }], site: "site:0",
      stepBack: { ranged: true, hp: 10, maxHp: 100, now: 9000, until: 0, reachable: () => true, goal: bit() ? { x: 50, y: 50 } : undefined },
    });
    assert.notEqual(order.kind, "approach", `scene ${i}`);
    if (order.kind === "attack") attacks++;
  }
  assert.ok(attacks > 500, "the scenes do have fights: " + attacks);
});

test("loot is taken only when our feet touch it", () => {
  assert.equal(ask({ drops: [{ id: "c", x: 10, y: 0, gear: false }] }).kind, "pickup");
  assert.equal(ask({ drops: [{ id: "c", x: 120, y: 0, gear: false, left: 500 }] }).kind, "wait");
  assert.equal(ask({ config: hold({ lootAfter: true }), drops: [{ id: "c", x: 120, y: 0, gear: false, left: 500 }] }).kind, "wait");
});

test("skills that carry us along are not used while standing still, and come back in the other modes", () => {
  for (const id of ["warrior.thrust", "warrior.bash", "assassin.lunge"]) assert.equal(movesCaster(id), true, id);
  assert.equal(movesCaster("warrior.skill1"), false);
  const bar: HotbarLayout = { "1": { kind: "skill", id: "warrior.skill1" }, "2": { kind: "skill", id: "warrior.thrust" }, "3": { kind: "skill", id: "warrior.bash" } };
  const ranks = { "warrior.skill1": 1, "warrior.thrust": 1, "warrior.bash": 1 };
  assert.deepEqual(huntingSkills(hold(), bar, ranks), ["warrior.skill1"]);
  assert.deepEqual(huntingSkills(AUTO_DEFAULT, bar, ranks), ["warrior.skill1", "warrior.thrust", "warrior.bash"]);
});

test("v8: older saves keep their own area; the new one is saved and turns roam and follow off", () => {
  assert.equal(AUTO_SAVE_VERSION, 8);
  for (const old of [{ radius: 25, back: false }, { roam: true }, { follow: true, radius: 10 }]) {
    const { hold: _h, ...v7 } = { ...AUTO_DEFAULT, ...old, v: 7 };
    assert.deepEqual(autoLoad(JSON.parse(JSON.stringify(v7))), { ...AUTO_DEFAULT, ...old, hold: false });
  }
  const mine = autoLoad(JSON.parse(JSON.stringify(autoSaved(hold({ radius: 25, back: true })))));
  assert.deepEqual([mine.hold, mine.radius, mine.back], [true, 25, true], "the range is still there for later");
  const mixed = autoChoice({ hold: true, roam: true, follow: true });
  assert.deepEqual([mixed.hold, mixed.roam, mixed.follow], [true, false, false]);
  assert.equal(autoChoice({ hold: "yes" }).hold, false);
});

test("no ring on the ground and no area sent to the room", () => {
  assert.equal(autoArea(hold(), me), undefined);
  assert.equal(huntRing({ config: hold(), setting: false, origin: me, me, friend: undefined }), undefined);
});

test("settings page: a third button; the range, back and follow switches are off with a short reason", () => {
  const win = readFileSync(new URL("../src/ui/auto-window.ts", import.meta.url), "utf8");
  assert.match(win, /รอบจุดที่ยืน<\/button><button>ทั่วทั้งพื้นที่<\/button><button type="button" class="au-hold">ยืนอยู่กับที่<\/button>/);
  assert.match(win, /const free = draft\.roam \|\| draft\.hold;/);
  assert.match(win, /input\("back"\)\.disabled = free;/);
  assert.match(win, /b\.disabled = free;/);
  assert.match(win, /input\("follow"\)\.disabled = free \|\|/);
});
