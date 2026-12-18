import assert from "node:assert/strict";
import { test } from "node:test";
import { WalkPickup, CONTACT_RADIUS } from "../src/logic/walk-pickup.ts";

const feet = { x: 0, y: 0 };
const near = { id: "a", x: CONTACT_RADIUS, y: 0 };
const stack = [near, { ...near, id: "b" }];

test("walk over drops: feet must touch, pace stacked requests and skip a rejected stack", () => {
  const walk = new WalkPickup();
  assert.equal(walk.next(0, feet, [{ ...near, x: near.x + 1 }]), undefined);
  assert.equal(walk.next(10, feet, stack), "a");
  walk.failed("a", false, 20);
  assert.equal(walk.next(50, feet, stack), undefined);
  assert.equal(walk.next(150, feet, stack), "b");
  assert.equal(walk.next(300, feet, [near]), undefined);
  assert.equal(walk.next(1300, feet, [near]), "a");
});

test("full bag: do not repeat warnings while still touching, allow after freeing space or returning", () => {
  const walk = new WalkPickup();
  walk.failed("a", true, 0);
  assert.equal(walk.next(30000, feet, [near]), undefined);
  walk.bagChanged();
  assert.equal(walk.next(30100, feet, [near]), "a");
  walk.failed("a", true, 30200);
  walk.next(30600, feet, []);
  assert.equal(walk.next(30800, feet, [near]), "a");
});
