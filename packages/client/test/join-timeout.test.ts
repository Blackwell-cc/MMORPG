// เข้าห้องค้างครึ่งทาง: หมดเวลา → ลองใหม่ → หยุดพร้อมปุ่มลองอีกครั้ง · ไม่เข้าซ้อน · 4310 ยังตามได้ (ลูกทีม ก 14 ธ.ค. รอบ 19)
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { CloseCode } from "@colyseus/sdk";
import { JOIN_REDIRECT_CODE, type JoinRedirect } from "@upclass/shared";
import { ColyseusLink, type JoinClient } from "../src/net/connection.ts";
import {
  JOIN_TIMEOUT_MS,
  JOIN_TIMEOUTS_BEFORE_GIVING_UP,
  JoinTimeoutError,
  afterJoinTimeout,
  isJoinTimeout,
  withJoinTimeout,
} from "../src/logic/join-timeout.ts";
import { TH, type LinkStatus } from "../src/logic/text-th.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** promise ที่ตัดสินจากข้างนอก (แทนการเข้าห้องที่ยังไม่ตอบ) */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** ห้องปลอมเท่าที่ ColyseusLink ใช้ · close() จำลองเซิร์ฟเวอร์ปิดห้อง (หยุด ping ของ link เทสต์จบได้) */
class FakeRoom {
  readonly reconnection = {};
  readonly reconnectionToken: string;
  readonly state = { players: new Map() };
  left = 0;
  private leaveCb: ((code: number, reason?: string) => void) | undefined;
  readonly connection = { close: () => {} };
  constructor(readonly sessionId: string, readonly name = "field") {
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
  async leave(_consented?: boolean) {
    this.left++;
  }
  close(code = CloseCode.CONSENTED) {
    this.leaveCb?.(code, "test end");
  }
}

type JoinCall = { roomName: string; options: Record<string, unknown> };

/** ตัวเข้าห้องปลอม: แต่ละครั้งที่ joinOrCreate ถูกเรียก ใช้คำตอบถัดไปในคิว (ไม่มีในคิว = ค้างตลอด) */
class FakeClient {
  readonly calls: JoinCall[] = [];
  readonly answers: Array<() => Promise<FakeRoom>> = [];
  joinOrCreate(roomName: string, options: Record<string, unknown>) {
    this.calls.push({ roomName, options });
    const next = this.answers.shift();
    return next ? next() : new Promise<FakeRoom>(() => {});
  }
  reconnect(): Promise<FakeRoom> {
    return Promise.reject(new Error("no token in tests"));
  }
}

function makeLink(t: TestContext, client: FakeClient, roomName = "field") {
  // ไม่ให้บันทึก [link] รกผลเทสต์
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const link = new ColyseusLink({
    playerKey: "key-join-timeout",
    name: "ทดสอบ",
    slot: "",
    roomName,
    client: client as unknown as JoinClient,
    joinTimeoutMs: 40,
    retryDelayMs: 5,
  });
  const statuses: Array<{ status: LinkStatus; detail?: string; canRetry?: boolean }> = [];
  link.on("status", (status, detail, canRetry) => statuses.push({ status, detail, canRetry }));
  return { link, statuses };
}

async function until(what: string, ok: () => boolean, ms = 2000) {
  const end = Date.now() + ms;
  while (!ok()) {
    if (Date.now() > end) assert.fail(`รอ "${what}" เกิน ${ms} ms`);
    await wait(5);
  }
}

const serverError = (code: number, message: string) => Object.assign(new Error(message), { code });

// ---------- ฟังก์ชันล้วน ----------

test("ค่าตั้งต้น: รอเข้าห้อง 12 วินาที หมดเวลา 3 ครั้งติดกันแล้วหยุด", () => {
  assert.equal(JOIN_TIMEOUT_MS, 12_000);
  assert.equal(JOIN_TIMEOUTS_BEFORE_GIVING_UP, 3);
  assert.deepEqual(afterJoinTimeout(1), { kind: "retry", delayMs: 500 });
  assert.deepEqual(afterJoinTimeout(2), { kind: "retry", delayMs: 500 });
  assert.deepEqual(afterJoinTimeout(3), { kind: "give-up" });
});

test("withJoinTimeout: ตอบทันเวลาได้ค่า · ล้มทันเวลาได้ข้อผิดพลาดเดิม", async () => {
  assert.equal(await withJoinTimeout(Promise.resolve("room"), 50, "join", () => assert.fail("ไม่ใช่ครั้งที่มาช้า")), "room");
  const err = new Error("ECONNREFUSED");
  await assert.rejects(withJoinTimeout(Promise.reject(err), 50, "join", () => {}), (e) => e === err);
});

test("withJoinTimeout: ค้างเกินเวลา = JoinTimeoutError · ได้ค่าทีหลังส่งให้ onLate · ล้มทีหลังเงียบ", async () => {
  const late = deferred<string>();
  const got: string[] = [];
  await assert.rejects(withJoinTimeout(late.promise, 20, "join field", (v) => got.push(v)), (e) => {
    assert.ok(isJoinTimeout(e));
    assert.ok(e instanceof JoinTimeoutError);
    assert.match((e as Error).message, /join field timed out after 20 ms/);
    return true;
  });
  late.resolve("late-room");
  await wait(0);
  assert.deepEqual(got, ["late-room"]);

  const lateFail = deferred<string>();
  await assert.rejects(withJoinTimeout(lateFail.promise, 10, "join", () => assert.fail("ล้มไม่ใช่ได้ห้อง")), isJoinTimeout);
  lateFail.reject(new Error("closed"));
  await wait(0);
});

// ---------- ColyseusLink กับตัวเข้าห้องปลอม ----------

test("ครั้งแรกค้าง: ขึ้น 'กำลังลองเชื่อมต่อใหม่…' แล้วเข้าได้ครั้งที่สอง · ห้องที่ตอบช้าถูกออกทิ้ง ไม่เข้าซ้อน", async (t) => {
  const client = new FakeClient();
  const slow = deferred<FakeRoom>();
  const first = new FakeRoom("first");
  const second = new FakeRoom("second");
  client.answers.push(() => slow.promise, () => Promise.resolve(second));
  const { link, statuses } = makeLink(t, client);

  link.start();
  await until("เข้าห้องได้", () => link.status === "connected");
  assert.equal(link.sessionId, "second");
  assert.equal(client.calls.length, 2);
  assert.ok(statuses.some((s) => s.status === "reconnecting" && s.detail === TH.status.retryingJoin), "บอกว่ากำลังลองใหม่");

  // เซิร์ฟเวอร์ตอบครั้งแรกทีหลัง: ห้ามใช้ ต้องออกทันที
  slow.resolve(first);
  await until("ออกห้องที่ตอบช้า", () => first.left === 1);
  assert.equal(link.sessionId, "second", "ยังอยู่ห้องที่สอง");
  assert.equal(second.left, 0);
  assert.equal(link.lateJoinsLeft, 1);
  second.close();
});

// (G9.82 ต่อ · หัวหน้าสั่ง 23 ธ.ค.) ห้องเริ่มช่วงกันโดน 60 วินาทีตอนรับเรา คำตอบมาถึงช้ากว่านั้นเมื่อเน็ตเต็ม (วัดที่ 1.6 Mbps: 6.0 วินาที)
// เพดานจอเปลี่ยนแมพ 55 วินาทีจึงต้องนับจากตอนที่ครั้งที่ได้ห้องเริ่มขอ
test("G9.82 cont. joinStartedAt is when the attempt that got the room started (always before the server takes us in), not when the answer arrived; an attempt that timed out does not count", async (t) => {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const client = new FakeClient();
  const answer = deferred<FakeRoom>();
  const room = new FakeRoom("slow-answer");
  client.answers.push(() => new Promise<FakeRoom>(() => {}), () => answer.promise);
  // รอเข้าห้อง 200 ms (ไม่ใช่ 40 ms ของ makeLink): คำตอบช้า 50 ms ต้องไม่ชนเวลาหมดของครั้งที่สองเมื่อเครื่องยุ่ง
  const link = new ColyseusLink({ playerKey: "key-join-started", name: "ทดสอบ", slot: "", roomName: "field", client: client as unknown as JoinClient, joinTimeoutMs: 200, retryDelayMs: 5 });
  const t0 = performance.now();
  link.start();
  await until("ขอครั้งที่สอง", () => client.calls.length === 2);
  const asked = performance.now();
  await wait(50); // คำตอบรอคิวหลังไฟล์อื่น
  answer.resolve(room);
  await until("เข้าห้องได้", () => link.status === "connected");
  const got = performance.now();
  const at = link.joinStartedAt;
  assert.ok(at !== undefined);
  assert.ok(at - t0 >= 190, "ไม่ใช่ครั้งแรกที่หมดเวลา (200 ms)");
  assert.ok(at <= asked, "ตอนเริ่มขอครั้งที่ได้ห้อง");
  assert.ok(got - at >= 45, "ก่อนคำตอบมาถึง");
  room.close();
});

test("หมดเวลาติดกัน 3 ครั้ง: หยุดพร้อม canRetry · ปุ่มลองอีกครั้งเข้าได้ · กดซ้ำระหว่างต่อไม่เข้าซ้อน", async (t) => {
  const client = new FakeClient(); // ไม่มีคำตอบ = ค้างทุกครั้ง
  const { link, statuses } = makeLink(t, client);

  link.start();
  await until("หยุดลอง", () => link.status === "stopped");
  assert.equal(client.calls.length, JOIN_TIMEOUTS_BEFORE_GIVING_UP);
  const last = statuses.at(-1)!;
  assert.deepEqual(last, { status: "stopped", detail: TH.status.joinFailedHint, canRetry: true });
  await wait(100);
  assert.equal(client.calls.length, JOIN_TIMEOUTS_BEFORE_GIVING_UP, "หยุดแล้วไม่ลองเอง");

  const room = new FakeRoom("after-retry");
  const answer = deferred<FakeRoom>();
  client.answers.push(() => answer.promise);
  assert.equal(link.retryNow(), true);
  assert.equal(link.retryNow(), false, "กำลังต่ออยู่ กดซ้ำไม่เริ่มอีกรอบ");
  assert.equal(client.calls.length, JOIN_TIMEOUTS_BEFORE_GIVING_UP + 1);
  answer.resolve(room);
  await until("เข้าได้หลังกดลองอีกครั้ง", () => link.status === "connected");
  assert.equal(link.sessionId, "after-retry");
  assert.equal(link.retryNow(), false, "มีห้องแล้ว ไม่เริ่มใหม่");
  room.close();
});

test("4310 ยังตามได้: ทุ่งปฏิเสธพาไปเมือง แล้วเข้าเมือง (การตามไม่นับเป็นหมดเวลา)", async (t) => {
  const client = new FakeClient();
  const toTown: JoinRedirect = { reason: "wrong-map", mapId: "town-01", roomName: "town" };
  const town = new FakeRoom("in-town", "town");
  client.answers.push(
    () => Promise.reject(serverError(JOIN_REDIRECT_CODE, JSON.stringify(toTown))),
    () => Promise.resolve(town),
  );
  const { link } = makeLink(t, client);

  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["field", "town"]);
  assert.equal(link.currentRoomName, "town");
  assert.equal(link.redirectLog.length, 1);
  assert.equal(link.redirectLog[0]!.followed, true);
  town.close();
});

test("หมดเวลาแล้วตามด้วย 4310: ครั้งที่ตามไปเมืองตอบทัน เข้าเมืองได้ ห้องทุ่งที่ตอบช้าถูกออกทิ้ง", async (t) => {
  const client = new FakeClient();
  const slowField = deferred<FakeRoom>();
  const toTown: JoinRedirect = { reason: "wrong-map", mapId: "town-01", roomName: "town" };
  const town = new FakeRoom("in-town", "town");
  client.answers.push(
    () => slowField.promise,
    () => Promise.reject(serverError(JOIN_REDIRECT_CODE, JSON.stringify(toTown))),
    () => Promise.resolve(town),
  );
  const { link } = makeLink(t, client);

  link.start();
  await until("เข้าเมือง", () => link.status === "connected");
  assert.deepEqual(client.calls.map((c) => c.roomName), ["field", "field", "town"]);
  const lateField = new FakeRoom("late-field");
  slowField.resolve(lateField);
  await until("ออกห้องทุ่งที่ตอบช้า", () => lateField.left === 1);
  assert.equal(link.sessionId, "in-town");
  town.close();
});

test("already-playing หลังหมดเวลา = ครั้งที่ค้างของเราเอง: บอกว่ากำลังลองใหม่ ไม่บอกว่าเล่นอยู่แท็บอื่น", async (t) => {
  const client = new FakeClient();
  const room = new FakeRoom("third");
  client.answers.push(
    () => new Promise<FakeRoom>(() => {}),
    () => Promise.reject(new Error("already-playing")),
    () => Promise.resolve(room),
  );
  const { link, statuses } = makeLink(t, client);

  link.start();
  await until("เข้าได้", () => link.status === "connected", 5000);
  assert.equal(statuses.some((s) => s.detail?.includes(TH.status.alreadyPlaying)), false);
  assert.ok(statuses.filter((s) => s.detail === TH.status.retryingJoin).length >= 2);
  room.close();
});
