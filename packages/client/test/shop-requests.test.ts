// รอบ 11 (13 ธ.ค.): คำขอร้าน D2 ที่รอผล · ลูกทีม ค
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { BuybackEntry, BuybackResult, ItemStack, LockResult, SellCartResult } from "@upclass/shared";
import { ShopRequests, type ShopRequestHost } from "../src/logic/shop-requests.ts";
import type { ShopOutcome } from "../src/view/renderer.ts";
import type { LinkStatus } from "../src/logic/text-th.ts";
import { TH } from "../src/logic/text-th.ts";

function setup(opts: { cart?: boolean; town?: boolean; status?: LinkStatus } = {}) {
  const sent: Array<{ type: string; msg: Record<string, unknown> }> = [];
  const link = {
    status: (opts.status ?? "connected") as LinkStatus,
    sendSellCart: (msg: Record<string, unknown>) => (sent.push({ type: "sellCart", msg }), true),
    sendBuyback: (msg: Record<string, unknown>) => (sent.push({ type: "buyback", msg }), true),
    sendLockItem: (msg: Record<string, unknown>) => (sent.push({ type: "lockItem", msg }), true),
  };
  let n = 0;
  let t = 1000;
  const bags: ItemStack[][] = [];
  const buybacks: BuybackEntry[][] = [];
  const outcomes: ShopOutcome[] = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const chats: string[] = [];
  let refreshes = 0;
  const host: ShopRequestHost = {
    link: link as unknown as ShopRequestHost["link"],
    newRequestId: () => `r${++n}`,
    now: () => t,
    shop: () => ({ npcId: "town-buyer", cart: opts.cart ?? true }),
    lockAvailable: () => opts.town ?? true,
    applyInventory: (s) => bags.push(s),
    applyBuyback: (_npc, e) => buybacks.push(e),
    refreshShop: () => refreshes++,
    notice: (text, tone) => notices.push({ text, tone }),
    chat: (l) => chats.push(l.text),
    outcome: (o) => outcomes.push(o),
    nameOf: (id) => (id === ITEM.slimeJelly ? "เยลลี่สไลม์" : id),
  };
  const req = new ShopRequests(host);
  return { req, sent, link, bags, buybacks, outcomes, notices, chats, refreshes: () => refreshes, advance: (ms: number) => (t += ms) };
}

const inv = (stacks: ItemStack[]) => ({ stacks }) as SellCartResult["inventory"];

test("ขายทั้งตะกร้า = คำขอเดียว รหัสเดียว · รอผลอยู่กดอีกไม่ส่ง · กระเป๋ามาจากเซิร์ฟเวอร์เท่านั้น", () => {
  const s = setup();
  assert.equal(s.req.sellCart([{ stackId: "a", qty: 5 }, { stackId: "b", qty: 2 }]), true);
  assert.equal(s.req.sellCart([{ stackId: "a", qty: 5 }]), false, "กดซ้ำระหว่างรอ ไม่ส่งเพิ่ม");
  assert.equal(s.req.buyback([{ entryId: "e", qty: 1 }]), false, "ซื้อคืนระหว่างรอขาย ไม่ส่ง");
  assert.equal(s.sent.length, 1);
  assert.deepEqual(s.sent[0], { type: "sellCart", msg: { requestId: "r1", npcId: "town-buyer", lines: [{ stackId: "a", qty: 5 }, { stackId: "b", qty: 2 }] } });
  assert.equal(s.req.cartPending, true);

  const after = [{ stackId: "wallet", itemTypeId: ITEM.coin, qty: 21 }];
  const bb: BuybackEntry[] = [{ entryId: "e1", itemTypeId: ITEM.slimeJelly, qty: 7, price: 3, soldAt: 1, expiresAt: 2 }];
  const ok: SellCartResult = { requestId: "r1", ok: true, sold: [{ stackId: "a", itemTypeId: ITEM.slimeJelly, qty: 7, price: 3 }], coinsGained: 21, inventory: inv(after), buyback: bb };
  s.req.onSellCart(ok);
  assert.deepEqual(s.bags, [after], "ใช้กระเป๋าที่เซิร์ฟเวอร์ส่งมา ไม่บวกเหรียญเอง");
  assert.deepEqual(s.buybacks, [bb]);
  assert.deepEqual(s.outcomes, [{ kind: "sell", ok: true }]);
  assert.equal(s.notices.at(-1)?.text, TH.d2.sold("21"));
  assert.equal(s.chats.length, 1);
  assert.equal(s.req.cartPending, false);

  // ผลซ้ำของรหัสเดิม (ส่งซ้ำหลังจบไปแล้ว): ไม่แจ้ง ไม่นับ ไม่แก้กระเป๋า
  s.req.onSellCart(ok);
  assert.equal(s.outcomes.length, 1);
  assert.equal(s.chats.length, 1);
  assert.equal(s.bags.length, 1);
  assert.deepEqual(s.req.log.map((l) => l.duplicate), [false, true]);
  // จบแล้วส่งใหม่ได้ด้วยรหัสใหม่
  assert.equal(s.req.sellCart([{ stackId: "c", qty: 1 }]), true);
  assert.equal(s.sent.at(-1)?.msg.requestId, "r2");
});

test("ขายไม่สำเร็จ: ชี้บรรทัดที่ติด (failedStackId) แจ้งเหตุภาษาไทย · ตะกร้ายังอยู่ให้แก้", () => {
  const s = setup();
  s.req.sellCart([{ stackId: "a", qty: 1 }]);
  s.req.onSellCart({ requestId: "r1", ok: false, reason: "locked", failedStackId: "a", sold: [], coinsGained: 0, inventory: inv([]), buyback: [] });
  assert.deepEqual(s.outcomes, [{ kind: "sell", ok: false, failedKey: "a" }]);
  assert.deepEqual(s.notices.at(-1), { text: TH.d2.cartReasons.locked, tone: "warn" });
  for (const r of ["too-far", "not-shop", "bad-cart", "empty-cart", "too-many-lines", "duplicate-stack", "bad-qty", "stack-not-found", "locked", "not-sellable", "not-enough"]) {
    assert.ok(TH.d2.cartReasons[r], `มีคำไทยของ ${r}`);
  }
  for (const r of ["duplicate-entry", "entry-not-found", "not-enough-qty", "not-enough-coins", "bag-full"]) assert.ok(TH.d2.buybackReasons[r], r);
  assert.equal(TH.d2.buybackReasons["not-enough-coins"], "ยอดไม่พอ");
  for (const r of ["not-found", "not-lockable", "bad-request"]) assert.ok(TH.d2.lockReasons[r], r);
});

test("ต่อใหม่: ส่งตะกร้าและล็อกที่ค้างซ้ำด้วยรหัสเดิม · หมดเวลา = แจ้งครั้งเดียวและปลดปุ่ม", () => {
  const s = setup();
  s.req.buyback([{ entryId: "e1", qty: 2 }]);
  s.req.lock("a", true);
  s.req.resend();
  assert.deepEqual(
    s.sent.map((x) => [x.type, x.msg.requestId]),
    [
      ["buyback", "r1"],
      ["lockItem", "r2"],
      ["buyback", "r1"],
      ["lockItem", "r2"],
    ],
  );
  assert.deepEqual(s.sent[2]!.msg, s.sent[0]!.msg, "ส่งซ้ำเนื้อหาเดิมทุกตัว");
  s.advance(60_000);
  s.req.expire(60_000 + 1000, 5000);
  assert.deepEqual(s.outcomes, [
    { kind: "buyback", ok: false },
    { kind: "lock", ok: false, stackId: "a" },
  ]);
  assert.equal(s.notices.filter((n) => n.text === TH.requestTimeout).length, 1);
  assert.equal(s.req.cartPending, false);
  // ผลที่มาช้าหลังหมดเวลา: ไม่แจ้ง ไม่แก้ (กระเป๋ามาทาง S2C.inventory ตามปกติ)
  const late: BuybackResult = { requestId: "r1", ok: true, bought: [], coinsSpent: 6, inventory: inv([]), buyback: [] };
  s.req.onBuyback(late);
  assert.equal(s.outcomes.length, 2);
  assert.equal(s.bags.length, 0);
});

test("ล็อก: ในเมืองเท่านั้น · กองเดียวกันรอผลอยู่ไม่ส่งซ้ำ · ผลจับคู่ด้วย requestId", () => {
  const field = setup({ town: false });
  assert.equal(field.req.lock("a", true), false, "ทุ่ง: ไม่ส่ง");
  assert.equal(field.sent.length, 0);

  const s = setup();
  assert.equal(s.req.lock("a", true), true);
  assert.equal(s.req.lock("a", false), false, "กองเดิมยังรอผล");
  assert.equal(s.req.lock("b", true), true, "กองอื่นส่งได้");
  const stacks = [{ stackId: "a", itemTypeId: ITEM.slimeJelly, qty: 3, locked: true }];
  const res: LockResult = { requestId: "r1", ok: true, stackId: "a", locked: true, inventory: inv(stacks) };
  s.req.onLock({ ...res, requestId: "nope" });
  assert.equal(s.outcomes.length, 0, "รหัสที่ไม่ได้ขอ ไม่สนใจ");
  s.req.onLock(res);
  assert.deepEqual(s.bags, [stacks]);
  assert.deepEqual(s.outcomes, [{ kind: "lock", ok: true, stackId: "a" }]);
  s.req.onLock({ requestId: "r2", ok: false, reason: "not-lockable", stackId: "b", locked: true, inventory: inv(stacks) });
  assert.deepEqual(s.notices.at(-1), { text: TH.d2.lockReasons["not-lockable"], tone: "warn" });
});

test("S2C.rejected ของคำขอร้าน: ปลดสถานะรอ แจ้งเหตุ · ไม่ได้เชื่อมต่อ/ร้านไม่รองรับตะกร้า = ไม่ส่ง", () => {
  const s = setup();
  s.req.sellCart([{ stackId: "a", qty: 1 }]);
  assert.equal(s.req.onRejected("other", "bad-request"), false);
  assert.equal(s.req.onRejected("r1", "shop-unavailable"), true);
  assert.equal(s.req.cartPending, false);
  assert.deepEqual(s.outcomes, [{ kind: "sell", ok: false }]);
  assert.equal(s.notices.at(-1)?.text, "ร้านปิดอยู่ชั่วคราว ลองใหม่อีกครั้ง");

  const old = setup({ cart: false });
  assert.equal(old.req.sellCart([{ stackId: "a", qty: 1 }]), false, "เซิร์ฟเวอร์เดิม: ไม่ส่งข้อความที่ไม่มีตัวรับ (Colyseus ตัดการเชื่อมต่อ)");
  assert.equal(old.req.buyback([{ entryId: "e", qty: 1 }]), false);
  assert.equal(old.sent.length, 0);

  const off = setup({ status: "reconnecting" });
  assert.equal(off.req.sellCart([{ stackId: "a", qty: 1 }]), false);
  assert.equal(off.notices.at(-1)?.text, TH.notConnected);
});
