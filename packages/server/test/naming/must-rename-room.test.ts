// (G1.48 แชมป์ 1 ม.ค. 2027) เข้าห้องจริงด้วยชื่อที่ไม่เหมาะสม = 4214 ทั้งเข้าใหม่และต่อห้องเดิม · ตั้งใหม่แล้วเข้าได้ ชื่อบนหัวเป็นชื่อใหม่
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { ROOM_FIELD } from "@upclass/shared";
import { ROOM_TOWN } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { accountSetup, MUST_RENAME } from "../../src/auth/setup.ts";
import { teachWord } from "../../src/naming/name-memory.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { getPresence } from "../../src/world/presence.ts";
import { freePort } from "../rooms/boot-free-port.ts";

const dir = mkdtempSync(join(tmpdir(), "must-rename-")), file = join(dir, "game.sqlite");
const derive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();
let colyseus: ColyseusTestServer, durable: DurableServices, accounts: Accounts, entry: CharacterEntry, token = "", account = "", playerId = "";

before(async () => {
  durable = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  accounts = new Accounts(file, Date.now, { derive });
  entry = new CharacterEntry(accounts, durable.save);
  token = (await accounts.register("first", "Test12345")).token;
  account = accounts.session(token)!.id;
  assert.equal(((await entry.create(account, { slot: "main", name: "Zorgle", appearance: "F05:9:2" })) as { ok: boolean }).ok, true);
  playerId = (entry.named(accounts.slotKey(account, "main")) as { player_id: string }).player_id;
  const server = createServer(durable, accountSetup({}, accounts, "https://game.example.test", false, entry));
  await server.listen(await freePort());
  colyseus = new ColyseusTestServer(server);
});
after(async () => {
  await colyseus.shutdown();
  accounts.close();
  await durable.save.close().catch(() => {});
  rmSync(dir, { recursive: true, force: true });
});

const ticket = () => ({ accountSlot: "main", accountTicket: accounts.ticket(token) });
async function start(): Promise<SdkRoom> {
  for (const room of [ROOM_TOWN, ROOM_FIELD])
    try { return (await colyseus.sdk.joinOrCreate(room, ticket())) as SdkRoom; } catch (e) { if ((e as { code?: number }).code !== 4310) throw e; }
  throw new Error("no room");
}
const refusal = (work: Promise<unknown>) => work.then(() => undefined, (e: { code?: number; message?: string }) => [e.code, e.message]);
async function until(check: () => boolean, label: string) {
  const end = Date.now() + 5000;
  while (!check()) { if (Date.now() > end) throw new Error(`รอไม่ครบ: ${label}`); await new Promise((r) => setTimeout(r, 20)); }
}
const nameIn = (room: SdkRoom) => [...((room.state as any)?.players?.values?.() ?? [])].find((p: any) => p.id === playerId)?.name as string | undefined;

test("สอนคำระหว่างเล่น: เล่นต่อได้ ต่อห้องเดิมและเข้าใหม่ไม่ได้จนกว่าตั้งชื่อใหม่", async (t) => {
  t.mock.method(console, "info", () => {});
  t.mock.method(console, "warn", () => {});
  const room = await start();
  await until(() => nameIn(room) === "Zorgle", "เข้าเกมด้วยชื่อเดิม");
  teachWord(accounts.db, "zorgle", "any");
  await new Promise((r) => setTimeout(r, 200));
  assert.ok(getPresence().where(playerId), "คนที่กำลังเล่นไม่ถูกเตะทันที");

  const back = room.reconnectionToken;
  (room as unknown as { reconnection: { enabled: boolean } }).reconnection.enabled = false;
  await room.leave(false);
  const left: unknown[] = [];
  const again = await colyseus.sdk.reconnect(back).then((r) => { r.onLeave((code: number, reason?: string) => left.push(code, reason)); return r; }, (e: { code?: number; message?: string }) => { left.push(e.code, e.message); return undefined; });
  await until(() => left.length > 0, "ต่อห้องเดิมถูกปฏิเสธ");
  assert.deepEqual(left, [4214, MUST_RENAME]);
  void again;
  assert.deepEqual(await refusal(colyseus.sdk.joinOrCreate(ROOM_TOWN, ticket())), [4214, MUST_RENAME]);
  assert.deepEqual(await refusal(colyseus.sdk.joinOrCreate(ROOM_FIELD, ticket())), [4214, MUST_RENAME]);

  const done = await entry.rename(account, { slot: "main", name: "Mira" });
  assert.equal(done.ok, true);
  assert.equal(getPresence().where(playerId), undefined, "ที่นั่งเก่าที่ค้างถูกปล่อย");
  const fresh = await start();
  await until(() => nameIn(fresh) === "Mira", "ชื่อบนหัวเป็นชื่อใหม่");
  await fresh.leave();
});
