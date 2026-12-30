// (G11.58 · แชมป์ 28 ธ.ค. 2026) แผงแชตตัวจริงบนหน้าเว็บจำลอง: ตอบกระซิบถึงคนที่เลือก · ข้อความที่ถูกปฏิเสธกลับมา · Enter แรกบนมือถือส่ง
import { doc, type FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChatEvent } from "@upclass/shared";
import { CHAT_TEXT, enterAfterComposition } from "../src/logic/chat-log.ts";
const { ChatPanel } = await import("../src/ui/chat-panel.ts");

const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let n = 0;
const whisper = (fromId: string, fromName: string, text: string, to?: [string, string]): ChatEvent => ({ id: `m${++n}`, channel: "whisper", fromId, fromName, text, at: 0, ...(to ? { toId: to[0], toName: to[1] } : {}) });

function open() {
  doc.body.replaceChildren();
  const sent: { channel: string; to?: string; text: string }[] = [];
  const panel = new ChatPanel(doc.body as unknown as HTMLElement);
  panel.bind({ send: (t, text) => (sent.push({ ...t, text }), true), block() {}, report() {}, selfId: () => "me", notice() {} });
  const box = panel.box as unknown as FakeEl;
  const input = box.querySelector(".chat-a-input")!;
  const tab = (id: string) => box.querySelectorAll(".chat-a-tab").find((b) => b.dataset.tab === id)!.click();
  const hear = (e: ChatEvent) => panel.add({ kind: "chat", text: e.text, chat: e });
  const say = (text: string) => { input.value = text; input.fire("keydown", { key: "Enter", keyCode: 13 }); };
  const head = () => box.querySelector(".chat-a-peer")!;
  return { panel, box, input, sent, tab, hear, say, head };
}

test("G11.58 opening the private tab without having picked anyone answers the last person who whispered", () => {
  const c = open();
  c.hear(whisper("a", "เอ", "หวัดดี"));
  c.hear(whisper("b", "บี", "มาตีบอสไหม"));
  c.tab("whisper");
  assert.equal(c.head().children[0]!.textContent, "ส่งถึง บี");
  c.say("ไป");
  assert.deepEqual(c.sent, [{ channel: "whisper", to: "บี", text: "ไป" }]);
});

test("G11.58 a new whisper from someone else never changes who the reply goes to; one press on the button does", () => {
  const c = open();
  c.panel.whisperTo({ playerId: "a", name: "เอ" });
  c.input.value = "ความลับของเอ";
  c.hear(whisper("b", "บี", "ว่างไหม"));
  assert.equal(c.head().children[0]!.textContent, "ส่งถึง เอ");
  assert.equal(c.panel.read().peer, "เอ");
  // สลับแท็บไปมาแล้วกลับมา ผู้รับที่เลือกไว้ยังเป็นคนเดิม
  c.tab("world");
  c.tab("whisper");
  c.say("ความลับของเอ");
  assert.deepEqual(c.sent, [{ channel: "whisper", to: "เอ", text: "ความลับของเอ" }]);
  const answer = c.head().querySelector("button")!;
  assert.equal(answer.textContent, "ตอบ บี");
  answer.click();
  c.say("ว่าง");
  assert.equal(c.sent[1]!.to, "บี");
});

test("G11.58 the person answered last stays the target while others whisper", () => {
  const c = open();
  c.hear(whisper("a", "เอ", "หนึ่ง"));
  c.tab("whisper");
  c.say("ตอบเอ");
  c.hear(whisper("me", "ฉัน", "ตอบเอ", ["a", "เอ"]));
  c.hear(whisper("b", "บี", "สอง"));
  c.tab("all");
  c.tab("whisper");
  assert.equal(c.panel.read().peer, "เอ");
});

test("G11.58 text typed for one person is not redirected by opening the tab again", () => {
  const c = open();
  c.hear(whisper("a", "เอ", "หนึ่ง"));
  c.tab("whisper");
  c.input.value = "ถึงเอ";
  c.hear(whisper("b", "บี", "สอง"));
  c.tab("whisper");
  assert.equal(c.panel.read().peer, "เอ");
});

test("G11.58 a refused message comes back to the box, only in its own channel and only when the box is empty", () => {
  const c = open();
  c.tab("world");
  c.say("ขายดาบ");
  assert.equal(c.input.value, "");
  c.panel.giveBack({ channel: "world", text: "ขายดาบ" });
  assert.equal(c.input.value, "ขายดาบ");
  // พิมพ์ใหม่ไปแล้ว: ไม่ทับ และไม่โผล่ทีหลัง
  c.input.value = "ข้อความใหม่";
  c.panel.giveBack({ channel: "world", text: "ขายดาบ" });
  assert.equal(c.input.value, "ข้อความใหม่");
  c.say("ข้อความใหม่");
  c.tab("world");
  assert.equal(c.input.value, "");
  // กระซิบที่ส่งไม่ได้ไม่โผล่ในช่องโลก รอจนกลับมาหาคนเดิม
  c.panel.giveBack({ channel: "whisper", to: "เอ", text: "ความลับ" });
  assert.equal(c.input.value, "");
  c.panel.whisperTo({ playerId: "b", name: "บี" });
  assert.equal(c.input.value, "");
  c.panel.whisperTo({ playerId: "a", name: "เอ" });
  assert.equal(c.input.value, "ความลับ");
});

test("G11.58 the first Enter sends on a phone; Safari on a computer still ignores the Enter that confirms a word", () => {
  assert.deepEqual([[MAC_SAFARI, 0], [MAC_SAFARI, 5], [IPHONE, 5], [ANDROID, 5], [WINDOWS, 0]].map(([ua, t]) => enterAfterComposition(ua as string, t as number)), [true, false, false, false, false]);
  const nav = (userAgent: string, maxTouchPoints: number) => Object.defineProperty(globalThis, "navigator", { value: { userAgent, maxTouchPoints }, configurable: true });
  const old = Object.getOwnPropertyDescriptor(globalThis, "navigator")!;
  try {
    for (const [ua, touch, sends] of [[ANDROID, 5, 1], [IPHONE, 5, 1], [MAC_SAFARI, 0, 0]] as const) {
      nav(ua, touch);
      const c = open();
      c.input.fire("compositionstart");
      c.input.value = "สวัสดี";
      c.input.fire("keydown", { key: "Enter", keyCode: 229, isComposing: true });
      assert.equal(c.sent.length, 0, "กำลังผสมตัวอักษร");
      c.input.fire("compositionend");
      c.input.fire("keydown", { key: "Enter", keyCode: 13, isComposing: false });
      assert.equal(c.sent.length, sends, ua);
    }
  } finally {
    Object.defineProperty(globalThis, "navigator", old);
  }
});

test("G11.67 the system tab is a tab of its own: EXP and loot never show among people talking", () => {
  const c = open();
  const labels = () => c.box.querySelectorAll(".chat-a-tab").map((b) => b.textContent);
  assert.deepEqual(labels(), ["ทั้งหมด", "โลก", "ปาร์ตี้", "กิลด์", "ส่วนตัว", "ระบบ", "•••"]);
  assert.equal(c.panel.read().tab, "all");
  c.panel.add({ kind: "combat", text: "EXP +12" });
  c.panel.add({ kind: "loot", text: "ยา ×1" });
  assert.deepEqual(c.panel.read().lines, []);
  assert.equal(c.box.querySelector(".chat-a-empty")!.textContent, CHAT_TEXT.noTalk);
  c.hear({ id: "w1", channel: "world", fromId: "a", fromName: "เอ", text: "หวัดดี", at: 0 });
  assert.equal(c.panel.read().lines.length, 1);
  c.tab("system");
  assert.deepEqual(c.panel.read().lines, ["[ต่อสู้]EXP +12", "[ได้รับ]ยา ×1"]);
  c.panel.add({ kind: "trade", text: "ขายแล้ว" });
  assert.equal(c.panel.read().lines.length, 3, "บรรทัดใหม่ขึ้นทันทีเมื่อเปิดแท็บระบบอยู่");
  c.hear({ id: "w2", channel: "world", fromId: "a", fromName: "เอ", text: "อยู่ไหม", at: 0 });
  assert.equal(c.panel.read().lines.length, 3);
});

test("G11.67 typing in the system tab still sends to the chosen channel", () => {
  const c = open();
  c.tab("system");
  c.say("สวัสดีชาวโลก");
  assert.deepEqual(c.sent, [{ channel: "world", text: "สวัสดีชาวโลก" }]);
  c.panel.whisperTo({ playerId: "a", name: "เอ" });
  c.tab("system");
  c.say("ลับ ๆ");
  assert.deepEqual(c.sent[1], { channel: "whisper", to: "เอ", text: "ลับ ๆ" });
});

test("G11.67 a system line arriving while people talk does not rebuild the list under the player's finger", () => {
  const c = open();
  c.hear({ id: "k1", channel: "world", fromId: "a", fromName: "เอ", text: "หวัดดี", at: 0 });
  const row = c.box.querySelector(".chat-a-row");
  c.panel.add({ kind: "combat", text: "EXP +1" });
  assert.equal(c.box.querySelector(".chat-a-row"), row);
});

test("G11.67 the ••• menu keeps only the blocked list", () => {
  const c = open();
  const more = c.box.querySelectorAll(".chat-a-tab").at(-1)!;
  more.click();
  assert.deepEqual(c.box.querySelectorAll(".chat-a-do").map((b) => b.textContent), [CHAT_TEXT.blockedNone]);
  c.panel.setBlocked([{ playerId: "p3", name: "Taro" }]);
  more.click();
  const items = c.box.querySelectorAll(".chat-a-do");
  assert.equal(items.length, 1);
  assert.match(items[0]!.textContent ?? "", /Taro/);
});
