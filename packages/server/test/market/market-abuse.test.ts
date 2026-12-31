// (G14.8) ลองโกงตลาดโลกก่อนเปิดออนไลน์ · แชมป์ ทีม H 31 ธ.ค. 2026 · ตลาดเป็นงานของ Codex ไฟล์นี้ตรวจอย่างเดียว
// เทสต์ที่ติด todo = ช่องที่ยังเปิดอยู่ แก้แล้วเอา todo ออก · เซฟทิ้งใน temp ไม่แตะเซฟผู้เล่น
//   MARKET_ABUSE_STEPS=50000 MARKET_ABUSE_SEED=7  รันชุดสุ่มให้ยาวขึ้นหรือเปลี่ยนลำดับ
import assert from "node:assert/strict";
import { test } from "node:test";
import { EQUIP_SLOTS, equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM, ITEM_TYPES, isCharacterBound } from "@upclass/shared/data/items.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { MARKET_LIMIT, MARKET_MAX_PRICE } from "@upclass/shared/market.ts";
import { bagKindOf } from "@upclass/shared/bag-layout.ts";
import { boostId } from "@upclass/shared/boosts.ts";
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { tradable, tradeGear } from "../../src/social/exchange.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { restoreDeleted } from "../../../../tools/restore-character.mts";
import { addTo, dice, kindOf, lab, same } from "./market-lab.ts";

const STEPS = Number(process.env.MARKET_ABUSE_STEPS ?? 3000), SEED = Number(process.env.MARKET_ABUSE_SEED ?? 1);
const quality = (n: number, grade: "uncommon" | "rare" = "rare") => ({ version: 1, instanceId: `lab-gear-${n}`, grade, options: [{ id: "hp", value: 4 + (n % 3) * 2 }, ...(grade === "rare" ? [{ id: "crit", value: 25 }] : [])] });

// ---------- 1) ของและเงินรวมทั้งระบบ ----------

test("1. random listing, part buying, cancelling, mail, discarding, shops, trades, wearing, storage and restarts never create an item or a coin", async (t) => {
  const loot = { maxBagStacks: 14, maxBagWeight: 900 }, rules = bagRulesOf(loot);
  const L = lab(t, { loot }), r = dice(SEED);
  // 5 บัญชี 8 ตัวละคร: สองบัญชีแรกมีหลายตัว (ห้ามซื้อของตัวเองข้ามตัว และโควตา 5 รายการนับรวม)
  const keys = ["account.one.main", "account.one.extra", "account.one.third", "account.two.main", "account.two.extra", "solo-a", "solo-b", "solo-c"];
  const ids: string[] = [];
  for (const k of keys) ids.push(await L.player(k, k, 20_000));
  L.db.exec("UPDATE players SET level=35");
  const goods = [ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionM, ITEM.slimeJelly, ITEM.goldAcorn, boostId("base", false)];
  const gear = Object.keys(ITEM_TYPES).filter((id) => tradeGear(id) && equipmentOf(id)).slice(0, 12);
  let made = 0;
  const seedOne = (id: string) => {
    if (r.next() < 0.6) L.put(id, r.pick(goods)!, r.int(1, 99));
    else { const n = ++made; L.put(id, r.pick(gear)!, 1, { ...(n % 3 ? { quality: quality(n, n % 2 ? "rare" : "uncommon") } : {}), ...(n % 4 === 0 ? { forge: 1 + (n % 7) } : {}) }); }
  };
  for (const id of ids) for (let i = 0; i < 8; i++) seedOne(id);

  const items = L.items();
  let money = L.money(), taxed = 0;
  const count: Record<string, number> = {}, sent: { id: string; raw: Record<string, unknown>; status: string }[] = [];
  const priceOf = (id: string) => sellPriceOf(id);
  const kindAt = (stackId: string) => {
    const q = L.db.prepare("SELECT s.item_type_id t, s.quality_json j, (SELECT level FROM forge_levels WHERE stack_id=s.stack_id) l FROM item_stacks s WHERE stack_id=?").get(stackId)!;
    return kindOf(q.t, q.j, q.l);
  };
  const market = (id: string, raw: Record<string, unknown>) => {
    const st = L.act(id, raw), status = st.result!.status;
    count[`${String(raw.action)}:${status}`] = (count[`${String(raw.action)}:${status}`] ?? 0) + 1;
    sent.push({ id, raw, status });
    if (sent.length > 400) sent.shift();
    assert.equal(st.wallet, L.coins(id));
    assert.deepEqual(st.bag.map((s) => [s.stackId, s.qty]), L.bag(id).map((s) => [s.stackId, s.qty]));
    return status;
  };
  const did = (what: string, ok: boolean) => { const k = `${what}:${ok ? "ok" : "no"}`; count[k] = (count[k] ?? 0) + 1; return ok; };
  const listings = () => L.db.prepare("SELECT id, seller_id, account_id, unit_price p, remaining q FROM market_listings WHERE status='active'").all() as { id: string; seller_id: string; account_id: string; p: number; q: number }[];

  const step = async (n: number) => {
    const id = r.pick(ids)!, bag = L.bag(id), stack = r.pick(bag), requestId = `r-${n}`, dieRoll = r.next();
    if (dieRoll < 0.24) {
      if (!stack) return seed(id);
      const qty = r.next() < 0.08 ? stack.qty + 1 : r.int(1, stack.qty);
      market(id, { action: "sell", requestId, stackId: stack.stackId, qty, unitPrice: r.next() < 0.1 ? r.int(1, 19) : r.int(20, 400) });
    } else if (dieRoll < 0.5) {
      const l = r.pick(listings());
      if (!l) return;
      const qty = r.next() < 0.06 ? l.q + 1 : r.int(1, l.q), unitPrice = r.next() < 0.05 ? l.p - 1 || 1 : l.p;
      if (market(id, { action: "buy", requestId, id: l.id, qty, unitPrice }) === "bought") {
        const tax = Math.floor((qty * unitPrice * 5) / 100);
        taxed += tax; money -= tax;
      }
    } else if (dieRoll < 0.6) {
      const l = r.pick(listings());
      if (l) market(r.next() < 0.7 ? l.seller_id : id, { action: "cancel", requestId, id: l.id });
    } else if (dieRoll < 0.7) {
      const mail = r.pick(L.db.prepare("SELECT id, player_id FROM mail_messages").all() as { id: number; player_id: string }[]);
      if (mail) did("claim", L.s.mailbox.act(r.next() < 0.9 ? mail.player_id : id, { action: "claim", id: mail.id })!.result!.status === "claimed");
    } else if (dieRoll < 0.74 && stack) {
      const kind = kindAt(stack.stackId), qty = r.int(1, stack.qty);
      const out = L.s.bag!.discard({ playerId: id, requestId, stackId: stack.stackId, qty, sure: true });
      if (did("discard", typeof out !== "string")) addTo(items, kind, -qty);
    } else if (dieRoll < 0.8 && stack) {
      const kind = kindAt(stack.stackId), qty = r.int(1, stack.qty);
      const out = await L.s.save.commitSellCart({ requestId, playerId: id, npcId: "smith", lines: [{ stackId: stack.stackId, qty }], priceOf, buyback: { now: n, maxEntries: 12, windowMs: 200 } });
      if (did("shop", !("reason" in out))) { addTo(items, kind, -qty); money += (out as { coinsGained: number }).coinsGained; }
    } else if (dieRoll < 0.84) {
      const e = r.pick(L.db.prepare("SELECT entry_id, item_type_id t, qty q, price p, quality_json j, forge_level l FROM buyback_entries WHERE player_id=? AND expires_at>?").all(id, n) as Record<string, unknown>[]);
      if (!e) return;
      const qty = r.int(1, Number(e.q));
      const out = await L.s.save.commitBuyback({ requestId, playerId: id, npcId: "smith", lines: [{ entryId: String(e.entry_id), qty }], now: n, bagRules: rules });
      if (did("buyback", !("reason" in out))) { addTo(items, kindOf(e.t, e.j, e.l), qty); money -= qty * Number(e.p); }
    } else if (dieRoll < 0.88) {
      const other = r.pick(ids.filter((x) => x !== id))!;
      const lines = (who: string) => {
        const s = r.pick(L.s.market.act(who, { action: "list" })!.bag.filter((x) => x.sellable));
        if (!s) return [];
        return tradeGear(s.itemTypeId) ? [{ itemTypeId: s.itemTypeId, qty: 1, stackId: s.stackId, ...(s.quality && { quality: s.quality }), ...(s.forgeLevel && { forgeLevel: s.forgeLevel }) }] : [{ itemTypeId: s.itemTypeId, qty: r.int(1, s.qty) }];
      };
      did("trade", await L.s.save.commitExchange(id, other, lines(id), lines(other), requestId, rules, [r.int(0, 300), 0]));
    } else if (dieRoll < 0.92 && stack) {
      const out = await L.s.save.commitEquip({ requestId, playerId: id, stackId: stack.stackId, judge: (type) => equipmentOf(type)?.slot ?? "not-equippable", maxBagStacks: loot.maxBagStacks });
      did("wear", !("reason" in out));
    } else if (dieRoll < 0.94) {
      did("take-off", !("reason" in (await L.s.save.commitUnequip({ requestId, playerId: id, slot: r.pick(EQUIP_SLOTS)!, maxBagStacks: loot.maxBagStacks }))));
    } else if (dieRoll < 0.96 && stack) {
      did("store", !("reason" in (await L.s.save.commitDeposit({ requestId, playerId: id, stackId: stack.stackId, qty: r.int(1, stack.qty), maxSlots: 6, stackCap: (type) => ITEM_TYPES[type]?.maxStack ?? 1 }))));
    } else if (dieRoll < 0.97) {
      const slot = r.pick(L.db.prepare("SELECT slot, qty FROM storage_stacks WHERE player_id=?").all(id) as { slot: number; qty: number }[]);
      if (slot) did("fetch", !("reason" in (await L.s.save.commitWithdraw({ requestId, playerId: id, slot: slot.slot, qty: r.int(1, slot.qty), bagRules: rules }))));
    } else if (dieRoll < 0.975 && stack) {
      await L.s.save.setLocked(id, stack.stackId, r.next() < 0.5);
    } else {
      // ส่งคำขอเดิมซ้ำ (อาจข้ามการปิดเปิดเซิร์ฟเวอร์): สำเร็จไปแล้ว = ผลเดิม ไม่มีอะไรเปลี่ยน
      const old = r.pick(sent.filter((x) => ["listed", "bought", "cancelled"].includes(x.status)));
      if (!old) return;
      const before = [L.money(), JSON.stringify(L.bag(old.id))];
      assert.equal(L.act(old.id, old.raw).result!.status, old.status);
      assert.deepEqual([L.money(), JSON.stringify(L.bag(old.id))], before, "ส่งซ้ำแล้วของหรือเงินเปลี่ยน");
      did("resend", true);
    }
  };
  /** ของใหม่เข้าระบบ (เหมือนล่ามอน) เพื่อให้ตลาดไม่แห้ง */
  const seed = (id: string) => {
    if (L.bag(id).length >= loot.maxBagStacks - 2) return;
    seedOne(id);
    const s = L.bag(id).at(-1)!;
    addTo(items, kindAt(s.stackId), s.qty);
  };

  for (let n = 1; n <= STEPS; n++) {
    if (n % 25 === 0) seed(r.pick(ids)!);
    if (n % Math.ceil(STEPS / 4) === 0) await L.restart();
    await step(n);
    const now = L.money();
    if (now !== money) assert.fail(`ขั้นที่ ${n}: เหรียญรวมคาด ${money} ได้ ${now}`);
    if (n % 5 === 0 || n === STEPS) {
      assert.deepEqual(same(items, L.items()), [], `ขั้นที่ ${n}: ของรวมไม่ตรง`);
      assert.deepEqual(L.twins(), [], `ขั้นที่ ${n}: ของชิ้นเดียวอยู่สองที่`);
    }
  }
  const tax = Number(L.db.prepare("SELECT COALESCE(SUM(json_extract(sale_json,'$.tax')),0) n FROM market_receipts").get()!.n);
  assert.equal(tax, taxed);
  assert.equal(Number(L.db.prepare("SELECT count(*) n FROM market_listings WHERE status='active' AND remaining<=0").get()!.n), 0);
  assert.equal(L.db.prepare("PRAGMA integrity_check").get()!.integrity_check, "ok");
  assert.deepEqual(L.db.prepare("PRAGMA foreign_key_check").all(), []);
  t.diagnostic(`${STEPS} ขั้น seed ${SEED} · ภาษี ${taxed} · ${Object.entries(count).sort().map(([k, v]) => `${k}=${v}`).join(" ")}`);
  if (STEPS >= 3000) for (const k of ["sell:listed", "sell:limit", "sell:invalid-item", "buy:bought", "buy:bag-full", "buy:insufficient-coins", "buy:own-listing", "buy:stale", "cancel:cancelled", "cancel:not-found", "claim:ok", "discard:ok", "shop:ok", "buyback:ok", "trade:ok", "wear:ok", "store:ok", "resend:ok"]) assert.ok(count[k], `ชุดสุ่มไม่เคยเจอ ${k}`);
});

// ---------- 2) ของที่ห้ามขาย ----------

test("2. nothing worn, locked, bound, quest-only, borrowed or fake can be listed, checked for every item type in the game", async (t) => {
  const L = lab(t), a = await L.player("solo-seller"), b = await L.player("solo-other");
  const refused: string[] = [], sold: string[] = [];
  let n = 0;
  for (const type of Object.keys(ITEM_TYPES)) {
    const stackId = L.put(a, type, 1), status = L.act(a, { action: "sell", requestId: `type-${++n}`, stackId, qty: 1, unitPrice: 10 }).result!.status;
    if (status === "listed") {
      sold.push(type);
      const id = String(L.db.prepare("SELECT id FROM market_listings WHERE status='active'").get()!.id);
      assert.equal(L.act(a, { action: "cancel", requestId: `back-${n}`, id }).result!.status, "cancelled");
    } else {
      assert.equal(status, "invalid-item", type);
      refused.push(type);
    }
    assert.equal(L.bag(a).reduce((sum, s) => sum + s.qty, 0), 1, type);
    L.db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(a);
  }
  // กติกาเดียวกับแลกตรง และของติดตัว ของเควส การ์ดแจก ยาแจก อาวุธเริ่มต้น เงิน ไม่หลุดเข้าตลาด
  assert.deepEqual(sold, Object.keys(ITEM_TYPES).filter(tradable));
  assert.deepEqual(sold.filter((id) => isCharacterBound(id) || bagKindOf(id) === "quest"), []);
  for (const id of [ITEM.coin, ITEM.hpPotionS, ITEM.mpPotionS, ITEM.statResetCardBound, ITEM.skillResetTicketBound, "weapon.starter-sword", "offhand.starter-shield", ...(["base", "job", "drop", "pack"] as const).map((k) => boostId(k, true))]) assert.ok(refused.includes(id), id);
  t.diagnostic(`ลงขายได้ ${sold.length} ชนิด ลงไม่ได้ ${refused.length} ชนิด`);

  const sell = (stackId: unknown, qty: unknown = 1, who = a) => L.act(who, { action: "sell", requestId: `s-${++n}`, stackId, qty, unitPrice: 10 }).result!.status;
  const worn = L.put(a, ITEM.travelerSword, 1), locked = L.put(a, ITEM.hpPotionM, 5, { locked: true }), stack = L.put(a, ITEM.hpPotionM, 5), sword = L.put(a, ITEM.travelerSword, 1, { quality: quality(1), forge: 3 });
  assert.ok(!("reason" in (await L.s.save.commitEquip({ requestId: "wear", playerId: a, stackId: worn, judge: () => "right-hand", maxBagStacks: 99 }))));
  L.db.prepare("UPDATE players SET coins=500 WHERE player_id=?").run(a);
  const before = [L.items(), L.money()] as const;
  for (const [what, status] of [["สวมอยู่", sell(worn)], ["ล็อก", sell(locked)], ["กระเป๋าเงิน", sell("wallet", 100)], ["ของคนอื่น", sell(stack, 1, b)], ["อุปกรณ์สองชิ้น", sell(sword, 2)], ["เกินที่มี", sell(stack, 6)], ["ไม่มีจริง", sell("nothing")], ["ไม่ใช่ข้อความ", sell(7)], ["ยาวเกิน", sell("x".repeat(129))]]) assert.equal(status, "invalid-item", what);
  assert.deepEqual(same(before[0], L.items()), []);
  assert.equal(L.money(), before[1]);
});

// ---------- 3) ส่งซ้ำและแย่งกัน (ชั้นบันทึก · ผ่านห้องจริงอยู่ใน market-abuse-room.test.ts) ----------

test("3. one request id does one thing once: changed contents are refused, another player's id is separate, a restart remembers", async (t) => {
  const L = lab(t), a = await L.player("solo-a"), b = await L.player("solo-b", "b", 1000), c = await L.player("solo-c", "c", 1000);
  const stackId = L.put(a, ITEM.hpPotionM, 10);
  const sell = { action: "sell", requestId: "same", stackId, qty: 4, unitPrice: 50 };
  assert.equal(L.act(a, sell).result!.status, "listed");
  for (const raw of [{ ...sell, qty: 6 }, { ...sell, unitPrice: 51 }, { action: "cancel", requestId: "same", id: "x" }]) assert.equal(L.act(a, raw).result!.status, "stale");
  const id = L.act(a, sell).own[0]!.id, buy = { action: "buy", requestId: "same", id, qty: 4, unitPrice: 50 };
  assert.equal(L.act(b, buy).result!.status, "bought");
  assert.equal(L.act(c, buy).result!.status, "not-found");
  await L.restart();
  assert.equal(L.act(a, sell).result!.status, "listed");
  assert.equal(L.act(b, buy).result!.status, "bought");
  assert.deepEqual([L.coins(b), L.coins(c), L.bag(a)[0]!.qty, L.bag(b)[0]!.qty, L.bag(c).length], [800, 1000, 6, 4, 0]);
  assert.equal(L.act(a, { action: "cancel", requestId: "late", id }).result!.status, "not-found", "ขายหมดแล้วยกเลิกเอาของคืนไม่ได้");
  assert.equal(L.money(), 2000 - 10);
});

test("3c. characters of one account share the limit of five and cannot buy from each other", async (t) => {
  const L = lab(t), a = await L.player("account.pair.main", "a", 1000), b = await L.player("account.pair.extra", "b", 1000), other = await L.player("account.pairs.main", "c", 1000);
  const sell = (who: string, n: number) => L.act(who, { action: "sell", requestId: `s${n}`, stackId: L.put(who, ITEM.hpPotionM, 1), qty: 1, unitPrice: 10 }).result!.status;
  assert.deepEqual([sell(a, 1), sell(a, 2), sell(a, 3), sell(b, 4), sell(b, 5), sell(b, 6), sell(a, 7), sell(other, 8)], ["listed", "listed", "listed", "listed", "listed", "limit", "limit", "listed"]);
  const id = L.act(a, { action: "list" }).own[0]!.id, buy = { action: "buy", requestId: "b", id, qty: 1, unitPrice: 10 };
  assert.deepEqual([a, b, other].map((who) => L.act(who, buy).result!.status), ["own-listing", "own-listing", "bought"]);
  assert.deepEqual([L.coins(a), L.coins(b), L.coins(other)], [1000, 1000, 990]);
});

// ---------- 4) กระเป๋าเต็ม น้ำหนักเต็ม และตัวเลขแปลก ----------

test("4a. a full or too heavy bag changes nothing when buying; cancelling keeps the listing until there is room", async (t) => {
  const slots = lab(t, { loot: { maxBagStacks: 2 } });
  const a = await slots.player("solo-a"), b = await slots.player("solo-b", "b", 1000);
  slots.put(a, ITEM.travelerSword, 1, { quality: quality(1), forge: 5 });
  const id = slots.act(a, { action: "sell", requestId: "s", stackId: slots.bag(a)[0]!.stackId, qty: 1, unitPrice: 300 }).own[0]!.id;
  for (const who of [a, b]) for (const type of [ITEM.hpPotionM, ITEM.mpPotionM]) slots.put(who, type, 1);
  const before = [slots.items(), slots.money()] as const;
  assert.equal(slots.act(b, { action: "buy", requestId: "b1", id, qty: 1, unitPrice: 300 }).result!.status, "bag-full");
  assert.equal(slots.act(a, { action: "cancel", requestId: "c1", id }).result!.status, "bag-full");
  assert.deepEqual([same(before[0], slots.items()), slots.money() - before[1], slots.s.mailbox.summary(a).pending], [[], 0, 0]);
  // มีที่แล้วกดซ้ำด้วยรหัสเดิม: ครั้งแรกไม่ผ่านจึงไม่ถูกจำ
  slots.db.prepare("DELETE FROM item_stacks WHERE player_id=? AND item_type_id=?").run(a, ITEM.hpPotionM);
  assert.equal(slots.act(a, { action: "cancel", requestId: "c1", id }).result!.status, "cancelled");
  assert.deepEqual(slots.act(a, { action: "list" }).bag.find((s) => s.forgeLevel)!.quality, quality(1));

  const one = itemWeight(ITEM.hpPotionM), heavy = lab(t, { loot: { maxBagWeight: one * 10 } });
  const c = await heavy.player("solo-c"), d = await heavy.player("solo-d", "d", 1000);
  const lot = heavy.act(c, { action: "sell", requestId: "s", stackId: heavy.put(c, ITEM.hpPotionM, 20), qty: 20, unitPrice: 1 }).own[0]!.id;
  heavy.put(d, ITEM.hpPotionM, 5);
  assert.equal(heavy.act(d, { action: "buy", requestId: "b", id: lot, qty: 6, unitPrice: 1 }).result!.status, "bag-full");
  assert.equal(heavy.coins(d), 1000);
  assert.equal(heavy.act(d, { action: "buy", requestId: "b", id: lot, qty: 5, unitPrice: 1 }).result!.status, "bought");
});

test("4b. negative, zero, fractional, huge, text and non-number amounts never move anything", async (t) => {
  const L = lab(t), a = await L.player("solo-a"), b = await L.player("solo-b", "b", 5000);
  const stackId = L.put(a, ITEM.hpPotionM, 50);
  const id = L.act(a, { action: "sell", requestId: "ok", stackId, qty: 20, unitPrice: 100 }).own[0]!.id;
  const before = [L.items(), L.money()] as const;
  const odd: unknown[] = [0, -0, -1, -20, 0.5, 1.5, NaN, Infinity, -Infinity, 2 ** 31, 2 ** 53, 1e308, "1", "", null, undefined, true, [], [1], {}, { valueOf: () => 1 }, 1n];
  let n = 0;
  for (const v of odd) {
    for (const raw of [
      { action: "sell", stackId, qty: v, unitPrice: 100 }, { action: "sell", stackId, qty: 1, unitPrice: v },
      { action: "buy", id, qty: v, unitPrice: 100 }, { action: "buy", id, qty: 1, unitPrice: v },
    ]) {
      const status = L.act(b, { ...raw, requestId: `odd-${++n}` }).result!.status, own = L.act(a, { ...raw, requestId: `odd-${n}` }).result!.status;
      assert.ok(!["listed", "bought", "cancelled"].includes(status) && !["listed", "bought", "cancelled"].includes(own), `${typeof v} ${String(v)} → ${status}/${own}`);
    }
  }
  assert.equal(L.act(a, { action: "sell", requestId: "max+1", stackId, qty: 1, unitPrice: MARKET_MAX_PRICE + 1 }).result!.status, "invalid-price");
  // ข้อความผิดรูปทั้งก้อน: เงียบ หรือตอบรายการเฉย ๆ ไม่ล้ม
  for (const raw of [null, undefined, 5, "buy", [], {}, { action: "give" }, { action: "sell" }, { action: "sell", requestId: 5 }, { action: "sell", requestId: "" }, { action: "buy", requestId: "x".repeat(129) }]) assert.equal(L.s.market.act(a, raw)?.result, undefined);
  for (const filter of [null, 5, "x", [], { page: -5 }, { page: NaN }, { page: 1e9 }, { query: "%_'\"; DROP TABLE players;--" }, { query: "x".repeat(100_000) }, { category: "__proto__", tier: "x", sort: "random" }, { minLevel: -1, maxLevel: NaN }]) assert.ok(L.s.market.act(a, { action: "list", filter })!.pages >= 1);
  assert.deepEqual([same(before[0], L.items()), L.money() - before[1]], [[], 0]);
});

test("4c. at the largest numbers nobody loses money: a purse that is too full leaves the sale mail unclaimed", async (t) => {
  const L = lab(t), top = Number.MAX_SAFE_INTEGER, a = await L.player("solo-a", "a", top - 5), b = await L.player("solo-b", "b", 99 * MARKET_MAX_PRICE);
  const id = L.act(a, { action: "sell", requestId: "s", stackId: L.put(a, ITEM.hpPotionM, 99), qty: 99, unitPrice: MARKET_MAX_PRICE }).own[0]!.id;
  assert.equal(L.act(b, { action: "buy", requestId: "b", id, qty: 99, unitPrice: MARKET_MAX_PRICE }).result!.status, "bought");
  assert.equal(L.coins(b), 0);
  const mail = L.db.prepare("SELECT id, coins FROM mail_messages").get()!;
  assert.equal(mail.coins, 99 * MARKET_MAX_PRICE * 0.95);
  assert.throws(() => L.s.mailbox.act(a, { action: "claim", id: Number(mail.id) }), /เกินที่นับได้/); // ห้องตอบ save-error
  assert.equal(L.coins(a), top - 5);
  L.db.prepare("UPDATE players SET coins=0 WHERE player_id=?").run(a);
  assert.equal(L.s.mailbox.act(a, { action: "claim", id: Number(mail.id) })!.result!.status, "claimed");
  assert.equal(L.coins(a), 99 * MARKET_MAX_PRICE * 0.95);
});

// ---------- 5) ลบตัวละครและเปลี่ยนชื่อขณะมีของค้างขาย ----------

test("5a. a deleted character's listings and unclaimed money disappear for buyers, nothing is lost, and restoring brings everything back", async (t) => {
  const L = lab(t), a = await L.player("account.gone.main", "คนขาย"), alt = await L.player("account.gone.extra", "ตัวสำรอง"), b = await L.player("solo-buyer", "b", 1000);
  const sword = L.put(a, ITEM.travelerSword, 1, { quality: quality(1), forge: 6 });
  L.act(a, { action: "sell", requestId: "s1", stackId: L.put(a, ITEM.hpPotionM, 20), qty: 20, unitPrice: 10 });
  L.act(a, { action: "sell", requestId: "s2", stackId: sword, qty: 1, unitPrice: 500 });
  const shown = L.act(b, { action: "list" }).listings, potion = shown.find((x) => x.itemTypeId === ITEM.hpPotionM)!, blade = shown.find((x) => x.itemTypeId === ITEM.travelerSword)!;
  assert.equal(L.act(b, { action: "buy", requestId: "b1", id: potion.id, qty: 5, unitPrice: 10 }).result!.status, "bought");
  assert.equal(L.act(alt, { action: "cancel", requestId: "x", id: blade.id }).result!.status, "not-found", "ตัวอื่นในบัญชีเดียวกันเก็บของคืนแทนไม่ได้");
  const items = L.items(), money = L.money();

  assert.equal(await L.s.save.deleteCharacter({ playerId: a, playerKey: "account.gone.main", now: Date.now() }), true);
  // ผู้ซื้อที่เปิดหน้าค้างไว้: กดซื้อแล้วได้ not-found เงินไม่หาย รายการใหม่ไม่มีของชิ้นนี้
  const late = L.act(b, { action: "buy", requestId: "b2", id: blade.id, qty: 1, unitPrice: 500 });
  assert.deepEqual([late.result!.status, late.total, late.wallet], ["not-found", 0, 950]);
  assert.equal(L.act(alt, { action: "list" }).activeCount, 0);
  assert.equal(L.s.market.act(a, { action: "cancel", requestId: "dead", id: blade.id }), undefined);
  assert.deepEqual([same(items, L.items()), L.money()], [[], money], "ของและเงินในจดหมายยังอยู่ในเซฟ");

  await L.restart();
  assert.equal(restoreDeleted(L.db, a).ok, true);
  assert.equal(L.act(b, { action: "list" }).total, 2);
  assert.equal(L.s.mailbox.summary(a).pending, 1);
  assert.equal(L.act(a, { action: "cancel", requestId: "back", id: blade.id }).result!.status, "cancelled");
  const back = L.act(a, { action: "list" }).bag.find((s) => s.stackId === sword)!;
  assert.deepEqual([back.quality, back.forgeLevel], [quality(1), 6]);
  assert.deepEqual([same(items, L.items()), L.money()], [[], money]);
});

test("5b. renaming keeps the listings, the sale money and the right to cancel; buyers see the new name", async (t) => {
  const L = lab(t), a = await L.player("solo-a", "ชื่อเก่า"), b = await L.player("solo-b", "b", 1000);
  L.put(a, ITEM.renameCard, 1);
  const id = L.act(a, { action: "sell", requestId: "s", stackId: L.put(a, ITEM.hpPotionM, 10), qty: 10, unitPrice: 10 }).own[0]!.id;
  L.act(b, { action: "buy", requestId: "b1", id, qty: 4, unitPrice: 10 });
  const done = await L.s.save.remakeCharacter!({ requestId: "r", playerId: a, name: "ชื่อใหม่" });
  assert.equal(done.ok, true, JSON.stringify(done));
  assert.equal(L.act(b, { action: "list" }).listings[0]!.sellerName, "ชื่อใหม่");
  assert.equal(L.act(b, { action: "buy", requestId: "b2", id, qty: 1, unitPrice: 10 }).result!.status, "bought");
  assert.equal(L.act(a, { action: "cancel", requestId: "c", id }).result!.status, "cancelled");
  assert.deepEqual([L.s.mailbox.summary(a).pending, L.bag(a)[0]!.qty, L.money()], [2, 5, 1000 - 2]);
});

// ---------- 6) ขนาดข้อความ เวลา และเซฟที่โต (ความถี่ต่อผู้เล่นอยู่ใน market-abuse-room.test.ts) ----------

test("6a. with 500 listings one answer stays small and never carries the whole market or anyone's id", async (t) => {
  const L = lab(t), gear = Object.keys(ITEM_TYPES).filter((id) => tradeGear(id) && equipmentOf(id)), sellers: string[] = [];
  for (let i = 0; i < 100; i++) {
    const id = await L.player(`account.seller${i}.main`, `ผู้ขายหมายเลข${i}`);
    sellers.push(id);
    for (let k = 0; k < MARKET_LIMIT; k++) assert.equal(L.act(id, { action: "sell", requestId: `s${k}`, stackId: L.put(id, gear[(i * 5 + k) % gear.length]!, 1, { quality: quality(i * 5 + k), forge: 7 }), qty: 1, unitPrice: 1 + ((i * 5 + k) * 7919) % 9000 }).result!.status, "listed");
  }
  const me = await L.player("solo-reader", "ผู้อ่าน", 1e6);
  for (let i = 0; i < 50; i++) {
    const x = L.act(me, { action: "list" }).listings[0]!;
    assert.equal(L.act(me, { action: "buy", requestId: `b${i}`, id: x.id, qty: 1, unitPrice: x.unitPrice }).result!.status, "bought");
    L.db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(me); // กันน้ำหนักเต็ม
  }
  for (let i = 0; i < 100; i++) L.put(me, gear[i % gear.length]!, 1, { quality: quality(1000 + i), forge: 5 });
  const times: number[] = [];
  let state = L.act(me, { action: "list" });
  for (let i = 0; i < 100; i++) { const from = performance.now(); state = L.act(me, { action: "list" }); times.push(performance.now() - from); }
  const text = JSON.stringify(state), bytes = Buffer.byteLength(text);
  t.diagnostic(`ของในตลาด ${state.total} · ก้อน ${bytes} bytes (หน้าตลาด ${Buffer.byteLength(JSON.stringify(state.listings))} ประวัติ ${Buffer.byteLength(JSON.stringify(state.history))} กระเป๋า ${Buffer.byteLength(JSON.stringify(state.bag))}) · กลาง ${times.sort((x, y) => x - y)[50]!.toFixed(1)} ms ต่อครั้ง`);
  assert.deepEqual([state.total, state.listings.length, state.history.length], [450, 8, 50]);
  assert.ok(bytes < 64 * 1024, `${bytes} bytes`);
  assert.deepEqual(sellers.filter((id) => text.includes(id)), [], "ไม่มีรหัสผู้ขายหลุดไปหาผู้เล่น");
});

test("6b. old cancelled listings and old answers are cleared from the save", { todo: "ยังไม่มีตัวกวาด: ลง+ยกเลิก 1 รอบเพิ่ม 3 แถวถาวร · เสนอกวาดแบบ pickup-sweeper: รายการที่จบแล้วเกิน 7 วัน และใบรับที่ไม่มี sale_json เกิน 7 วัน (ประวัติซื้อขายเก็บไว้)" }, async (t) => {
  const L = lab(t), a = await L.player("solo-a");
  L.put(a, ITEM.slimeJelly, 1);
  for (let i = 0; i < 100; i++) {
    const own = L.act(a, { action: "sell", requestId: `s${i}`, stackId: L.bag(a)[0]!.stackId, qty: 1, unitPrice: 1 }).own[0]!;
    L.act(a, { action: "cancel", requestId: `c${i}`, id: own.id });
  }
  const old = Date.now() - 30 * 86_400_000;
  L.db.prepare("UPDATE market_listings SET created_at=?").run(old);
  L.db.prepare("UPDATE market_receipts SET at=?").run(old);
  await L.restart();
  L.act(a, { action: "list" });
  const rows = Number(L.db.prepare("SELECT (SELECT count(*) FROM market_listings)+(SELECT count(*) FROM market_receipts) n").get()!.n);
  assert.ok(rows < 300, `ยังค้าง ${rows} แถวจากของชิ้นเดียว`);
});

// ---------- 7) กติกาที่รอเจ้าของเลือก ----------

test("7a. new characters cannot use the market to hand money to another account", { todo: "รอเจ้าของเลือก: แลกตรงต้อง Lv 30 แต่ตลาดไม่มีขั้นต่ำ · เสนอ ลงขาย Lv 30 ซื้อ Lv 10" }, async (t) => {
  const L = lab(t), alt = await L.player("account.alt.main", "บัญชีสำรอง", 1000), main = await L.player("account.main.main", "ตัวหลัก");
  const junk = L.act(main, { action: "sell", requestId: "s", stackId: L.put(main, ITEM.slimeJelly, 1), qty: 1, unitPrice: 1000 });
  const id = junk.own[0]?.id;
  const bought = id && L.act(alt, { action: "buy", requestId: "b", id, qty: 1, unitPrice: 1000 }).result!.status;
  assert.notEqual(bought, "bought", "Lv 1 ส่ง 1,000 เหรียญให้อีกบัญชีด้วยเมือกชิ้นเดียว ผู้รับได้ 950");
});

test("7b. buying one piece at a time pays the same tax as buying the whole stack", { todo: "ภาษีปัดลงต่อครั้ง: ราคาไม่เกิน 19 ซื้อทีละชิ้นเสียภาษี 0 · เสนอคิดจากยอดสะสมของรายการนั้น" }, async (t) => {
  const L = lab(t), a = await L.player("solo-a"), b = await L.player("solo-b", "b", 5000);
  const id = L.act(a, { action: "sell", requestId: "s", stackId: L.put(a, ITEM.slimeJelly, 60), qty: 60, unitPrice: 19 }).own[0]!.id;
  for (let i = 0; i < 60; i++) assert.equal(L.act(b, { action: "buy", requestId: `b${i}`, id, qty: 1, unitPrice: 19 }).result!.status, "bought");
  assert.equal(5000 - L.money(), Math.floor(60 * 19 * 0.05), `ภาษีที่เก็บได้จริงเมื่อซื้อทีละชิ้น (จดหมาย ${L.s.mailbox.summary(a).pending} ฉบับ)`);
});
