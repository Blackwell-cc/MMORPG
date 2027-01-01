// (G7.162 แชมป์ ทีม G 31 ธ.ค. 2026) หน้าแลกของใช้กติกาแบ่งของเดียวกับคลัง: คลิก = ทั้งกอง · Shift = ครึ่งของที่ยังไม่ได้เสนอ · คลิกขวา = ใส่จำนวน
import { doc, type FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import { TRADE_QTY, type InteractionRequest, type InteractionView, type Line } from "@upclass/shared/player-interaction.ts";
const { TradeWindow } = await import("../src/ui/trade-window.ts");

type Trade = Extract<InteractionView, { phase: "trade" }>;

/** หน้าแลกของตัวจริง · ทุกข้อเสนอที่ส่งไปกลับมาเป็นรอบวาดใหม่เหมือนเซิร์ฟเวอร์ตอบ */
function open(bag: Line[]) {
  doc.body.replaceChildren();
  const root = doc.createElement("section");
  root.className = "peer-card";
  doc.body.append(root);
  const win = new TradeWindow();
  let mine: Line[] = [], revision = 0, confirmed = false;
  const draw = () => {
    revision++;
    win.beforeRender(root as unknown as HTMLElement);
    root.replaceChildren(doc.createElement("header"));
    root.children[0]!.append(doc.createElement("span"));
    win.draw(root as unknown as HTMLElement, { kind: "trade", phase: "trade", id: "t", revision, me: 0, names: ["ก", "ข"], wallet: 100, bag, offers: [mine, []], coins: [0, 0], confirmed: [confirmed, false], levels: [30, 30], now: 0, end: 60_000 } as unknown as Trade, send, () => {}, false);
  };
  const send = (m: InteractionRequest) => {
    if (m.action !== "offer") return;
    assert.equal(m.revision, revision, "ส่งด้วยรอบล่าสุดเสมอ");
    mine = m.lines.map((l) => ({ ...bag.find((b) => b.itemTypeId === l.itemTypeId)!, ...l }));
    draw();
  };
  draw();
  return {
    win, draw,
    offer: () => mine.map((l) => `${l.itemTypeId}x${l.qty}`),
    ready: (v: boolean) => { confirmed = v; draw(); },
    cell: (id: string) => doc.querySelectorAll(`.peer-bag [data-item="${id}"]`)[0] as FakeEl,
    note: () => (doc.querySelectorAll(".tr-note")[0] as FakeEl).textContent,
  };
}
const field = () => doc.querySelectorAll(".mvbox input")[0] as FakeEl & { value: string };
const P = ITEM.hpPotionS, J = ITEM.slimeJelly;

test("G7.162 trade: click offers the whole stack, Shift half of what is left, one piece at once", () => {
  const t = open([{ itemTypeId: P, qty: 41 }, { itemTypeId: J, qty: 300 }, { itemTypeId: ITEM.travelerSword, qty: 1, stackId: "s" }]);
  t.cell(P).fire("click", { shiftKey: true });
  assert.deepEqual(t.offer(), [`${P}x21`]);
  t.cell(P).fire("click", { shiftKey: true });
  assert.deepEqual(t.offer(), [`${P}x31`]);
  t.cell(P).click();
  assert.deepEqual(t.offer(), [`${P}x41`]);
  t.cell(P).click();
  assert.match(t.note(), /สูงสุดแล้ว/);
  t.cell(J).click();
  t.cell(ITEM.travelerSword).fire("contextmenu");
  assert.deepEqual(t.offer(), [`${P}x41`, `${J}x${TRADE_QTY}`, `${ITEM.travelerSword}x1`], "ต่อช่องไม่เกินเพดานของเซิร์ฟเวอร์ · ชิ้นเดียวไม่ถาม");
  assert.equal(doc.querySelectorAll(".mvbox").length, 0);
});

test("G7.162 trade: right click types an amount; the box survives a change from the other side and leaves with the trade", () => {
  const t = open([{ itemTypeId: J, qty: 300 }]);
  t.cell(J).fire("contextmenu");
  assert.equal(field().value, String(TRADE_QTY));
  field().value = "37";
  field().fire("input");
  t.draw(); // อีกฝ่ายแก้รายการ: การ์ดวาดใหม่ เลขที่พิมพ์ยังอยู่
  assert.equal(field().value, "37");
  field().fire("keydown", { key: "Enter" });
  assert.deepEqual(t.offer(), [`${J}x37`]);
  t.cell(J).fire("contextmenu");
  assert.equal(field().value, "37", "เริ่มที่จำนวนที่เสนออยู่");
  t.win.reset();
  assert.equal(doc.querySelectorAll(".mvbox").length, 0);
  // ยืนยันแล้ว: แก้ไม่ได้จนกว่าจะถอนยืนยัน
  t.ready(true);
  t.cell(J).fire("contextmenu");
  assert.equal(doc.querySelectorAll(".mvbox").length, 0);
  assert.match(t.note(), /ถอนยืนยันก่อน/);
  assert.deepEqual(t.offer(), [`${J}x37`]);
});
