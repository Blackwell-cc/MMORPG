// (G11.103 G11.104) หน้ากรอกโค้ดและชวนเพื่อน: ข้อความ ช่องตัวละคร และเส้นทางที่เรียกมีจริงที่เซิร์ฟเวอร์
import { doc, type FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BOOST_DURATION, BOOST_KINDS, BOOSTS, boostId } from "@upclass/shared/boosts.ts";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { REDEEM, type RedeemDone } from "@upclass/shared/data/redeem.ts";
const { playingSlot } = await import("../src/logic/account.ts");
const { CODES_CSS, CODES_TEXT, CodesPanel, doneText, inviteTitle, phrasesOf, rewardLines } = await import("../src/ui/settings-codes.ts");
const { itemTip } = await import("../src/ui/item-hover.ts");

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const state = { code: "ABCD-EFGH", invited: 3, reached: 2, paid: 1, limit: 10 };
const all = (sel: string) => [...doc.querySelectorAll(sel)] as FakeEl[];
const texts = (sel: string) => all(sel).map((e) => e.textContent);

/** หน้าจริงกับเซิร์ฟเวอร์จำลอง: answer = คำตอบของ code-use */
async function open(answer?: { ok: boolean; body: unknown }) {
  doc.body.replaceChildren();
  const gear = doc.createElement("button");
  doc.body.append(gear);
  globalThis.fetch = (async (url: string) => {
    const use = String(url).endsWith("code-use");
    return { ok: use ? answer!.ok : true, json: async () => (use ? answer!.body : state) };
  }) as never;
  const panel = new CodesPanel(doc.body as never);
  assert.equal(all(".set-gift").length, 0, "ยังไม่เปิด = ยังไม่โหลดภาพของ");
  panel.open(gear as never);
  await new Promise((r) => setTimeout(r, 5));
  return {
    panel,
    use: async (code: string) => {
      (all("#set-codes-input")[0] as FakeEl & { value: string }).value = code;
      all("form")[0]!.fire("submit");
      await new Promise((r) => setTimeout(r, 5));
    },
  };
}

test("G11.110 ของรางวัลชวนเพื่อนเป็นช่องไอเทมตาม REDEEM ครบทุกชิ้น มีไอคอน จำนวน ชื่อ และบรรทัดว่าให้อะไร", async () => {
  const { panel } = await open();
  const tiles = all(".set-codes-offer .set-gift");
  assert.deepEqual(tiles.map((t) => t.dataset.item), REDEEM.inviterReward.map((i) => i.itemTypeId));
  for (const [i, item] of REDEEM.inviterReward.entries()) {
    const tile = tiles[i]!;
    assert.equal(tile.querySelector(".ui-item")!.dataset.icon, "art", "ไอคอนจริงของการ์ด");
    assert.equal(tile.querySelector("b")!.textContent, `×${item.qty}`);
    assert.equal(tile.querySelector("strong")!.textContent, ITEM_TYPES[item.itemTypeId]!.name);
    assert.deepEqual(tile.querySelectorAll("small").map((e) => e.textContent), rewardLines(item.itemTypeId));
  }
  assert.deepEqual(texts(".set-codes-title"), [inviteTitle()]);
  assert.deepEqual(texts(".set-codes-counts strong"), ["3", "2", "1/10"]);
  panel.open(doc.body as never);
  assert.equal(all(".set-codes-offer .set-gift").length, REDEEM.inviterReward.length, "เปิดซ้ำไม่เพิ่มช่อง");
  // แตะ = กล่องรายละเอียดเดียวกับในกระเป๋า ปิดหน้าแล้วกล่องหาย
  tiles[0]!.click();
  assert.match(itemTip().text() ?? "", new RegExp(BOOSTS.base.effect));
  panel.close();
  assert.equal(itemTip().isOpen, false);
});

test("G11.110 ตัวคูณ เวลา จำนวนการ์ด และเลเวล มาจากข้อมูลจริง ไม่พิมพ์เอง", () => {
  for (const kind of BOOST_KINDS) {
    const [gives, much] = rewardLines(boostId(kind, true));
    const [number, time] = much!.split(" · ");
    assert.ok(gives && /^[×+]/.test(number!) && BOOSTS[kind].effect.includes(number!), kind);
    assert.equal(time, BOOST_DURATION);
  }
  assert.equal(rewardLines(ITEM.travelerSword).length, 1, "ของอื่นบอกหมวด");
  assert.equal(inviteTitle(), "ชวนเพื่อน 1 คน รับการ์ด 3 ใบ");
  assert.equal(inviteTitle([{ itemTypeId: boostId("base", true), qty: 2 }, { itemTypeId: ITEM.hpPotionS, qty: 50 }]), "ชวนเพื่อน 1 คน รับของ 52 ชิ้น");
  assert.ok(CODES_TEXT.steps[2][0].endsWith(`Lv ${NOVICE.changeLevel}`));
  const source = read("../src/ui/settings-codes.ts").replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(source, /1\.5|ชั่วโมง|คัมภีร์|ตำราฝึก|โคลเวอร์/);
});

test("G11.110 รางวัลให้เฉพาะคนชวน: หน้าจอบอกเพื่อนตรง ๆ และตรงกับกติกา", async () => {
  assert.deepEqual(REDEEM.friendReward, [], "ถ้าเปิดให้เพื่อนได้ด้วย ต้องแก้ข้อความ kinds และ gotFriend");
  await open();
  assert.deepEqual(texts(".set-codes-kinds dd"), ["ของส่งเข้าจดหมายของคุณ", "เพื่อนที่ชวนคุณ เป็นคนได้รางวัล"]);
  assert.match(doneText({ kind: "friend", items: [], coins: 0, state }).join(" "), /เพื่อนที่ชวนจะได้รางวัล/);
});

test("G11.110 ใช้โค้ดของขวัญสำเร็จ: ของที่ได้เป็นช่องไอเทม รวมเหรียญ · ใส่ผิดครั้งต่อไปช่องหาย", async () => {
  const body: RedeemDone = { kind: "staff", title: "ปีใหม่ 2027", items: [{ itemTypeId: ITEM.hpPotionS, qty: 1200 }], coins: 5000, state };
  const answer = { ok: true, body: body as unknown };
  const { use } = await open(answer);
  await use("NEWYEAR");
  assert.deepEqual(texts(".set-codes-said"), ["ปีใหม่ 2027 ส่งเข้าจดหมายแล้ว"]);
  assert.deepEqual(all(".set-codes-got .set-gift").map((t) => [t.dataset.item, t.querySelector("b")!.textContent]), [[ITEM.hpPotionS, "×1,200"], [ITEM.coin, "×5,000"]]);
  assert.equal(all(".set-codes-kinds")[0]!.hidden, true);
  answer.ok = false;
  answer.body = { message: "ใส่โค้ดผิดหลายครั้ง รออีก 5 นาทีแล้วลองใหม่" };
  await use("NOPE");
  assert.deepEqual(texts(".set-codes-said .set-ph"), ["ใส่โค้ดผิดหลายครั้ง", "รออีก 5 นาทีแล้วลองใหม่"]);
  assert.deepEqual([all(".set-codes-got .set-gift").length, all(".set-codes-got")[0]!.hidden, all(".set-codes-kinds")[0]!.hidden], [0, true, false]);
});

test("G11.110 ตัดบรรทัดที่ท้ายวลีเท่านั้น: ตัวเลขอยู่กับคำที่นับ · ตัวเล็กสุด 12 px · ไม่มี filter", () => {
  assert.deepEqual(phrasesOf(inviteTitle()), ["ชวนเพื่อน 1 คน", "รับการ์ด 3 ใบ"]);
  assert.deepEqual(phrasesOf(CODES_TEXT.full(REDEEM.paidFriends)), ["ได้รางวัลครบ 10 คนแล้ว", "คนต่อไปนับให้แต่ไม่มีรางวัล"]);
  assert.deepEqual(phrasesOf(""), []);
  assert.match(CODES_CSS, /\.set-ph\{display:inline-block/);
  for (const [, px] of CODES_CSS.matchAll(/(\d+)px(?:\/[\d.]+(?:px)?)? Prompt|font-size:(\d+)px/g)) if (px) assert.ok(Number(px) >= 12, px);
  for (const [, px] of CODES_CSS.matchAll(/font-size:(\d+)px/g)) assert.ok(Number(px) >= 12, px);
  assert.doesNotMatch(CODES_CSS, /filter\s*:/);
});

test("ช่องตัวละครที่กำลังเล่น ใช้กติกาเดียวกับตอนเข้าเกม", () => {
  for (const [search, slot] of [["", "main"], ["?slot=main", "main"], ["?slot=extra", "extra"], ["?slot=picker-extra", "extra"], ["?slot=third&entry=1", "third"], ["?slot=x", "main"]] as const) assert.equal(playingSlot(search), slot);
  assert.match(read("../src/net/connection.ts"), /playingSlot\(location\.search\)/);
});

test("เส้นทางที่หน้าต่างเรียก มีอยู่ที่เซิร์ฟเวอร์จริง และปุ่มขึ้นเมื่อเซิร์ฟเวอร์รองรับเท่านั้น", () => {
  const server = read("../../server/src/auth/setup.ts");
  const calls = [...read("../src/ui/settings-codes.ts").matchAll(/accountPost(?:<[^>]*>+)?\("([\w-]+)"/g)].map((m) => m[1]!);
  assert.deepEqual(calls.sort(), ["code-state", "code-use"]);
  for (const path of calls) assert.ok(server.includes(`"/account-api/${path}"`), path);
  assert.match(server, /codes\?\{codes:true\}/);
  assert.match(read("../src/ui/settings-account.ts"), /this\.codes\.hidden = !\(status\?\.authenticated && status\.codes\)/);
});
