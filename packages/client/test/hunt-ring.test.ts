// (G12.21) วงระยะล่าบนจอ = พื้นที่ที่ส่งให้ห้องและที่ AUTO ใช้เลือกมอนจริง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AUTO_DEFAULT, AUTO_RADIUS, FIELD_UNITS_PER_METRE, autoArea, autoChoice, huntOrder } from "../src/logic/auto-hunt.ts";
import { huntRing, ringOnView } from "../src/logic/hunt-ring.ts";
import { paintHuntRing } from "../src/art/world/hunt-ring.ts";

const src = (p: string) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const me = { x: 1000.4, y: 800.6 }, origin = { x: 1200, y: 900 }, friend = { x: 300, y: 300 };
const ask = (o: Partial<Parameters<typeof huntRing>[0]> = {}) => huntRing({ config: AUTO_DEFAULT, setting: false, origin: undefined, me, friend: undefined, ...o });

test("ring = the area sent to the room, for every range", () => {
  for (let radius: number = AUTO_RADIUS.min; radius <= AUTO_RADIUS.max; radius += AUTO_RADIUS.step) {
    const config = { ...AUTO_DEFAULT, radius };
    assert.deepEqual(ask({ config, origin }), { ...autoArea(config, origin)!, strong: false });
    assert.equal(ask({ config, setting: true })!.r, radius * FIELD_UNITS_PER_METRE);
    assert.equal(autoChoice({ radius }).radius, radius, "every step of the slider is a valid setting");
  }
});

test("centre: the start point while hunting, where we stand before, the friend when following", () => {
  assert.deepEqual(ask({ setting: true }), { x: 1000, y: 801, r: 960, strong: true });
  assert.deepEqual(ask({ setting: true, origin }), { x: 1200, y: 900, r: 960, strong: true }, "changing the range while hunting keeps the start point");
  const follow = { ...AUTO_DEFAULT, follow: true };
  assert.deepEqual(ask({ config: follow, origin, friend }), { x: 300, y: 300, r: 960, strong: false });
  assert.equal(ask({ config: follow, origin }), undefined, "friend out of sight: no wrong ring");
});

test("no ring when AUTO is off and nothing is being changed, or when it hunts the whole map", () => {
  assert.equal(ask(), undefined);
  assert.equal(ask({ config: { ...AUTO_DEFAULT, roam: true }, origin }), undefined);
  assert.equal(ask({ setting: true, me: undefined }), undefined);
});

test("a monster just inside the line is hunted, just outside is not", () => {
  const ring = ask({ origin })!;
  const mob = (x: number) => ({ id: "a", typeId: "slime.leaf", hp: 9, maxHp: 9, x, y: origin.y });
  const order = (x: number) => huntOrder({ me: origin, anchor: origin, config: { ...AUTO_DEFAULT, back: false }, mage: false, mobs: [mob(x)], drops: [], ready: [], avoid: () => false, clear: () => true }).kind;
  assert.equal(order(ring.x + ring.r - 1), "approach");
  assert.equal(order(ring.x + ring.r + 1), "wait");
});

test("which part of the ring the screen shows", () => {
  const view = { x: 0, y: 0, width: 1700, height: 950 };
  const at = (r: number, x = 850, y = 475) => ringOnView({ x, y, r }, view);
  assert.equal(at(320), "line");
  assert.equal(at(960), "line", "15 m on 1366x768: only the corners");
  assert.equal(at(1000), "within");
  assert.equal(at(320, 3000), "outside");
  assert.equal(at(1300, 3000), "line");
});

test("painting: outside dimmed while setting, one faint line while hunting, nothing when the line is off screen", () => {
  const view = { x: 0, y: 0, width: 1000, height: 600 };
  const calls: string[] = [], widths: number[] = [];
  const ctx = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
    get: (t, k) => (k in t ? t[k as string] : (...a: unknown[]) => calls.push(String(k) + (k === "arc" ? "(" + a.slice(0, 3).join() + ")" : ""))),
    set: (t, k, v) => { t[k as string] = v; if (k === "lineWidth") widths.push(v as number); return true; },
  }) as unknown as CanvasRenderingContext2D;
  const run = (ring: { x: number; y: number; r: number; strong: boolean }, zoom = 0.805) => { calls.length = widths.length = 0; paintHuntRing(ctx, ring, view, zoom); return [...calls]; };
  const near = { x: 500, y: 300, r: 200 };
  assert.deepEqual(run({ ...near, strong: true }), ["save", "beginPath", "rect", "arc(500,300,200)", "fill", "beginPath", "arc(500,300,200)", "stroke", "stroke", "restore"]);
  assert.deepEqual(run({ ...near, strong: false }), ["save", "beginPath", "arc(500,300,200)", "stroke", "stroke", "restore"]);
  assert.deepEqual(run({ ...near, r: 5000, strong: true }), [], "whole screen inside");
  assert.deepEqual(run({ x: 9000, y: 300, r: 200, strong: false }), []);
  assert.deepEqual(run({ x: 9000, y: 300, r: 200, strong: true }).filter((c) => c !== "save" && c !== "restore"), ["beginPath", "rect", "fill"], "walked out of the area: all of it is dim");
  run({ ...near, strong: true }, 0.5);
  const wide = Math.max(...widths);
  run({ ...near, strong: true }, 1);
  assert.equal(wide / Math.max(...widths), 2, "same thickness on screen at every zoom");
});

test("wiring: the ground and the minimap get the same ring; the bar leaves the keys to the game", () => {
  const field = src("scenes/FieldScene.ts"), control = src("scenes/auto-control.ts"), win = src("ui/auto-window.ts"), bar = src("ui/auto-range-bar.ts");
  assert.match(field, /this\.huntRing = duelRing \? \{x:duelRing\.x,y:duelRing\.y,r:SPAR\.radius,strong:true\} : this\.auto\.ring\(this\.mapId, this\.selfPos\(\), this\.cameras\.main\.worldView\);\s*this\.world\.setHuntRing\?\.\(this\.huntRing\);/);
  assert.match(field, /\.\.\.\(this\.huntRing \? \{ ring: this\.huntRing \} : \{\}\)/);
  assert.match(control, /get open\(\) \{ return this\.win\.isOpen; \}/, "the small bar does not block walking or fighting");
  assert.match(control, /autoProblemStep\(problem, this\.win\.isOpen \|\| this\.range\.isOpen\)/);
  assert.match(control, /if \(this\.range\.isOpen && this\.configMap !== mapId\) this\.range\.close\(\);/, "a new map closes it");
  assert.equal(win.includes(`name="radius"`), false, "one slider only");
  assert.doesNotMatch(bar, /showModal|<dialog/);
});
