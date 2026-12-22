// ปุ่มส่งความเห็น ฝั่งเครื่องผู้เล่น (G17.32 · แชมป์ ทีม G 22 ธ.ค. 2026)
// ส่งแค่ชนิด + ข้อความ · รอคำตอบที่รหัสตรงกัน · ไม่ได้ต่อ/ไม่ตอบ = บอกให้กดส่งใหม่ (รหัสเดิม) · ข้อความผู้เล่นไม่ผ่าน HTML
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { C2S, S2C, type FeedbackResult, type FeedbackSendMessage } from "@upclass/shared";
import { FEEDBACK_OPEN_EVENT, FEEDBACK_TEXT, feedbackFailText, newFeedbackRequestId, sendFeedback } from "../src/logic/feedback-send.ts";
import type { LinkEvents } from "../src/net/link.ts";

function fakeLink(opts: { connected?: boolean; answer?: (m: FeedbackSendMessage) => FeedbackResult | undefined } = {}) {
  const sent: FeedbackSendMessage[] = [];
  const listeners = new Set<LinkEvents["feedbackResult"]>();
  const link = {
    sendFeedback(msg: FeedbackSendMessage) {
      if (opts.connected === false) return false;
      sent.push(msg);
      const r = opts.answer?.(msg);
      // คำตอบของคนอื่นมาก่อน (รหัสไม่ตรง) แล้วค่อยของเรา
      if (r) queueMicrotask(() => { for (const l of listeners) l({ requestId: "other", ok: false, reason: "empty" }); for (const l of listeners) l(r); });
      return true;
    },
    on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]) {
      assert.equal(event, "feedbackResult");
      listeners.add(cb as LinkEvents["feedbackResult"]);
      return () => listeners.delete(cb as LinkEvents["feedbackResult"]);
    },
  };
  return { link, sent, listeners };
}

test("ส่งแค่ requestId ชนิด ข้อความ แล้วรอคำตอบที่รหัสตรงกัน · เลิกฟังหลังได้คำตอบ", async () => {
  const f = fakeLink({ answer: (m) => ({ requestId: m.requestId, ok: true }) });
  const msg = { requestId: "abc", kind: "idea" as const, text: "อยากได้ปุ่มนั่ง" };
  const r = await sendFeedback(msg, f.link);
  assert.deepEqual(r, { requestId: "abc", ok: true });
  assert.deepEqual(f.sent, [msg]);
  assert.deepEqual(Object.keys(f.sent[0]!).sort(), ["kind", "requestId", "text"]);
  assert.equal(f.listeners.size, 0);
});

test("ไม่ได้ต่อ = offline ทันที · เซิร์ฟเวอร์ไม่ตอบ = timeout · ไม่มีตัวต่อ = offline", async () => {
  const msg = { requestId: "r1", kind: "bug" as const, text: "ค้าง" };
  assert.equal((await sendFeedback(msg, fakeLink({ connected: false }).link)).reason, "offline");
  const quiet = fakeLink();
  assert.equal((await sendFeedback(msg, quiet.link, 20)).reason, "timeout");
  assert.equal(quiet.listeners.size, 0);
  assert.equal((await sendFeedback(msg, undefined)).reason, "offline");
});

test("ข้อความเหตุผลเป็นไทยสั้น ๆ · ส่งถี่บอกเวลารอ · ป้ายไทยมีอังกฤษคู่", () => {
  assert.equal(feedbackFailText({ requestId: "", ok: false, reason: "empty" }), "พิมพ์ข้อความก่อนส่ง");
  assert.match(feedbackFailText({ requestId: "", ok: false, reason: "too-long" }), /500/);
  assert.equal(feedbackFailText({ requestId: "", ok: false, reason: "rate-limited", retryAfterMs: 12_300 }), "ส่งถี่เกินไป ลองใหม่ในอีก 13 วินาที");
  assert.equal(feedbackFailText({ requestId: "", ok: false, reason: "rate-limited", retryAfterMs: 400_000 }), "ส่งถี่เกินไป ลองใหม่ในอีก 7 นาที");
  assert.match(feedbackFailText({ requestId: "", ok: false, reason: "timeout" }), /ไม่ส่งซ้ำ/);
  for (const reason of ["bad-request", "not-seated", "unavailable", "offline"] as const) assert.ok(feedbackFailText({ requestId: "", ok: false, reason }).length > 0);
  assert.equal(FEEDBACK_TEXT.thanks, "ส่งแล้ว ขอบคุณครับ");
  assert.deepEqual(Object.values(FEEDBACK_TEXT.kinds).map((k) => k.th), ["เจอปัญหา", "อยากให้ปรับ", "ชอบ"]);
  for (const k of Object.values(FEEDBACK_TEXT.kinds)) assert.match(k.en, /^[A-Za-z ]+$/);
  assert.notEqual(newFeedbackRequestId(), newFeedbackRequestId());
  assert.ok(newFeedbackRequestId().length <= 64);
});

test("หน้าต่าง: ข้อความผู้เล่นไม่ผ่าน HTML · คีย์ในหน้าต่างไม่ไปถึงเกม · ปุ่มเปิดอยู่ในหน้าตั้งค่า · ตัวต่อส่งชื่อข้อความที่ตกลงกัน", () => {
  const win = readFileSync(new URL("../src/ui/feedback-window.ts", import.meta.url), "utf8");
  assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write/.test(win), "ไม่มี HTML จากข้อความ");
  assert.match(win, /this\.root\.addEventListener\("keydown", \(e\) => \{[\s\S]{0,120}if \(e\.key !== "Escape"\) e\.stopPropagation\(\);/);
  assert.match(win, /this\.text\.maxLength = FEEDBACK_TEXT_MAX;/);
  const settings = readFileSync(new URL("../src/ui/hud-windows.ts", import.meta.url), "utf8");
  assert.match(settings, /window\.dispatchEvent\(new CustomEvent\(FEEDBACK_OPEN_EVENT, \{ detail: host \}\)\)/);
  assert.equal(FEEDBACK_OPEN_EVENT, "upclass:feedback-open");
  const start = readFileSync(new URL("../src/game-start.ts", import.meta.url), "utf8");
  assert.match(start, /installFeedbackWindow\(link\);/);
  const conn = readFileSync(new URL("../src/net/connection.ts", import.meta.url), "utf8");
  assert.match(conn, /this\.send\(C2S\.feedbackSend, msg\)/);
  assert.match(conn, /room\.onMessage\(S2C\.feedbackResult, \(e: FeedbackResult\) => this\.emitter\.emit\("feedbackResult", e\)\)/);
  assert.equal(C2S.feedbackSend, "feedbackSend");
  assert.equal(S2C.feedbackResult, "feedbackResult");
});
