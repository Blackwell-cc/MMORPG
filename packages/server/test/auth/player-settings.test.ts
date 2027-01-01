// (G15.70) เซิร์ฟเวอร์จำการตั้งค่าของผู้เล่น: ต่อบัญชี ต่อตัวละคร ผ่าน /account-api จริง · เซฟรุ่นเดิม · ไม่รับค่าแปลก
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { SETTINGS_REQUEST_BYTES, type SettingsReply } from "@upclass/shared/player-settings.ts";
import { Accounts, SESSION_IDLE_MS } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { cookieName } from "../../src/auth/cookie.ts";
import { PlayerSettings, SETTINGS_RATE } from "../../src/auth/player-settings.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { PresenceBoard } from "../../src/world/presence.ts";

const ORIGIN = "http://game.test", derive = async (p: string, s: string) => createHash("sha512").update(s + p).digest();

async function world(t: TestContext, on = true) {
  const dir = mkdtempSync(join(tmpdir(), "settings-")), file = join(dir, "game.sqlite"), clock = { now: Date.now() };
  let services!: ReturnType<typeof createDurableServices>, accounts!: Accounts, web!: ReturnType<typeof createServer>, base = "";
  const open = async () => {
    services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
    accounts = new Accounts(file, Date.now, { derive });
    const entry = new CharacterEntry(accounts, services.save, { presence: () => new PresenceBoard(), social: () => ({ forgetPlayer() {} }) });
    const setup = accountSetup({}, accounts, ORIGIN, false, entry, undefined, undefined, w.on ? new PlayerSettings(accounts, () => clock.now) : undefined);
    let handler!: (req: unknown, res: unknown, next: () => void) => void;
    (setup.server!.express as (app: unknown) => void)({ use: (f: typeof handler) => { handler = f; } });
    web = createServer((req, res) => handler(req, res, () => { res.statusCode = 404; res.end("{}"); })).listen(0, "127.0.0.1");
    await once(web, "listening"); base = `http://127.0.0.1:${(web.address() as AddressInfo).port}/account-api/`;
  };
  const close = async () => { web.closeAllConnections(); web.close(); accounts.close(); await services.save.close(); };
  const w = {
    clock, on, get db() { return accounts.db; }, get accounts() { return accounts; },
    restart: async () => { await close(); await open(); },
    async call(token: string | undefined, path: string, body: unknown = {}) {
      const res = await fetch(base + path, { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/json", ...(token ? { Cookie: `${cookieName}=${token}` } : {}) }, body: JSON.stringify(body) });
      return { status: res.status, data: (await res.json()) as any };
    },
    status: async (token: string) => (await fetch(base + "status", { headers: { Cookie: `${cookieName}=${token}` } })).json() as Promise<any>,
    async join(name: string) {
      const { token } = await accounts.register(name, randomUUID());
      for (const slot of ["main", "extra"]) assert.equal((await w.call(token, "create-character", { slot, name: name + slot, appearance: "M01:3:0" })).data.ok, true);
      const load = async (slot = "main") => (await w.call(token, "settings", { slot })).data as SettingsReply;
      const save = async (values: unknown, slot = "main", over: object = {}) => {
        const s = await load(slot);
        return (await w.call(token, "settings-save", { slot, account: s.account.owner, character: s.character?.owner, values, ...over })).status;
      };
      return { token, load, save };
    },
  };
  await open();
  t.after(async () => { await close(); rmSync(dir, { recursive: true, force: true }); });
  return w;
}
const SOUND = { on: false, master: 30, combat: 40, steps: 0, pickup: 10 };

test("account settings reach every character, AUTO only its own, and all survive a restart", async (t) => {
  const w = await world(t), a = await w.join("anna"), b = await w.join("bobby");
  assert.equal((await w.status(a.token)).settings, true);
  const first = await a.load(); assert.deepEqual([first.account.known, first.account.values, first.character!.known], [false, {}, false]);
  assert.equal(await a.save({ sound: SOUND, hudPc: 70, hudTouch: 100, auto: { v: 9, hp: 65, hold: true } }), 200);
  assert.equal(await a.save({ auto: { v: 9, hp: 20 } }, "extra"), 200);
  await w.restart();
  const main = await a.load(), extra = await a.load("extra");
  assert.deepEqual(main.account, { owner: first.account.owner, known: true, values: { sound: SOUND, hudPc: 70, hudTouch: 100 } });
  assert.deepEqual(extra.account, main.account);
  assert.deepEqual([main.character!.values, extra.character!.values], [{ auto: { v: 9, hp: 65, hold: true } }, { auto: { v: 9, hp: 20 } }]);
  assert.notEqual(main.character!.owner, extra.character!.owner);
  const other = await b.load(); assert.deepEqual([other.account.known, other.account.values, other.character!.values], [false, {}, {}]);
  assert.ok(!JSON.stringify(main).includes(w.accounts.session(a.token)!.id), "no account id leaves the server");
  // ส่งเฉพาะที่เปลี่ยน: ค่าอื่นอยู่ครบ
  assert.equal(await a.save({ hudPc: 55 }), 200); assert.deepEqual((await a.load()).account.values, { sound: SOUND, hudPc: 55, hudTouch: 100 });
});

test("only known values are kept, and a page of another account or character writes nothing", async (t) => {
  const w = await world(t), a = await w.join("anna"), b = await w.join("bobby");
  assert.equal(await a.save({ coins: 1e9, level: 50, sound: { on: true, master: 1e9, x: "y".repeat(500) }, display: "no", auto: { hp: 51, skills: ["<script>"], targets: { "m!": [] } } }), 200);
  const s = await a.load();
  assert.deepEqual([s.account.values, s.character!.values], [{ sound: { on: true, master: 100, combat: 100, steps: 50, pickup: 100 } }, { auto: { skills: [], targets: {} } }]);
  const theirs = await b.load();
  assert.equal(await a.save({ hudPc: 50 }, "main", { account: theirs.account.owner }), 409);
  assert.equal(await a.save({ hudPc: 50, auto: { hp: 5 } }, "main", { character: (await a.load("extra")).character!.owner }), 409);
  assert.equal(await a.save({ hudPc: 50 }, "main", { account: undefined }), 409);
  assert.deepEqual([(await a.load()).account.values.hudPc, (await b.load()).account.known], [undefined, false]);
  assert.equal((await w.call(undefined, "settings", { slot: "main" })).status, 401);
  assert.equal((await w.call(a.token, "settings-save", { values: { x: "y".repeat(SETTINGS_REQUEST_BYTES) } })).status, 413);
  for (const body of [null, 5, [], { slot: 3 }]) assert.ok([200, 409].includes((await w.call(a.token, "settings-save", body)).status));
  assert.equal((await a.load("third")).character, undefined, "an empty slot has no character shelf");
});

test("each account has its own limit, and the same value again is not written", async (t) => {
  const w = await world(t), a = await w.join("anna"), b = await w.join("bobby");
  await a.save({ hudPc: 60 }); const at = () => w.db.prepare("SELECT saved_at FROM account_settings WHERE name='hudPc'").get()!.saved_at;
  const was = at(); w.clock.now += 5; await a.save({ hudPc: 60 }); assert.equal(at(), was);
  let refused = 0; for (let i = 0; i < SETTINGS_RATE.count; i++) if ((await w.call(a.token, "settings", { slot: "main" })).status === 429) refused++;
  assert.ok(refused > 0); assert.equal((await w.call(b.token, "settings", { slot: "main" })).status, 200, "a brother in the same house still plays");
  w.clock.now += SETTINGS_RATE.windowMs + 1; assert.equal((await w.call(a.token, "settings", { slot: "main" })).status, 200);
});

test("the save keeps its version, a server without this feature opens it, and a new character starts clean", async (t) => {
  const w = await world(t), version = () => w.db.prepare("PRAGMA user_version").get(), was = version();
  const a = await w.join("anna"); await a.save({ auto: { hp: 10 } });
  assert.deepEqual(version(), was);
  assert.equal(w.db.prepare("PRAGMA synchronous").get()!.synchronous, 2, "the shared connection waits for the disk again");
  const gone = await w.call(a.token, "delete-character", { slot: "main", name: "annamain" }); assert.equal(gone.data.ok, true, JSON.stringify(gone));
  await w.call(a.token, "create-character", { slot: "main", name: "annanew", appearance: "M01:3:0" });
  assert.deepEqual((await a.load()).character!.values, {}, "a new character does not get the deleted one's AUTO");
  await a.save({ hudPc: 95, auto: { hp: 25 } });
  w.on = false; await w.restart(); assert.equal((await w.call(a.token, "characters")).data.slots[0].character.name, "annanew");
  w.on = true; await w.restart(); const s = await a.load(); assert.deepEqual([s.account.values.hudPc, s.character!.values], [95, { auto: { hp: 25 } }], "going back and forward keeps the settings");
});

test("a server without this feature says so and the game keeps settings on the device", async (t) => {
  const w = await world(t, false), a = await w.join("anna");
  assert.equal((await w.status(a.token)).settings, undefined);
  assert.equal((await w.call(a.token, "settings", { slot: "main" })).status, 404);
});

test("(G17.75) the big sign counts as seen for everyone who came in since the move, and for no one else", async (t) => {
  const w = await world(t), since = Date.now(), before = await w.join("anna"), after = await w.join("bobby");
  const id = (token: string) => w.accounts.session(token)!.id;
  w.db.prepare("UPDATE login_sessions SET expires=? WHERE account_id=?").run(since + SESSION_IDLE_MS - 1000, id(before.token));
  w.db.prepare("UPDATE login_sessions SET expires=? WHERE account_id=?").run(since + SESSION_IDLE_MS + 1000, id(after.token));
  const settings = new PlayerSettings(w.accounts);
  assert.equal(settings.signSeenSince("2027-01-01-web-name", since), 1);
  assert.equal(settings.signSeenSince("2027-01-01-web-name", since), 0, "every later start writes nothing");
  assert.deepEqual([(await before.load()).account.values, (await after.load()).account.values], [{}, { signSeen: "2027-01-01-web-name" }]);
  assert.equal((await after.load()).account.known, false, "a first visit still sends the settings of its device");
  assert.equal(await before.save({ signSeen: "2027-01-01-web-name" }), 200);
  assert.deepEqual((await before.load()).account.values, { signSeen: "2027-01-01-web-name" });
});
