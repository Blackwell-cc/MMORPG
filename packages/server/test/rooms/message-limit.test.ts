// (G18.74 แชมป์ 23 ธ.ค. 2026) ถังข้อความต่อผู้เล่น: เล่นปกติไม่โดนตัด ก้อนหลังเน็ตค้างไม่โดนตัด ส่งรัวโดนตัดในไม่ถึงวินาที
// ตัวเลขผู้เล่นสุจริตมาจากโค้ด client หลัง G12.18 (ดู coord ของ H: เดินไม่เกิน 1 ข้อความต่อ 50 ms + หยุดส่งทันที)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MESSAGE_LIMIT_DEFAULT,
  MessageBucket,
  attachMessageLimit,
  describeMessageLimit,
  messageLimitFromEnv,
  type MessageLimitRate,
} from "../../src/rooms/message-limit.ts";

/** ส่งตามเวลาที่ให้ (ms) คืนเวลาที่โดนตัด หรือ undefined = ไม่โดน */
function feed(limit: MessageLimitRate, times: readonly number[]): number | undefined {
  const b = new MessageBucket(limit, times[0] ?? 0);
  for (const t of times) if (!b.take(t)) return t;
  return undefined;
}

/**
 * เล่นปกติแบบหนักสุดที่ client ส่งได้ ที่ fps นี้ นาน seconds:
 * เดิน: ทิศใหม่ไม่ถี่กว่า 50 ms และหยุดส่งเฟรมถัดไป (กดสลับเดิน/หยุดทุกเฟรม = 34 ต่อวินาทีที่ 240 Hz)
 * อื่น ๆ รวม 16 ต่อวินาที: ตี/สกิล 3 · ยา 1 · ping 0.5 · เก็บของ 5 · กระเป๋า/ร้าน 5 · แชท 1 · AUTO 0.5
 */
function heavyPlay(fps: number, seconds: number, from = 0): number[] {
  const out: number[] = [];
  const frame = 1000 / fps;
  let lastMove = Number.NEGATIVE_INFINITY;
  let walking = false;
  let nextOther = from;
  for (let t = from; t < from + seconds * 1000; t += frame) {
    if (walking) {
      out.push(t); // หยุด: ส่งทันที
      walking = false;
    } else if (t - lastMove >= 50) {
      out.push(t);
      lastMove = t;
      walking = true;
    }
    while (nextOther <= t) {
      out.push(t);
      nextOther += 1000 / 16;
    }
  }
  return out;
}

const at = (t: number, n: number) => Array.from({ length: n }, () => t);

test("G18.74 heavy honest play at 60 and 240 Hz for 2 minutes is never cut", () => {
  for (const fps of [60, 144, 240]) {
    const times = heavyPlay(fps, 120);
    const perSec = times.length / 120;
    assert.ok(perSec > 40 && perSec < 60, `${fps} Hz: ${perSec.toFixed(1)}/s is the heavy honest rate`);
    assert.equal(feed(MESSAGE_LIMIT_DEFAULT, times), undefined, `${fps} Hz not cut`);
  }
});

test("G18.74 the largest honest burst after a stall is not cut, twice in a row", () => {
  // ค้าง 12 วินาทีแบบแย่สุดตามทฤษฎี (ทุกอย่างพร้อมกัน ทางขาขึ้นค้างแต่สถานะยังมา) ราว 600 · ค้าง 6 วินาทีราว 300
  const before = heavyPlay(240, 10);
  const times = [...before, ...at(22_000, 600), ...heavyPlay(240, 10, 22_001), ...at(38_000, 600), ...heavyPlay(240, 5, 38_001)];
  assert.equal(feed(MESSAGE_LIMIT_DEFAULT, times), undefined);
  // ก้อนเดียวใหญ่สุดที่ถังเต็มรับได้ = burst พอดี
  assert.equal(feed(MESSAGE_LIMIT_DEFAULT, at(5000, MESSAGE_LIMIT_DEFAULT.burst)), undefined);
  assert.equal(feed(MESSAGE_LIMIT_DEFAULT, at(5000, MESSAGE_LIMIT_DEFAULT.burst + 1)), 5000);
});

test("G18.74 a flood is cut within a second, faster floods sooner", () => {
  for (const [rate, within] of [[1500, 800], [2000, 560], [10_000, 110]] as const) {
    const times = Array.from({ length: rate * 3 }, (_, i) => (i * 1000) / rate);
    const cutAt = feed(MESSAGE_LIMIT_DEFAULT, times);
    assert.ok(cutAt !== undefined && cutAt <= within, `${rate}/s cut at ${cutAt} ms (expected <= ${within})`);
  }
  // ส่งต่อเนื่องเกิน 200 นิดเดียวก็โดนในที่สุด (ถังหมดช้า) · ที่ 200 พอดีไม่โดน
  assert.ok((feed(MESSAGE_LIMIT_DEFAULT, Array.from({ length: 300 * 20 }, (_, i) => (i * 1000) / 300)) ?? Infinity) < 11_000);
  assert.equal(feed(MESSAGE_LIMIT_DEFAULT, Array.from({ length: 200 * 60 }, (_, i) => (i * 1000) / 200)), undefined);
});

test("G18.74 UPCLASS_MESSAGE_LIMIT: unset = 200/s burst 1000, off, rate only, rate and burst, bad values stop the server", () => {
  assert.deepEqual(messageLimitFromEnv({}), { perSecond: 200, burst: 1000 });
  assert.deepEqual(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: "" }), MESSAGE_LIMIT_DEFAULT);
  assert.equal(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: "off" }), "off");
  assert.equal(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: " OFF " }), "off");
  assert.equal(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: "0" }), "off");
  assert.deepEqual(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: "400" }), { perSecond: 400, burst: 2000 });
  assert.deepEqual(messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: "300, 900" }), { perSecond: 300, burst: 900 });
  for (const bad of ["abc", "-5", "200,100", "1.5", "200,", "200/s"]) {
    assert.throws(() => messageLimitFromEnv({ UPCLASS_MESSAGE_LIMIT: bad }), /UPCLASS_MESSAGE_LIMIT/, bad);
  }
  assert.equal(describeMessageLimit(MESSAGE_LIMIT_DEFAULT), "200/s burst 1000");
});

test("G18.74 attachMessageLimit: passes messages through, cuts once with one log line, drops the rest, off adds nothing", () => {
  const seen: number[] = [];
  const room = { _onMessage(_c: unknown, b: Uint8Array) { seen.push(b[0]!); } };
  const lines: string[] = [];
  const left: number[] = [];
  const client = { sessionId: "s1", auth: { playerId: "p-1" }, leave: (code: number) => left.push(code), ref: { readyState: 1 } };
  let now = 0;
  attachMessageLimit(room, { limit: { perSecond: 10, burst: 3 }, mapId: "meadow-01", now: () => now, log: (l) => lines.push(l) });
  const send = (n: number) => (room as unknown as { _onMessage(c: unknown, b: Uint8Array): void })._onMessage(client, Uint8Array.of(n));
  for (let i = 1; i <= 3; i++) send(i);
  now = 100; // ไหลกลับ 1
  send(4);
  send(5); // ถังหมด: ตัด
  send(6);
  now = 5000;
  send(7); // ตัดแล้วไม่รับอีก แม้ถังจะเต็มแล้ว
  assert.deepEqual(seen, [1, 2, 3, 4]);
  assert.deepEqual(left, [4002]);
  assert.equal(lines.length, 1);
  assert.match(lines[0]!, /^\[message-limit\] cut player=p-1 map=meadow-01 count=5\/1s limit=10\/s burst 3$/);

  const plain = { _onMessage(_c: unknown, _b: Uint8Array) { seen.push(-1); } };
  const original = plain._onMessage;
  attachMessageLimit(plain, { limit: "off", mapId: "town-01", log: () => {} });
  assert.equal(plain._onMessage, original, "off leaves Colyseus' handler as it is");
  assert.throws(() => attachMessageLimit({}, { limit: MESSAGE_LIMIT_DEFAULT, mapId: "x", log: () => {} }), /_onMessage not found/);
});
