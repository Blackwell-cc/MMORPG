// G11.4 / G11.5 แชต ฝั่งบริการ (แชมป์ 16 ธ.ค. 2026) · ห้องปลอมไม่มีเครือข่าย
// ผู้ส่งจากที่นั่ง · ช่องโลก ปาร์ตี้ กิลด์ กระซิบ · ส่งซ้ำรหัสเดิม · อัตราส่ง · บล็อก/ปลดบล็อก · รายงานอ้างข้อความเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { S2C, type ChatBlocksEvent, type ChatEvent, type ChatReportResult, type ChatResult } from "@upclass/shared";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { ChatService, logChatReport, type ChatReportRecord, type ChatRoomLink, type ChatSeat } from "../../src/chat/chat-service.ts";
import { enableBetaLog } from "../../src/beta/log.ts";

interface Sent {
  sessionId: string;
  type: string;
  payload: unknown;
}

function fakeRoom(roomId: string, seats: ChatSeat[]) {
  const sent: Sent[] = [];
  const link: ChatRoomLink = {
    roomId,
    seats: () => seats,
    send: (sessionId, type, payload) => sent.push({ sessionId, type, payload }),
  };
  const got = <T>(sessionId: string, type: string) => sent.filter((s) => s.sessionId === sessionId && s.type === type).map((s) => s.payload as T);
  return { link, seats, sent, chats: (sid: string) => got<ChatEvent>(sid, S2C.chat), results: (sid: string) => got<ChatResult>(sid, S2C.chatResult), blocks: (sid: string) => got<ChatBlocksEvent>(sid, S2C.chatBlocks), reports: (sid: string) => got<ChatReportResult>(sid, S2C.chatReportResult) };
}

const seat = (sessionId: string, playerId: string, name: string, disconnected = false): ChatSeat => ({ sessionId, playerId, name, disconnected });

function setup(opts: { party?: Record<string, string>; reports?: ChatReportRecord[]; now?: { t: number } } = {}) {
  const clock = opts.now ?? { t: 1_000_000 };
  const service = new ChatService({
    now: () => clock.t,
    party: { partyIdOf: (id) => opts.party?.[id] },
    logReport: (r) => opts.reports?.push(r),
  });
  const town = fakeRoom("town", [seat("sa", "pA", "Aster"), seat("sb", "pB", "ใบไม้"), seat("sz", "pZ", "หลุดอยู่", true)]);
  const field = fakeRoom("field", [seat("sc", "pC", "Rin")]);
  service.addRoom(town.link);
  service.addRoom(field.link);
  return { service, town, field, clock };
}

test("ช่องโลก: ทุกคนที่ออนไลน์ทุกห้องได้ รวมผู้ส่ง · ชื่อและรหัสจากที่นั่ง ไม่ใช่จากข้อความ · คนหลุดไม่ได้", () => {
  const { service, town, field } = setup();
  service.handleSend(town.link, "sa", { requestId: "r1", channel: "world", text: "  สวัสดี​ ทุกคน  ", fromName: "ปลอม" });
  const [res] = town.results("sa");
  assert.equal(res?.ok, true);
  const got = [...town.chats("sa"), ...town.chats("sb"), ...field.chats("sc")];
  assert.equal(got.length, 3);
  for (const e of got) assert.deepEqual({ ...e, at: 0 }, { id: res!.messageId, channel: "world", fromId: "pA", fromName: "Aster", text: "สวัสดี ทุกคน", at: 0 });
  assert.equal(town.chats("sz").length, 0);
});

test("ส่งรหัสเดิมซ้ำ (ต่อใหม่) = คำตอบเดิม คนอื่นไม่ได้ซ้ำ · คนส่งได้ข้อความเดิมคืน (รหัสเดิม) เผื่อหลุดก่อนได้รับ", () => {
  const { service, town } = setup();
  service.handleSend(town.link, "sa", { requestId: "dup", channel: "world", text: "ครั้งเดียว" });
  service.handleSend(town.link, "sa", { requestId: "dup", channel: "world", text: "ครั้งเดียว" });
  assert.equal(town.chats("sb").length, 1);
  const [a, b] = town.results("sa");
  assert.deepEqual(a, b);
  const mine = town.chats("sa");
  assert.equal(mine.length, 2, "ข้อความเดิมส่งคืนคนส่งอีกครั้ง");
  assert.equal(mine[0]!.id, mine[1]!.id);
  assert.equal(mine[1]!.id, a!.messageId);
  // ถูกปฏิเสธแล้วส่งรหัสเดิม: ไม่มีข้อความคืน
  service.handleSend(town.link, "sa", { requestId: "bad", channel: "world", text: "   " });
  service.handleSend(town.link, "sa", { requestId: "bad", channel: "world", text: "   " });
  assert.equal(town.chats("sa").length, 2);
});

test("ข้อความว่าง ยาวเกิน รูปผิด กิลด์ปิด", () => {
  const { service, town } = setup();
  const send = (requestId: string, m: object) => {
    service.handleSend(town.link, "sa", { requestId, ...m });
    return town.results("sa").at(-1);
  };
  assert.equal(send("e", { channel: "world", text: " \n " })?.reason, "empty");
  assert.equal(send("l", { channel: "world", text: "ก".repeat(121) })?.reason, "too-long");
  assert.equal(send("ok120", { channel: "world", text: "ก".repeat(120) })?.ok, true);
  assert.equal(send("b", { channel: "shout", text: "x" })?.reason, "bad-request");
  assert.equal(send("g", { channel: "guild", text: "สวัสดีกิลด์" })?.reason, "guild-closed");
  service.handleSend(town.link, "sa", "not an object");
  assert.deepEqual(town.results("sa").at(-1), { requestId: "", ok: false, reason: "bad-request" });
});

test("ช่องปาร์ตี้: เฉพาะสมาชิกปาร์ตี้เดียวกันทุกห้อง · ไม่มีปาร์ตี้ = no-party ไม่ส่งไปช่องอื่น", () => {
  const party = { pA: "t1", pC: "t1" } as Record<string, string>;
  const { service, town, field } = setup({ party });
  service.handleSend(town.link, "sa", { requestId: "p1", channel: "party", text: "ไปบอสกัน" });
  assert.equal(town.chats("sa").length, 1);
  assert.equal(field.chats("sc").length, 1);
  assert.equal(town.chats("sb").length, 0);
  service.handleSend(town.link, "sb", { requestId: "p2", channel: "party", text: "ฉันด้วย" });
  assert.deepEqual(town.results("sb").at(-1), { requestId: "p2", ok: false, reason: "no-party" });
  assert.equal(field.chats("sc").length, 1);
  // ออกจากปาร์ตี้ระหว่างพิมพ์: ส่งไม่ได้ ไม่หลุดไปช่องโลก
  delete party.pA;
  service.handleSend(town.link, "sa", { requestId: "p3", channel: "party", text: "ยังอยู่ไหม" });
  assert.equal(town.results("sa").at(-1)?.reason, "no-party");
  assert.equal(town.chats("sb").length, 0);
});

test("กระซิบ: ถึงผู้รับข้ามห้อง (ชื่อไม่สนตัวพิมพ์) และผู้ส่งเท่านั้น · หาตัวเอง = self · ไม่ออนไลน์ = target-unavailable", () => {
  const { service, town, field } = setup();
  service.handleSend(town.link, "sa", { requestId: "w1", channel: "whisper", to: "  rin ", text: "มียาไหม" });
  const [toRin] = field.chats("sc");
  assert.equal(toRin?.channel, "whisper");
  assert.equal(toRin?.toId, "pC");
  assert.equal(toRin?.toName, "Rin");
  assert.equal(town.chats("sa").length, 1);
  assert.equal(town.chats("sb").length, 0);
  service.handleSend(town.link, "sa", { requestId: "w2", channel: "whisper", to: "aster", text: "x" });
  assert.equal(town.results("sa").at(-1)?.reason, "self");
  service.handleSend(town.link, "sa", { requestId: "w3", channel: "whisper", to: "หลุดอยู่", text: "x" });
  assert.equal(town.results("sa").at(-1)?.reason, "target-unavailable");
  service.handleSend(town.link, "sa", { requestId: "w4", channel: "whisper", text: "ไม่มีผู้รับ" });
  assert.equal(town.results("sa").at(-1)?.reason, "bad-request");
});

test("อัตราส่ง: 5 ข้อความต่อ 10 วินาที ห่างกัน 0.4 วินาที · ปฏิเสธบอกเวลารอ และรหัสเดิมลองใหม่ได้", () => {
  const { service, town, clock } = setup();
  const send = (id: string) => {
    service.handleSend(town.link, "sa", { requestId: id, channel: "world", text: id });
    return town.results("sa").at(-1)!;
  };
  assert.equal(send("a").ok, true);
  const fast = send("b");
  assert.equal(fast.reason, "rate-limited");
  assert.equal(fast.retryAfterMs, 400);
  for (const id of ["b", "c", "d", "e"]) {
    clock.t += 500;
    assert.equal(send(id).ok, true, id);
  }
  clock.t += 500;
  const full = send("f");
  assert.equal(full.reason, "rate-limited");
  assert.equal(full.retryAfterMs, 10_000 - 2500);
  clock.t += 7500;
  assert.equal(send("f").ok, true);
  assert.equal(town.chats("sb").length, 6);
});

test("บล็อก: ไม่ได้รับข้อความของคนที่บล็อกทุกช่อง · กระซิบหาคนที่บล็อกเรา = target-unavailable · หาคนที่เราบล็อก = you-blocked · ปลดแล้วกลับมา", () => {
  const { service, town, field, clock } = setup({ party: { pB: "t", pC: "t" } });
  const tick = () => (clock.t += 1000);
  service.handleBlock(field.link, "sc", { requestId: "k1", playerId: "pB", block: true });
  assert.deepEqual(field.blocks("sc").at(-1), { requestId: "k1", ok: true, blocked: [{ playerId: "pB", name: "ใบไม้" }] });
  service.handleSend(town.link, "sb", { requestId: "s1", channel: "world", text: "ขายของ" });
  tick();
  service.handleSend(town.link, "sb", { requestId: "s2", channel: "party", text: "ปาร์ตี้" });
  assert.equal(town.results("sb").at(-1)?.ok, true, "ส่งปาร์ตี้ได้ แต่ Rin ไม่ได้รับ");
  tick();
  service.handleSend(town.link, "sb", { requestId: "s3", channel: "whisper", to: "Rin", text: "นี่" });
  assert.equal(field.chats("sc").length, 0);
  assert.equal(town.results("sb").at(-1)?.reason, "target-unavailable");
  assert.equal(town.chats("sa").length, 1, "คนอื่นยังเห็นช่องโลก");
  service.handleSend(field.link, "sc", { requestId: "s4", channel: "whisper", to: "ใบไม้", text: "x" });
  assert.equal(field.results("sc").at(-1)?.reason, "you-blocked");
  service.handleBlock(field.link, "sc", { requestId: "k2", playerId: "pB", block: false });
  assert.deepEqual(field.blocks("sc").at(-1)?.blocked, []);
  tick();
  service.handleSend(town.link, "sb", { requestId: "s5", channel: "world", text: "กลับมาแล้ว" });
  assert.equal(field.chats("sc").length, 1);
});

test("บล็อก: ตัวเอง = self · รหัสที่ไม่รู้จัก = unknown-player · ขอรายชื่อ (sync) ได้รายการปัจจุบัน ชื่อตามที่นั่งตอนนี้", () => {
  const { service, town } = setup();
  service.handleBlock(town.link, "sa", { requestId: "x", playerId: "pA", block: true });
  assert.equal(town.blocks("sa").at(-1)?.reason, "self");
  service.handleBlock(town.link, "sa", { requestId: "y", playerId: "nobody", block: true });
  assert.equal(town.blocks("sa").at(-1)?.reason, "unknown-player");
  service.handleBlock(town.link, "sa", { requestId: "z", playerId: "pC", block: true });
  service.handleSync(town.link, "sa");
  assert.deepEqual(town.blocks("sa").at(-1), { blocked: [{ playerId: "pC", name: "Rin" }] });
});

test("รายงาน: อ้างข้อความที่เซิร์ฟเวอร์เก็บ (ไม่เชื่อข้อความจากผู้รายงาน) · ซ้ำ = duplicate บันทึกครั้งเดียว · ข้อความตัวเองหรือที่ไม่ได้รับ = ปฏิเสธ", () => {
  const reports: ChatReportRecord[] = [];
  const { service, town, field } = setup({ reports });
  service.handleSend(town.link, "sb", { requestId: "m1", channel: "world", text: "รับซื้อวุ้น!!!" });
  const id = town.results("sb").at(-1)!.messageId!;
  service.handleReport(field.link, "sc", { requestId: "q1", messageId: id, reason: "spam", text: "แก้ข้อความ" });
  assert.deepEqual(field.reports("sc").at(-1), { requestId: "q1", ok: true });
  assert.equal(reports.length, 1);
  assert.equal(reports[0]!.text, "รับซื้อวุ้น!!!");
  assert.equal(reports[0]!.fromId, "pB");
  assert.equal(reports[0]!.reporterId, "pC");
  service.handleReport(field.link, "sc", { requestId: "q2", messageId: id, reason: "spam" });
  assert.deepEqual(field.reports("sc").at(-1), { requestId: "q2", ok: true, duplicate: true });
  assert.equal(reports.length, 1);
  service.handleReport(town.link, "sb", { requestId: "q3", messageId: id, reason: "spam" });
  assert.equal(town.reports("sb").at(-1)?.reason, "own-message");
  service.handleSend(town.link, "sa", { requestId: "w", channel: "whisper", to: "ใบไม้", text: "ลับ" });
  const secret = town.results("sa").at(-1)!.messageId!;
  service.handleReport(field.link, "sc", { requestId: "q4", messageId: secret, reason: "abuse" });
  assert.equal(field.reports("sc").at(-1)?.reason, "unknown-message", "ไม่ได้รับกระซิบนั้น รายงานไม่ได้");
  service.handleReport(field.link, "sc", { requestId: "q5", messageId: id, reason: "hate" });
  assert.equal(field.reports("sc").at(-1)?.reason, "bad-request");
});

test("ผู้ส่งที่หลุดหรือไม่มีที่นั่ง = not-seated · ห้องที่ถอดออกไม่ได้รับ", () => {
  const { service, town, field } = setup();
  service.handleSend(town.link, "sz", { requestId: "h", channel: "world", text: "x" });
  assert.equal(town.results("sz").at(-1)?.reason, "not-seated");
  service.removeRoom(field.link);
  service.handleSend(town.link, "sa", { requestId: "after", channel: "world", text: "y" });
  assert.equal(field.chats("sc").length, 0);
});

test("isBlocked(viewer, target) สำหรับทีม E: ทิศทางเดียว ปลดแล้วเป็น false", () => {
  const { service, town } = setup();
  service.handleBlock(town.link, "sa", { requestId: "k1", playerId: "pB", block: true });
  assert.equal(service.isBlocked("pA", "pB"), true);
  assert.equal(service.isBlocked("pB", "pA"), false);
  service.handleBlock(town.link, "sa", { requestId: "k2", playerId: "pB", block: false });
  assert.equal(service.isBlocked("pA", "pB"), false);
});

test("logChatReport: โหมด beta เขียน JSON ผ่าน betaLog ครั้งเดียว · dev เขียน [chat-report]", (t) => {
  const record = { at: 1, reporterId: "pA", reporterName: "Mali", reason: "spam", messageId: "m1", channel: "world", fromId: "pB", fromName: "Rin", text: "ขายของ", sentAt: 0 } as const;
  const lines: string[] = [];
  enableBetaLog((line) => lines.push(line));
  const logged = t.mock.method(console, "log", () => {});
  try {
    logChatReport(record as ChatReportRecord);
    assert.equal(lines.length, 1);
    const out = JSON.parse(lines[0]!);
    assert.equal(out.ev, "chat-report");
    assert.equal(out.reporterName, "Mali");
    assert.equal(out.text, "ขายของ");
    assert.equal(logged.mock.callCount(), 0);
  } finally {
    enableBetaLog(null);
  }
  logChatReport(record as ChatReportRecord);
  assert.equal(lines.length, 1, "ปิด beta แล้วไม่เขียนผ่าน betaLog");
  assert.equal(logged.mock.callCount(), 1);
  assert.match(String(logged.mock.calls[0]!.arguments[0]), /^\[chat-report\] \{/);
});

test("ChatRate แยกตามผู้เล่น", () => {
  const r = new ChatRate(2, 1000, 0);
  assert.equal(r.take(0).ok, true);
  assert.equal(r.take(1).ok, true);
  assert.deepEqual(r.take(2), { ok: false, retryAfterMs: 998 });
  assert.equal(r.take(1000).ok, true);
});
