// (G17.2 G17.7 แชมป์ ทีม F 16 ธ.ค. 2026) หน้าเกมโหมดจริง: หาเซิร์ฟเวอร์จาก origin ของหน้า ส่งรหัสเชิญ หยุดพร้อมเหตุภาษาไทยเมื่อถูกปฏิเสธ
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { INVITE_REJECT_CODE, INVITE_TEXT, SERVER_FULL_CODE, SERVER_FULL_TEXT } from "@upclass/shared/beta.ts";
import { ColyseusLink, defaultEndpoint, type JoinClient } from "../src/net/connection.ts";
import type { LinkStatus } from "../src/logic/text-th.ts";
import { INVITE_REFRESH_HINT, INVITE_STORAGE, betaUiEnabled, checkInviteCode, fetchBetaInfo, forgetInviteCode, loadInviteCode, saveInviteCode } from "../src/logic/invite-code.ts";

const page = { protocol: "https:", hostname: "play.example.com", host: "play.example.com" };
const pageWithPort = { protocol: "http:", hostname: "192.168.1.5", host: "192.168.1.5:8080" };

test("build จริง: เซิร์ฟเวอร์อยู่ที่ origin ของหน้าเกม (พอร์ตเดียวกัน) ไม่ใช่ :2567", () => {
  assert.equal(defaultEndpoint("", false, page), "https://play.example.com");
  assert.equal(defaultEndpoint("", false, pageWithPort), "http://192.168.1.5:8080");
  // ?port= ยังใช้ได้ (ทดสอบหลายชุดในเครื่องเดียว)
  assert.equal(defaultEndpoint("?port=2901", false, pageWithPort), "http://192.168.1.5:2901");
});

test("โหมดพัฒนาเหมือนเดิม: ชื่อเครื่องของหน้า + พอร์ต 2567 หรือ ?port=", () => {
  const dev = { protocol: "http:", hostname: "localhost", host: "localhost:5173" };
  assert.equal(defaultEndpoint("", true, dev), "http://localhost:2567");
  assert.equal(defaultEndpoint("?port=2667", true, dev), "http://localhost:2667");
  assert.equal(defaultEndpoint("?port=abc", true, dev), "http://localhost:2567");
});

function memoryStorage() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

test("จำรหัสเชิญในเบราว์เซอร์แบบทำรูปแล้ว และลบได้", () => {
  const s = memoryStorage();
  saveInviteCode(" upc-7k3m q9tx ", s);
  assert.equal(s.m.get(INVITE_STORAGE), "UPC7K3MQ9TX");
  assert.equal(loadInviteCode(s), "UPC7K3MQ9TX");
  forgetInviteCode(s);
  assert.equal(loadInviteCode(s), "");
  // ไม่มีที่เก็บ (เช่น Node) ไม่ล้ม
  assert.equal(loadInviteCode(undefined), "");
  assert.doesNotThrow(() => forgetInviteCode(undefined));
});

test("ถามเซิร์ฟเวอร์: ต้องใช้รหัสไหม · ติดต่อไม่ได้หรือเซิร์ฟเวอร์รุ่นเก่า (404) = undefined", async () => {
  const urls: string[] = [];
  const ok = async (url: string) => {
    urls.push(url);
    return { ok: true, status: 200, json: async () => ({ beta: true, inviteRequired: true, version: "abc1234" }) };
  };
  assert.deepEqual(await fetchBetaInfo("http://x:8080", ok), { beta: true, inviteRequired: true, version: "abc1234" });
  assert.deepEqual(urls, ["http://x:8080/beta"]);
  assert.equal(await fetchBetaInfo("http://x", async () => ({ ok: false, status: 404, json: async () => ({}) })), undefined);
  assert.equal(await fetchBetaInfo("http://x", async () => Promise.reject(new Error("refused"))), undefined);
});

test("ตรวจรหัส: ส่งรหัสที่ทำรูปแล้ว ได้เหตุผลภาษาไทยกลับมาเมื่อผิด", async () => {
  let sent = "";
  const wrong = async (_url: string, init?: { body?: string }) => {
    sent = init?.body ?? "";
    return { ok: false, status: 403, json: async () => ({ ok: false, reason: "invite-wrong", message: INVITE_TEXT["invite-wrong"] }) };
  };
  const r = await checkInviteCode("http://x", "abc-def-ghi", wrong);
  assert.deepEqual(JSON.parse(sent), { code: "ABCDEFGHI" });
  assert.deepEqual(r, { ok: false, reason: "invite-wrong", message: INVITE_TEXT["invite-wrong"] });
  assert.deepEqual(await checkInviteCode("http://x", "GOODCODE", async () => ({ ok: true, status: 200, json: async () => ({ ok: true }) })), { ok: true });
  assert.equal(await checkInviteCode("http://x", "GOODCODE", async () => Promise.reject(new Error("down"))), undefined);
});

// ---------- ตัวเชื่อมต่อ: ส่งรหัสไปกับทุกการเข้าห้อง และหยุดเมื่อถูกปฏิเสธ ----------

class FakeClient {
  readonly calls: Array<{ roomName: string; options: Record<string, unknown> }> = [];
  readonly answers: Array<() => Promise<never>> = [];
  joinOrCreate(roomName: string, options: Record<string, unknown>) {
    this.calls.push({ roomName, options });
    const next = this.answers.shift();
    return next ? next() : new Promise<never>(() => {});
  }
  reconnect(): Promise<never> {
    return Promise.reject(new Error("no token in tests"));
  }
}

const serverError = (code: number, message: string) => Object.assign(new Error(message), { code });

function makeLink(t: TestContext, client: FakeClient, inviteCode?: string) {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const link = new ColyseusLink({ playerKey: "key-beta-invite-test", name: "ทดสอบ", slot: "", roomName: "field", client: client as unknown as JoinClient, joinTimeoutMs: 200, retryDelayMs: 5, inviteCode });
  const statuses: Array<{ status: LinkStatus; detail?: string; canRetry?: boolean }> = [];
  link.on("status", (status, detail, canRetry) => statuses.push({ status, detail, canRetry }));
  return { link, statuses };
}

async function until(what: string, ok: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) assert.fail(`รอ "${what}" เกิน ${ms} ms`);
    await new Promise((r) => setTimeout(r, 5));
  }
}

test("รหัสเชิญไปกับตัวเลือกเข้าห้อง · ไม่มีรหัส = ตัวเลือกเดิม (playerKey ชื่อ)", async (t) => {
  const withCode = new FakeClient();
  makeLink(t, withCode, "UPC7K3MQ9TX").link.start();
  await until("เข้าห้อง", () => withCode.calls.length === 1);
  assert.deepEqual(withCode.calls[0]!.options, { playerKey: "key-beta-invite-test", name: "ทดสอบ", inviteCode: "UPC7K3MQ9TX" });
  const noCode = new FakeClient();
  makeLink(t, noCode).link.start();
  await until("เข้าห้อง", () => noCode.calls.length === 1);
  assert.deepEqual(noCode.calls[0]!.options, { playerKey: "key-beta-invite-test", name: "ทดสอบ" });
});

test("ถูกปฏิเสธเพราะรหัสเชิญ (4320): หยุด ไม่วนลองใหม่ บอกเหตุภาษาไทยและให้รีเฟรช", async (t) => {
  const client = new FakeClient();
  client.answers.push(() => Promise.reject(serverError(INVITE_REJECT_CODE, INVITE_TEXT["invite-wrong"])));
  const { link, statuses } = makeLink(t, client, "OLDCODE123");
  link.start();
  await until("หยุด", () => statuses.some((s) => s.status === "stopped"));
  const stop = statuses.find((s) => s.status === "stopped")!;
  assert.equal(stop.detail, `${INVITE_TEXT["invite-wrong"]}\n${INVITE_REFRESH_HINT}`);
  assert.notEqual(stop.canRetry, true);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(client.calls.length, 1, "ไม่ลองเข้าซ้ำด้วยรหัสที่ใช้ไม่ได้");
});

test("เซิร์ฟเวอร์เต็ม (4321): หยุดพร้อมปุ่มลองอีกครั้ง", async (t) => {
  const client = new FakeClient();
  client.answers.push(() => Promise.reject(serverError(SERVER_FULL_CODE, SERVER_FULL_TEXT)));
  const { link, statuses } = makeLink(t, client, "GOODCODE1");
  link.start();
  await until("หยุด", () => statuses.some((s) => s.status === "stopped"));
  assert.deepEqual(statuses.find((s) => s.status === "stopped"), { status: "stopped", detail: SERVER_FULL_TEXT, canRetry: true });
});

test("ตอนพัฒนาไม่ถาม /beta (เซิร์ฟเวอร์ dev ไม่มี = 404 ในคอนโซล) · build จริงถามเสมอ · ?beta=1 บังคับถามตอนพัฒนา", () => {
  // build จริง: ถามและแสดงป้ายเหมือนเดิมทุกกรณี
  assert.equal(betaUiEnabled(true, ""), true);
  assert.equal(betaUiEnabled(true, "?mute=1"), true);
  assert.equal(betaUiEnabled(true, "?beta=0"), true);
  // ตอนพัฒนา (npm run dev / playtest): ไม่ถาม
  assert.equal(betaUiEnabled(false, ""), false);
  assert.equal(betaUiEnabled(false, "?mute=1&slot=2"), false);
  assert.equal(betaUiEnabled(false, "?beta=0"), false);
  // ลองประตูรหัสเชิญตอนพัฒนา
  assert.equal(betaUiEnabled(false, "?beta=1"), true);
  assert.equal(betaUiEnabled(false, "?mute=1&beta=1"), true);
});
