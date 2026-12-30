// แชต A (G11.4 · G11.5) ฝั่งเครื่องเล่น: บันทึกแชต แท็บ ช่องส่ง IME และตัวต่อเซิร์ฟเวอร์ · เจ้าของไฟล์: แชมป์
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ChatBlockedPlayer, ChatEvent } from "@upclass/shared";
import { CHAT_TEXT, ChatLog, composerTarget, isImeEnter, SELF_COLOR, senderColor, senderLabel } from "../src/logic/chat-log.ts";
import { ChatControl } from "../src/scenes/chat-control.ts";
import type { GameLink, LinkEvents } from "../src/net/link.ts";
import type { ChatPanel, ChatPanelHooks } from "../src/ui/chat-panel.ts";
import type { ChatLine } from "../src/view/renderer.ts";

const ev = (id: string, channel: ChatEvent["channel"], fromId: string, fromName: string, text: string, extra: Partial<ChatEvent> = {}): ChatEvent => ({
  id,
  channel,
  fromId,
  fromName,
  text,
  at: Date.UTC(2026, 11, 16, 13, 5),
  ...extra,
});

test("บันทึกแชต: แยกแท็บตามช่อง · รหัสข้อความเดิมไม่ขึ้นซ้ำ · บล็อกแล้วซ่อนย้อนหลัง ปลดแล้วเห็นอีก", () => {
  const log = new ChatLog();
  assert.equal(log.add({ kind: "chat", text: "", chat: ev("m1", "world", "p2", "Rin", "สวัสดี") }), true);
  assert.equal(log.add({ kind: "chat", text: "", chat: ev("m1", "world", "p2", "Rin", "สวัสดี") }), false, "ส่งซ้ำหลังต่อใหม่ไม่ขึ้นสองบรรทัด");
  log.add({ kind: "chat", text: "", chat: ev("m2", "party", "p3", "Taro", "ไปบอสกัน") });
  log.add({ kind: "chat", text: "", chat: ev("m3", "whisper", "p1", "ฉัน", "ลับ ๆ", { toId: "p2", toName: "Rin" }) });
  log.add({ kind: "system", text: "เข้าสู่ ลานหญ้า" });
  assert.deepEqual(log.visible("all", 10).map((l) => l.chat?.id), ["m1", "m2", "m3"], "(G11.67) ทั้งหมด = คนคุยกันเท่านั้น");
  assert.deepEqual(log.visible("world", 10).map((l) => l.chat?.id), ["m1"]);
  assert.deepEqual(log.visible("party", 10).map((l) => l.chat?.id), ["m2"]);
  assert.deepEqual(log.visible("whisper", 10).map((l) => l.chat?.id), ["m3"]);
  assert.deepEqual(log.visible("system", 10).map((l) => l.text), ["เข้าสู่ ลานหญ้า"]);
  assert.deepEqual(log.visible("guild", 10), [], "กิลด์ยังไม่มี");
  log.setBlocked(["p3"]);
  assert.deepEqual(log.visible("all", 10).map((l) => l.chat?.id ?? l.kind), ["m1", "m3"]);
  log.setBlocked([]);
  assert.equal(log.visible("party", 10).length, 1);
  assert.deepEqual(log.lastWhisperPeer("p1"), { playerId: "p2", name: "Rin" }, "คนที่เรากระซิบไปหาล่าสุด");
  assert.equal(log.find("m2")?.fromName, "Taro");
});

test("บันทึกแชต: เก็บ 100 บรรทัดล่าสุด รหัสที่หลุดออกไปแล้วรับใหม่ได้", () => {
  const log = new ChatLog();
  for (let i = 0; i < 120; i++) log.add({ kind: "chat", text: "", chat: ev(`m${i}`, "world", "p2", "Rin", `ข้อ ${i}`) });
  assert.equal(log.size, 100);
  assert.equal(log.visible("all", 1)[0]?.text, "ข้อ 119");
  assert.equal(log.find("m0"), undefined);
});

test("(G11.67) ฟาร์มจนบรรทัดระบบเป็นร้อย: ข้อความคนคุยและคนที่กระซิบมายังอยู่ครบ · แท็บระบบมีทุกแบบที่ไม่ใช่คนพิมพ์", () => {
  const log = new ChatLog();
  log.add({ kind: "chat", text: "", chat: ev("m1", "world", "p2", "Rin", "สวัสดี") });
  log.add({ kind: "chat", text: "", chat: ev("m2", "whisper", "p2", "Rin", "มาไหม") });
  for (let i = 0; i < 300; i++) log.add({ kind: "combat", text: `EXP +${i}` });
  for (const kind of ["system", "loot", "trade"] as const) log.add({ kind, text: kind });
  assert.deepEqual(log.visible("all", 100).map((l) => l.chat?.id), ["m1", "m2"]);
  assert.deepEqual(log.lastWhisperPeer("p1"), { playerId: "p2", name: "Rin" });
  const system = log.visible("system", 1000);
  assert.equal(system.length, 100, "เก็บ 100 บรรทัดล่าสุด");
  assert.deepEqual(system.slice(-4).map((l) => l.kind), ["combat", "system", "loot", "trade"]);
  // กลับกัน: คุยกันยาวก็ไม่ดันบรรทัดระบบหาย
  for (let i = 0; i < 150; i++) log.add({ kind: "chat", text: "", chat: ev(`w${i}`, "world", "p3", "Taro", `ข้อ ${i}`) });
  assert.equal(log.visible("system", 1000).length, 100);
  assert.equal(log.add({ kind: "chat", text: "", chat: ev("m1", "world", "p2", "Rin", "สวัสดี") }), true, "รหัสที่หลุดจากประวัติแล้วรับใหม่ได้");
  assert.equal(log.add({ kind: "chat", text: "", chat: ev("w149", "world", "p3", "Taro", "ข้อ 149") }), false);
});

test("ชื่อผู้ส่ง: แสดง `ชื่อ:` โดยไม่แตะชื่อจริง · เราเป็นสีฟ้า คนเดิมได้สีเดิม", () => {
  assert.equal(senderLabel("ข้าว_เหนียว"), "ข้าว_เหนียว:");
  assert.equal(senderColor("p1", "p1"), SELF_COLOR);
  assert.equal(senderColor("p9", "p1"), senderColor("p9", undefined));
  assert.notEqual(senderColor("p9", "p1"), SELF_COLOR);
});

test("ช่องพิมพ์: แท็บกำหนดช่อง · ทั้งหมดใช้ช่องที่เลือก · กิลด์ปิดพร้อมเหตุผล · ส่วนตัวต้องมีผู้รับ", () => {
  assert.deepEqual(composerTarget("world", "party", undefined), { channel: "world", label: "โลก" });
  assert.deepEqual(composerTarget("all", "party", undefined), { channel: "party", label: "ปาร์ตี้" });
  assert.deepEqual(composerTarget("system", "world", undefined), { channel: "world", label: "โลก" });
  assert.deepEqual(composerTarget("guild", "world", undefined), { channel: "none", label: "กิลด์", reason: CHAT_TEXT.guildClosed });
  assert.equal(composerTarget("whisper", "world", undefined).channel, "none");
  assert.deepEqual(composerTarget("whisper", "world", { name: "Rin" }), { channel: "whisper", to: "Rin", label: "ถึง Rin" });
  assert.deepEqual(composerTarget("all", "whisper", { name: "Rin" }), { channel: "whisper", to: "Rin", label: "ถึง Rin" });
});

test("พิมพ์ไทย: Enter ระหว่างผสมตัวอักษรไม่ส่ง (isComposing · keyCode 229 · หลังจบผสมไม่ถึง 50 ms เฉพาะ Safari บนคอม)", () => {
  assert.equal(isImeEnter({ isComposing: true }, false, 1e9), true);
  assert.equal(isImeEnter({ keyCode: 229 }, false, 1e9), true);
  assert.equal(isImeEnter({}, true, 1e9), true);
  assert.equal(isImeEnter({ keyCode: 13 }, false, 10, true), true);
  assert.equal(isImeEnter({ keyCode: 13 }, false, 10), false, "(G11.58) แป้นมือถือจบผสมก่อน Enter แรกพอดี: ต้องส่ง");
  assert.equal(isImeEnter({ keyCode: 13, isComposing: false }, false, 500), false);
});

test("ข้อความแจ้งครบทุกเหตุที่เซิร์ฟเวอร์ปฏิเสธ", () => {
  for (const r of ["bad-request", "empty", "too-long", "rate-limited", "no-party", "guild-closed", "self", "target-unavailable", "you-blocked", "not-seated"] as const) {
    assert.ok(CHAT_TEXT.reasons[r], r);
  }
});

// ---------- ตัวต่อเซิร์ฟเวอร์ ----------

type Handlers = { [K in keyof LinkEvents]?: LinkEvents[K][] };

function fakeLink(status: string = "connected") {
  const handlers: Handlers = {};
  const sent: Array<[string, unknown]> = [];
  const link = {
    status,
    on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]) {
      ((handlers[event] ??= []) as LinkEvents[K][]).push(cb);
      return () => undefined;
    },
    sendChat(m: unknown) {
      sent.push(["chatSend", m]);
      return link.status === "connected";
    },
    sendChatBlock(m: unknown) {
      sent.push(["chatBlock", m]);
      return link.status === "connected";
    },
    sendChatReport(m: unknown) {
      sent.push(["chatReport", m]);
      return link.status === "connected";
    },
    sendChatSync() {
      sent.push(["chatSync", undefined]);
      return true;
    },
  };
  const emit = <K extends keyof LinkEvents>(event: K, ...args: Parameters<LinkEvents[K]>) => {
    for (const cb of handlers[event] ?? []) (cb as (...a: unknown[]) => void)(...args);
  };
  return { link: link as unknown as GameLink & { status: string }, raw: link, sent, emit };
}

function fakePanel() {
  const lines: ChatLine[] = [];
  let blocked: ChatBlockedPlayer[] = [];
  let hooks: ChatPanelHooks | undefined;
  const panel = {
    bind: (h: ChatPanelHooks | undefined) => (hooks = h),
    add: (l: ChatLine) => lines.push(l),
    setBlocked: (b: ChatBlockedPlayer[]) => (blocked = b),
    whisperTo: () => undefined,
  };
  return { panel: panel as unknown as ChatPanel, lines, blocked: () => blocked, hooks: () => hooks };
}

function setup(status: "connected" | "connecting" = "connected") {
  const L = fakeLink(status);
  const P = fakePanel();
  const notices: string[] = [];
  let n = 0;
  const control = new ChatControl({ link: L.link, panel: P.panel, newRequestId: () => `r${++n}`, notice: (t) => notices.push(t), selfId: () => "p1" });
  return { ...L, ...P, notices, control };
}

test("ส่งข้อความ: ส่งคำขอพร้อม requestId ไม่ขึ้นบรรทัดเอง · ขึ้นเมื่อเซิร์ฟเวอร์ส่ง chat มา · ปฏิเสธแล้วแจ้งเป็นไทย", () => {
  const t = setup();
  assert.deepEqual(t.sent[0], ["chatSync", undefined], "เข้าห้องแล้วขอรายชื่อบล็อก");
  assert.equal(t.hooks()!.send({ channel: "world" }, "สวัสดีครับ"), true);
  assert.deepEqual(t.sent[1], ["chatSend", { requestId: "r1", channel: "world", text: "สวัสดีครับ" }]);
  assert.equal(t.lines.length, 0, "ยังไม่ขึ้นจนกว่าเซิร์ฟเวอร์ยืนยัน");
  t.emit("chat", ev("m1", "world", "p1", "ฉัน", "สวัสดีครับ"));
  t.emit("chatResult", { requestId: "r1", ok: true, messageId: "m1" });
  assert.equal(t.lines.length, 1);
  assert.equal(t.control.pending, 0);
  t.hooks()!.send({ channel: "whisper", to: "Rin" }, "ไง");
  assert.deepEqual(t.sent.at(-1), ["chatSend", { requestId: "r2", channel: "whisper", text: "ไง", to: "Rin" }]);
  t.emit("chatResult", { requestId: "r2", ok: false, reason: "rate-limited", retryAfterMs: 1500 });
  assert.equal(t.notices.at(-1), `${CHAT_TEXT.reasons["rate-limited"]} (2 วินาที)`);
  t.emit("chatResult", { requestId: "r-unknown", ok: false, reason: "empty" });
  assert.equal(t.notices.length, 1, "คำตอบที่ไม่ใช่ของเราไม่แจ้ง");
});

test("หลุดระหว่างรอ: ต่อใหม่แล้วส่งรหัสเดิมซ้ำ (เซิร์ฟเวอร์ตอบผลเดิม ไม่ส่งข้อความซ้ำ) · ยังไม่เชื่อมต่อไม่ส่งและไม่ล้างช่องพิมพ์", () => {
  const t = setup();
  t.hooks()!.send({ channel: "party" }, "รอด้วย");
  t.raw.status = "reconnecting";
  t.emit("status", "reconnecting" as never);
  assert.equal(t.hooks()!.send({ channel: "party" }, "ตอนหลุด"), false);
  assert.equal(t.notices.at(-1), CHAT_TEXT.offline);
  t.raw.status = "connected";
  t.emit("status", "connected" as never);
  t.emit("reconnected"); // มาคู่กับ status: ทำครั้งเดียว
  const resent = t.sent.filter(([k, m]) => k === "chatSend" && (m as { requestId: string }).requestId === "r1");
  assert.equal(resent.length, 2, "ส่งรหัสเดิมซ้ำหนึ่งครั้ง");
  assert.equal(t.sent.filter(([k]) => k === "chatSync").length, 2);
  t.emit("chatResult", { requestId: "r1", ok: true, messageId: "m9" });
  t.emit("roomChanged");
  assert.equal(t.sent.filter(([k, m]) => k === "chatSend" && (m as { requestId: string }).requestId === "r1").length, 2, "ได้คำตอบแล้วไม่ส่งอีก");
});

test("บล็อก ปลดบล็อก รายงาน: รอเซิร์ฟเวอร์ยืนยันก่อนแจ้ง · รายชื่อบล็อกมาจากเซิร์ฟเวอร์", () => {
  const t = setup();
  t.hooks()!.block({ playerId: "p3", name: "Taro" }, true);
  assert.deepEqual(t.sent.at(-1), ["chatBlock", { requestId: "r1", playerId: "p3", block: true }]);
  assert.equal(t.notices.length, 0);
  t.emit("chatBlocks", { requestId: "r1", ok: true, blocked: [{ playerId: "p3", name: "Taro" }] });
  assert.deepEqual(t.blocked(), [{ playerId: "p3", name: "Taro" }]);
  assert.equal(t.notices.at(-1), CHAT_TEXT.blocked("Taro"));
  t.hooks()!.block({ playerId: "p3", name: "Taro" }, false);
  t.emit("chatBlocks", { requestId: "r2", ok: true, blocked: [] });
  assert.equal(t.notices.at(-1), CHAT_TEXT.unblocked("Taro"));
  t.emit("chatBlocks", { blocked: [{ playerId: "p4", name: "Mei" }] });
  assert.deepEqual(t.blocked(), [{ playerId: "p4", name: "Mei" }], "รายชื่อจาก chatSync");
  t.hooks()!.report("m7", "spam");
  assert.deepEqual(t.sent.at(-1), ["chatReport", { requestId: "r3", messageId: "m7", reason: "spam" }]);
  t.emit("chatReportResult", { requestId: "r3", ok: true });
  assert.equal(t.notices.at(-1), CHAT_TEXT.reported);
  t.hooks()!.report("m7", "spam");
  t.emit("chatReportResult", { requestId: "r4", ok: true, duplicate: true });
  assert.equal(t.notices.at(-1), CHAT_TEXT.reportedAgain);
});

test("ลิงก์ที่ไม่มีแชต (โหมดจำลองเก่า): แผงไม่ต่อ ช่องพิมพ์บอกว่ายังไม่เปิด", () => {
  const P = fakePanel();
  const link = { status: "connected", on: () => () => undefined } as unknown as GameLink;
  new ChatControl({ link, panel: P.panel, newRequestId: () => "r", notice: () => undefined, selfId: () => undefined });
  assert.equal(P.hooks(), undefined);
});
