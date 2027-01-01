// (G15.70) การตั้งค่าของผู้เล่นตามบัญชี: ครั้งแรกส่งของในเครื่องขึ้นไป · หลังจากนั้นของเซิร์ฟเวอร์ชนะ · เน็ตหลุด ปิดหน้า และหลายบัญชีในเครื่องเดียว
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanSettings, PLAYER_SETTINGS, type SettingName, type SettingsReply, type SettingsSave, type SettingValues } from "@upclass/shared/player-settings.ts";
import { DisplayStore } from "../src/logic/display-settings.ts";
import { OWNER_KEY, PENDING_MS, PlayerStorage, SETTING_KEYS, SettingsSendError, SettingsSync, SEND_AFTER_MS, type SyncOptions } from "../src/logic/player-storage.ts";
import { SoundStore, SOUND_DEFAULTS } from "../src/logic/sound-settings.ts";

class Memory {
  readonly map = new Map<string, string>();
  full = false;
  get length() { return this.map.size; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.full) throw new Error("full"); this.map.set(k, v); }
  removeItem(k: string) { this.map.delete(k); }
}
/** เซิร์ฟเวอร์จำลอง กติกาเดียวกับ auth/player-settings.ts */
class Server {
  readonly shelves = new Map<string, SettingValues>();
  down = false;
  gone = false;
  saves: { body: SettingsSave; keepalive: boolean }[] = [];
  loads = 0;
  shelf(owner: string) { return { owner, known: this.shelves.has(owner), values: structuredClone(this.shelves.get(owner) ?? {}) }; }
  post(account: string, heroes: Record<string, string>) {
    return async (path: string, raw: unknown, keepalive: boolean): Promise<unknown> => {
      if (path === "settings") this.loads++;
      if (this.down) throw new TypeError("network");
      if (this.gone) throw new SettingsSendError(true);
      const body = structuredClone(raw) as SettingsSave, hero = heroes[body.slot];
      if (path === "settings") return { account: this.shelf(account), ...(hero ? { character: this.shelf(hero) } : {}) } satisfies SettingsReply;
      if (body.account !== account || (body.character && body.character !== hero)) throw new SettingsSendError(true);
      this.saves.push({ body, keepalive });
      const clean = cleanSettings(body.values);
      for (const [owner, scope] of [[account, "account"], [hero, "character"]] as const) if (owner) {
        this.shelves.set(owner, { ...this.shelves.get(owner), ...Object.fromEntries(Object.entries(clean).filter(([n]) => PLAYER_SETTINGS[n as SettingName].scope === scope)) });
      }
      return { ok: true };
    };
  }
}
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); await new Promise((r) => setImmediate(r)); };
class Clock {
  now = 1_000_000;
  private id = 0;
  readonly timers = new Map<number, { at: number; fn: () => void }>();
  later = (fn: () => void, ms: number) => { this.timers.set(++this.id, { at: this.now + ms, fn }); return this.id; };
  cancel = (t: unknown) => void this.timers.delete(t as number);
  async pass(ms: number) {
    const end = this.now + ms;
    for (;;) {
      await settle();
      const next = [...this.timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      this.timers.delete(next[0]); this.now = Math.max(this.now, next[1].at); next[1].fn();
    }
    this.now = end; await settle();
  }
}
/** เปิดหน้าเกมหนึ่งครั้งบนเครื่องนี้ */
async function page(disk: Memory, server: Server, clock: Clock, who = "anna", slot = "main", extra: Partial<SyncOptions> = {}) {
  const storage = new PlayerStorage(() => disk), sync = new SettingsSync(storage);
  // เกมสร้างที่เก็บเสียงก่อนค่าจากเซิร์ฟเวอร์มาถึงได้
  const sound = new SoundStore(storage), display = new DisplayStore(storage);
  storage.onApplied(SETTING_KEYS.sound, () => sound.reload());
  storage.onApplied(SETTING_KEYS.display, () => display.reload());
  const started = sync.start({ post: server.post(who, { main: who + "-hero", extra: who + "-second" }), slot, autoSlot: slot, touch: false, now: () => clock.now, later: clock.later, cancel: clock.cancel, ...extra });
  await settle();
  return { storage, sync, sound, display, started, auto: (hp?: number) => {
    const key = SETTING_KEYS.auto + slot;
    if (hp !== undefined) storage.setItem(key, JSON.stringify({ v: 9, hp }));
    return (JSON.parse(storage.getItem(key) ?? "{}") as { hp?: number }).hp;
  }, hud: (n?: number) => { if (n !== undefined) storage.setItem(SETTING_KEYS.hudPc, String(n)); return storage.getItem(SETTING_KEYS.hudPc); } };
}

test("first visit sends what this device has, and never sends defaults", async () => {
  const disk = new Memory(), server = new Server(), clock = new Clock();
  disk.setItem(SETTING_KEYS.sound, JSON.stringify({ ...SOUND_DEFAULTS, master: 20 }));
  const p = await page(disk, server, clock); await clock.pass(10);
  assert.equal(p.sound.get().master, 20);
  assert.deepEqual(server.saves.map((s) => s.body.values), [{ sound: { ...SOUND_DEFAULTS, master: 20 } }]);
  await page(disk, server, clock); await clock.pass(5000);
  assert.equal(server.saves.length, 1, "nothing new on the next visit");
  // เบราว์เซอร์ว่างครั้งแรก: ไม่มีค่าให้ส่ง แต่เซิร์ฟเวอร์รู้ว่าเคยมาแล้ว
  const other = new Server(); await page(new Memory(), other, clock); await clock.pass(10);
  assert.deepEqual(other.saves.map((s) => s.body.values), [{}]);
});

test("an empty browser gets everything back before the game starts", async () => {
  const server = new Server(), clock = new Clock();
  const a = await page(new Memory(), server, clock); await clock.pass(10);
  a.sound.set({ on: false, steps: 5 }); a.display.set({ dodgeText: false }); a.hud(70); a.auto(65);
  await clock.pass(SEND_AFTER_MS + 10);
  assert.equal(server.saves.length, 2, "one greeting and one combined save");
  const disk = new Memory(), b = await page(disk, server, clock); await b.started;
  assert.deepEqual([b.sound.get().on, b.sound.get().steps, b.display.on("dodgeText"), b.hud(), b.auto()], [false, 5, false, "70", 65]);
  assert.ok(disk.getItem(SETTING_KEYS.sound), "a copy stays on the device");
});

test("the server's value beats an old copy on this device", async () => {
  const server = new Server(), clock = new Clock(), home = new Memory(), phone = new Memory();
  (await page(home, server, clock)).sound.set({ master: 10 }); await clock.pass(2000);
  (await page(phone, server, clock)).sound.set({ master: 90 }); await clock.pass(2000);
  assert.equal((await page(home, server, clock)).sound.get().master, 90);
});

test("phone and computer keep their own HUD size", async () => {
  const server = new Server(), clock = new Clock();
  (await page(new Memory(), server, clock)).hud(60); await clock.pass(2000);
  const phone = await page(new Memory(), server, clock, "anna", "main", { touch: true });
  assert.equal(phone.hud(), null, "the computer's size does not reach the phone");
  phone.hud(105); await clock.pass(2000);
  assert.equal((await page(new Memory(), server, clock)).hud(), "60");
  assert.deepEqual(server.shelves.get("anna"), { hudPc: 60, hudTouch: 105 });
});

test("AUTO belongs to each character, the rest to the account", async () => {
  const server = new Server(), clock = new Clock();
  const one = await page(new Memory(), server, clock); one.auto(40); one.hud(75); await clock.pass(2000);
  const two = await page(new Memory(), server, clock, "anna", "extra");
  assert.deepEqual([two.auto(), two.hud()], [undefined, "75"]);
  two.auto(15); await clock.pass(2000);
  assert.equal((await page(new Memory(), server, clock)).auto(), 40);
  assert.equal((await page(new Memory(), server, clock, "anna", "extra")).auto(), 15);
});

test("two accounts in one browser do not overwrite each other", async () => {
  const server = new Server(), clock = new Clock(), disk = new Memory();
  (await page(disk, server, clock)).sound.set({ master: 11 }); await clock.pass(2000);
  // บัญชีที่สองมาครั้งแรก: เริ่มจากค่าที่เครื่องนี้ใช้อยู่ (ไม่กลับเป็นค่าเริ่มต้น)
  const bob = await page(disk, server, clock, "bob"); assert.equal(bob.sound.get().master, 11);
  bob.sound.set({ master: 77 }); bob.display.set({ playerNames: false }); bob.auto(95); await clock.pass(2000);
  const anna = await page(disk, server, clock);
  assert.deepEqual([anna.sound.get().master, anna.display.on("playerNames"), anna.auto()], [11, true, undefined], "nothing of bob's leaks in");
  await clock.pass(2000);
  assert.deepEqual(server.shelves.get("anna"), { sound: { ...SOUND_DEFAULTS, master: 11 } });
  const back = await page(disk, server, clock, "bob"); assert.deepEqual([back.sound.get().master, back.display.on("playerNames"), back.auto()], [77, false, 95]);
});

test("dragging a slider is one save within a second", async () => {
  const server = new Server(), clock = new Clock(), p = await page(new Memory(), server, clock); await clock.pass(10);
  for (let v = 0; v < 30; v++) { p.sound.set({ master: v }); await clock.pass(20); }
  await clock.pass(SEND_AFTER_MS);
  assert.ok(server.saves.length <= 3, String(server.saves.length));
  assert.equal((server.shelves.get("anna")!.sound as { master: number }).master, 29);
  assert.ok(SEND_AFTER_MS < 1000);
});

test("a change made offline is sent when the network returns", async () => {
  const server = new Server(), clock = new Clock(), p = await page(new Memory(), server, clock); await clock.pass(10);
  server.down = true; p.hud(55); await clock.pass(60_000); assert.equal(server.shelves.get("anna")!.hudPc, undefined);
  p.hud(65); server.down = false; p.sync.online(); await clock.pass(10);
  assert.equal(server.shelves.get("anna")!.hudPc, 65, "at once, without waiting for the next try");
  await clock.pass(60_000); assert.equal(server.saves.length, 2);
});

test("a change that never reached the server survives a refresh, but not for ever", async () => {
  const server = new Server(), clock = new Clock(), disk = new Memory();
  const p = await page(disk, server, clock); p.hud(90); await clock.pass(2000);
  server.down = true; p.hud(50); p.sync.leave(); await clock.pass(10); server.down = false;
  const again = await page(disk, server, clock); assert.equal(again.hud(), "50"); await clock.pass(2000);
  assert.equal(server.shelves.get("anna")!.hudPc, 50);
  server.down = true; again.hud(110); await clock.pass(10); server.down = false; clock.now += PENDING_MS;
  assert.equal((await page(disk, server, clock)).hud(), "50", "an old unsent change loses to the account");
});

test("closing the page writes waiting AUTO changes first and sends with keepalive", async () => {
  const server = new Server(), clock = new Clock(), p = await page(new Memory(), server, clock); await clock.pass(10);
  p.sync.beforeFlush(() => p.auto(35)); p.sync.leave(); await settle();
  assert.deepEqual([server.saves.at(-1)!.keepalive, server.saves.at(-1)!.body.values.auto], [true, { v: 9, hp: 35 }]);
  p.hud(80); await p.sync.flush(); assert.equal(server.shelves.get("anna")!.hudPc, 80, "leaving for the character page waits for the save");
});

test("server silent at the start: the game opens with this device's values and follows later", async () => {
  const server = new Server(), clock = new Clock(), disk = new Memory();
  (await page(disk, server, clock)).hud(60); await clock.pass(2000);
  server.down = true;
  const p = await page(disk, server, clock); let open = false; void p.started.then(() => { open = true; }); await settle();
  assert.equal(open, true); assert.equal(p.hud(), "60");
  p.sound.set({ master: 33 }); server.down = false; await clock.pass(3000);
  assert.equal((server.shelves.get("anna")!.sound as { master: number }).master, 33, "a change made meanwhile is not lost");
  // คำขอค้างไม่ตอบ: ไม่กันเกมเกินเวลา
  const slow = await page(disk, server, clock, "anna", "main", { post: () => new Promise(() => undefined) }); let done = false; void slow.started.then(() => { done = true; });
  await clock.pass(4100); assert.equal(done, true);
});

test("a page left open by another account stops sending", async () => {
  const server = new Server(), clock = new Clock(), p = await page(new Memory(), server, clock); await clock.pass(10);
  server.gone = true; p.hud(55); await clock.pass(120_000);
  assert.equal(p.sync.following, false); assert.equal(server.saves.length, 1); assert.equal(p.hud(), "55", "still used on this page");
});

test("no account: same as before, only this device", async () => {
  const disk = new Memory(), storage = new PlayerStorage(() => disk), sound = new SoundStore(storage);
  sound.set({ master: 5 }); assert.equal(new SoundStore(new PlayerStorage(() => disk)).get().master, 5);
  assert.equal(disk.getItem(OWNER_KEY), null);
  disk.full = true; assert.throws(() => storage.setItem("upclass.auto.v2.", "{}"), /full/);
  assert.equal(storage.getItem("upclass.auto.v2."), "{}", "kept while this page is open");
  const none = new PlayerStorage(() => { throw new Error("blocked"); }); assert.equal(none.getItem("x"), null); none.put("x", "1"); assert.equal(none.getItem("x"), "1");
});

test("(G15.73) read news follows the account, seen sales follow each character, and the account is settled only after it answers", async () => {
  const server = new Server(), clock = new Clock();
  const one = await page(new Memory(), server, clock);
  assert.equal(one.sync.settled, true);
  one.storage.setItem(SETTING_KEYS.newsRead, JSON.stringify("2027-01-01-a"));
  one.storage.setItem(SETTING_KEYS.soldSeen + "main", "500");
  await clock.pass(2000);
  const two = await page(new Memory(), server, clock, "anna", "extra");
  assert.deepEqual([two.storage.getItem(SETTING_KEYS.newsRead), two.storage.getItem(SETTING_KEYS.soldSeen + "extra")], ['"2027-01-01-a"', null]);
  assert.equal((await page(new Memory(), server, clock)).storage.getItem(SETTING_KEYS.soldSeen + "main"), "500");
  const disk = new Memory(); disk.setItem(SETTING_KEYS.newsRead, '"2026-12-01-x"');
  server.down = true;
  const late = await page(disk, server, clock);
  assert.equal(late.sync.settled, false);
});
