// (G11.103 G11.104) หน้ากรอกโค้ดและชวนเพื่อน: ข้อความ ช่องตัวละคร และเส้นทางที่เรียกมีจริงที่เซิร์ฟเวอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REDEEM } from "@upclass/shared/data/redeem.ts";
import { playingSlot } from "../src/logic/account.ts";
import { CODES_TEXT, doneText, giftText } from "../src/ui/settings-codes.ts";

const read = (file: string) => readFileSync(new URL(file, import.meta.url), "utf8");
const state = { code: "ABCD-EFGH", invited: 0, reached: 0, paid: 0, limit: 10 };

test("ข้อความบอกของที่ได้และบอกว่าอยู่ในจดหมาย", () => {
  assert.equal(doneText({ kind: "staff", title: "ปีใหม่", items: [{ itemTypeId: "use.boost-base-bound", qty: 2 }], coins: 5000, state }), `ปีใหม่: ${giftText([{ itemTypeId: "use.boost-base-bound", qty: 2 }])} · 5,000 เหรียญ ส่งเข้าจดหมายแล้ว`);
  assert.equal(doneText({ kind: "friend", items: [], coins: 0, state }), CODES_TEXT.gotFriend);
  assert.doesNotMatch(giftText(REDEEM.inviterReward), /ไอเทม|use\./, "ของรางวัลทุกชิ้นมีชื่อไทย");
  assert.match(CODES_TEXT.full(REDEEM.paidFriends), /10/);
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
