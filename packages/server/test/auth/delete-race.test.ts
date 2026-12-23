// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) ลบตัวละครชนกับเข้าเกม ทั้งสองลำดับ
// - ลบระหว่างเข้าห้อง (ตรวจชื่อแล้วถึงจบ onJoin) = online · การเข้าห้องจบปกติ ตัวละครยังอยู่
// - เข้าห้องระหว่าง/หลังลบ = 4214 ไม่มีห้องไหนโหลดตัวละคร · ไม่มีคนค้างในห้องโดยไม่มีช่อง
// ชุดแรกใช้ห้องปลอมที่หยุดได้ทุกจังหวะ (ด่านบัญชีของจริง) · ชุดหลังใช้ทุ่งจริงกับไฟล์เซฟจริง
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Room, ServerError } from "colyseus";
import type { ColyseusTestServer } from "@colyseus/testing";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import type { SaveBackend } from "../../src/persistence/types.ts";
import { getPresence, resetPresence, PresenceBoard } from "../../src/world/presence.ts";
import { resetEntry } from "../../src/world/entry.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

const fastDerive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();
const ORIGIN = "https://game.example.test";

function gate() {
  let open!: () => void;
  const opened = new Promise<void>((r) => (open = r));
  return { opened, open };
}

async function world(t: { after: (fn: () => unknown) => void }, prefix: string, save?: (real: SaveBackend) => SaveBackend) {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  const file = join(dir, "game.sqlite");
  const durable = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  const accounts = new Accounts(file, Date.now, { derive: fastDerive });
  const presence = new PresenceBoard();
  const entry = new CharacterEntry(accounts, save ? save(durable.save) : durable.save, { presence: () => presence });
  const { token } = await accounts.register("racer", "Test12345");
  const accountId = accounts.session(token)!.id;
  assert.equal((await entry.create(accountId, { slot: "main", name: "Aster", appearance: "F05:9:2" })).ok, true);
  t.after(async () => {
    accounts.close();
    await durable.save.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const id = entry.named(accounts.slotKey(accountId, "main")) as { player_id: string };
  return { durable, accounts, entry, presence, accountId, token, playerId: id.player_id, ticket: () => accounts.ticket(token) };
}

/** ห้องปลอม: onAuth / onJoin รอประตูที่เทสต์เปิดเอง · นับว่าห้องถูกเรียกกี่ครั้ง */
function fakeRoom(entry: CharacterEntry, accounts: Accounts) {
  const calls = { auth: 0, join: 0 };
  const gates = { auth: Promise.resolve(), join: Promise.resolve(), fail: false };
  class Fake extends Room {
    override async onAuth(_client: unknown, options: { playerKey: string }) {
      calls.auth++;
      await gates.auth;
      if (gates.fail) throw new ServerError(4000, "boom");
      return { playerKey: options.playerKey };
    }
    override async onJoin() {
      calls.join++;
      await gates.join;
    }
  }
  const Guarded = accountSetup({}, accounts, ORIGIN, false, entry).wrapRoom!(Fake, "fake");
  return { room: new Guarded() as any, calls, gates };
}

const client = (n: number) => ({ sessionId: "s" + n });
const del = (w: Awaited<ReturnType<typeof world>>) => w.entry.delete(w.accountId, { slot: "main", name: "Aster" });
const roster = async (w: Awaited<ReturnType<typeof world>>) => (await w.entry.roster(w.accountId)).map((x) => x.character?.name ?? null);
const tick = () => new Promise((r) => setImmediate(r));

test("G1.28 delete while a join is in onAuth, between onAuth and onJoin, or in onJoin = online; the join completes", async (t) => {
  const w = await world(t, "g128-race-");
  const { room, calls, gates } = fakeRoom(w.entry, w.accounts);
  const auth = gate(), joined = gate();
  gates.auth = auth.opened;
  gates.join = joined.opened;
  const authing = room.onAuth(client(1), { accountTicket: w.ticket(), accountSlot: "main" }, {});
  await tick();
  assert.equal(calls.auth, 1, "ห้องเริ่มโหลดตัวละครแล้ว");
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "ระหว่าง onAuth");
  auth.open();
  await authing;
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "ระหว่าง onAuth จบกับ onJoin เริ่ม");
  const joining = room.onJoin(client(1), {}, {});
  await tick();
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "ระหว่าง onJoin");
  joined.open();
  await joining;
  assert.deepEqual(await roster(w), ["Aster", null, null]);
  // ห้องปลอมไม่ลงทะเบียนที่นั่ง: จบ onJoin แล้วจองถูกปล่อย ลบได้ (ห้องจริงมีที่นั่งกันไว้ต่อ ดูเทสต์ทุ่งจริง)
  assert.equal((await del(w)).ok, true);
});

test("G1.28 a join after the delete, or during a slow delete, is refused before any room code runs", async (t) => {
  const slow = gate();
  let started = false;
  const w = await world(t, "g128-race2-", (real) =>
    new Proxy(real, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);
        if (prop !== "deleteCharacter") return typeof value === "function" ? value.bind(target) : value;
        return async (input: Parameters<SaveBackend["deleteCharacter"]>[0]) => {
          started = true;
          await slow.opened;
          return target.deleteCharacter(input);
        };
      },
    }),
  );
  const { room, calls } = fakeRoom(w.entry, w.accounts);
  const deleting = del(w);
  await until(() => started, "เริ่มลบ");
  // ระหว่างลบ (ตัวบันทึกช้า): ด่านบัญชีไม่ให้เข้า
  await assert.rejects(room.onAuth(client(2), { accountTicket: w.ticket(), accountSlot: "main" }, {}), (e: ServerError) => e.code === 4214);
  slow.open();
  assert.equal((await deleting).ok, true);
  // หลังลบ: ไม่มีชื่อในช่อง = ไม่ให้เข้า
  await assert.rejects(room.onAuth(client(3), { accountTicket: w.ticket(), accountSlot: "main" }, {}), (e: ServerError) => e.code === 4214);
  assert.deepEqual(calls, { auth: 0, join: 0 }, "ห้องไม่เคยโหลดตัวละคร");
  assert.deepEqual(await roster(w), [null, null, null]);
});

test("G1.28 a failed join or a join dropped before onJoin lets the delete through", async (t) => {
  const w = await world(t, "g128-race3-");
  const { room, gates } = fakeRoom(w.entry, w.accounts);
  gates.fail = true;
  await assert.rejects(room.onAuth(client(4), { accountTicket: w.ticket(), accountSlot: "main" }, {}));
  gates.fail = false;
  // onAuth ผ่านแต่ Colyseus ไม่เรียก onJoin (ผู้เล่นปิดหน้าก่อน): ปล่อยจองเองหลังราว 1 วินาที
  await room.onAuth(client(5), { accountTicket: w.ticket(), accountSlot: "main" }, {});
  assert.deepEqual(await del(w), { ok: false, reason: "online" });
  await new Promise((r) => setTimeout(r, 1100));
  assert.equal((await del(w)).ok, true);
});

// ---------- ทุ่งจริง ----------

let colyseus: ColyseusTestServer | undefined;
afterEach(async () => {
  resetEntry();
  resetFieldRoomConfig();
  if (colyseus) {
    await colyseus.shutdown();
    colyseus = undefined;
  }
  resetPresence();
});

test("G1.28 real field: delete is refused while joining, seated and while the dropped seat waits; afterwards the slot is empty and a rejoin is refused", async (t) => {
  const pause = gate();
  let paused = false;
  const w = await world(t, "g128-field-");
  resetPresence(w.presence);
  // ห้องโหลดตัวละครผ่าน getServices().save: หยุดการเข้าห้องครั้งแรกไว้หลังด่านบัญชี
  let first = true;
  const roomSave = new Proxy(w.durable.save, {
    get(target, prop, receiver) {
      const value = Reflect.get(target, prop, receiver);
      if (prop !== "loadOrCreatePlayer") return typeof value === "function" ? value.bind(target) : value;
      return async (key: string, name: string) => {
        if (first) {
          first = false;
          paused = true;
          await pause.opened;
        }
        return target.loadOrCreatePlayer(key, name);
      };
    },
  });
  colyseus = await bootFreePort(createServer({ ...w.durable, save: roomSave } as DurableServices, accountSetup({}, w.accounts, ORIGIN, false, w.entry)));
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 }, reconnectWindowSeconds: 1 });
  const joining = colyseus.sdk.joinById(room.roomId, { accountTicket: w.ticket(), accountSlot: "main", name: "x" });
  await until(() => paused, "การเข้าห้องหยุดหลังด่านบัญชี");
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "กำลังเข้าห้อง");
  pause.open();
  const sdk = await joining;
  await until(() => getPresence().where(w.playerId) !== undefined, "ได้ที่นั่ง");
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "อยู่ในห้อง");
  // หลุด (ไม่ได้กดออก): ที่นั่งรอต่อใหม่ยังลงทะเบียน
  await sdk.leave(false);
  await until(() => [...room.state.players.values()].some((p: any) => p.disconnected), "ที่นั่งรอต่อใหม่");
  assert.deepEqual(await del(w), { ok: false, reason: "online" }, "ที่นั่งรอต่อใหม่");
  await until(() => !getPresence().where(w.playerId) && !getPresence().isSettling(w.playerId), "ที่นั่งหมดเวลาและบันทึกเสร็จ", 6000);
  const done = await del(w);
  assert.equal(done.ok, true);
  assert.deepEqual(await roster(w), [null, null, null]);
  // เข้าเกมด้วยตั๋วเดิมของช่องนี้หลังลบ: ไม่มีห้องไหนให้ที่นั่ง
  await assert.rejects(colyseus.sdk.joinById(room.roomId, { accountTicket: w.ticket(), accountSlot: "main", name: "x" }), (e: { code?: number }) => e.code === 4214);
  assert.equal(room.state.players.size, 0);
  assert.equal(getPresence().where(w.playerId), undefined);
  assert.equal(getPresence().size, 0);
});
