// (G14.5) ขายหรือปรุงแล้วคำตอบมาช้า: กดซ้ำใช้รหัสเดิม ไม่ขายหรือปรุงสองครั้ง · (G2.22) เสียโฟกัสแต่ยังเห็นเกม ไม่หยุดนำทาง
import assert from "node:assert/strict";
import { test } from "node:test";
import { AwayWatch } from "../src/logic/away.ts";
import { ShopRequests, type ShopRequestHost } from "../src/logic/shop-requests.ts";

function shop() {
  let now = 0, n = 0;
  const sent: string[] = [], told: string[] = [], outcomes: boolean[] = [];
  const host = {
    link: { status: "connected", sendSellCart: (m: { requestId: string }) => (sent.push(m.requestId), true), sendBuyback: () => true, sendLockItem: () => true },
    newRequestId: () => `r${++n}`, now: () => now, shop: () => ({ npcId: "merchant", cart: true }), lockAvailable: () => true,
    applyInventory() {}, applyBuyback() {}, refreshShop() {}, notice: (t: string) => told.push(t), chat() {},
    outcome: (o: { ok: boolean }) => outcomes.push(o.ok), nameOf: (id: string) => id,
  } as unknown as ShopRequestHost;
  return { req: new ShopRequests(host), sent, told, outcomes, go: (ms: number) => { now += ms; } };
}
const ok = (requestId: string) => ({ requestId, ok: true, coinsGained: 10, sold: [{ itemTypeId: "x", qty: 1 }] }) as never;

test("G14.5: selling the same cart again after a timeout keeps the request id, and a late answer counts once", () => {
  const s = shop();
  assert.ok(s.req.sellCart([{ stackId: "a", qty: 2 }]));
  s.go(2600);
  s.req.expire(2600, 2500);
  assert.equal(s.req.cartPending, false);
  assert.ok(s.req.sellCart([{ stackId: "a", qty: 2 }]));
  assert.deepEqual(s.sent, ["r1", "r1"]);
  s.req.onSellCart(ok("r1"));
  s.req.onSellCart(ok("r1"));
  assert.deepEqual(s.outcomes, [false, true]);
  assert.ok(s.req.sellCart([{ stackId: "a", qty: 1 }]));
  assert.equal(s.sent.at(-1), "r2", "another cart is another request");
});

test("G14.5: a big cart that timed out does not go on selling by itself", () => {
  const s = shop();
  const lines = Array.from({ length: 200 }, (_, i) => ({ stackId: `s${i}`, qty: 1 }));
  assert.ok(s.req.sellCart(lines));
  s.go(2600);
  s.req.expire(2600, 2500);
  s.req.onSellCart(ok("r1"));
  assert.deepEqual(s.sent, ["r1"]);
  assert.equal(s.outcomes.at(-1), true);
});

test("G2.22: losing focus with the game still on screen only lets go of the keys", () => {
  let playsHidden = false;
  const calls: boolean[] = [];
  const on = new Map<string, () => void>();
  const target = { addEventListener: (t: string, f: () => void) => on.set(t, f), removeEventListener: () => {} };
  const doc = { ...target, hidden: false };
  const watch = new AwayWatch((seen) => calls.push(seen), { win: target, doc } as never, (hidden) => hidden && !playsHidden);
  on.get("blur")!();
  assert.equal(watch.away, false);
  doc.hidden = true;
  on.get("visibilitychange")!();
  assert.equal(watch.away, true);
  assert.deepEqual(calls, [true, false]);
  // (G12.47) the game keeps running behind another tab: walking goes on, only the keys are let go
  doc.hidden = false;
  on.get("visibilitychange")!();
  playsHidden = true;
  doc.hidden = true;
  on.get("visibilitychange")!();
  assert.equal(watch.away, false);
  assert.deepEqual(calls, [true, false, true]);
});
