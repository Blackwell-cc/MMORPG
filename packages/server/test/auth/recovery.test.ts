// (G1.42–45) ผูกอีเมล ลืมรหัสผ่าน เปลี่ยนรหัสผ่าน และรหัสกู้จากทีมงาน
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { AccountError, Accounts } from "../../src/auth/accounts.ts";
import type { Mail } from "../../src/auth/mailer.ts";
import { AccountRecovery, inboxOf, issueStaffCode, maskEmail, RECOVERY, TOO_MANY_WRONG, WRONG_CODE } from "../../src/auth/recovery.ts";
import { accountSetup } from "../../src/auth/setup.ts";

const PASS = "first password";
const derive = async (password: string, salt: string) => createHash("sha512").update(salt + password).digest();

async function world(ready = true, dailyCap = 400) {
  const clock = { now: 1_800_000_000_000 };
  const now = () => clock.now;
  const accounts = new Accounts(":memory:", now, { derive });
  const mail: Mail[] = [];
  const box = { ready, dailyCap, fail: false, send: async (m: Mail) => { if (box.fail) throw new Error("mail: timeout"); mail.push(m); } };
  let n = 100_000;
  const recovery = new AccountRecovery(accounts, box, now, () => String(++n));
  const join = async (name: string) => {
    const { token } = await accounts.register(name, PASS);
    return { token, ...accounts.session(token)! };
  };
  const bind = async (a: { id: string; username: string }, email: string, password?: string) => {
    await recovery.sendBind(a, email, password);
    return recovery.verifyBind(a, codeOf(mail.at(-1)!));
  };
  return { clock, accounts, mail, box, recovery, join, bind };
}
const codeOf = (m: Mail) => /\d{6}/.exec(m.subject)![0];
const refused = (status: number, message?: string) => (e: unknown) => e instanceof AccountError && e.status === status && (message === undefined || e.message === message);

test("ผูกอีเมล: รหัสไปที่เมล ใส่ถูกจึงผูก ครั้งแรกไม่ถามรหัสผ่าน", async () => {
  const w = await world();
  const a = await w.join("hunter");
  assert.deepEqual(w.recovery.view(a.id), { mail: true });
  await w.recovery.sendBind(a, "Hunter@Gmail.com", undefined);
  assert.equal(w.mail[0]!.to, "hunter@gmail.com");
  assert.deepEqual(w.recovery.view(a.id), { mail: true }, "ยังไม่ยืนยัน = ยังไม่ผูก");
  assert.throws(() => w.recovery.verifyBind(a, "000000"), refused(400, WRONG_CODE));
  assert.deepEqual(w.recovery.verifyBind(a, codeOf(w.mail[0]!)), { email: "h***r@gmail.com" });
  assert.deepEqual(w.recovery.view(a.id), { mail: true, email: "h***r@gmail.com" });
  assert.throws(() => w.recovery.verifyBind(a, codeOf(w.mail[0]!)), refused(400, WRONG_CODE), "ใช้รหัสซ้ำไม่ได้");
  assert.equal(maskEmail("a@b.co"), "a***@b.co");
});

test("เปลี่ยนเมลที่ผูกแล้วต้องใส่รหัสผ่าน และเมลเดิมได้รับแจ้ง", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "old@mail.test");
  w.clock.now += RECOVERY.waitMs;
  await assert.rejects(w.recovery.sendBind(a, "new@mail.test", undefined), refused(403));
  await assert.rejects(w.recovery.sendBind(a, "new@mail.test", "wrong password"), refused(403));
  await w.bind(a, "new@mail.test", PASS);
  assert.equal(w.mail.at(-1)!.to, "old@mail.test");
  // รหัสลืมรหัสผ่านของเมลเดิมไม่ค้างให้ใช้
  assert.equal(w.recovery.view(a.id).email, "n***w@mail.test");
});

test("อีเมลหนึ่งใช้ได้บัญชีเดียว และบอกหลังยืนยันว่าเปิดเมลนั้นได้แล้วเท่านั้น", async () => {
  const w = await world();
  const a = await w.join("first_one");
  const b = await w.join("second_one");
  await w.bind(a, "same@mail.test");
  await w.recovery.sendBind(b, "same@mail.test", undefined);
  assert.throws(() => w.recovery.verifyBind(b, codeOf(w.mail.at(-1)!)), refused(409));
  assert.equal(w.recovery.view(b.id).email, undefined);
});

test("ลืมรหัสผ่าน: ตั้งใหม่ด้วยชื่อบัญชีหรืออีเมล ทุกเครื่องหลุด รหัสเก่าใช้ไม่ได้", async () => {
  for (const who of ["Hunter", "hunter@mail.test"]) {
    const w = await world();
    const a = await w.join("hunter");
    await w.bind(a, "hunter@mail.test");
    w.recovery.forgot(who, "1.1.1.1");
    const letter = w.mail.at(-1)!;
    assert.match(letter.text, /ชื่อบัญชีของคุณคือ hunter/);
    const done = await w.recovery.reset(who, codeOf(letter), "second password");
    assert.equal(done.username, "hunter");
    assert.equal(w.accounts.session(a.token), undefined, "เครื่องเดิมหลุด");
    assert.equal(w.accounts.session(done.token)?.id, a.id, "เครื่องที่ตั้งใหม่เข้าได้เลย");
    await assert.rejects(w.accounts.login("hunter", PASS), refused(401));
    await w.accounts.login("hunter", "second password");
    await assert.rejects(w.recovery.reset(who, codeOf(letter), "third password"), refused(400, WRONG_CODE), "รหัสชุดเดิมใช้ซ้ำไม่ได้");
    assert.match(w.mail.at(-1)!.subject, /รหัสผ่านถูกเปลี่ยนแล้ว/);
  }
});

test("ลืมรหัสผ่านในเครื่องที่ยังเล่นอยู่: เครื่องนี้เล่นต่อ เครื่องอื่นหลุด", async () => {
  const w = await world();
  const a = await w.join("hunter");
  const other = await w.accounts.login("hunter", PASS);
  const stranger = await w.join("stranger");
  await w.bind(a, "hunter@mail.test");
  w.recovery.forgot("hunter");
  const code = codeOf(w.mail.at(-1)!);
  const done = await w.recovery.reset("hunter", code, "second password", undefined, a.token);
  assert.equal(done.token, a.token);
  assert.ok(w.accounts.session(a.token));
  assert.equal(w.accounts.session(other.token), undefined);
  // เซสชันของคนอื่นที่ส่งมาด้วยไม่ถูกแตะ และไม่ได้เป็นของบัญชีนี้
  w.clock.now += RECOVERY.waitMs;
  w.recovery.forgot("hunter");
  const again = await w.recovery.reset("hunter", codeOf(w.mail.at(-1)!), "third password", undefined, stranger.token);
  assert.notEqual(again.token, stranger.token);
  assert.equal(w.accounts.session(stranger.token)?.username, "stranger");
});

test("ขอรหัสกับบัญชีที่ไม่มี ไม่ผูกเมล หรือขอถี่: คำตอบเหมือนกันและไม่มีเมลออก", async () => {
  const w = await world();
  await w.join("no_mail");
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  const before = w.mail.length;
  for (const who of ["nobody", "no_mail", "nobody@mail.test", "", undefined, { a: 1 }, "' OR 1=1 --"]) assert.equal(w.recovery.forgot(who), undefined);
  assert.equal(w.mail.length, before);
  w.recovery.forgot("hunter");
  w.recovery.forgot("hunter");
  assert.equal(w.mail.length, before + 1, "ภายใน 60 วินาทีส่งครั้งเดียว");
  for (const who of ["nobody", "no_mail", "hunter"]) await assert.rejects(w.recovery.reset(who, "999999", "second password"), refused(400, WRONG_CODE));
});

test("ใส่รหัสผิด 5 ครั้งจากที่อยู่เดียว: ที่นั้นรอ 10 นาที แต่รหัสของเจ้าของยังใช้ได้ · ชื่อที่ไม่มีจริงตอบเหมือนกัน", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  w.recovery.forgot("hunter", "home");
  const code = codeOf(w.mail.at(-1)!);
  for (const who of ["hunter", "nobody"]) {
    const all = await Promise.allSettled(Array.from({ length: 8 }, (_, i) => w.recovery.reset(who, "00000" + i, "second password", { who: "attacker" })));
    assert.deepEqual(all.map((r) => (r as PromiseRejectedResult).reason.status), [400, 400, 400, 400, 400, 429, 429, 429], who);
  }
  await assert.rejects(w.recovery.reset("hunter", code, "second password", { who: "attacker" }), refused(429, TOO_MANY_WRONG));
  await w.recovery.reset("hunter", code, "second password", { who: "home" });
});

test("รหัสหนึ่งชุดผิดรวมทุกที่ได้ 15 ครั้ง · หมดอายุใน 10 นาที", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  w.recovery.forgot("hunter");
  const code = codeOf(w.mail.at(-1)!);
  for (let i = 0; i < RECOVERY.resetTries; i++) await assert.rejects(w.recovery.reset("hunter", "000000", "second password", { who: "ip" + i }), refused(400));
  await assert.rejects(w.recovery.reset("hunter", code, "second password"), refused(400, WRONG_CODE));
  w.clock.now += RECOVERY.waitMs;
  w.recovery.forgot("hunter");
  const late = codeOf(w.mail.at(-1)!);
  w.clock.now += RECOVERY.codeMs;
  await assert.rejects(w.recovery.reset("hunter", late, "second password"), refused(400, WRONG_CODE));
  await w.accounts.login("hunter", PASS);
  // รหัสผูกเมล: ผิดได้ 5 ครั้ง
  const b = await w.join("other");
  await w.recovery.sendBind(b, "other@mail.test", undefined);
  for (let i = 0; i < RECOVERY.bindTries; i++) assert.throws(() => w.recovery.verifyBind(b, "000000"), refused(400));
  assert.throws(() => w.recovery.verifyBind(b, codeOf(w.mail.at(-1)!)), refused(400));
});

test("รหัสผูกเมลใช้ตั้งรหัสผ่านไม่ได้ และรหัสของบัญชีอื่นใช้ไม่ได้", async () => {
  const w = await world();
  const a = await w.join("hunter");
  const b = await w.join("other");
  await w.recovery.sendBind(a, "hunter@mail.test", undefined);
  await assert.rejects(w.recovery.reset("hunter", codeOf(w.mail.at(-1)!), "second password"), refused(400));
  w.recovery.verifyBind(a, codeOf(w.mail.at(-1)!));
  await w.bind(b, "other@mail.test");
  w.recovery.forgot("other");
  await assert.rejects(w.recovery.reset("hunter", codeOf(w.mail.at(-1)!), "second password"), refused(400));
});

test("ใช้รหัสเดียวกันพร้อมกันสองคำขอ: สำเร็จครั้งเดียว", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  w.recovery.forgot("hunter");
  const code = codeOf(w.mail.at(-1)!);
  const all = await Promise.allSettled([w.recovery.reset("hunter", code, "password one"), w.recovery.reset("hunter", code, "password two")]);
  assert.deepEqual(all.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
});

test("จำนวนเมลผูกอีเมลใน 24 ชั่วโมง: ต่อบัญชี ต่อกล่องเมล ต่อที่อยู่ และทั้งเกม", async () => {
  const w = await world();
  const a = await w.join("hunter");
  for (let i = 0; i < RECOVERY.bindPerAccount; i++) {
    await w.recovery.sendBind(a, `p${i}@mail.test`, undefined);
    w.clock.now += RECOVERY.waitMs;
  }
  await assert.rejects(w.recovery.sendBind(a, "more@mail.test", undefined), refused(429));
  w.clock.now += 86_400_000;
  await w.recovery.sendBind(a, "more@mail.test", undefined);

  // กล่องเดียวกันเขียนได้หลายแบบ นับรวมกัน
  const v = await world();
  assert.equal(inboxOf("vic.tim+game@googlemail.com"), "victim@gmail.com");
  assert.equal(inboxOf("vic.tim+game@mail.test"), "vic.tim@mail.test");
  for (let i = 0; i < RECOVERY.bindPerInbox; i++) await v.recovery.sendBind(await v.join("user" + i), `victim+${i}@gmail.com`, undefined, { who: "ip" + i });
  await assert.rejects(v.recovery.sendBind(await v.join("user_last"), "v.ictim@gmail.com", undefined, { who: "ip9" }), refused(429));

  const p = await world();
  for (let i = 0; i < RECOVERY.perPlace; i++) await p.recovery.sendBind(await p.join("user" + i), `u${i}@mail.test`, undefined, { who: `2001:db8:1:2::${i + 1}` });
  const last = await p.join("user_last");
  await assert.rejects(p.recovery.sendBind(last, "z@mail.test", undefined, { who: "2001:db8:1:2::ffff" }), refused(429));
  await p.recovery.sendBind(last, "z@mail.test", undefined, { who: "2001:db8:9:9::1" });

  const cap = await world(true, 2);
  await cap.recovery.sendBind(await cap.join("user1"), "a@mail.test", undefined);
  await cap.recovery.sendBind(await cap.join("user2"), "b@mail.test", undefined);
  await assert.rejects(cap.recovery.sendBind(await cap.join("user3"), "c@mail.test", undefined), refused(429));
});

test("คนอื่นใช้โควตาแทนเจ้าของไม่ได้: ขอรหัสถี่ ผูกเมลเดียวกัน หรือเดารหัสกู้", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  for (let i = 0; i < 10; i++) {
    w.clock.now += RECOVERY.waitMs;
    w.recovery.forgot("hunter", "attacker");
  }
  assert.equal(w.mail.length, 1 + RECOVERY.resetPerPlace);
  for (let i = 0; i < 5; i++) await w.recovery.sendBind(await w.join("user" + i), "hunter@mail.test", undefined, { who: "attacker" });
  w.clock.now += RECOVERY.waitMs;
  const before = w.mail.length;
  w.recovery.forgot("hunter", "home");
  assert.equal(w.mail.length, before + 1, "เจ้าของยังขอเองได้");
  // รหัสกู้: ใครก็ทำให้ใช้ไม่ได้ไม่ได้
  const staff = issueStaffCode(w.accounts.db, a.id, w.clock.now);
  for (let i = 0; i < 60; i++) await assert.rejects(w.recovery.reset("hunter", "AAAABBBBCCCC", "second password", { who: "ip" + (i % 20) }));
  await w.recovery.reset("hunter", staff, "second password", { who: "home" });
});

test("เปลี่ยนรหัสผ่านวน ๆ ใช้เมลของทั้งเกมหมดไม่ได้", async () => {
  const w = await world(true, 20);
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  for (let i = 0; i < 50; i++) w.recovery.passwordChanged(a);
  assert.equal(w.mail.length, 1 + RECOVERY.noticePerInbox);
  for (let i = 0; i < 9; i++) await w.recovery.sendBind(await w.join("user" + i), `u${i}@mail.test`, undefined, { who: "ip" + i });
  const b = await w.join("other");
  await w.bind(b, "other@mail.test");
  const before = w.mail.length;
  w.recovery.passwordChanged(b);
  assert.equal(w.mail.length, before, "แจ้งเตือนหยุดที่ครึ่งหนึ่ง เหลือที่ให้รหัส");
});

test("คนที่ยึดบัญชีอยู่ต่อไม่ได้หลังเจ้าของตั้งรหัสใหม่", async () => {
  // เข้าสู่ระบบด้วยรหัสเดิมที่ค้างอยู่ในคิวตอนเปลี่ยนรหัส
  const w = await world();
  const a = await w.join("hunter");
  const slow = w.accounts.login("hunter", PASS);
  w.accounts.replacePassword(a, "0:" + "0".repeat(128));
  await assert.rejects(slow, refused(401));
  // คนอื่นผูกเมลตัวเองไว้ในเครื่องที่เข้าค้างอยู่ แล้วเจ้าของกู้ด้วยรหัสจากทีมงาน
  await w.bind(a, "thief@mail.test");
  await w.recovery.reset("hunter", issueStaffCode(w.accounts.db, a.id, w.clock.now), "second password");
  assert.equal(w.recovery.view(a.id).email, undefined);
  assert.match(w.mail.at(-1)!.subject, /ถูกถอดออก/);
  const before = w.mail.length;
  w.clock.now += RECOVERY.waitMs;
  w.recovery.forgot("thief@mail.test");
  w.recovery.forgot("hunter");
  assert.equal(w.mail.length, before);
  // รหัสผูกเมลที่ขอไว้ก่อนเปลี่ยนรหัสผ่านใช้ต่อไม่ได้
  await w.recovery.sendBind(a, "thief@mail.test", undefined);
  const code = codeOf(w.mail.at(-1)!);
  w.recovery.passwordChanged(a);
  assert.throws(() => w.recovery.verifyBind(a, code), refused(400));
});

test("เมลล้มเหลวตอนฐานข้อมูลปิดไปแล้ว ไม่มีข้อผิดพลาดหลุดออกมาล้มเกม", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.bind(a, "hunter@mail.test");
  const loose: unknown[] = [];
  const catchIt = (e: unknown) => loose.push(e);
  process.on("unhandledRejection", catchIt);
  try {
    w.box.send = async () => { await new Promise((r) => setTimeout(r, 5)); throw new Error("mail: timeout"); };
    w.recovery.forgot("hunter");
    w.accounts.close();
    await new Promise((r) => setTimeout(r, 40));
    assert.deepEqual(loose, []);
  } finally {
    process.off("unhandledRejection", catchIt);
  }
});

test("เมลส่งไม่ได้: บอกตามจริง ขอใหม่ได้ทันที · ยังไม่ตั้งผู้ส่ง = 503", async () => {
  const w = await world();
  const a = await w.join("hunter");
  w.box.fail = true;
  await assert.rejects(w.recovery.sendBind(a, "a@mail.test", undefined), refused(502));
  w.box.fail = false;
  await w.recovery.sendBind(a, "a@mail.test", undefined);
  assert.equal(w.accounts.db.prepare("SELECT count(*) n FROM login_mail_log").get()!.n, 1, "ส่งไม่สำเร็จไม่นับโควตา");
  await assert.rejects(w.recovery.sendBind(a, "not an email", undefined), refused(400));
  const off = await world(false);
  const b = await off.join("hunter");
  assert.deepEqual(off.recovery.view(b.id), { mail: false });
  await assert.rejects(off.recovery.sendBind(b, "a@mail.test", undefined), refused(503));
  assert.throws(() => off.recovery.forgot("hunter"), refused(503));
});

test("รหัสกู้จากทีมงาน: ใช้ได้ครั้งเดียว ไม่ต้องมีเมล หมดอายุใน 24 ชั่วโมง ออกใหม่แล้วของเก่าใช้ไม่ได้", async () => {
  const w = await world(false);
  const a = await w.join("hunter");
  const old = issueStaffCode(w.accounts.db, a.id, w.clock.now);
  const code = issueStaffCode(w.accounts.db, a.id, w.clock.now);
  assert.match(code, /^[2-9A-Z]{12}$/);
  assert.doesNotMatch(code, /[01OIL]/);
  await assert.rejects(w.recovery.reset("hunter", old, "second password"), refused(400));
  const typed = `${code.slice(0, 4)}-${code.slice(4, 8)} ${code.slice(8)}`.toLowerCase();
  await assert.rejects(w.recovery.reset("hunter", typed, "short"), refused(400, "ใช้รหัสผ่านตั้งแต่ 8 ถึง 128 ตัวอักษร"));
  await w.recovery.reset("hunter", typed, "second password");
  await assert.rejects(w.recovery.reset("hunter", code, "third password"), refused(400));
  const late = issueStaffCode(w.accounts.db, a.id, w.clock.now);
  w.clock.now += RECOVERY.staffMs;
  await assert.rejects(w.recovery.reset("hunter", late, "third password"), refused(400));
});

test("ไฟล์เซฟไม่เก็บรหัสที่ส่งไปทางเมล และบันทึกจำนวนเมลไม่มีที่อยู่จริง", async () => {
  const w = await world();
  const a = await w.join("hunter");
  await w.recovery.sendBind(a, "hunter@mail.test", undefined);
  const code = codeOf(w.mail[0]!);
  const row = w.accounts.db.prepare("SELECT code FROM login_codes").get() as { code: string };
  for (const plain of [code, `bind:${a.id}:${code}`]) assert.notEqual(row.code, createHash("sha256").update(plain).digest("hex"));
  assert.doesNotMatch(JSON.stringify(w.accounts.db.prepare("SELECT * FROM login_mail_log").all()), /mail\.test/);
});

test("HTTP: ลืมรหัสผ่านและเปลี่ยนรหัสผ่านครบเส้นทาง", async () => {
  const w = await world();
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, w.accounts, origin, true, undefined, w.recovery).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/`;
  const post = async (path: string, body: unknown = {}, cookie = "", site = origin) => {
    const res = await fetch(url + path, { method: "POST", headers: { Origin: site, "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(body) });
    return { status: res.status, data: (await res.json()) as any, cookie: res.headers.get("set-cookie") ?? "" };
  };
  const status = async (cookie = "") => (await fetch(url + "status", { headers: { Cookie: cookie } })).json() as Promise<any>;
  try {
    assert.deepEqual((await status()).recovery, { mail: true });
    const pc = (await post("register", { username: "hunter", password: PASS })).cookie.split(";")[0]!;
    const phone = (await post("login", { username: "hunter", password: PASS })).cookie.split(";")[0]!;
    for (const path of ["email-code", "email-verify", "change-password"]) assert.equal((await post(path, {})).status, 401, path);
    assert.equal((await post("reset", {}, "", "https://other.test")).status, 403);
    assert.equal((await post("email-code", { email: "hunter@mail.test" }, pc)).status, 200);
    assert.equal((await post("email-verify", { code: codeOf(w.mail.at(-1)!) }, pc)).status, 200);
    assert.equal((await status(pc)).recovery.email, "h***r@mail.test");
    // เปลี่ยนรหัสผ่าน: เครื่องนี้อยู่ต่อ เครื่องอื่นหลุด
    assert.equal((await post("change-password", { current: "wrong password", password: "second password" }, pc)).status, 403);
    assert.equal((await post("change-password", { current: PASS, password: "short" }, pc)).status, 400);
    assert.equal((await post("change-password", { current: PASS, password: "second password" }, pc)).status, 200);
    assert.equal((await status(pc)).authenticated, true);
    assert.equal((await status(phone)).authenticated, false);
    // ในเกม "จำรหัสเดิมไม่ได้": คนที่เข้าสู่ระบบบัญชีนี้อยู่ได้คำตอบตามจริง
    const none2 = (await post("register", { username: "no_mail", password: PASS })).cookie.split(";")[0]!;
    assert.equal((await post("forgot", { who: "no_mail" }, none2)).status, 400);
    assert.equal((await post("forgot", { who: "no_mail" })).status, 200);
    // คำขอที่เปิดค้างไว้ก่อนถูกตัดออก ผูกอีเมลต่อไม่ได้
    const late = async (path: string, body: object, cut: () => void) => {
      const text = JSON.stringify(body);
      const { request } = await import("node:http");
      return new Promise<number>((resolve, reject) => {
        const req = request(url + path, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", Cookie: none2, "Content-Length": Buffer.byteLength(text) } }, (res) => { res.resume(); resolve(res.statusCode!); });
        req.on("error", reject);
        req.write(text.slice(0, 5));
        setTimeout(() => { cut(); req.end(text.slice(5)); }, 60);
      });
    };
    assert.equal((await post("email-code", { email: "late@mail.test" }, none2)).status, 200);
    const lateCode = codeOf(w.mail.at(-1)!);
    assert.equal(await late("email-verify", { code: lateCode }, () => w.accounts.db.exec("DELETE FROM login_sessions WHERE account_id=(SELECT id FROM login_accounts WHERE username='no_mail')")), 401);
    assert.equal(await late("email-code", { email: "late2@mail.test" }, () => {}), 401);
    // ลืมรหัสผ่าน: บัญชีจริงกับบัญชีที่ไม่มีได้คำตอบเดียวกันทุกตัวอักษร
    const real = await post("forgot", { who: "hunter" });
    const none = await post("forgot", { who: "nobody_here" });
    assert.deepEqual([real.status, real.data], [none.status, none.data]);
    const badReal = await post("reset", { who: "hunter", code: "000000", password: "third password" });
    const badNone = await post("reset", { who: "nobody_here", code: "000000", password: "third password" });
    assert.deepEqual([badReal.status, badReal.data], [badNone.status, badNone.data]);
    const done = await post("reset", { who: "hunter", code: codeOf(w.mail.filter((m) => /ตั้งรหัสผ่านใหม่/.test(m.subject)).at(-1)!), password: "third password" });
    assert.equal(done.status, 200);
    assert.match(done.cookie, /HttpOnly; SameSite=Lax; Path=\/; Max-Age=\d+; Secure/);
    assert.equal((await status(done.cookie.split(";")[0]!)).username, "hunter");
    assert.equal((await status(pc)).authenticated, false);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    w.accounts.close();
  }
});
