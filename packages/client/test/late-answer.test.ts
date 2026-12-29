// (G14.5) คำตอบซื้อหรือลงแต้มที่มาหลังหมดเวลารอยังนับ และกดซ้ำเรื่องเดิมใช้รหัสเดิม (เซิร์ฟเวอร์ไม่ทำสองครั้ง)
// (G5.112) หน้าต่าง Mage รู้เมื่อคำขอหมดเวลาหรือถูกปฏิเสธ · (G15.53) เลขฟื้น HP ไม่กองในแท็บที่พับ
import "./phaser-stub.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { LATE_ANSWER_MS, PendingRequests } from "../src/logic/requests.ts";
import { TUNING } from "../src/config/tuning.ts";

const { PotionControl } = await import("../src/scenes/potion-control.ts");
const { GrowthControl } = await import("../src/scenes/growth-control.ts");

const setup = () => {
  const log: any[] = [], sent: any[] = [], texts: string[] = [];
  let n = 0;
  const send = (m: any) => (sent.push(m), true);
  const link: any = { status: "connected", sendBuyCart: send, sendAllocateStats: send, sendLearnSkills: send, sendResetSkills: send };
  const hud: any = {
    notice: (t: string, tone: string) => log.push(["notice", tone, t]),
    shopOutcome: (o: any) => log.push(["shop", o.ok]),
    growthOutcome: (o: any) => log.push(["growth", o.kind, o.ok]),
  };
  const text: any = { y: 0, setOrigin: () => text, setDepth: () => text, destroy() {} };
  const host: any = {
    link, hud,
    scene: { add: { text: (_x: number, _y: number, t: string) => (texts.push(t), text) }, tweens: { add() {} } },
    newRequestId: () => "r" + ++n, shopNpcId: () => "potion-seller", refreshShop() {},
    applyInventory: () => log.push(["bag"]), applyGrowth: () => log.push(["points"]),
    failed: (kind: string, why: string) => log.push(["failed", kind, why.length > 0]),
    bag: () => [], inField: () => true, serverNow: () => 0, selfPos: () => ({ x: 0, y: 0 }),
  };
  return { log, sent, host, texts, link };
};
const late = () => performance.now() + TUNING.pendingTimeoutMs + 100;
const potion = [{ itemTypeId: "potion.hp-s", qty: 50 }];
const bought = (requestId: string) => ({ requestId, ok: true, bought: potion, coinsSpent: 400, inventory: { stacks: [] } }) as any;

test("G14.5 a buy answer after the waiting time still empties the cart and fills the bag", () => {
  const { host, sent, log } = setup();
  const c = new PotionControl(host);
  c.requestCart(potion);
  c.expire(late());
  assert.deepEqual(log.at(-2), ["shop", false]);
  assert.equal(c.buyPending, false);
  log.length = 0;
  c.onBuyCartResult(bought(sent[0].requestId));
  assert.deepEqual(log.slice(0, 2), [["bag"], ["shop", true]]);
  assert.equal(log[2]![1], "good");
  log.length = 0;
  c.onBuyCartResult(bought(sent[0].requestId));
  assert.deepEqual(log, [], "the same answer twice is told once");
});

test("G14.5 Buy again with the same cart is the same request, another cart is a new one", () => {
  const { host, sent, log } = setup();
  const c = new PotionControl(host);
  c.requestCart(potion);
  assert.equal(c.requestCart(potion), false, "one at a time");
  c.expire(late());
  c.requestCart(potion);
  assert.equal(sent[1].requestId, sent[0].requestId);
  c.onBuyCartResult(bought(sent[0].requestId));
  c.requestCart(potion);
  assert.notEqual(sent[2].requestId, sent[0].requestId, "answered: the next press is a new purchase");
  c.expire(late());
  c.requestCart([{ itemTypeId: "potion.hp-s", qty: 5 }]);
  assert.notEqual(sent[3].requestId, sent[2].requestId);
  log.length = 0;
  c.onBuyCartResult(bought(sent[2].requestId));
  assert.equal(log.some((l) => l[0] === "shop"), false, "a late answer leaves the cart that is waiting alone");
  assert.equal(c.buyPending, true);
});

test("G14.5 stat points: a late answer counts and the same plan is not paid twice", () => {
  const { host, sent, log } = setup();
  const g = new GrowthControl(host);
  g.requestAllocate({ str: 3 });
  g.expire(late());
  g.requestAllocate({ str: 3 });
  assert.equal(sent[1].requestId, sent[0].requestId);
  g.expire(late());
  g.requestAllocate({ str: 2 });
  assert.notEqual(sent[2].requestId, sent[0].requestId);
  g.expire(late());
  log.length = 0;
  g.onResult({ requestId: sent[0].requestId, ok: true, spent: 3, growth: {} } as any);
  assert.deepEqual(log.slice(0, 2), [["points"], ["growth", "stats", true]]);
});

test("G14.5 a change of room and a long time forget old requests", () => {
  const p = new PendingRequests<string>(LATE_ANSWER_MS);
  p.add("a", "x", 0);
  p.expire(3000, 2500);
  assert.equal(p.size, 0);
  assert.equal(p.has("a"), false);
  assert.deepEqual(p.resendAll(3000), []);
  assert.equal(p.lateId((d) => d === "x"), "a");
  p.expire(LATE_ANSWER_MS + 1, 2500);
  assert.equal(p.lateId((d) => d === "x"), undefined);
  p.add("b", "x", 0);
  p.expire(Number.POSITIVE_INFINITY, 0);
  assert.equal(p.take("b"), undefined);
  const plain = new PendingRequests<string>();
  plain.add("c", "x", 0);
  plain.expire(3000, 2500);
  assert.equal(plain.take("c"), undefined, "other requests work as before");
});

test("G5.112 a timeout or a refusal of a skill or reset request is told to the Mage window", () => {
  const { host, sent, log } = setup();
  const g = new GrowthControl(host);
  g.requestReset();
  g.expire(late());
  assert.deepEqual(log.filter((l) => l[0] === "failed"), [["failed", "reset", true]]);
  g.requestLearn({ "mage541.fire.1": 1 });
  g.onRejected({ requestId: sent[1].requestId, reason: "bad-request" } as any);
  assert.deepEqual(log.filter((l) => l[0] === "failed").at(-1), ["failed", "skills", true]);
});

test("G15.53 heal numbers are not made while the tab is hidden", () => {
  const { host, texts, link } = setup();
  link.sendUseItem = () => true;
  const c = new PotionControl(host);
  link.state = { players: new Map([["me", { hp: 1, maxHp: 100 }]]) };
  link.sessionId = "me";
  host.bag = () => [{ stackId: "s", itemTypeId: "potion.hp-s", qty: 9 }];
  const doc = globalThis.document;
  const use = (id: string) => {
    assert.equal(c.useItem("potion.hp-s", undefined), true);
    c.onUseItemResult({ requestId: id, itemTypeId: "potion.hp-s", ok: true, healed: 40, hpAfter: 41, readyAt: 0, inventory: { stacks: [] } } as any);
  };
  (globalThis as any).document = { hidden: true };
  use("r1");
  assert.deepEqual(texts, []);
  (globalThis as any).document = { hidden: false };
  use("r2");
  assert.deepEqual(texts, ["+40"]);
  (globalThis as any).document = doc;
});
