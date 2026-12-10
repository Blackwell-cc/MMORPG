import { test } from "node:test";
import assert from "node:assert/strict";
import { aimAngle, pickNearestDrop, pickNearestTarget } from "../src/logic/targeting.ts";

const player = { x: 0, y: 0 };

test("basic attack locks the living monster nearest the mouse", () => {
  const monsters = [
    { id: "a", x: 100, y: 0, alive: true },
    { id: "b", x: 0, y: 100, alive: true },
    { id: "c", x: 200, y: 200, alive: true },
  ];
  assert.equal(pickNearestTarget(monsters, { x: 90, y: 10 }, player, 500), "a");
  assert.equal(pickNearestTarget(monsters, { x: 10, y: 120 }, player, 500), "b");
  assert.equal(pickNearestTarget(monsters, { x: 400, y: 400 }, player, 500), "c");
});

test("dead monsters and monsters too far from the player are skipped", () => {
  const monsters = [
    { id: "dead", x: 50, y: 0, alive: false },
    { id: "far", x: 900, y: 0, alive: true },
    { id: "ok", x: 300, y: 0, alive: true },
  ];
  assert.equal(pickNearestTarget(monsters, { x: 50, y: 0 }, player, 420), "ok");
  assert.equal(pickNearestTarget(monsters, { x: 900, y: 0 }, player, 420), "ok");
  assert.equal(pickNearestTarget([{ id: "far", x: 900, y: 0, alive: true }], { x: 900, y: 0 }, player, 420), undefined);
  assert.equal(pickNearestTarget([], { x: 0, y: 0 }, player, 420), undefined);
});

test("ties pick the smaller id so the result is stable", () => {
  const monsters = [
    { id: "m2", x: 10, y: 0, alive: true },
    { id: "m1", x: -10, y: 0, alive: true },
  ];
  assert.equal(pickNearestTarget(monsters, { x: 0, y: 0 }, player, 100), "m1");
});

test("pickup picks the nearest drop inside range", () => {
  const drops = [
    { id: "d1", x: 80, y: 0 },
    { id: "d2", x: 30, y: 30 },
    { id: "d3", x: 300, y: 0 },
  ];
  assert.equal(pickNearestDrop(drops, player, 96), "d2");
  assert.equal(pickNearestDrop([{ id: "d3", x: 300, y: 0 }], player, 96), undefined);
});

test("aim angle", () => {
  assert.equal(aimAngle({ x: 0, y: 0 }, { x: 10, y: 0 }), 0);
  assert.equal(aimAngle({ x: 0, y: 0 }, { x: 0, y: 10 }), Math.PI / 2);
  assert.equal(aimAngle({ x: 5, y: 5 }, { x: 5, y: 5 }, 1.25), 1.25, "same point uses fallback");
});
