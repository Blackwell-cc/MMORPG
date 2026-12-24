// (G9.90) เข้าห้องที่ถูกตั้งแต่ครั้งแรก: แท็บใหม่ถามแมพของตัวละครพร้อมตั๋วบัญชี แล้วขอห้องนั้นก่อน
// เซิร์ฟเวอร์ยังตัดสินเอง: คำใบ้ผิด/ไม่มีห้อง = 4310 พาไปห้องที่ถูกเหมือนเดิม · รีโหลด ต่อใหม่ ห้องที่ระบุ ไม่ถามคำใบ้
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { CloseCode } from "@colyseus/sdk";
import { JOIN_REDIRECT_CODE, type JoinRedirect } from "@upclass/shared";
import { roomForMap } from "@upclass/shared/data/world.ts";
import { ColyseusLink, entryHintRoom, type AccountGate, type AccountPass, type JoinClient } from "../src/net/connection.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ห้องปลอมเท่าที่ ColyseusLink ใช้ · close() จำลองเซิร์ฟเวอร์ปิดห้องหรือเน็ตหลุด */
class FakeRoom {
  readonly reconnection = {};
  readonly reconnectionToken: string;
  readonly state = { players: new Map() };
  private leaveCb: ((code: number, reason?: string) => void) | undefined;
  readonly connection = { close: () => {} };
  constructor(readonly sessionId: string, readonly name: string) {
    this.reconnectionToken = `${name}-room:${sessionId}`;
  }
  onStateChange() {}
  onMessage() {}
  onDrop() {}
  onReconnect() {}
  onError() {}
  onLeave(cb: (code: number, reason?: string) => void) {
    this.leaveCb = cb;
  }
  ping() {}
  async leave(_consented?: boolean) {}
  close(code: number = CloseCode.CONSENTED) {
    this.leaveCb?.(code, "test end");
  }
}

/** ตัวเข้าห้องปลอม: ห้องที่ตอบรับ = ห้องเดียวกับที่ขอ เว้นแต่คิว answers บอกอย่างอื่น (เช่น 4310) */
class FakeClient {
  readonly calls: Array<{ roomName: string; options: Record<string, unknown> }> = [];
  readonly answers: Array<(roomName: string) => Promise<FakeRoom>> = [];
  rooms: FakeRoom[] = [];
  joinOrCreate(roomName: string, options: Record<string, unknown>) {
    this.calls.push({ roomName, options });
    const next = this.answers.shift();
    if (next) return next(roomName);
    const room = new FakeRoom(`s${this.calls.length}`, roomName);
    this.rooms.push(room);
    return Promise.resolve(room);
  }
  reconnect(): Promise<FakeRoom> {
    return Promise.reject(new Error("no token in tests"));
  }
}

/** ด่านบัญชีปลอม: จดว่าแต่ละครั้งขอแมพไหม แล้วตอบตามที่เทสต์ตั้ง */
function gate(answer: (n: number) => AccountPass | undefined) {
  const asked: boolean[] = [];
  const fn: AccountGate = async (wantMap) => {
    asked.push(wantMap);
    return answer(asked.length);
  };
  return { fn, asked };
}

const pass = (map?: string): AccountPass => ({ ticket: "account-ticket", slot: "main", ...(map ? { map } : {}) });
const redirect = (to: JoinRedirect) => () => Promise.reject(Object.assign(new Error(JSON.stringify(to)), { code: JOIN_REDIRECT_CODE }));
const TOWN: JoinRedirect = { reason: "wrong-map", mapId: "town-01", roomName: "town" };
const FIELD: JoinRedirect = { reason: "wrong-map", mapId: "meadow-01", roomName: "field" };

function makeLink(t: TestContext, client: FakeClient, accountGate: AccountGate, roomName?: string) {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const link = new ColyseusLink({
    playerKey: "key-entry-hint",
    name: "ทดสอบ",
    slot: "",
    ...(roomName ? { roomName } : {}),
    client: client as unknown as JoinClient,
    accountGate,
    joinTimeoutMs: 200,
    retryDelayMs: 5,
  });
  t.after(() => client.rooms.forEach((r) => r.close()));
  return link;
}

async function until(what: string, ok: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) assert.fail(`รอ "${what}" เกิน ${ms} ms`);
    await wait(5);
  }
}

test("entryHintRoom: ชื่อแมพที่มีห้องในไฟล์นี้เท่านั้น · แมพปิด แมพไม่รู้จัก ค่าแปลก = ไม่ใช้", () => {
  assert.equal(entryHintRoom("town-01"), "town");
  assert.equal(entryHintRoom("meadow-01"), "field");
  for (const closed of ["wildwood-01", "shadowveil-pavilion-01"]) assert.equal(entryHintRoom(closed), roomForMap(closed), closed);
  for (const junk of [undefined, null, 5, "", "nowhere-01", "constructor", "__proto__", "../town-01", "TOWN-01", "town", "t".repeat(60), { map: "town-01" }, ["town-01"]]) {
    assert.equal(entryHintRoom(junk), undefined, `ค่า ${JSON.stringify(junk)}`);
  }
});

test("ตัวละครใหม่ (เริ่มในเมือง): ถามแมพพร้อมตั๋วครั้งเดียว แล้วเข้าเมืองตั้งแต่ครั้งแรก ไม่มี 4310", async (t) => {
  const client = new FakeClient();
  const g = gate(() => pass("town-01"));
  const link = makeLink(t, client, g.fn);
  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["town"]);
  assert.deepEqual(g.asked, [true]);
  assert.equal(client.calls[0]!.options.accountTicket, "account-ticket");
  assert.equal(client.calls[0]!.options.accountSlot, "main");
  assert.equal(link.redirectLog.length, 0);
  assert.equal(link.currentRoomName, "town");
});

test("ตัวละครที่กลับมาเล่นอยู่ทุ่ง: คำใบ้ = ทุ่ง ขอทุ่งครั้งเดียวเหมือนเดิม", async (t) => {
  const client = new FakeClient();
  const g = gate(() => pass("meadow-01"));
  const link = makeLink(t, client, g.fn);
  link.start();
  await until("เข้าทุ่ง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["field"]);
  assert.equal(link.redirectLog.length, 0);
});

test("แมพล่าสุดไม่มีห้องในไฟล์เกมนี้ (ปิดไปแล้ว): ไม่ใช้คำใบ้ ขอทุ่งก่อน แล้ว 4310 พาไปเมืองเหมือนเดิม", async (t) => {
  const client = new FakeClient();
  client.answers.push(redirect(TOWN));
  const g = gate(() => pass("retired-field-01"));
  const link = makeLink(t, client, g.fn);
  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["field", "town"]);
  assert.deepEqual(g.asked, [true, false], "ตามการพาไปไม่ถามแมพซ้ำ");
  assert.equal(link.currentRoomName, "town");
});

test("คำใบ้ผิดหรือเก่า (บอกเมือง แต่ตัวละครต้องอยู่ทุ่ง): เซิร์ฟเวอร์ 4310 พาไปทุ่ง จบที่แมพที่ถูก", async (t) => {
  const client = new FakeClient();
  client.answers.push(redirect(FIELD));
  const g = gate(() => pass("town-01"));
  const link = makeLink(t, client, g.fn);
  link.start();
  await until("เข้าทุ่ง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["town", "field"]);
  assert.equal(link.redirectLog[0]!.followed, true);
  assert.equal(link.currentRoomName, "field");
});

test("ต่อใหม่หลังหลุด: เข้าห้องเดิม ไม่ถามแมพซ้ำ แม้คำตอบเข้าเกมรอบหลังจะบอกแมพอื่น", async (t) => {
  const client = new FakeClient();
  const g = gate((n) => pass(n === 1 ? "town-01" : "meadow-01"));
  const link = makeLink(t, client, g.fn);
  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  client.rooms[0]!.close(1006);
  await until("ต่อใหม่", () => client.calls.length === 2 && link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["town", "town"]);
  assert.deepEqual(g.asked, [true, false]);
  assert.equal(client.calls[1]!.options.accountTicket, "account-ticket", "ยังได้ตั๋วบัญชีใหม่ทุกครั้งที่เข้าห้อง");
});

test("หน้าที่รู้ห้องอยู่แล้ว (ห้องที่ระบุ / รีโหลดแล้วจำห้องไว้): ไม่ถามแมพ ใช้ห้องนั้นตามเดิม", async (t) => {
  const client = new FakeClient();
  const g = gate(() => pass("meadow-01"));
  const link = makeLink(t, client, g.fn, "town");
  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["town"]);
  assert.deepEqual(g.asked, [false]);

  // รีโหลดแท็บ: ห้องล่าสุดของแท็บอยู่ใน sessionStorage (ถอดแบบที่เบราว์เซอร์เก็บ)
  const store = new Map<string, string>([["upclass.room", JSON.stringify({ roomName: "town" })]]);
  const sessionStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
  Object.defineProperty(globalThis, "sessionStorage", { value: sessionStorage, configurable: true });
  t.after(() => void delete (globalThis as { sessionStorage?: unknown }).sessionStorage);
  const reloaded = new FakeClient();
  const g2 = gate(() => pass("meadow-01"));
  const again = makeLink(t, reloaded, g2.fn);
  again.start();
  await until("เข้าเมืองหลังรีโหลด", () => again.status === "connected");
  assert.deepEqual(reloaded.calls.map((c) => c.roomName), ["town"]);
  assert.deepEqual(g2.asked, [false]);
});

test("เซิร์ฟเวอร์ไม่มีระบบบัญชี หรือไม่ตอบแมพ: ขอทุ่งก่อนเหมือนเดิม", async (t) => {
  for (const answer of [undefined, pass()]) {
    const client = new FakeClient();
    const g = gate(() => answer);
    const link = makeLink(t, client, g.fn);
    link.start();
    await until("เข้าทุ่ง", () => link.status === "connected");
    assert.deepEqual(client.calls.map((c) => c.roomName), ["field"]);
    assert.deepEqual(g.asked, [true]);
  }
});
