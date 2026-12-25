// (G11.41) ข้อความเด้งบนหัว: ตัดบรรทัด เวลา แทนข้อความเก่า และช่องที่เด้ง · (G8.39) เลขที่พิมพ์ในร้าน · เจ้าของไฟล์: แชมป์
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChatEvent } from "@upclass/shared";
import { BUBBLE_MAX_MS, BUBBLE_MS, SpeechBoard, bubbleMs, placeBubble, speechAlpha, wrapBubble } from "../src/logic/chat-bubble.ts";
import { paintSpeech, type SpeechAnchor } from "../src/art/world/chat-bubble.ts";
import { payable, qtyDigits, qtyOf } from "../src/logic/qty-text.ts";
import { ChatControl } from "../src/scenes/chat-control.ts";
import type { GameLink } from "../src/net/link.ts";
import type { ChatPanel } from "../src/ui/chat-panel.ts";

const w = (t: string): number => [...t].length * 10;

test("ข้อความสั้นหนึ่งบรรทัด · ยาวตัดเป็นคำ ไม่เกินสามบรรทัด แล้วจบด้วย …", () => {
  assert.deepEqual(wrapBubble("ไปล่าสไลม์กัน", w, 240), ["ไปล่าสไลม์กัน"]);
  assert.deepEqual(wrapBubble("go hunt with me now", w, 80), ["go hunt", "with me", "now"]);
  const long = wrapBubble("ใครว่างไปล่าก็อบลินที่ทุ่งใบอ่อนกันบ้างตอนนี้ขาดคนรับดาเมจหนึ่งคนกับคนยิงธนูอีกสองคนรีบมาเลยนะรออยู่หน้าประตูเมือง", w, 200);
  assert.equal(long.length, 3);
  assert.ok(long[2]!.endsWith("…"));
  assert.ok(long.every((l) => w(l) <= 200), JSON.stringify(long));
  assert.ok(!long.some((l) => /^[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/.test(l)), "สระและวรรณยุกต์ไม่หลุดไปขึ้นบรรทัดใหม่");
});

test("คำเดียวยาวเกินบรรทัดถูกตัด ไม่ล้นกล่อง · ช่องว่างซ้ำและบรรทัดว่างหายไป", () => {
  const a = wrapBubble("a".repeat(120), w, 200);
  assert.equal(a.length, 3);
  assert.ok(a.every((l) => w(l) <= 200));
  assert.deepEqual(wrapBubble("  a \n  b  ", w, 200), ["a b"]);
  assert.deepEqual(wrapBubble("<b>hi</b>", w, 200), ["<b>hi</b>"], "เป็นตัวอักษรล้วน");
});

test("แสดงราว 5 วินาที ยาวกว่าอยู่นานกว่า มีเพดาน · จางตอนจบ", () => {
  assert.equal(bubbleMs("สวัสดี"), BUBBLE_MS);
  assert.ok(bubbleMs("ก".repeat(60)) > BUBBLE_MS);
  assert.equal(bubbleMs("ก".repeat(120)), BUBBLE_MAX_MS);
  const s = { text: "a", startAt: 1000, endAt: 6000 };
  assert.equal(speechAlpha(s, 3000), 1);
  assert.ok(speechAlpha(s, 5900) < 0.5);
  assert.equal(speechAlpha(s, 6000), 0);
});

test("ข้อความใหม่แทนข้อความเก่า · หมดเวลา คนออกไป หรือสั่งเอาออก = หาย", () => {
  const b = new SpeechBoard();
  b.say("a", "หนึ่ง", 0);
  b.say("a", "สอง", 3000);
  assert.equal(b.size, 1);
  assert.equal(b.get("a")?.text, "สอง");
  b.prune(5500, () => true);
  assert.equal(b.size, 1, "นับเวลาใหม่จากข้อความล่าสุด");
  b.prune(8000, () => true);
  assert.equal(b.size, 0);
  b.say("a", "x", 0);
  b.say("b", "y", 0);
  b.prune(1, (id) => id === "b");
  assert.equal(b.size, 1);
  b.say("b", undefined, 1);
  assert.equal(b.size, 0);
});

test("30 คนพูดพร้อมกัน: กล่องไม่ทับป้ายชื่อ เครื่องหมายเควส หรือกันเอง · วัดข้อความครั้งเดียว", () => {
  let measured = 0;
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, k) => (k === "measureText" ? (s: string) => (measured++, { width: w(s) }) : k in t ? t[k as string] : () => undefined),
    set: (t, k, v) => ((t[k as string] = v), true),
  }) as unknown as CanvasRenderingContext2D;
  const board = new SpeechBoard();
  const anchors: SpeechAnchor[] = Array.from({ length: 30 }, (_, i) => {
    const x = 100 + (i % 6) * 60, top = 400 + Math.floor(i / 6) * 40;
    return { id: `p${i}`, plate: { left: x - 52, right: x + 52, top, bottom: top + 38 }, depth: 500 + i, self: i === 0 };
  });
  for (const a of anchors) board.say(a.id, `ข้อความของ ${a.id} ไปล่ากัน`, 0);
  const fixed = [...anchors.map((a) => a.plate), { left: 90, right: 130, top: 300, bottom: 340 }];
  const room = { fixed, avoid: [], unit: 1, outside: () => false };
  const boxes = paintSpeech(ctx, board, anchors, room, 1000, 0.016);
  assert.equal(boxes.length, 30);
  const hit = (a: { left: number; right: number; top: number; bottom: number }, b: typeof a): boolean => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  for (const [i, a] of boxes.entries()) {
    assert.ok(!fixed.some((f) => hit(a, f)), a.id);
    assert.ok(!boxes.slice(i + 1).some((b) => hit(a, b)), a.id);
  }
  const before = measured;
  paintSpeech(ctx, board, anchors, room, 1016, 0.016);
  assert.equal(measured, before, "เฟรมถัดไปไม่วัดข้อความใหม่");
});

test("เด้งเฉพาะแชตโลก · ปาร์ตี้ กระซิบ ข้อความซ้ำ และคนที่บล็อกไม่เด้ง · บล็อกแล้วกล่องที่ค้างหาย", () => {
  const on = new Map<string, (e: never) => void>();
  const link = { status: "connected", on: (k: string, f: (e: never) => void) => (on.set(k, f), () => undefined), sendChat: () => true, sendChatSync: () => true } as unknown as GameLink;
  const seen = new Set<string>();
  const panel = { bind: () => undefined, setBlocked: () => undefined, add: (l: { chat: ChatEvent }) => !seen.has(l.chat.id) && !!seen.add(l.chat.id) } as unknown as ChatPanel;
  const said: Array<[string, string | undefined]> = [];
  new ChatControl({ link, panel, newRequestId: () => "r", notice: () => undefined, selfId: () => "me", bubble: (id, t) => said.push([id, t]) });
  const chat = (id: string, channel: ChatEvent["channel"], fromId: string): void => on.get("chat")!({ id, channel, fromId, fromName: fromId, text: `t${id}`, at: 0 } as never);
  chat("1", "world", "me");
  chat("2", "world", "p2");
  chat("2", "world", "p2");
  chat("3", "party", "p2");
  chat("4", "whisper", "p2");
  assert.deepEqual(said, [["me", "t1"], ["p2", "t2"]]);
  on.get("chatBlocks")!({ blocked: [{ playerId: "p2", name: "p2" }] } as never);
  assert.deepEqual(said.at(-1), ["p2", undefined]);
  chat("5", "world", "p2");
  assert.equal(said.length, 3);
});

test("(G8.39) พิมพ์จำนวน: เฉพาะตัวเลข เลขไทยได้ อยู่ใน 1 ถึงที่ซื้อไหว", () => {
  assert.equal(qtyDigits("1e-2.5"), "125");
  assert.equal(qtyDigits("๑๐๐"), "100");
  assert.equal(qtyDigits("007"), "7");
  assert.equal(qtyDigits("abc"), "");
  assert.equal(qtyOf("100", 9999), 100);
  assert.equal(qtyOf("250", 42), 42);
  assert.equal(qtyOf("", 42), 1);
  assert.equal(qtyOf("0", 42), 1);
  assert.equal(qtyOf("5", 0), 1);
  assert.equal(payable(9999, 12, 1300), 108);
  assert.equal(payable(20, 12, 1300), 20);
  assert.equal(payable(9999, 12, 3), 1);
  assert.equal(payable(50, 12, undefined), 50);
});

test("ที่วางกล่อง: เหนือชื่อก่อน · มีชื่อคนอื่นอยู่เหนือ = ไปข้างชื่อ (ไม่ลอยเหนือชื่อคนอื่น) · ขอบจอ/HUD บังก็หลบ · ไม่สลับข้างไปมา", () => {
  const plate = { left: 100, right: 200, top: 100, bottom: 138 };
  const want = { plate, width: 120, height: 40, tail: 9 };
  const free = placeBubble(want, [plate], [], 3);
  assert.equal(free.side, "above");
  assert.ok(free.box.bottom <= plate.top);
  const other = { left: 100, right: 200, top: 58, bottom: 96 };
  const side = placeBubble(want, [plate, other], [], 3);
  assert.equal(side.side, "right");
  assert.ok(side.box.left >= plate.right && side.box.bottom === plate.bottom, "ระดับเดียวกับชื่อคนพูด");
  assert.equal(placeBubble(want, [plate, other], [{ left: 210, right: 900, top: 0, bottom: 300 }], 3).side, "left");
  assert.equal(placeBubble(want, [plate], [{ left: -900, right: 900, top: -900, bottom: 80 }], 3).side, "right", "ชิดขอบบนจอ");
  assert.equal(placeBubble({ ...want, before: "left" }, [plate, other], [], 3).side, "left");
});
