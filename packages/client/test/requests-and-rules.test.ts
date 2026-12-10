import { test } from "node:test";
import assert from "node:assert/strict";
import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import { createRequestIdFactory, PendingRequests } from "../src/logic/requests.ts";
import { cooldownLeft, dropClaim, reconnectPlan } from "../src/logic/world-rules.ts";
import { rejectText, TH } from "../src/logic/text-th.ts";

test("request ids are unique within a page and between pages", () => {
  const a = createRequestIdFactory();
  const b = createRequestIdFactory();
  const ids = new Set<string>();
  for (let i = 0; i < 1_000; i++) {
    ids.add(a());
    ids.add(b());
  }
  assert.equal(ids.size, 2_000);
  assert.match(createRequestIdFactory("abc")(), /^abc-1$/);
});

test("pending request is matched once by requestId", () => {
  const p = new PendingRequests<{ dropId: string }>();
  p.add("r1", { dropId: "d1" }, 0);
  assert.equal(p.has("r1"), true);
  assert.equal(p.find((d) => d.dropId === "d1"), "r1");
  assert.deepEqual(p.take("r1"), { dropId: "d1" });
  assert.equal(p.take("r1"), undefined, "a duplicate answer finds nothing");
  assert.equal(p.take(undefined), undefined);
});

test("pending requests expire and can be resent with the same id", () => {
  const p = new PendingRequests<string>();
  p.add("old", "x", 0);
  p.add("new", "y", 2_000);
  assert.deepEqual(p.expire(2_600, 2_500), [{ requestId: "old", data: "x" }]);
  assert.deepEqual(p.resendAll(3_000), [{ requestId: "new", data: "y" }]);
  assert.deepEqual(p.expire(5_400, 2_500), [], "resend refreshed the timer");
  assert.equal(p.size, 1);
});

test("drop colour: mine, someone else's, or free for all", () => {
  const drop = { priorityOwnerId: "p1", priorityUntil: 10_000 };
  assert.equal(dropClaim(drop, "p1", 5_000), "mine");
  assert.equal(dropClaim(drop, "p2", 5_000), "other");
  assert.equal(dropClaim(drop, undefined, 5_000), "other");
  assert.equal(dropClaim(drop, "p2", 10_000), "free", "priority ends at priorityUntil");
  assert.equal(dropClaim({ priorityOwnerId: "", priorityUntil: 99_999 }, "p2", 0), "free");
});

test("reconnect plan keeps retrying for the whole hold window", () => {
  const plan = reconnectPlan(RECONNECT_WINDOW_SECONDS);
  let total = 0;
  for (let n = 1; n <= plan.maxRetries; n++) total += Math.min(plan.maxDelay, Math.max(plan.minDelay, 2 ** n * plan.delay));
  assert.ok(total >= RECONNECT_WINDOW_SECONDS * 1000, `retries cover ${total} ms`);
  assert.ok(total < RECONNECT_WINDOW_SECONDS * 1000 + plan.maxDelay, "but not much longer");
  assert.ok(plan.maxDelay <= 2000, "first retries come quickly");
});

test("cooldown left", () => {
  assert.equal(cooldownLeft(1_000, 450, 1_200), 250);
  assert.equal(cooldownLeft(1_000, 450, 2_000), 0);
  assert.equal(cooldownLeft(Number.NEGATIVE_INFINITY, 450, 0), 0);
});

test("all pickup failure reasons and unknown rejections have Thai text", () => {
  for (const r of ["not-found", "not-yet-yours", "too-far", "bag-full"] as const) assert.ok(TH.pickupFail[r].length > 0);
  assert.equal(rejectText("cooldown"), "ยังใช้ไม่ได้ รอคูลดาวน์");
  assert.match(rejectText("weird-code"), /weird-code/);
});
