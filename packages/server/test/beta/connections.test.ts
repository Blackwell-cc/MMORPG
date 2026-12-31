// (G18.117) บันทึกบอกได้ว่าใครหลุดด้วยเครื่องแบบไหน สายขาดแบบไหน และครั้งก่อนจบอย่างไร โดยไม่มี user agent ตัวเต็มหรือที่อยู่เครือข่าย
import { test, after, before, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { connect, createServer as createProxy, type Socket } from "node:net";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@colyseus/sdk";
import { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, ROOM_FIELD, S2C } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { attachLastVisit, cutOf, deviceOf, VISIT_EVERY_MS } from "../../src/beta/connections.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { setUpdateNotice } from "../../src/beta/update-notice.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; SM-S928B Build/AP3A.240905.015; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit";

test("ชนิดเครื่องแบบหยาบ: phone|pc / ระบบ / ตระกูลเบราว์เซอร์", () => {
  const cases: Array<[string, string]> = [
    [`${IPHONE} Version/18.1 Mobile/15E148 Safari/604.1`, "phone/ios/safari"],
    [`${IPHONE} CriOS/143.0.0.0 Mobile/15E148 Safari/604.1`, "phone/ios/chrome"],
    [`${IPHONE} Version/18.0 EdgiOS/143.0.0.0 Mobile/15E148 Safari/604.1`, "phone/ios/edge"],
    [`${IPHONE} FxiOS/140.0 Mobile/15E148 Safari/605.1.15`, "phone/ios/other"],
    [`${IPHONE} Mobile/22B83 [FBAN/MessengerForiOS;FBAV/480.0.0.0;FBBV/1;FBDV/iPhone17,1]`, "phone/ios/inapp"],
    [`${IPHONE} Mobile/15E148 Safari Line/14.19.0`, "phone/ios/inapp"],
    [`${IPHONE} Mobile/15E148`, "phone/ios/inapp"],
    [ANDROID, "phone/android/inapp"],
    [ANDROID.replace("; wv", ""), "phone/android/chrome"],
    ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0", "phone/android/edge"],
    [WINDOWS, "pc/windows/chrome"],
    [`${WINDOWS} Edg/143.0.0.0`, "pc/windows/edge"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0", "pc/windows/other"],
    [`${MAC}/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15`, "pc/mac/safari"],
    [`${MAC}/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36`, "pc/mac/chrome"],
    ["curl/8.9", "pc/other/other"],
  ];
  for (const [ua, want] of cases) assert.equal(deviceOf(ua), want, ua);
  for (const none of [undefined, null, ""]) assert.equal(deviceOf(none), undefined);
});

test("ผลชนิดเครื่องมีได้เฉพาะคำที่กำหนด ไม่ว่าผู้ส่งแต่ง user agent อย่างไร", () => {
  const words = /^(phone|pc)\/(ios|android|windows|mac|other)\/(chrome|safari|edge|inapp|other)$/;
  for (const ua of [" ", "someone@example.com", "203.0.113.7", "iPhone\nev:join", "Android".repeat(5000), "Safari/ Chrome/ Edg/ Line/1"]) assert.match(deviceOf(ua)!, words);
});

test("สายขาดแบบไหน: เฉพาะ 1006 ที่รู้จำนวนปิง", () => {
  const seat = (pingCount: unknown) => ({ ref: { pingCount } });
  assert.equal(cutOf(seat(2), 1006), "silent");
  assert.equal(cutOf(seat(0), 1006), "closed");
  assert.equal(cutOf(seat(1), 1006), "closed");
  for (const [client, code] of [[seat(2), 1001], [seat(2), 4010], [seat(2), undefined], [seat("2"), 1006], [{}, 1006], [null, 1006]] as const) assert.equal(cutOf(client, code), undefined);
});

test("ครั้งก่อนจบอย่างไร: ค่าแปลกทิ้งหรือตัดให้อยู่ในขอบ · ที่นั่งเดียวส่งถี่ไม่ลงซ้ำ", () => {
  const out: unknown[] = [];
  const clock = { t: 0 };
  let send: (client: { sessionId: string }, message: unknown) => unknown = () => undefined;
  attachLastVisit({ onMessage: (_type, cb) => (send = cb) }, (client, visit) => out.push([client.sessionId, visit]), () => clock.t);
  const a = { sessionId: "a" };
  for (const bad of [undefined, null, "gone", {}, { how: "toString" }, { how: ["gone"] }]) send(a, bad);
  assert.deepEqual(out, []);
  send(a, { how: "gone", same: 1, map: "constructor", secs: -5, gap: 1e12, times: 1, name: "Champ99", ua: WINDOWS });
  assert.deepEqual(out, [["a", { how: "gone", secs: 0, gap: 86_400 }]]);
  send(a, { how: "net", secs: 1, gap: 1 });
  assert.equal(out.length, 1, "ถี่เกิน");
  send({ sessionId: "b" }, { how: "net", same: true, map: FIRST_MAP.id, secs: 7.6, gap: Number.NaN, times: 3.2 });
  clock.t += VISIT_EVERY_MS;
  send(a, { how: "hidden", secs: 1, gap: 1 });
  assert.deepEqual(out.slice(1), [["b", { how: "net", same: true, map: FIRST_MAP.id, secs: 8, gap: 0, times: 3 }], ["a", { how: "hidden", secs: 1, gap: 1 }]]);
});

const CODE = "UPC-TEST-CODE1";
const dir = mkdtempSync(join(tmpdir(), "upclass-connections-"));
const lines: string[] = [];
const events = (...evs: string[]) => lines.map((l) => JSON.parse(l) as Record<string, unknown>).filter((e) => evs.includes(e.ev as string));
let colyseus: ColyseusTestServer;
let port = 0;

before(async () => {
  mkdirSync(join(dir, "dist"));
  writeFileSync(join(dir, "dist", "index.html"), "<html><head></head></html>");
  const cfg = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_INVITE_CODES: CODE, UPCLASS_CLIENT_DIST: join(dir, "dist"), UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"), UPCLASS_VERSION: "ver222" });
  const server = createServer(createMemoryServices(), betaServerSetup(cfg, { log: (l) => lines.push(l) }));
  port = await freePort();
  await server.listen(port);
  colyseus = new ColyseusTestServer(server);
  configureEntry({ newCharacterMap: FIRST_MAP.id });
});
after(async () => {
  await colyseus.shutdown();
  setUpdateNotice(undefined);
  resetEntry();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

async function until(what: string, ok: () => boolean, ms = 15_000): Promise<void> {
  for (const end = Date.now() + ms; !ok(); await new Promise((r) => setTimeout(r, 25))) assert.ok(Date.now() < end, `รอไม่ไหว: ${what}`);
}

/** ทางผ่านระหว่างผู้เล่นกับเซิร์ฟเวอร์ที่ตัดหรือค้างได้ */
async function wire(t: TestContext, to: number) {
  const open = new Set<Socket>();
  const proxy = createProxy((near) => {
    const far = connect(to, "localhost");
    for (const s of [near, far]) {
      open.add(s);
      s.on("error", () => undefined);
      s.on("close", () => (open.delete(s), near.destroy(), far.destroy()));
    }
    near.pipe(far).pipe(near);
  });
  const port = await freePort();
  await new Promise<void>((ready) => proxy.listen(port, ready));
  const cut = () => open.forEach((s) => s.destroy());
  t.after(() => (cut(), proxy.close()));
  return { port, cut, freeze: () => open.forEach((s) => (s.unpipe(), s.pause())) };
}

test("เซิร์ฟเวอร์จริง: เข้า หลุด ต่อใหม่ ออก มีชนิดเครื่อง · ปิดสายทันทีกับเงียบหายแยกกันได้ · ไม่มี user agent หรือ IP ตัวเต็ม", async (t) => {
  for (const m of ["log", "info", "warn", "error"] as const) t.mock.method(console, m, () => {});
  const net = await wire(t, port);
  const sdk = new Client(`ws://localhost:${net.port}`);
  const ua = `${IPHONE} Mobile/22B83 [FBAN/MessengerForiOS;FBAV/480.0.0.0]`;
  sdk.http.options.headers = { "user-agent": ua, "x-real-ip": "203.0.113.77" };
  const room = await sdk.joinOrCreate(ROOM_FIELD, { playerKey: "connections-player-key-1", inviteCode: CODE, name: "Tester1", pageBuild: "build222" });
  let takes: unknown;
  room.onMessage("*", () => {});
  room.onMessage(S2C.updateNotice, (e: { visits?: unknown }) => (takes = e.visits));
  Object.assign(room.reconnection, { minUptime: 0, minDelay: 50, maxDelay: 50, delay: 50 });
  await until("ประกาศว่ารับ", () => takes === true);
  room.send(C2S.lastVisit, { how: "gone", map: FIRST_MAP.id, secs: 8, gap: 61, times: 2 });
  await until("last-visit", () => events("last-visit").length === 1);

  net.cut();
  await until("ต่อใหม่หลังปิดสาย", () => events("reconnect").length === 1);
  room.reconnection.enabled = false;
  net.freeze(); // ไม่มีอะไรผ่าน = ไม่ตอบปิง เหมือนเน็ตหาย
  await until("เซิร์ฟเวอร์ตัดสายที่เงียบ", () => events("drop").length === 2);

  const who = { room: ROOM_FIELD, name: "Tester1", device: "phone/ios/inapp" };
  const shape = events("join", "last-visit", "drop", "reconnect").map(({ t: _at, players: _players, ...rest }) => rest);
  assert.deepEqual(shape.slice(0, 5), [
    { ev: "join", ...who },
    { ev: "last-visit", ...who, how: "gone", secs: 8, gap: 61, times: 2, map: FIRST_MAP.id },
    { ev: "drop", ...who, closeCode: 1006, cut: "closed" },
    { ev: "reconnect", ...who },
    { ev: "drop", ...who, closeCode: 1006, cut: "silent" },
  ]);
  const text = lines.join("\n");
  for (const secret of ["Mozilla", "FBAN", "MessengerFor", "iPhone", "18_1", "203.0.113.77", "connections-player-key"]) assert.ok(!text.includes(secret), secret);
});

test("ออกเองลงชนิดเครื่องด้วย · เครื่องอื่นที่เข้าทีหลังไม่ปนกัน", async (t) => {
  for (const m of ["log", "info", "warn", "error"] as const) t.mock.method(console, m, () => {});
  colyseus.sdk.http.options.headers = { "user-agent": WINDOWS };
  const room = await colyseus.sdk.joinOrCreate(ROOM_FIELD, { playerKey: "connections-player-key-2", inviteCode: CODE, name: "Tester2" });
  room.onMessage("*", () => {});
  await room.leave();
  const mine = () => events("join", "leave").filter((e) => e.name === "Tester2");
  await until("ออก", () => mine().length === 2);
  assert.deepEqual(mine().map((e) => [e.ev, e.device]), [["join", "pc/windows/chrome"], ["leave", "pc/windows/chrome"]]);
});
