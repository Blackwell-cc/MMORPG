// (G12.27) AUTO "ตีให้หมดก่อน": ตีมอนใกล้ตัวจนหมดแล้วค่อยเดินเก็บ · ของใกล้หายหรือกองเยอะเก็บก่อน · แบบเดิม (เก็บทันที) ไม่เปลี่ยน
// (G6.110) ไอคอนของกะพริบก่อนหาย
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DROP_FADE_MS, DROP_LIFETIME_MS } from "@upclass/shared";
import { AUTO_DEFAULT, autoChoice, distance, huntOrder, type AutoChoice, type HuntOrder, type Point } from "../src/logic/auto-hunt.ts";
import { LOOT_AFTER, keepPhase, lootPhase, type LootPhase } from "../src/logic/auto-loot-after.ts";
import { STEP_BACK_ID } from "../src/logic/auto-step-back.ts";
import type { AutoDrop } from "../src/logic/auto-loot.ts";
import { dropFade } from "../src/art/world/drop-fade.ts";

const TYPE = AUTO_DEFAULT.targets[0]!;
const mob = (id: string, x: number, y = 0, hp = 100) => ({ id, typeId: TYPE, x, y, hp, maxHp: 100, level: 5, mode: "idle" });
const drop = (id: string, x: number, y = 0, left = 40_000): AutoDrop => ({ id, x, y, gear: false, left });
const after: AutoChoice = { ...AUTO_DEFAULT, lootAfter: true };
type In = Parameters<typeof huntOrder>[0];
const plan = (over: Partial<In>): HuntOrder => huntOrder({
  me: { x: 0, y: 0 }, anchor: { x: 0, y: 0 }, mage: false, config: after, mobs: [], drops: [], ready: [], focus: undefined,
  avoid: () => false, clear: () => true, ...over,
} as In);
const idOf = (o: HuntOrder) => o.kind === "attack" ? "hit:" + o.target.id : o.kind === "approach" ? "go:" + o.id : o.kind;

test("the choice is off by default, is saved, and old saves keep looting at once", () => {
  assert.equal(AUTO_DEFAULT.lootAfter, false);
  assert.equal(autoChoice({ loot: true }).lootAfter, false);
  assert.equal(autoChoice({ lootAfter: true }).lootAfter, true);
  assert.equal(autoChoice({ lootAfter: "yes" }).lootAfter, false);
});

test("loot at once: walks to the drop between two monsters, exactly as before", () => {
  const o = plan({ config: AUTO_DEFAULT, mobs: [mob("m", 120)], drops: [drop("d", -200)] });
  assert.equal(idOf(o), "go:d");
  assert.equal((o as { loot?: unknown }).loot, undefined);
});

test("fight first: a monster of the same pack is fought before the drop, then the drops are collected", () => {
  const drops = [drop("d", -200), drop("e", -260)];
  assert.equal(idOf(plan({ mobs: [mob("m", 120)], drops })), "hit:m");
  assert.equal(idOf(plan({ mobs: [mob("m", LOOT_AFTER.near - 5)], drops })), "go:m");
  const calm = plan({ mobs: [mob("far", LOOT_AFTER.near + 50)], drops });
  assert.equal(idOf(calm), "go:d", "the next pack waits until this one is collected");
  assert.equal((calm as { loot?: LootPhase }).loot, "calm");
  assert.equal(idOf(plan({ drops })), "go:d");
});

test("a monster that walks up during calm collecting is fought first", () => {
  assert.equal(idOf(plan({ collecting: "calm", mobs: [mob("m", 100)], drops: [drop("d", -200)] })), "hit:m");
});

test("an item about to vanish is fetched even with monsters near, the vanishing one first", () => {
  const o = plan({ mobs: [mob("m", 120)], drops: [drop("near", -100), drop("old", -300, 0, LOOT_AFTER.hurryMs)] });
  assert.equal(idOf(o), "go:old");
  assert.equal((o as { loot?: LootPhase }).loot, "must");
});

test("a big pile is fetched even with monsters near, and collecting goes on until it is gone", () => {
  const pile = Array.from({ length: LOOT_AFTER.many }, (_, i) => drop("d" + i, -100 - i * 10));
  const m = [mob("m", 120)];
  assert.equal(idOf(plan({ mobs: m, drops: pile })), "go:d0");
  assert.equal(idOf(plan({ mobs: m, drops: pile.slice(1) })), "hit:m", "one less and not collecting yet: fight on");
  assert.equal(idOf(plan({ mobs: m, drops: pile.slice(5), collecting: "must" })), "go:d5");
  assert.equal(idOf(plan({ mobs: m, drops: [], collecting: "must" })), "hit:m");
});

test("the monster being fought is always finished first", () => {
  const drops = [drop("old", -300, 0, 1_000)];
  assert.equal(idOf(plan({ mobs: [mob("m", 100, 0, 40)], focus: "m", drops, collecting: "must" })), "hit:m");
});

test("unticked kinds of loot never hold or pull AUTO", () => {
  const gear = { ...drop("g", -200, 0, 1_000), gear: true };
  assert.equal(idOf(plan({ config: { ...after, gear: false }, mobs: [mob("m", 120)], drops: [gear] })), "hit:m");
  assert.equal(idOf(plan({ config: { ...after, gear: false, back: false }, drops: [gear] })), "wait");
});

test("an unknown time left never hurries", () => {
  assert.equal(lootPhase(undefined, true, [{}, {}]), undefined);
  assert.equal(lootPhase(undefined, false, [{}]), "calm");
  assert.equal(lootPhase("must", true, []), undefined);
});

test("what is remembered between two decisions", () => {
  const go = { kind: "approach", id: "d", loot: "must" as const };
  assert.equal(keepPhase(undefined, go, undefined), "must");
  assert.equal(keepPhase("must", { kind: "attack", target: { id: "m" } }, "m"), "must", "finishing the monster we were on");
  assert.equal(keepPhase("must", { kind: "attack", target: { id: "n" } }, "m"), undefined, "a new fight ends it");
  assert.equal(keepPhase("must", { kind: "pickup" }, undefined), "must");
  assert.equal(keepPhase("must", { kind: "approach", id: STEP_BACK_ID }, undefined), "must");
  assert.equal(keepPhase("must", { kind: "wait" }, undefined), undefined);
  assert.equal(keepPhase("calm", { kind: "attack", target: { id: "m" } }, "m"), undefined);
});

/** มอน 6 ตัวเกิดใหม่ 4 วินาทีไม่มีหยุด (แมพฟาร์ม) ของตกทุกตัว: เล่น 3 นาทีแล้วของหายกี่ชิ้น */
function farm(lootAfter: boolean) {
  const me: Point = { x: 0, y: 0 };
  const config = { ...AUTO_DEFAULT, lootAfter };
  const mobs = Array.from({ length: 6 }, (_, i) => mob("m" + i, Math.cos(i) * 180, Math.sin(i) * 180));
  const back = new Map<string, number>();
  const ground = new Map<string, Point & { until: number }>();
  let focus: string | undefined, loot: LootPhase | undefined, kills = 0, got = 0, lost = 0, walked = 0, seq = 0;
  for (let now = 0; now < 180_000; now += 140) {
    for (const [id, at] of back) if (at <= now) { mobs.find((m) => m.id === id)!.hp = 100; back.delete(id); }
    for (const [id, d] of ground) if (d.until <= now) { ground.delete(id); lost++; }
    for (const [id, d] of ground) if (distance(me, d) <= 40) { ground.delete(id); got++; }
    const alive = mobs.filter((m) => m.hp > 0);
    const drops = [...ground].map(([id, d]) => ({ id, x: d.x, y: d.y, gear: false, left: d.until - now }));
    const o = huntOrder({ me, anchor: { x: 0, y: 0 }, mage: false, config, mobs: alive, drops, ready: [], focus, collecting: loot, avoid: () => false, clear: () => true } as unknown as In);
    loot = keepPhase(loot, o as Parameters<typeof keepPhase>[1], focus);
    if (o.kind === "attack") {
      focus = o.target.id;
      const m = mobs.find((x) => x.id === focus)!;
      m.hp -= 100 * 0.14 / 1.4;
      if (m.hp <= 0) { kills++; back.set(m.id, now + 4_000); focus = undefined; ground.set("d" + ++seq, { x: m.x + 20, y: m.y + 10, until: now + DROP_LIFETIME_MS }); }
    } else if (o.kind === "approach") {
      const far = distance(me, o.point), go = Math.min(far, 220 * 0.14);
      if (far > 0) { me.x += (o.point.x - me.x) / far * go; me.y += (o.point.y - me.y) / far * go; walked += go; }
    }
  }
  return { kills, got, lost, walked: Math.round(walked) };
}

test("in a field that never empties, fighting first loses nothing and kills at least as fast", () => {
  const now = farm(false), later = farm(true);
  console.log("  เก็บทันที", now, "ตีให้หมดก่อน", later);
  assert.equal(later.lost, 0, "nothing vanishes while AUTO is busy fighting");
  assert.ok(later.got >= later.kills - LOOT_AFTER.many - 1, JSON.stringify(later));
  assert.ok(later.kills >= now.kills, `${later.kills} kills against ${now.kills}`);
});

test("icons fade in and out only in the last seconds, and stay still with reduced motion", () => {
  assert.equal(dropFade(undefined), 1);
  assert.equal(dropFade(DROP_FADE_MS), 1);
  assert.ok(Math.abs(dropFade(DROP_FADE_MS - 1) - 1) < 0.01, "starts without a jump");
  const seen = Array.from({ length: 100 }, (_, i) => dropFade(i * 100));
  assert.ok(Math.min(...seen) >= 0.34 && Math.max(...seen) <= 1);
  assert.ok(Math.min(...seen) < 0.5);
  assert.equal(dropFade(5_000, true), dropFade(2_000, true));
});

test("the window offers both choices next to the loot ticks", () => {
  const html = readFileSync(new URL("../src/ui/auto-window.ts", import.meta.url), "utf8");
  assert.match(html, /au-when[^>]*>\s*<button type="button">เก็บทันที<\/button><button type="button">ตีให้หมดก่อน<\/button>/);
});
