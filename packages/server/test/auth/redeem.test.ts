// (G11.103 G11.104) กรอกโค้ดทีมงานและชวนเพื่อน บนเซฟจริงชั่วคราว: กติกา ส่งซ้ำ ปิดเปิดเซิร์ฟเวอร์กลางทาง สิทธิ์สุดท้าย และกันเดา
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { codeKey, CODE_LETTERS, REDEEM, type RedeemRules } from "@upclass/shared/data/redeem.ts";
import { AccountError, Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { checkStaffCode, createStaffCode, REDEEM_TEXT, RedeemCodes, staffCodes, stopStaffCode, type StaffCodeInput } from "../../src/auth/redeem.ts";
import { startRedeemCodes } from "../../src/auth/redeem-start.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { firstClassChanged, onFirstClassChanged } from "../../src/growth/class-change-hook.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { tradable } from "../../src/social/exchange.ts";
import { PresenceBoard } from "../../src/world/presence.ts";
import { describe as describeCode, parseItem, thaiTime } from "../../../../tools/server/redeem-code.mts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const derive = async (password: string, salt: string) => createHash("sha512").update(salt + password).digest();
const DAY = 86_400_000;
const refused = (text: string, status?: number) => (e: unknown) => e instanceof AccountError && e.message === text && (status === undefined || e.status === status);
const refusedWait = (e: unknown) => e instanceof AccountError && e.status === 429;

function world(t: TestContext, rules: RedeemRules = REDEEM) {
  const dir = mkdtempSync(join(tmpdir(), "redeem-"));
  const file = join(dir, "game.sqlite");
  const clock = { now: Date.now() };
  const online = new Set<string>();
  const open = () => {
    const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
    const accounts = new Accounts(file, Date.now, { derive });
    const entry = new CharacterEntry(accounts, services.save, { presence: () => new PresenceBoard(), social: () => ({ forgetPlayer() {} }) });
    const codes = new RedeemCodes(accounts, { now: () => clock.now, rules, online: (id) => online.has(id) });
    return { services, accounts, entry, codes };
  };
  let live = open();
  const close = async () => { live.accounts.close(); await live.services.save.close(); };
  t.after(async () => { await close(); rmSync(dir, { recursive: true, force: true }); });
  let n = 0;
  const w = {
    file, clock, online,
    get db() { return live.accounts.db; },
    get codes() { return live.codes; },
    get accounts() { return live.accounts; },
    get entry() { return live.entry; },
    get services() { return live.services; },
    restart: async () => { await close(); live = open(); },
    /** friendCode = โค้ดเพื่อนที่ใส่ตอนสมัคร (G11.119) */
    account: async (friendCode?: string, place = `place-${n}`) =>
      live.accounts.session((await live.accounts.register(`user_${++n}`, "first password", [], undefined, live.codes.signUp(friendCode, place))).token)!.id,
    character: async (accountId: string, slot = "main") => {
      const made = await live.entry.create(accountId, { slot, name: `Hero${String.fromCharCode(65 + (++n % 26))}${n}x`, appearance: "M01:3:0" }) as { ok: boolean };
      assert.equal(made.ok, true, JSON.stringify(made));
      return String((live.accounts.db.prepare("SELECT player_id FROM players WHERE player_key=?").get(live.accounts.slotKey(accountId, slot)) as { player_id: string }).player_id);
    },
    player: async (friendCode?: string) => { const id = await w.account(friendCode); return { id, hero: await w.character(id) }; },
    /** เปลี่ยนอาชีพจริงผ่านเซฟ · tell = เกมบอกระบบโค้ดทันที (ไม่บอก = เซิร์ฟเวอร์ปิดไปก่อน) */
    change: async (playerId: string, tell = true) => {
      live.accounts.db.prepare("UPDATE players SET level=10 WHERE player_id=?").run(playerId);
      const out = await live.services.save.changeFirstClass!({ playerId, jobId: "warrior", level: 10 });
      assert.equal(out.ok, true);
      if (tell) live.codes.classChanged(playerId);
    },
    mail: (playerId: string) => live.accounts.db.prepare("SELECT title,items_json,coins FROM mail_messages WHERE player_id=? ORDER BY id").all(playerId) as { title: string; items_json: string; coins: number }[],
    staff: (more: Partial<StaffCodeInput> = {}) => createStaffCode(live.accounts.db, { title: "ของขวัญ", items: [{ itemTypeId: "use.boost-base-bound", qty: 2 }], coins: 500, startsAt: clock.now - 1, endsAt: clock.now + DAY, uses: 100, ...more }, clock.now),
  };
  return w;
}
type World = ReturnType<typeof world>;
/** ใส่โค้ดผ่านตัวละครช่องแรก */
const use = (w: World, accountId: string, code: unknown, place?: string) => w.codes.redeem(accountId, "main", code, place ?? accountId);
const inviteMail = (w: World, playerId: string) => w.mail(playerId).filter((m) => m.title === REDEEM_TEXT.inviterTitle).length;

test("รูปที่ใช้เทียบ: ไม่สนตัวพิมพ์ เว้นวรรค ขีด และตัวที่หน้าตาเหมือนกัน", () => {
  assert.equal(codeKey(" abcd-efgh "), "ABCDEFGH");
  assert.equal(codeKey("he11o"), codeKey("HELLO".replace("O", "0")));
  assert.equal(codeKey("he-llo"), codeKey("HEIL0"));
  for (const bad of ["", "โค้ด", "AB'--", "A".repeat(61), 5, null, undefined, {}]) assert.equal(codeKey(bad), "", String(bad));
  for (const c of "0O1IL") assert.ok(!CODE_LETTERS.includes(c));
  for (const c of CODE_LETTERS) assert.equal(codeKey(c), c);
});

test("รางวัลคนชวนเป็นการ์ดติดตัวทุกใบ และของเพื่อนที่ถูกชวนยังว่าง", () => {
  assert.equal(REDEEM.inviterReward.length, 3);
  for (const { itemTypeId, qty } of REDEEM.inviterReward) {
    assert.equal(tradable(itemTypeId), false, itemTypeId);
    assert.ok(!sellPriceOf(itemTypeId), itemTypeId);
    assert.equal(qty, 1);
  }
  assert.deepEqual(REDEEM.friendReward, []);
});

test("โค้ดทีมงาน: ของเข้าจดหมายของตัวที่ใส่ บัญชีละครั้ง ส่งซ้ำไม่ได้ซ้ำ ตัวอื่นในบัญชีก็ไม่ได้", async (t) => {
  const w = world(t);
  const a = await w.player();
  const second = await w.character(a.id, "extra");
  const code = w.staff();
  const done = w.codes.redeem(a.id, "extra", ` ${code.toLowerCase().slice(0, 5)}-${code.toLowerCase().slice(5)} `);
  assert.equal(done.title, "ของขวัญ");
  assert.deepEqual([done.title, done.coins, done.items], ["ของขวัญ", 500, [{ itemTypeId: "use.boost-base-bound", qty: 2 }]]);
  assert.equal(w.mail(second).length, 1);
  for (const slot of ["extra", "main"]) assert.throws(() => w.codes.redeem(a.id, slot, code), refused(REDEEM_TEXT.used));
  assert.equal(w.mail(second).length + w.mail(a.hero).length, 1);
  // รับของจริงจากจดหมาย
  const box = w.services.mailbox;
  const id = box.act(second, { action: "list" })!.page!.messages[0]!.id;
  assert.equal(box.act(second, { action: "claim", id })!.result!.status, "claimed");
  assert.equal(box.act(second, { action: "claim", id })!.result!.status, "already-claimed");
  // ลบตัวละครแล้วสร้างใหม่ก็ใช้ซ้ำไม่ได้
  const name = (w.db.prepare("SELECT name FROM players WHERE player_id=?").get(second) as { name: string }).name;
  assert.equal((await w.entry.delete(a.id, { slot: "extra", name })).ok, true);
  await w.character(a.id, "extra");
  assert.throws(() => w.codes.redeem(a.id, "extra", code), refused(REDEEM_TEXT.used));
  assert.equal(staffCodes(w.db)[0]!.used, 1);
});

test("โค้ดที่ไม่มี ยังไม่เริ่ม หมดเวลา ครบจำนวน และปิดแล้ว ตอบเหมือนกันทุกตัวอักษร", async (t) => {
  const w = world(t);
  const [a, b] = [await w.player(), await w.player()];
  const early = w.staff({ startsAt: w.clock.now + 1000 });
  const ended = w.staff({ endsAt: w.clock.now + 500 });
  const full = w.staff({ uses: 1 });
  const stopped = w.staff();
  use(w, b.id, full);
  assert.equal(stopStaffCode(w.db, stopped), true);
  assert.equal(stopStaffCode(w.db, stopped), false);
  w.clock.now += 500;
  for (const code of ["NOSUCHCODE", "โค้ดไทย", early, ended, full, stopped]) assert.throws(() => use(w, a.id, code), refused(REDEEM_TEXT.unknown, 400), code);
  w.clock.now += 500;
  assert.equal(use(w, a.id, early).title, "ของขวัญ", "ถึงเวลาแล้วใช้ได้");
  assert.equal(w.mail(a.hero).length, 1);
  assert.throws(() => use(w, a.id, "  "), refused(REDEEM_TEXT.empty));
});

test("ไม่มีตัวละครในช่องนั้น = ไม่เสียสิทธิ์", async (t) => {
  const w = world(t);
  const id = await w.account();
  const code = w.staff({ uses: 1 });
  for (const slot of ["main", "extra", "fourth", undefined, 1]) assert.throws(() => w.codes.redeem(id, slot, code), refused(REDEEM_TEXT.noCharacter));
  assert.equal(staffCodes(w.db)[0]!.used, 0);
  await w.character(id);
  use(w, id, code);
});

test("ส่งจดหมายไม่ได้ = ไม่นับจำนวนและไม่จดว่าใช้แล้ว", async (t) => {
  const w = world(t);
  const a = await w.player();
  const code = w.staff();
  w.db.exec("CREATE TRIGGER no_mail BEFORE INSERT ON mail_messages BEGIN SELECT RAISE(ABORT,'disk'); END");
  assert.throws(() => use(w, a.id, code), /disk/);
  w.db.exec("DROP TRIGGER no_mail");
  assert.equal(staffCodes(w.db)[0]!.used, 0);
  assert.equal(use(w, a.id, code).title, "ของขวัญ");
});

test("สิทธิ์สุดท้าย: สองโปรเซสใส่โค้ดพร้อมกัน ได้คนเดียว", async (t) => {
  const w = world(t);
  const players = [await w.player(), await w.player()];
  const code = w.staff({ uses: 1 });
  // คนละโปรเซส คนละการเชื่อมต่อ เริ่มที่เวลาเดียวกัน
  const script = `
    import { Accounts } from "./packages/server/src/auth/accounts.ts";
    import { RedeemCodes } from "./packages/server/src/auth/redeem.ts";
    const [file, id, code, at] = process.argv.slice(1);
    const codes = new RedeemCodes(new Accounts(file));
    while (Date.now() < Number(at));
    try { codes.redeem(id, "main", code); console.log("GOT"); } catch (e) { console.log("NO " + e.message); }`;
  const { spawn } = await import("node:child_process");
  const at = String(Date.now() + 6000);
  const outs = await Promise.all(players.map(async (p) => {
    const child = spawn(process.execPath, ["--import", "tsx", "--input-type=module", "-e", script, w.file, p.id, code, at], { cwd: ROOT });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    await once(child, "close");
    return out;
  }));
  assert.equal(outs.filter((o) => o.includes("GOT")).length, 1, outs.join("|"));
  assert.equal(outs.filter((o) => o.includes(REDEEM_TEXT.unknown)).length, 1, outs.join("|"));
  assert.equal(players.reduce((n, p) => n + w.mail(p.hero).length, 0), 1);
  assert.equal(staffCodes(w.db)[0]!.used, 1);
});

test("G11.119 โค้ดเพื่อน: บัญชีละโค้ดไม่เปลี่ยน ใส่ได้ตอนสมัครเท่านั้น ในเกมใส่ไม่ได้ไม่ว่าเลเวลไหน", async (t) => {
  const w = world(t);
  const [a, old] = [await w.player(), await w.player()];
  const code = w.codes.view(a.id).code;
  assert.match(code, /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  await w.restart();
  assert.equal(w.codes.view(a.id).code, code);
  assert.notEqual(w.codes.view(old.id).code, code);

  const b = await w.player(code.toLowerCase().replace("-", " "));
  assert.deepEqual(w.codes.view(a.id), { code, invited: 1, reached: 0, paid: 0, limit: 10 });
  assert.equal(w.mail(a.hero).length + w.mail(b.hero).length, 0, "ยังไม่เปลี่ยนอาชีพ = ยังไม่ได้ของ");

  // เล่นอยู่แล้วค่อยมาใส่: ตัวใหม่เลเวล 1 เลเวล 10 หรือเปลี่ยนอาชีพแล้ว ได้คำตอบเดียวกันและไม่นับ
  assert.throws(() => use(w, a.id, code), refused(REDEEM_TEXT.own, 409));
  assert.throws(() => use(w, old.id, code), refused(REDEEM_TEXT.signUpOnly, 409));
  w.db.prepare("UPDATE players SET level=10 WHERE player_id=?").run(old.hero);
  assert.throws(() => use(w, old.id, code), refused(REDEEM_TEXT.signUpOnly, 409));
  await w.change(old.hero);
  assert.throws(() => use(w, old.id, code), refused(REDEEM_TEXT.signUpOnly, 409));
  assert.throws(() => use(w, b.id, w.codes.view(old.id).code), refused(REDEEM_TEXT.signUpOnly, 409));
  assert.equal(w.codes.view(a.id).invited, 1);
  assert.equal(inviteMail(w, a.hero), 0);
});

test("G11.119 สมัครโดยไม่มีโค้ดหรือเว้นว่าง = สมัครได้ · โค้ดผิด โค้ดทีมงาน = ไม่สร้างบัญชี และเดารัวไม่ได้", async (t) => {
  const w = world(t);
  const code = w.codes.view(await w.account()).code;
  for (const empty of [undefined, null, "", "   "]) assert.equal(w.codes.signUp(empty), undefined);
  const count = () => (w.db.prepare("SELECT count(*) n FROM login_accounts").get() as { n: number }).n;
  const before = count();
  for (const bad of ["ABCD2345", w.staff(), "โค้ดไทย", "x".repeat(200), 12345678, {}, [code]]) {
    await assert.rejects((async () => w.account(bad as string, "home"))(), refused(REDEEM_TEXT.unknownFriend, 400), String(bad));
  }
  assert.equal(count(), before);
  for (let i = 7; i < REDEEM.wrong.perPlace; i++) assert.throws(() => w.codes.signUp(`WRONG${i}X`, "home"), refused(REDEEM_TEXT.unknownFriend));
  assert.throws(() => w.codes.signUp(code, "home"), refusedWait);
  assert.equal(w.codes.signUp("", "home"), undefined, "ไม่ใส่โค้ดยังสมัครได้");
  assert.ok(w.codes.signUp(code, "elsewhere"));
});

test("G11.119 บัญชีกับโค้ดเพื่อนบันทึกพร้อมกัน: จดโค้ดไม่ได้ = ไม่มีบัญชีค้าง · ชื่อซ้ำ = ไม่นับ", async (t) => {
  const w = world(t);
  const a = await w.account();
  const code = w.codes.view(a).code;
  const sign = (name: string) => w.accounts.register(name, "first password", [], undefined, w.codes.signUp(code));
  w.db.exec("CREATE TRIGGER no_invite BEFORE INSERT ON invites BEGIN SELECT RAISE(ABORT,'disk'); END");
  await assert.rejects(sign("newfriend"));
  w.db.exec("DROP TRIGGER no_invite");
  await sign("newfriend");
  await assert.rejects(sign("NewFriend"), (e) => e instanceof AccountError && e.status === 409);
  assert.equal(w.codes.view(a).invited, 1);
});

test("เพื่อนเปลี่ยนอาชีพ: คนชวนได้การ์ดติดตัวชุดเดียว ทำซ้ำ ลบแล้วเปลี่ยนใหม่ หรือตัวที่สองก็ไม่ได้อีก", async (t) => {
  const w = world(t);
  const a = await w.player();
  const code = w.codes.view(a.id).code;
  const b = await w.player(code);
  w.codes.classChanged(b.hero);
  assert.equal(w.mail(a.hero).length, 0, "มีคนเรียกแต่เซฟยังเป็น Novice = ไม่จ่าย");
  await w.change(b.hero);
  assert.deepEqual(w.mail(a.hero).map((m) => [m.title, JSON.parse(m.items_json).map((i: { itemTypeId: string }) => i.itemTypeId).sort(), m.coins]),
    [[REDEEM_TEXT.inviterTitle, ["use.boost-base-bound", "use.boost-drop-bound", "use.boost-job-bound"], 0]]);
  assert.equal(w.mail(b.hero).length, 0, "ของเพื่อนที่ถูกชวนยังไม่เปิด");
  assert.deepEqual(w.codes.view(a.id), { code, invited: 1, reached: 1, paid: 1, limit: 10 });
  w.codes.classChanged(b.hero);
  w.codes.catchUp(b.id);
  w.codes.catchUpAll();
  await w.change(await w.character(b.id, "extra"));
  const name = (w.db.prepare("SELECT name FROM players WHERE player_id=?").get(b.hero) as { name: string }).name;
  assert.equal((await w.entry.delete(b.id, { slot: "main", name })).ok, true);
  await w.change(await w.character(b.id, "main"));
  await w.restart();
  w.codes.catchUpAll();
  assert.equal(inviteMail(w, a.hero), 1);
});

test("เซิร์ฟเวอร์ปิดหลังเปลี่ยนอาชีพ ก่อนส่งรางวัล: ตามส่งตอนเปิดใหม่ และตอนเพื่อนเข้าเกม", async (t) => {
  const w = world(t);
  const a = await w.player();
  const code = w.codes.view(a.id).code;
  const [b, c] = [await w.player(code), await w.player(code)];
  await w.change(b.hero, false);
  await w.change(c.hero, false);
  // เพื่อนลบตัวละครไปก่อนตามส่งด้วย: เปลี่ยนอาชีพจริงแล้ว คนชวนยังได้
  const name = (w.db.prepare("SELECT name FROM players WHERE player_id=?").get(b.hero) as { name: string }).name;
  assert.equal((await w.entry.delete(b.id, { slot: "main", name })).ok, true);
  await w.restart();
  assert.equal(inviteMail(w, a.hero), 0);
  w.codes.catchUp(c.id);
  assert.equal(inviteMail(w, a.hero), 1, "เพื่อนเข้าเกม");
  w.codes.catchUpAll();
  assert.equal(inviteMail(w, a.hero), 2, "เปิดเซิร์ฟเวอร์");
});

test("ส่งรางวัลล้มกลางทาง: ไม่มีอะไรค้างครึ่งเดียว แล้วส่งได้ในครั้งต่อไป", async (t) => {
  const w = world(t);
  const a = await w.player();
  const b = await w.player(w.codes.view(a.id).code);
  w.db.exec("CREATE TRIGGER no_mail BEFORE INSERT ON mail_messages BEGIN SELECT RAISE(ABORT,'disk'); END");
  await w.change(b.hero);
  assert.deepEqual([w.codes.view(a.id).reached, inviteMail(w, a.hero)], [0, 0]);
  w.db.exec("DROP TRIGGER no_mail");
  w.codes.catchUp(b.id);
  assert.deepEqual([w.codes.view(a.id).paid, inviteMail(w, a.hero)], [1, 1]);
});

test("คนชวนไม่มีตัวละคร: รอไว้ แล้วส่งเมื่อสร้างตัวและเข้าเกม · มีหลายตัว = ตัวที่กำลังเล่น แล้วตัวล่าสุด", async (t) => {
  const w = world(t);
  const inviter = await w.account();
  const code = w.codes.view(inviter).code;
  const friends = [await w.player(code), await w.player(code), await w.player(code)];
  await w.change(friends[0]!.hero);
  assert.deepEqual(w.codes.view(inviter), { code, invited: 3, reached: 1, paid: 0, limit: 10 });
  const main = await w.character(inviter);
  w.codes.catchUp(inviter);
  assert.equal(inviteMail(w, main), 1);
  const extra = await w.character(inviter, "extra");
  w.db.prepare("UPDATE players SET updated_at=? WHERE player_id=?").run(w.clock.now + 50_000, extra);
  await w.change(friends[1]!.hero);
  assert.equal(inviteMail(w, extra), 1, "เล่นล่าสุด");
  w.online.add(main);
  await w.change(friends[2]!.hero);
  assert.equal(inviteMail(w, main), 2, "กำลังเล่นอยู่");
});

test("ครบจำนวนที่ให้รางวัล: คนต่อไปยังนับแต่ไม่ได้ของ", async (t) => {
  const w = world(t);
  const a = await w.player();
  const code = w.codes.view(a.id).code;
  for (let i = 0; i < REDEEM.paidFriends + 2; i++) {
    const f = await w.player(code);
    await w.change(f.hero);
  }
  assert.deepEqual(w.codes.view(a.id), { code, invited: 12, reached: 12, paid: 10, limit: 10 });
  assert.equal(inviteMail(w, a.hero), 10);
  await w.restart();
  w.codes.catchUpAll();
  assert.equal(inviteMail(w, a.hero), 10);
});

test("เปิดรางวัลของเพื่อนที่ถูกชวนได้จากไฟล์ข้อมูลอย่างเดียว ได้ครั้งเดียว", async (t) => {
  const w = world(t, { ...REDEEM, friendReward: [{ itemTypeId: "use.boost-base-bound", qty: 1 }] });
  const a = await w.player();
  const b = await w.player(w.codes.view(a.id).code);
  await w.change(b.hero);
  w.codes.classChanged(b.hero);
  assert.deepEqual(w.mail(b.hero).map((m) => m.title), [REDEEM_TEXT.friendTitle]);
});

test("กันเดา: ผิด 10 ครั้งต่อบัญชีต้องรอ 10 นาที และมีเพดานต่อที่อยู่ · โค้ดที่ถูกแต่ใช้ไม่ได้ไม่นับ", async (t) => {
  const w = world(t);
  const [a, b, c] = [await w.player(), await w.player(), await w.player()];
  const own = w.codes.view(a.id).code;
  for (let i = 0; i < 15; i++) assert.throws(() => use(w, a.id, own, "home"), refused(REDEEM_TEXT.own));
  const good = w.staff();
  for (let i = 0; i < 10; i++) assert.throws(() => use(w, a.id, `WRONG${i}XX`, "home"), refused(REDEEM_TEXT.unknown));
  assert.throws(() => use(w, a.id, good, "home"), refusedWait);
  assert.throws(() => use(w, a.id, good, "elsewhere"), refusedWait, "ย้ายที่อยู่ก็ยังรอ");
  assert.equal(use(w, b.id, good, "home").title, "ของขวัญ", "คนอื่นในบ้านเดียวกันยังใช้ได้");
  for (let i = 0; i < 20; i++) assert.throws(() => use(w, i < 10 ? b.id : c.id, `WRONG${i}YY`, "home"), refused(REDEEM_TEXT.unknown));
  const d = await w.player();
  assert.throws(() => use(w, d.id, good, "home"), refusedWait, "ครบ 30 ครั้งต่อที่อยู่");
  assert.equal(use(w, d.id, good, "elsewhere").title, "ของขวัญ");
  w.clock.now += REDEEM.wrong.windowMs;
  assert.equal(use(w, a.id, good, "home").title, "ของขวัญ");
});

test("log ไม่มีโค้ด ชื่อบัญชี หรือชื่อตัวละคร", async (t) => {
  const w = world(t);
  const a = await w.player();
  const lines: string[] = [];
  for (const k of ["info", "error", "log", "warn"] as const) t.mock.method(console, k, (...x: unknown[]) => void lines.push(x.join(" ")));
  const [code, friend] = [w.staff(), w.codes.view(a.id).code];
  const b = await w.player(friend);
  use(w, b.id, code);
  assert.throws(() => use(w, b.id, friend));
  assert.throws(() => w.codes.signUp("SECRETGUESS"));
  assert.throws(() => use(w, b.id, "SECRETGUESS"));
  await w.change(b.hero);
  t.mock.restoreAll();
  const text = lines.join("\n").toUpperCase();
  assert.match(text, /REDEEM/);
  for (const secret of [code, friend, friend.replace("-", ""), "SECRETGUESS", "USER_", a.id.toUpperCase(), b.id.toUpperCase(), "HERO"]) assert.ok(!text.includes(secret), secret);
});

test("ต่อสายกับเกม: เปลี่ยนอาชีพแล้วบอกระบบโค้ด และคนฟังล้มไม่กระทบเกม", async (t) => {
  const w = world(t);
  t.after(() => onFirstClassChanged(undefined));
  const a = await w.player();
  const codes = startRedeemCodes(w.accounts);
  const b = await w.player(codes.view(a.id).code);
  await w.change(b.hero, false);
  firstClassChanged(b.hero);
  assert.equal(inviteMail(w, a.hero), 1);
  t.mock.method(console, "error", () => {});
  onFirstClassChanged(() => { throw new Error("x"); });
  firstClassChanged(b.hero);
  firstClassChanged(randomUUID());
});

test("HTTP: ต้องเข้าสู่ระบบ มาจากหน้าเกม และเข้าเกมแล้วตามส่งรางวัลที่ค้าง", async (t) => {
  const w = world(t);
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, w.accounts, origin, true, w.entry, undefined, w.codes).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/`;
  const post = async (path: string, body: unknown = {}, cookie = "", site = origin) => {
    const res = await fetch(url + path, { method: "POST", headers: { Origin: site, "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(body) });
    return { status: res.status, data: (await res.json()) as any, cookie: (res.headers.get("set-cookie") ?? "").split(";")[0]! };
  };
  assert.equal(((await (await fetch(url + "status")).json()) as any).codes, true);
  const signUp = async (username: string, friendCode?: string) => {
    const { cookie } = await post("register", { username, password: "first password", friendCode });
    const id = w.accounts.session(cookie.split("=")[1])!.id;
    return { cookie, id, hero: await w.character(id) };
  };
  const a = await signUp("alpha");
  for (const path of ["code-state", "code-use"]) {
    assert.equal((await post(path)).status, 401);
    assert.equal((await post(path, {}, a.cookie, "https://other.test")).status, 403);
  }
  const mine = (await post("code-state", {}, a.cookie)).data;
  assert.deepEqual([mine.invited, mine.limit], [0, 10]);
  // สมัครด้วยโค้ดผิดไม่ได้บัญชีและไม่ได้คุกกี้ แก้โค้ดแล้วใช้ชื่อเดิมได้
  assert.deepEqual(await post("register", { username: "bravo", password: "first password", friendCode: "ABCD-2345" }).then((r) => [r.status, r.data.message, r.cookie]), [400, REDEEM_TEXT.unknownFriend, ""]);
  const b = await signUp("bravo", mine.code);
  assert.equal((await post("code-state", {}, a.cookie)).data.invited, 1);
  // เข้าสู่ระบบพร้อมแนบโค้ด = ไม่นับ
  const c = await signUp("charlie");
  assert.equal((await post("login", { username: "charlie", password: "first password", friendCode: mine.code })).status, 200);
  assert.deepEqual(await post("code-use", { code: "NOPE99", slot: "main" }, b.cookie).then((r) => [r.status, r.data.message]), [400, REDEEM_TEXT.unknown]);
  for (const who of [b, c]) assert.deepEqual(await post("code-use", { code: mine.code, slot: "main" }, who.cookie).then((r) => [r.status, r.data.message]), [409, REDEEM_TEXT.signUpOnly]);
  assert.equal((await post("code-state", {}, a.cookie)).data.invited, 1);
  await w.change(b.hero, false);
  assert.equal((await post("ticket", { slot: "main" }, b.cookie)).status, 200);
  assert.equal(inviteMail(w, a.hero), 1);
  assert.equal((await post("code-state", {}, a.cookie)).data.paid, 1);
});

test("เครื่องมือทีมงาน: ไม่ใส่ --go ไม่เขียน ตรวจของและเวลา สร้าง ดู ปิด", async (t) => {
  const w = world(t);
  const a = await w.player();
  const run = (...args: string[]) => spawnSync(process.execPath, ["--import", "tsx", "tools/server/redeem-code.mts", ...args, "--save", w.file], { cwd: ROOT, encoding: "utf8" });
  const good = ["create", "--code", "Hello-2099", "--title", "สวัสดี", "--item", "use.boost-job-bound:2", "--coins", "100", "--end", "2099-01-05", "--uses", "5"];
  assert.match(run("list").stdout, /ยังไม่มีโค้ด/);
  const look = run(...good);
  assert.equal(look.status, 0, look.stderr);
  assert.match(look.stdout, /ดูอย่างเดียว/);
  assert.equal(staffCodes(w.db).length, 0);
  assert.match(run(...good, "--go").stdout, /สร้างโค้ดแล้ว/);
  assert.equal(staffCodes(w.db)[0]!.endsAt, Date.parse("2099-01-06T00:00:00+07:00"), "ใช้ได้จนจบวันนั้น");
  assert.equal(run(...good, "--go").status, 1, "ซ้ำ");
  assert.equal(run(...good.map((x) => (x === "Hello-2099" ? "OTHER999" : x === "use.boost-job-bound:2" ? "no.such.item:1" : x)), "--go").status, 1, "ของที่ไม่มีจริง");
  assert.equal(staffCodes(w.db).length, 1);
  const ok: StaffCodeInput = { title: "x", items: [{ itemTypeId: "use.boost-job-bound", qty: 1 }], coins: 0, startsAt: w.clock.now, endsAt: w.clock.now + DAY, uses: 1 };
  checkStaffCode(ok);
  for (const more of [{ title: " " }, { uses: 0 }, { uses: 1.5 }, { coins: -1 }, { coins: NaN }, { endsAt: ok.startsAt }, { startsAt: 1, endsAt: 2 }, ...["currency.coin", "no.such"].map((itemTypeId) => ({ items: [{ itemTypeId, qty: 1 }] })), { items: [{ itemTypeId: "use.boost-job-bound", qty: 0 }] }])
    assert.throws(() => checkStaffCode({ ...ok, ...more }), JSON.stringify(more));
  for (const text of ["2099-02-31", "5/1/2099", "2099-01-05T25:00", ""]) assert.throws(() => thaiTime(text), text);
  for (const text of ["use.boost-job-bound", "a:b", ":1"]) assert.throws(() => parseItem(text), text);
  w.clock.now = Date.now();
  assert.equal(use(w, a.id, "HELLO 2099").title, "สวัสดี");
  assert.match(run("list").stdout, /Hello-2099|HELLO-2099/);
  assert.match(run("list").stdout, /ใช้ไป 1\/5/);
  assert.match(run("stop", "--code", "hello2099").stdout, /ดูอย่างเดียว/);
  assert.equal(staffCodes(w.db)[0]!.stopped, false);
  assert.match(run("stop", "--code", "hello2099", "--go").stdout, /ปิดโค้ดแล้ว/);
  assert.match(describeCode(staffCodes(w.db)[0]!), /ปิดแล้ว/);
  assert.equal(thaiTime("2027-01-01T18:00"), Date.parse("2027-01-01T11:00:00Z"));
  // เซฟของเกมรุ่นที่ยังไม่มีตารางโค้ด
  const plain = new DatabaseSync(":memory:");
  assert.deepEqual(staffCodes(plain), []);
  assert.equal(stopStaffCode(plain, "X"), false);
  plain.close();
});

test("โค้ดทีมงานกับโค้ดเพื่อนไม่ชนกัน", async (t) => {
  const w = world(t);
  const a = await w.account();
  const friend = w.codes.view(a).code;
  assert.throws(() => w.staff({ code: friend }), /มีโค้ดนี้อยู่แล้ว/);
  for (const code of ["ABC", "A".repeat(25), "โค้ด2099"]) assert.throws(() => w.staff({ code }));
  assert.throws(() => w.staff({ items: [], coins: 0 }));
});
