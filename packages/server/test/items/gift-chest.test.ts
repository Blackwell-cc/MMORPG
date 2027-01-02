// (G7.204 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) หีบของขวัญและจดหมายขอบคุณ: เปิดหีบได้การ์ดติดตัว 4 ใบ ครั้งเดียวต่อหีบ
// กระเป๋าเต็ม = หีบยังอยู่ · จดหมายถึงทุกตัวละครที่ยังอยู่ ส่งครั้งเดียว เปิดเซิร์ฟเวอร์ใหม่ไม่ส่งซ้ำ ตัวละครที่สร้างทีหลังไม่ได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOST_KINDS, boostId, boostOf } from "@upclass/shared/boosts.ts";
import { GIFT_CHEST_ITEMS } from "@upclass/shared/data/gift-chest.ts";
import { ITEM, ITEM_TYPES, isCharacterBound } from "@upclass/shared/data/items.ts";
import { MAIL_BODY_MAX, MAIL_TITLE_MAX } from "@upclass/shared/mailbox.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { deliverThanksGift, THANKS_DELIVERY, THANKS_ITEMS } from "../../src/mail/thanks-gift.ts";
import { insertMail } from "../../src/persistence/mailbox-ledger.ts";
import { tradable } from "../../src/social/exchange.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const setup = (t: Parameters<typeof tempSaves>[0], loot?: { maxBagStacks: number }) => {
  const f = tempSaves(t);
  const services = f.open({ sqlite: { checkpointWorker: false }, ...(loot ? { loot } : {}) } as never);
  const accounts = new Accounts(f.file);
  const db = accounts.db;
  const add = async (key: string, name: string) => {
    const { playerId } = await services.save.loadOrCreatePlayer(key, name);
    db.prepare("UPDATE players SET name_chosen=1 WHERE player_id=?").run(playerId);
    return playerId;
  };
  const qty = async (id: string, type: string) => (await services.save.getInventory(id)).filter((i) => i.itemTypeId === type).reduce((n, i) => n + i.qty, 0);
  return { services, accounts, db, add, qty };
};

test("G7.204 every gift is bound, known to the game and fits one letter", () => {
  assert.deepEqual(GIFT_CHEST_ITEMS.map((i) => i.itemTypeId), BOOST_KINDS.map((k) => boostId(k, true)));
  assert.equal(GIFT_CHEST_ITEMS.length, 4);
  for (const { itemTypeId } of [...THANKS_ITEMS, ...GIFT_CHEST_ITEMS]) {
    assert.ok(ITEM_TYPES[itemTypeId], itemTypeId);
    assert.ok(isCharacterBound(itemTypeId) || boostOf(itemTypeId)?.bound, `${itemTypeId} ต้องติดตัวละคร`);
    assert.equal(tradable(itemTypeId), false, itemTypeId);
  }
});

test("G7.204 the letter reaches every living character once; a restart and a later character get nothing more", async (t) => {
  const { services, accounts, db, add, qty } = setup(t);
  try {
    const a = await add("account.a1.main", "Aster"), b = await add("account.a1.extra", "Birch"), c = await add("account.a2.main", "Cedar");
    const gone = await add("account.a3.main", "Dahlia");
    db.prepare("UPDATE players SET player_key=? WHERE player_id=?").run("deleted.1.account.a3.main", gone);
    const guest = await add("guest-key", "Elm"); // ไม่ได้มาจากบัญชี (ห้องทดลอง) ไม่ส่ง
    assert.equal(deliverThanksGift(db), 3);
    const mails = db.prepare("SELECT * FROM mail_messages WHERE delivery_id=? ORDER BY id").all(THANKS_DELIVERY) as any[];
    assert.deepEqual(mails.map((m) => m.player_id).sort(), [a, b, c].sort());
    assert.ok(!mails.some((m) => m.player_id === gone || m.player_id === guest));
    for (const m of mails) {
      const byId = (x: { itemTypeId: string }, y: { itemTypeId: string }) => x.itemTypeId.localeCompare(y.itemTypeId);
      assert.deepEqual(JSON.parse(m.items_json).sort(byId), THANKS_ITEMS.map((i) => ({ ...i })).sort(byId));
      assert.ok(m.title.length <= MAIL_TITLE_MAX && m.body.length <= MAIL_BODY_MAX, `${m.body.length}`);
      assert.match(m.body, /Job 1 เลเวล ได้ 1 แต้ม.*50 แต้ม/s);
    }
    assert.equal(deliverThanksGift(db), 0, "เปิดเซิร์ฟเวอร์ใหม่ไม่ส่งซ้ำ");
    const late = await add("account.a4.main", "Fern");
    assert.equal(deliverThanksGift(db), 0);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM mail_messages WHERE player_id=?").get(late)!.n, 0);

    const id = Number(mails.find((m) => m.player_id === a).id);
    assert.equal(services.mailbox.act(a, { action: "claim", id })!.result!.status, "claimed");
    assert.equal(services.mailbox.act(a, { action: "claim", id })!.result!.status, "already-claimed");
    for (const { itemTypeId } of THANKS_ITEMS) assert.equal(await qty(a, itemTypeId), 1, itemTypeId);
    assert.equal(await qty(b, ITEM.giftChest), 0, "ของแต่ละตัวละครแยกกัน");
  } finally {
    accounts.close();
  }
});

test("G7.204 one failing letter sends none, and the next start sends all", async (t) => {
  const { accounts, db, add } = setup(t);
  try {
    await add("account.a1.main", "Aster");
    const b = await add("account.a2.main", "Birch");
    db.exec(`CREATE TEMP TRIGGER stop_b BEFORE INSERT ON mail_messages WHEN NEW.player_id='${b}' BEGIN SELECT RAISE(ABORT,'stop'); END`);
    assert.throws(() => deliverThanksGift(db), /stop/);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM mail_messages").get()!.n, 0);
    db.exec("DROP TRIGGER stop_b");
    assert.equal(deliverThanksGift(db), 2);
  } finally {
    accounts.close();
  }
});

test("G7.204 opening the chest gives the four cards once; repeats, strangers and locked chests give nothing", async (t) => {
  const { services, accounts, db, add, qty } = setup(t);
  try {
    const a = await add("account.a1.main", "Aster"), b = await add("account.a2.main", "Birch");
    insertMail(db, { playerId: a, deliveryId: "test-chest", kind: "admin", title: "ทดสอบ", body: "", items: [{ itemTypeId: ITEM.giftChest, qty: 2 }], coins: 0 });
    services.mailbox.act(a, { action: "claim", id: Number(db.prepare("SELECT id FROM mail_messages").get()!.id) });
    const ledger = services.save.boosts;
    ledger.join(a, "A");
    ledger.join(b, "B");
    const stackId = (await services.save.getInventory(a)).find((i) => i.itemTypeId === ITEM.giftChest)!.stackId;
    const open = { action: "use", requestId: "open-1", stackId };
    ledger.act(b, "B", { ...open, requestId: "stranger" });
    assert.equal(await qty(a, ITEM.giftChest), 2);
    await services.save.setLocked(a, stackId, true);
    ledger.act(a, "A", { ...open, requestId: "locked" });
    assert.equal(await qty(a, ITEM.giftChest), 2);
    await services.save.setLocked(a, stackId, false);

    const done = ledger.act(a, "A", open)!;
    assert.match(done.notice!, /เปิดหีบของขวัญแล้ว · ได้การ์ดติดตัว 4 ใบ/);
    assert.deepEqual(Object.values(done.remaining).filter(Boolean), [], "เปิดหีบไม่เริ่มนับเวลาการ์ด");
    ledger.act(a, "A", open);
    assert.equal(await qty(a, ITEM.giftChest), 1, "ส่งคำขอซ้ำไม่เปิดหีบที่สอง");
    for (const { itemTypeId } of GIFT_CHEST_ITEMS) assert.equal(await qty(a, itemTypeId), 1, itemTypeId);
  } finally {
    accounts.close();
  }
});

test("G7.204 a full bag keeps the chest and takes nothing", async (t) => {
  const { services, accounts, db, add, qty } = setup(t, { maxBagStacks: 3 });
  try {
    const a = await add("account.a1.main", "Aster");
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('chest-1', ?, ?, 2, 1)").run(a, ITEM.giftChest);
    const before = await services.save.getInventory(a);
    services.save.boosts.join(a, "A");
    const full = services.save.boosts.act(a, "A", { action: "use", requestId: "full", stackId: "chest-1" })!;
    assert.match(full.notice!, /กระเป๋าเต็ม · เคลียร์ให้ว่าง 4 ช่องแล้วเปิดหีบอีกครั้ง/);
    assert.deepEqual(await services.save.getInventory(a), before);
    assert.equal(await qty(a, boostId("base", true)), 0);
  } finally {
    accounts.close();
  }
});
