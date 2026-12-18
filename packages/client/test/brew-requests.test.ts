import { test } from "node:test";
import assert from "node:assert/strict";
import type { BrewPotionMessage, BrewPotionResult, InventorySnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BrewRequests } from "../src/logic/brew-requests.ts";
import { TH } from "../src/logic/text-th.ts";
import type { ShopOutcome } from "../src/view/renderer.ts";

function setup(npcId = "potion-seller") {
  const sent: BrewPotionMessage[] = [];
  const outcomes: ShopOutcome[] = [];
  const bags: InventorySnapshot[] = [];
  const messages: string[] = [];
  let id = 0;
  let refreshes = 0;
  const brew = new BrewRequests({
    link: { status: "connected", sendBrewPotion: (m) => (sent.push(m), true) },
    hud: { notice: (t) => messages.push(t), shopOutcome: (o) => outcomes.push(o) },
    shopNpcId: () => npcId,
    newRequestId: () => "b" + ++id,
    applyInventory: (bag) => bags.push(bag),
    refreshShop: () => refreshes++,
  });
  return { sent, brew, outcomes, bags, messages, refreshes: () => refreshes };
}

const inventory = { stacks: [{ stackId: "a", itemTypeId: ITEM.hpPotionS, qty: 2 }] };
const ok: BrewPotionResult = { ok: true, itemTypeId: ITEM.hpPotionS, qty: 2, requestId: "b1", inventory };

test("brew once, reconnect with the same request ID and only apply the matching reply once", () => {
  const { brew, sent, outcomes, bags, refreshes } = setup();
  assert.equal(brew.request(ITEM.hpPotionS, 2), true);
  assert.equal(brew.pending, true);
  assert.equal(brew.request(ITEM.mpPotionM, 1), false);
  brew.result({ ...ok, requestId: "old" });
  assert.equal(bags.length, 0);
  assert.equal(brew.pending, true);
  brew.resend();
  assert.deepEqual(sent, [1, 2].map(() => ({ requestId: "b1", npcId: "potion-seller", itemTypeId: ITEM.hpPotionS, qty: 2 })));
  brew.result(ok);
  brew.result(ok);
  assert.deepEqual(bags, [inventory]);
  assert.deepEqual(outcomes, [{ kind: "brew", ok: true }]);
  assert.equal(brew.pending, false);
  assert.equal(refreshes(), 2);
});

test("brew errors replace the bag from the server, rejections and timeout release the action", () => {
  const { brew, bags, outcomes, messages } = setup();
  brew.request(ITEM.hpPotionS, 2);
  brew.result({ ...ok, ok: false, reason: "not-enough", qty: 0, itemTypeId: "", inventory: { stacks: [] } });
  assert.deepEqual(bags, [{ stacks: [] }]);
  assert.equal(messages[0], TH.potion.brewReasons["not-enough"]);
  assert.equal(brew.request(ITEM.hpPotionM, 1), true);
  assert.equal(brew.rejected({ requestId: "b2", reason: "too-far" }), true);
  assert.equal(brew.request(ITEM.mpPotionM, 1), true);
  brew.expire(Infinity);
  assert.equal(brew.pending, false);
  assert.deepEqual(outcomes, Array(3).fill({ kind: "brew", ok: false }));
});

test("brewing is limited to Prim's recipes, whole counts and the same room", () => {
  assert.equal(setup("town-buyer").brew.request(ITEM.hpPotionS, 1), false);
  const { brew, sent, bags } = setup();
  for (const n of [0, -1, 0.25, 1000, NaN]) assert.equal(brew.request(ITEM.hpPotionS, n), false);
  assert.equal(brew.request(ITEM.hpPotionL, 1), false);
  assert.equal(brew.request(ITEM.mpPotionM, 1), true);
  brew.clear();
  brew.resend();
  brew.result(ok);
  assert.equal(sent.length, 1);
  assert.equal(bags.length, 0);
  assert.equal(brew.pending, false);
});
