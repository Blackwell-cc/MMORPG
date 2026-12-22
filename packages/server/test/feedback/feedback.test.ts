// ปุ่มส่งความเห็นในเกม (G17.32 · แชมป์ ทีม G 22 ธ.ค. 2026)
// บริการ: เซิร์ฟเวอร์เติมบริบทเอง · ข้อความว่าง/ยาวเกิน · อัตราส่ง · รหัสคำขอเดิมนับครั้งเดียว · ข้อความอันตรายเก็บเป็นข้อความดิบ · ไม่มีข้อมูลส่วนตัว
// ที่เก็บ: ไฟล์บรรทัด JSON แยกจากเซฟ · คำสั่งอ่าน npm run beta:feedback
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { C2S, FEEDBACK_TEXT_MAX, S2C, checkFeedbackText, normalizeFeedbackText, type FeedbackResult } from "@upclass/shared";
import { ChatRate } from "@upclass/shared/rules/chat.ts";
import { attachFeedbackRoom, feedbackSeatOf, type FeedbackHostRoom } from "../../src/feedback/feedback-room.ts";
import {
  FeedbackFile,
  FeedbackService,
  feedbackFilePath,
  gameVersion,
  type FeedbackEntry,
  type FeedbackSeat,
  type FeedbackStore,
} from "../../src/feedback/feedback-service.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

const SEAT: FeedbackSeat = { playerId: "8f1c0d2e-uuid", name: "เลเวลอัป", classId: "warrior", level: 7, mapId: "meadow-01", x: 1234.6, y: 567.2 };

function memoryStore(): FeedbackStore & { entries: FeedbackEntry[] } {
  const entries: FeedbackEntry[] = [];
  return { entries, append: async (e) => void entries.push(e) };
}

function service(opts: { store?: FeedbackStore; clock?: { t: number } } = {}) {
  const store = opts.store ?? memoryStore();
  const clock = opts.clock ?? { t: Date.UTC(2026, 11, 22, 14, 0, 0) };
  const svc = new FeedbackService({ now: () => clock.t, store: () => store, version: () => "abc1234" });
  const replies: FeedbackResult[] = [];
  // seat: ไม่ใส่ = SEAT · null = ไม่มีที่นั่ง
  const send = (raw: unknown, seat: FeedbackSeat | null = SEAT) => svc.handle(seat ?? undefined, raw, (r) => replies.push(r));
  return { svc, store, clock, replies, send };
}

let n = 0;
const req = (text: string, kind = "bug", extra: Record<string, unknown> = {}) => ({ requestId: `r${++n}`, kind, text, ...extra });

test("รับความเห็น: เซิร์ฟเวอร์เติมเวลา ชื่อ อาชีพ เลเวล แมพ ตำแหน่ง รุ่นเกมเอง ไม่เชื่อค่าที่เครื่องส่งมา", async () => {
  const { store, send } = service();
  const r = await send(req("  ตีสไลม์แล้ว\r\nเกมค้าง  ", "bug", { name: "ปลอมชื่อ", level: 99, mapId: "town-01", email: "a@b.c", ip: "1.2.3.4", inviteCode: "UPC-AAAA" }));
  assert.equal(r.ok, true);
  const mem = store as ReturnType<typeof memoryStore>;
  assert.equal(mem.entries.length, 1);
  assert.deepEqual(mem.entries[0], {
    t: "2026-12-22T14:00:00.000Z",
    kind: "bug",
    text: "ตีสไลม์แล้ว\nเกมค้าง",
    playerId: SEAT.playerId,
    name: "เลเวลอัป",
    class: "warrior",
    level: 7,
    map: "meadow-01",
    x: 1235,
    y: 567,
    version: "abc1234",
  });
  // ข้อมูลส่วนตัวไม่มีช่องให้หลุด
  const line = JSON.stringify(mem.entries[0]);
  for (const secret of ["a@b.c", "1.2.3.4", "UPC-AAAA", "ปลอมชื่อ", "playerKey", "inviteCode", "email"]) assert.ok(!line.includes(secret), secret);
});

test("ข้อความว่างหรือเกิน 500 ตัวถูกปฏิเสธ · 500 ตัวพอดี (นับสระวรรณยุกต์แยกตัว) ผ่าน", async () => {
  const { store, send } = service();
  assert.equal((await send(req(""))).reason, "empty");
  assert.equal((await send(req("   \n\n\t  \u200b"))).reason, "empty");
  const thai = "ก่".repeat(FEEDBACK_TEXT_MAX / 2); // 500 code point
  assert.equal((await send(req(thai + "า"))).reason, "too-long");
  assert.equal((await send(req(thai))).ok, true);
  assert.equal((store as ReturnType<typeof memoryStore>).entries.length, 1);
  // ข้อความดิบใหญ่ผิดปกติ = รูปผิด ไม่ต้องอ่าน
  assert.equal((await send(req("x".repeat(4001)))).reason, "bad-request");
});

test("ส่งถี่: ห่างกันน้อยกว่า 15 วินาที หรือเกิน 5 ครั้งใน 10 นาที = rate-limited พร้อมเวลารอ · คนอื่นไม่โดนด้วย", async () => {
  const { store, clock, send } = service();
  assert.equal((await send(req("หนึ่ง"))).ok, true);
  const fast = await send(req("สอง"));
  assert.equal(fast.reason, "rate-limited");
  assert.ok(fast.retryAfterMs! > 0 && fast.retryAfterMs! <= 15_000);
  assert.equal((await send(req("ของอีกคน"), { ...SEAT, playerId: "other-uuid", name: "อีกคน" })).ok, true);
  for (let i = 0; i < 4; i++) {
    clock.t += 15_000;
    assert.equal((await send(req(`ครั้งที่ ${i + 2}`))).ok, true);
  }
  clock.t += 15_000;
  const burst = await send(req("ครั้งที่ 6"));
  assert.equal(burst.reason, "rate-limited");
  assert.ok(burst.retryAfterMs! > 15_000);
  assert.equal((store as ReturnType<typeof memoryStore>).entries.length, 6);
  // ข้อความว่างไม่กินโควตา
  clock.t += 10 * 60_000;
  assert.equal((await send(req(" "))).reason, "empty");
  assert.equal((await send(req("หลังรอ"))).ok, true);
});

test("รหัสคำขอเดิมส่งซ้ำ (ทีละครั้งหรือพร้อมกัน) เก็บครั้งเดียว ได้ ok พร้อม duplicate และไม่กินโควตา", async () => {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  const entries: FeedbackEntry[] = [];
  const slow: FeedbackStore = { append: async (e) => { await gate; entries.push(e); } };
  const { send, replies, clock } = service({ store: slow });
  const msg = req("กดรัว");
  const a = send(msg);
  const b = send({ ...msg });
  release();
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(entries.length, 1);
  assert.deepEqual(ra, { requestId: msg.requestId, ok: true });
  assert.deepEqual(rb, { requestId: msg.requestId, ok: true, duplicate: true });
  const again = await send({ ...msg });
  assert.deepEqual(again, { requestId: msg.requestId, ok: true, duplicate: true });
  assert.equal(entries.length, 1);
  assert.equal(replies.length, 3);
  // ส่งซ้ำไม่นับเป็นครั้งใหม่: ครั้งใหม่จริงยังติดแค่ระยะห่าง 15 วินาทีจากครั้งแรก
  clock.t += 15_000;
  assert.equal((await send(req("ครั้งที่สอง"))).ok, true);
  // ถูกปฏิเสธเพราะข้อความผิด: รหัสเดิมได้ผลเดิม
  const bad = req("");
  assert.equal((await send(bad)).reason, "empty");
  assert.equal((await send({ ...bad, text: "แก้แล้ว" })).reason, "empty");
});

test("ข้อความอันตรายเก็บเป็นข้อความดิบ: แท็ก HTML อยู่ครบ ตัวมองไม่เห็นและตัวกลับทิศถูกลบ", async () => {
  const { store, send } = service();
  const nasty = "<img src=x onerror=alert(1)><script>alert(2)</script>\u202eabc\u200b\u0007\u001b[2J & \"q\"";
  assert.equal((await send(req(nasty, "idea"))).ok, true);
  const text = (store as ReturnType<typeof memoryStore>).entries[0]!.text;
  assert.equal(text, "<img src=x onerror=alert(1)><script>alert(2)</script>abc[2J & \"q\"");
  assert.equal(normalizeFeedbackText("a\n\n\n\nb  c\u00a0 d"), "a\n\nb c d");
  assert.deepEqual(checkFeedbackText("  "), { ok: false, reason: "empty" });
});

test("คำขอผิดรูปหรือคนส่งไม่มีที่นั่ง = ปฏิเสธ ไม่เก็บ", async () => {
  const { store, send } = service();
  assert.equal((await send(null)).reason, "bad-request");
  assert.equal((await send("text")).reason, "bad-request");
  assert.deepEqual(await send({ requestId: "x1", kind: "hate", text: "ไม่มีชนิดนี้" }), { requestId: "x1", ok: false, reason: "bad-request" });
  assert.equal((await send({ kind: "bug", text: "ไม่มีรหัส" })).reason, "bad-request");
  assert.equal((await send({ requestId: "x2", kind: "bug", text: 5 })).reason, "bad-request");
  assert.equal((await send({ requestId: "y".repeat(200), kind: "bug", text: "รหัสยาว" })).reason, "bad-request");
  assert.equal((await send(req("หลุดอยู่"), null)).reason, "not-seated");
  assert.equal((store as ReturnType<typeof memoryStore>).entries.length, 0);
});

test("ที่เก็บเขียนไม่ได้ = unavailable ไม่จำผล ส่งรหัสเดิมใหม่ได้เมื่อกลับมาเขียนได้", async () => {
  let broken = true;
  const entries: FeedbackEntry[] = [];
  const flaky: FeedbackStore = { append: async (e) => { if (broken) throw new Error("disk full"); entries.push(e); } };
  const { send, clock } = service({ store: flaky });
  const msg = req("ลองใหม่");
  const errors = console.error;
  console.error = () => {};
  try {
    assert.equal((await send(msg)).reason, "unavailable");
  } finally {
    console.error = errors;
  }
  broken = false;
  clock.t += 15_000;
  assert.deepEqual(await send({ ...msg }), { requestId: msg.requestId, ok: true });
  assert.equal(entries.length, 1);
});

test("ไฟล์บรรทัด JSON: สร้างโฟลเดอร์ ต่อท้ายตามลำดับ ภาษาไทยครบ · ใหญ่เกินกำหนด = โยน", async () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-feedback-"));
  try {
    const file = new FeedbackFile(join(dir, "sub", "x.feedback.jsonl"), 600);
    const entry = (text: string): FeedbackEntry => ({ t: "2026-12-22T14:00:00.000Z", kind: "like", text, playerId: "p", name: "น", class: "mage", level: 1, map: "town-01", x: 1, y: 2, version: "dev" });
    await Promise.all([file.append(entry("หนึ่ง")), file.append(entry("สอง"))]);
    const lines = readFileSync(file.file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as FeedbackEntry);
    assert.deepEqual(lines.map((l) => l.text), ["หนึ่ง", "สอง"]);
    await assert.rejects(file.append(entry("ก".repeat(300))), /full/);
    // ไฟล์เดิมเปิดใหม่ นับขนาดเดิมต่อ
    const again = new FeedbackFile(file.file, 600);
    await assert.rejects(again.append(entry("ข".repeat(200))), /full/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ที่อยู่ไฟล์: แยกจากเซฟ ตามโหมด · UPCLASS_FEEDBACK_FILE มาก่อน · รุ่นเกมของโหมดพัฒนา = dev", () => {
  const dev = feedbackFilePath({});
  assert.match(dev, /[\\/]packages[\\/]server[\\/]data[\\/]upclass\.feedback\.jsonl$/);
  assert.match(feedbackFilePath({ UPCLASS_ENV: "production" }), /[\\/]data[\\/]beta\.feedback\.jsonl$/);
  assert.equal(feedbackFilePath({ UPCLASS_ENV: "production", UPCLASS_SAVE_FILE: "D:/x/live.sqlite" }), resolve("D:/x/live.feedback.jsonl"));
  assert.equal(feedbackFilePath({ UPCLASS_SAVE_FILE: "D:/x/live.sqlite", UPCLASS_FEEDBACK_FILE: "D:/y/f.jsonl" }), resolve("D:/y/f.jsonl"));
  assert.equal(gameVersion({}), "dev");
  assert.equal(gameVersion({ UPCLASS_VERSION: "v9" }), "v9");
  assert.equal(gameVersion({ UPCLASS_ENV: "production", UPCLASS_VERSION: "c0ffee1" }), "c0ffee1");
});

test("ห้อง: อ่านผู้ส่งจาก state.players (อาชีพจากธงของตัวละคร) ตอบกลับเฉพาะคนส่งด้วย S2C.feedbackResult", async () => {
  const players = new Map([
    ["s1", { id: "pid-1", name: "มะลิ", disconnected: false, level: 3, x: 10.4, y: 20.6, mageTrial: true }],
    ["s2", { id: "pid-2", name: "หลุด", disconnected: true, level: 1, x: 0, y: 0 }],
  ]);
  const sent: Array<{ sid: string; type: string; payload: unknown }> = [];
  const handlers = new Map<string, (c: { sessionId: string }, m: unknown) => unknown>();
  const room: FeedbackHostRoom = {
    state: { mapId: "town-01", players },
    clients: { getById: (sid) => ({ send: (type, payload) => sent.push({ sid, type, payload }) }) },
    onMessage: (type, cb) => handlers.set(type, cb),
  };
  assert.deepEqual(feedbackSeatOf(room, "s1"), { playerId: "pid-1", name: "มะลิ", classId: "mage", level: 3, mapId: "town-01", x: 10.4, y: 20.6 });
  assert.equal(feedbackSeatOf(room, "s2"), undefined);
  assert.equal(feedbackSeatOf(room, "nobody"), undefined);
  const store = memoryStore();
  attachFeedbackRoom(room, new FeedbackService({ store: () => store, rate: () => new ChatRate(99, 1, 0), version: () => "dev" }));
  handlers.get(C2S.feedbackSend)!({ sessionId: "s1" }, { requestId: "a", kind: "like", text: "ชอบเมือง" });
  handlers.get(C2S.feedbackSend)!({ sessionId: "s2" }, { requestId: "b", kind: "like", text: "หลุด" });
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(sent, [
    { sid: "s2", type: S2C.feedbackResult, payload: { requestId: "b", ok: false, reason: "not-seated" } },
    { sid: "s1", type: S2C.feedbackResult, payload: { requestId: "a", ok: true } },
  ]);
  assert.equal(store.entries[0]!.class, "mage");
  assert.equal(store.entries[0]!.map, "town-01");
});

test("คำสั่งอ่าน beta:feedback: ใหม่สุดก่อน กรองชนิดได้ ลบตัวควบคุมหน้าต่างคำสั่ง ข้ามบรรทัดเสีย", () => {
  const dir = mkdtempSync(join(tmpdir(), "upclass-feedback-cli-"));
  try {
    const file = join(dir, "t.feedback.jsonl");
    const e = (kind: string, text: string, t: string): string =>
      JSON.stringify({ t, kind, text, playerId: "p", name: "เอ", class: "archer", level: 4, map: "meadow-01", x: 5, y: 6, version: "dev" });
    writeFileSync(file, [e("bug", "เก่า", "2026-12-22T01:00:00Z"), "{เสีย", e("like", "ใหม่\nบรรทัดสอง\u001b[31mแดง", "2026-12-22T02:00:00Z"), ""].join("\n"));
    const run = (...extra: string[]) =>
      execFileSync(process.execPath, ["--import", "tsx", "tools/beta-feedback.mts", "--file", file, ...extra], { cwd: ROOT, encoding: "utf8" });
    const out = run();
    assert.match(out, /ความเห็นล่าสุด 2 จาก 2 รายการ/);
    assert.match(out, /อ่านไม่ได้ 1 บรรทัด/);
    assert.ok(out.indexOf("ใหม่") < out.indexOf("เก่า"), "ใหม่สุดก่อน");
    assert.match(out, /\[ชอบ\]  เอ · archer Lv 4 · meadow-01 \(5, 6\) · รุ่น dev/);
    assert.match(out, /\n   บรรทัดสอง\[31mแดง/);
    assert.ok(!out.includes("\u001b"), "ไม่มี ESC");
    const bugs = run("--kind", "bug", "--limit", "5");
    assert.match(bugs, /ความเห็นล่าสุด 1 จาก 1 รายการ ชนิด เจอปัญหา/);
    assert.ok(!bugs.includes("ใหม่"));
    assert.match(run("--file", join(dir, "none.jsonl")), /ยังไม่มีความเห็น/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
