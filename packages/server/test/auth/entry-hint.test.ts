// (G9.90) คำตอบเข้าเกมบอกแมพของตัวละคร: กติกาเดียวกับ admitToMap ตอนไม่มีตั๋ว · ช่องผิด/ไม่มีตัวละคร/อ่านไม่ได้ = ไม่ตอบ
// และ /account-api/ticket ตอบแมพเฉพาะเมื่อส่ง {slot} มา (ไม่ส่ง = ตั๋วอย่างเดียวเหมือนเดิม)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { FIRST_MAP } from "@upclass/shared";
import { TOWN_MAP_ID, roomForMap } from "@upclass/shared/data/world.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { entryMapHint } from "../../src/auth/entry-hint.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setServices } from "../../src/services.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { PresenceBoard, resetPresence } from "../../src/world/presence.ts";
import { worldStore } from "../../src/world/world-services.ts";

/** บัญชีและตัวละครปลอม: ช่อง main = p-main, extra = p-extra, third ว่าง */
const accounts = { slotKey: (accountId: string, slot: string) => `account.${accountId}.${slot}` };
const named = new Map([["account.a1.main", { player_id: "p-main" }], ["account.a1.extra", { player_id: "p-extra" }]]);
const entry = { named: (key: string) => named.get(key) };
const noSeat = { where: () => undefined } as unknown as PresenceBoard;
const lastMaps = (maps: Record<string, string | null>) => async (playerId: string) => maps[playerId] ?? null;

/** แมพที่ไม่มีห้องในโปรเซสนี้: แมพที่เลิกใช้แล้ว และ (ถ้าสวิตช์ปิด) แมพจริงที่ยังปิดอยู่ */
const CLOSED = ["retired-field-01", ...["wildwood-01", "shadowveil-pavilion-01"].filter((m) => !roomForMap(m))];

test("ตัวละครใหม่ (ยังไม่เคยเข้าแมพ) = แมพตัวละครใหม่ของเซิร์ฟเวอร์ · เกมจริง = เมือง", async (t) => {
  t.after(resetEntry);
  const deps = { presence: noSeat, lastMap: lastMaps({}) };
  assert.equal(await entryMapHint(accounts, entry, "a1", "main", deps), FIRST_MAP.id, "ค่าเริ่มของโมดูล (เทสต์) = ทุ่ง");
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  assert.equal(await entryMapHint(accounts, entry, "a1", "main", deps), TOWN_MAP_ID);
});

test("ตัวละครที่กลับมาเล่น: แมพล่าสุด · แมพที่ปิดหรือเลิกใช้แล้ว = เมือง (เหมือน entryMapFor)", async () => {
  const deps = { presence: noSeat, lastMap: lastMaps({ "p-main": TOWN_MAP_ID, "p-extra": FIRST_MAP.id }) };
  assert.equal(await entryMapHint(accounts, entry, "a1", "main", deps), TOWN_MAP_ID);
  assert.equal(await entryMapHint(accounts, entry, "a1", "extra", deps), FIRST_MAP.id);
  for (const closed of CLOSED) {
    const hint = await entryMapHint(accounts, entry, "a1", "main", { presence: noSeat, lastMap: lastMaps({ "p-main": closed }) });
    assert.equal(hint, TOWN_MAP_ID, `แมพล่าสุด ${closed} ไม่มีห้อง`);
  }
});

test("ตัวละครยังอยู่ในห้องหรือที่นั่งรอต่อใหม่: แมพของที่นั่ง ไม่ใช่แมพล่าสุดที่บันทึก", async () => {
  const seated = { where: (id: string) => (id === "p-main" ? { mapId: TOWN_MAP_ID, roomName: "town", roomId: "r1" } : undefined) } as unknown as PresenceBoard;
  const deps = { presence: seated, lastMap: lastMaps({ "p-main": FIRST_MAP.id }) };
  assert.equal(await entryMapHint(accounts, entry, "a1", "main", deps), TOWN_MAP_ID);
});

test("ไม่ตอบแมพ: ช่องผิด ช่องว่าง อ่านแมพล่าสุดไม่ได้ (ไม่ขวางการขอตั๋ว)", async (t) => {
  t.mock.method(console, "info", () => {});
  let reads = 0;
  const deps = { presence: noSeat, lastMap: async () => (reads++, TOWN_MAP_ID) };
  for (const slot of [undefined, null, 3, "", "admin", "main ", ["main"], { slot: "main" }]) {
    assert.equal(await entryMapHint(accounts, entry, "a1", slot, deps), undefined, `ช่อง ${JSON.stringify(slot)}`);
  }
  assert.equal(await entryMapHint(accounts, entry, "a1", "third", deps), undefined, "ช่องที่ยังไม่มีตัวละคร");
  assert.equal(await entryMapHint(accounts, entry, "someone-else", "main", deps), undefined, "บัญชีอื่น");
  assert.equal(reads, 0, "ไม่อ่านเซฟเมื่อไม่มีตัวละคร");
  const broken = { presence: noSeat, lastMap: async () => { throw new Error("disk"); } };
  assert.equal(await entryMapHint(accounts, entry, "a1", "main", broken), undefined);
});

test("HTTP /account-api/ticket: ส่ง {slot} = ได้ตั๋วพร้อมแมพของตัวละคร · ไม่ส่งหรือช่องผิด = ตั๋วอย่างเดียว", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "g990-"));
  const file = join(dir, "game.sqlite");
  const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  // เซิร์ฟเวอร์จริงตั้งบริการตอน createServer · แมพล่าสุดอ่านจากบริการชุดนี้ (worldStore)
  setServices(services);
  const accountsDb = new Accounts(file);
  t.after(async () => {
    accountsDb.close();
    await services.save.close();
    rmSync(dir, { recursive: true, force: true });
    resetEntry();
    resetPresence();
  });
  const characters = new CharacterEntry(accountsDb, services.save);
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, accountsDb, origin, true, characters).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>((r) => server.close(() => r())));
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/`;
  const post = (path: string, body: unknown, cookie: string) =>
    fetch(url + path, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(body) });

  const login = await accountsDb.register("hinttester", "A long adventurer passphrase");
  const cookie = `upclass_account=${login.token}`;
  const accountId = accountsDb.session(login.token)!.id;
  assert.equal((await characters.create(accountId, { slot: "main", name: "Hinta", appearance: "F05:9:2" })).ok, true);
  const playerId = (characters.named(accountsDb.slotKey(accountId, "main")) as { player_id: string }).player_id;

  const ticketOf = async (body: unknown) => {
    const res = await post("ticket", body, cookie);
    assert.equal(res.status, 200);
    const json = (await res.json()) as { ticket: string; map?: string };
    assert.equal(accountsDb.player(json.ticket, "main"), accountsDb.slotKey(accountId, "main"), "ตั๋วยังใช้เข้าห้องได้เหมือนเดิม");
    return json;
  };
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  assert.deepEqual(Object.keys(await ticketOf({})), ["ticket"], "ไม่ส่งช่อง = ตั๋วอย่างเดียว (หน้าเกมเดิม)");
  assert.equal((await ticketOf({ slot: "main" })).map, TOWN_MAP_ID, "ตัวละครใหม่ = เมือง");
  await worldStore().setLastMap(playerId, FIRST_MAP.id);
  assert.equal((await ticketOf({ slot: "main" })).map, FIRST_MAP.id, "กลับมาเล่น = แมพล่าสุด");
  await worldStore().setLastMap(playerId, CLOSED[0]!);
  assert.equal((await ticketOf({ slot: "main" })).map, TOWN_MAP_ID, "แมพล่าสุดปิดแล้ว = เมือง");
  assert.deepEqual(Object.keys(await ticketOf({ slot: "extra" })), ["ticket"], "ช่องที่ยังไม่มีตัวละคร");
  assert.deepEqual(Object.keys(await ticketOf({ slot: "../main" })), ["ticket"], "ช่องผิด");
  assert.equal((await post("ticket", { slot: "main" }, "")).status, 401, "ไม่มีคุกกี้ = ไม่ได้ทั้งตั๋วและแมพ");
});
