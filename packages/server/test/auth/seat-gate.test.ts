// (G17.45 G17.47 แชมป์ 28 ธ.ค. 2026) ด่านบัญชีก่อนสร้างห้อง และจำนวนผู้เล่นสูงสุดที่ตั๋วแต่งเองข้ามไม่ได้
// เซิร์ฟเวอร์จริงทั้งชุด (บัญชี + ตัวละคร + โหมดจริง) บนพอร์ตว่างกับไฟล์เซฟชั่วคราว
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { matchMaker } from "colyseus";
import { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { FIRST_MAP, ROOM_FIELD } from "@upclass/shared";
import { INVITE_REJECT_CODE, SERVER_FULL_CODE } from "@upclass/shared/beta.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { seatPlayerId } from "../../src/auth/seat-gate.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { betaServerSetup } from "../../src/beta/setup.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { getPresence } from "../../src/world/presence.ts";
import { getTransferDesk } from "../../src/world/transfer-desk.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const CODE = "UPC-SEAT-TEST1";
const dir = mkdtempSync(join(tmpdir(), "upclass-seat-"));
const file = join(dir, "game.sqlite");
const fastDerive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();
let colyseus: ColyseusTestServer;
let durable: DurableServices;
let accounts: Accounts;
let entry: CharacterEntry;
let port = 0;
const people: Record<string, { token: string; playerId: string }> = {};

before(async () => {
  durable = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  accounts = new Accounts(file, Date.now, { derive: fastDerive });
  entry = new CharacterEntry(accounts, durable.save);
  for (const [user, name] of [["first", "Aster"], ["second", "Rowan"], ["third", "Mira"]] as const) {
    const { token } = await accounts.register(user, "Test12345");
    const id = accounts.session(token)!.id;
    assert.equal((await entry.create(id, { slot: "main", name, appearance: "F05:9:2" })).ok, true);
    people[user] = { token, playerId: (entry.named(accounts.slotKey(id, "main")) as { player_id: string }).player_id };
  }
  people.nobody = { token: (await accounts.register("nobody", "Test12345")).token, playerId: "" };
  const cfg = readBetaConfig({
    UPCLASS_ENV: "production",
    UPCLASS_INVITE_CODES: CODE,
    UPCLASS_CLIENT_DIST: dir,
    UPCLASS_MAX_PLAYERS: "2",
    UPCLASS_SAVE_FILE: join(dir, "unused.sqlite"),
    UPCLASS_VERSION: "seat1234",
  });
  const server = createServer(durable, accountSetup(betaServerSetup(cfg, { log: () => {} }), accounts, "https://game.example.test", true, entry));
  port = await freePort();
  await server.listen(port);
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  accounts.close();
  await durable.save.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

const as = (who: string, more: Record<string, unknown> = {}) => ({ inviteCode: CODE, accountSlot: "main", accountTicket: accounts.ticket(people[who]!.token), ...more });
const rooms = async () => (await matchMaker.query({})).length;
const join_ = (room: string, options: Record<string, unknown>) => colyseus.sdk.joinOrCreate(room, options) as Promise<SdkRoom>;
const codeOf = (work: Promise<unknown>) => work.then(() => undefined, (e: { code?: number }) => e.code);
async function until(check: () => boolean, label: string): Promise<void> {
  const end = Date.now() + 5000;
  while (!check()) {
    if (Date.now() > end) throw new Error(`รอไม่ครบ: ${label}`);
    await new Promise((r) => setTimeout(r, 20));
  }
}

test("G17.45 no sign-in or no character = refused before any map room is created; a wrong invite code still answers first", async (t) => {
  t.mock.method(console, "info", () => {});
  assert.equal(await rooms(), 0);
  for (const options of [{ inviteCode: CODE }, { inviteCode: CODE, accountTicket: "x".repeat(43), accountSlot: "main" }, as("nobody"), as("first", { accountSlot: "extra" })]) {
    assert.equal(await codeOf(join_(ROOM_FIELD, options)), 4214);
    assert.equal(await codeOf(colyseus.sdk.create(ROOM_TOWN, options)), 4214);
  }
  assert.equal(await codeOf(colyseus.sdk.create(ROOM_TOWN, as("first"))), 4214, "เปิดห้องใหม่ตรง ๆ ไม่ได้แม้เข้าสู่ระบบ");
  assert.equal(await codeOf(join_(ROOM_FIELD, { inviteCode: "UPC-WRONG-CODE" })), INVITE_REJECT_CODE);
  assert.equal(await rooms(), 0, "ไม่มีห้องถูกสร้าง");
  const raw = await fetch(`http://localhost:${port}/matchmake/joinOrCreate/${ROOM_FIELD}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ inviteCode: CODE }) });
  assert.equal(raw.status, 401);
  assert.deepEqual(await raw.json(), { code: 4214, error: "กรุณาเข้าสู่ระบบ" });
});

test("G17.47 full server: a made-up, foreign or wrong-map ticket is a new player; the real ticket, a second device and a reconnect get in", async (t) => {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const here = getPresence();
  const start = async (who: string): Promise<SdkRoom> => {
    for (const room of [ROOM_FIELD, ROOM_TOWN]) {
      try {
        return await join_(room, as(who));
      } catch (e) {
        if ((e as { code?: number }).code !== 4310) throw e;
      }
    }
    throw new Error("no room");
  };
  const a = await start("first");
  const b = await start("second");
  await until(() => !!here.where(people.first!.playerId) && !!here.where(people.second!.playerId), "สองคนมีที่นั่ง");
  const where = here.where(people.first!.playerId)!.roomName;

  assert.equal(await codeOf(join_(where, as("third"))), SERVER_FULL_CODE);
  assert.equal(await codeOf(join_(where, as("third", { transferTicket: "made-up" }))), SERVER_FULL_CODE, "ตั๋วแต่งเอง");
  const issue = (playerId: string, toMapId: string) => getTransferDesk().issue({ playerId, fromMapId: "x", toMapId, linkId: "l", arrive: null, now: Date.now() }).id;
  const otherMap = where === ROOM_TOWN ? FIRST_MAP.id : TOWN_MAP_ID;
  const thisMap = where === ROOM_TOWN ? TOWN_MAP_ID : FIRST_MAP.id;
  assert.equal(await codeOf(join_(where, as("third", { transferTicket: issue(people.second!.playerId, thisMap) }))), SERVER_FULL_CODE, "ตั๋วของคนอื่น");
  assert.equal(await codeOf(join_(where, as("third", { transferTicket: issue(people.third!.playerId, otherMap) }))), SERVER_FULL_CODE, "ตั๋วไปแมพอื่น");

  // ตั๋วจริงของตัวเองไปห้องนี้: ผ่านแม้เต็ม (ออกจากห้องต้นทางแล้ว ที่ว่างอาจมีคนอื่นมาแทน)
  const c = await join_(where, as("third", { transferTicket: issue(people.third!.playerId, thisMap) }));
  await until(() => !!here.where(people.third!.playerId), "คนที่สามเข้าได้");
  await c.leave();
  await until(() => !here.where(people.third!.playerId), "คนที่สามออก");

  // ต่อใหม่ด้วยรหัสต่อใหม่ ไม่ต้องมีตั๋วบัญชี
  const token = b.reconnectionToken;
  (b as unknown as { reconnection: { enabled: boolean } }).reconnection.enabled = false;
  await b.leave(false);
  const back = (await colyseus.sdk.reconnect(token)) as SdkRoom;
  assert.equal(back.sessionId, b.sessionId);

  // ตัวละครเดิมเปิดเครื่องที่สองตอนเต็ม: ไม่ใช่ "เซิร์ฟเวอร์เต็ม" (ห้องตัดสินเรื่องรับช่วงเอง)
  const second = await join_(where, as("first")).then((r) => r, (e: { code?: number }) => e);
  assert.notEqual((second as { code?: number }).code, SERVER_FULL_CODE);
  assert.notEqual((second as { code?: number }).code, 4214);
  for (const r of [a, back, second]) if ("leave" in (r as object)) await (r as SdkRoom).leave().catch(() => {});
});

test("G17.45 a server without accounts has no gate", () => {
  assert.notEqual(seatPlayerId(as("first")), undefined);
  createServer(createMemoryServices());
  assert.equal(seatPlayerId(as("first")), undefined);
});
