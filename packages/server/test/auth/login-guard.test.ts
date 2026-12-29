// (G1.34 G1.37 แชมป์ 28 ธ.ค. 2026) เดารหัสผ่านต่อบัญชีถูกหน่วง แต่คนแปลกหน้ากันเจ้าของบัญชีไม่ได้ · เซสชันที่ใช้อยู่ต่ออายุเอง ไม่เกิน 30 วัน
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { Accounts, AccountError, BUSY_TEXT, SESSION_IDLE_MS, SESSION_MAX_MS } from "../../src/auth/accounts.ts";
import { LOGIN_GUARD } from "../../src/auth/login-guard.ts";
import { accountSetup } from "../../src/auth/setup.ts";

const PASS = "A long adventurer passphrase";
const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 28);

function make() {
  const clock = { now: START, checks: 0 };
  const accounts = new Accounts(":memory:", () => clock.now, {
    derive: async (password, salt) => {
      clock.checks++;
      return createHash("sha512").update(salt + "\0" + password).digest();
    },
  });
  const login = (user: string, password: string, who: string) =>
    accounts.login(user, password, { who }).then(() => "in", (e) => {
      if (!(e instanceof AccountError)) throw e;
      return e.status === 429 ? `wait ${/รออีก (\d+) วินาที/.exec(e.message)?.[1]}` : `${e.status} ${e.message}`;
    });
  return { clock, accounts, login };
}
const WRONG = "401 ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง";

test("G1.34 five wrong passwords are free, then a short growing wait before the next check; a right password clears it", async () => {
  const { clock, accounts, login } = make();
  await accounts.register("hunter", PASS);
  for (let i = 0; i < LOGIN_GUARD.free; i++) assert.equal(await login("Hunter", `wrong pass ${i}`, "1.1.1.1"), WRONG);
  const checks = clock.checks;
  assert.equal(await login("hunter", "wrong pass x", "1.1.1.1"), "wait 5");
  assert.equal(clock.checks, checks, "ไม่ได้ตรวจรหัสระหว่างรอ");
  for (const next of [10, 20, 40, 80, 120, 120]) {
    clock.now += 121_000;
    assert.equal(await login("hunter", "wrong pass x", "1.1.1.1"), WRONG);
    assert.equal(await login("hunter", "wrong pass x", "1.1.1.1"), `wait ${next}`);
  }
  clock.now += 121_000;
  assert.equal(await login("hunter", PASS, "1.1.1.1"), "in");
  assert.equal(await login("hunter", "wrong pass y", "1.1.1.1"), WRONG, "ถูกแล้วนับใหม่");
  accounts.close();
});

test("G1.34 unknown names get exactly the same answers", async () => {
  const { accounts, login } = make();
  await accounts.register("hunter", PASS);
  const seen: string[][] = [];
  for (const user of ["hunter", "nobody"]) {
    const answers: string[] = [];
    for (let i = 0; i < 8; i++) answers.push(await login(user, `wrong pass ${i}`, "1.1.1.1"));
    seen.push(answers);
  }
  assert.deepEqual(seen[0], seen[1]);
  accounts.close();
});

test("G1.34 one stranger guessing for hours never makes the owner wait, not even at a new address", async () => {
  const { clock, accounts, login } = make();
  await accounts.register("hunter", PASS);
  for (let s = 0; s < 3 * 3600; s += 5) {
    clock.now += 5000;
    await login("hunter", "wrong pass", "6.6.6.6");
    if (s % 600 === 0) assert.equal(await login("hunter", PASS, `10.0.0.${s / 600}`), "in");
  }
  accounts.close();
});

test("G1.34 many addresses guessing one account are slowed together; a known address is not", async () => {
  const { clock, accounts, login } = make();
  await accounts.register("hunter", PASS);
  assert.equal(await login("hunter", PASS, "2.2.2.2"), "in");
  accounts.recognise("hunter", "2001:db8:1:2:aaaa::1");
  const answers: string[] = [];
  for (let i = 0; i < 40; i++) answers.push(await login("hunter", "wrong pass", `6.6.6.${i}`));
  assert.equal(answers.filter((a) => a === WRONG).length, LOGIN_GUARD.nameFree);
  assert.equal(await login("hunter", PASS, "3.3.3.3"), "wait 5", "ที่อยู่ใหม่รอสั้น ๆ");
  assert.equal(await login("hunter", PASS, "2.2.2.2"), "in", "ที่อยู่ที่เคยเข้า");
  assert.equal(await login("hunter", PASS, "2001:db8:1:2:bbbb::9"), "in", "บ้านเดียวกัน IPv6");
  clock.now += 6000;
  assert.equal(await login("hunter", PASS, "3.3.3.3"), "in");
  accounts.close();
});

test("G1.34 guesses sent at the same moment do not get extra tries; a full queue is not a wrong password", async () => {
  const { clock, accounts, login } = make();
  await accounts.register("hunter", PASS);
  clock.checks = 0;
  const answers = await Promise.all(Array.from({ length: 8 }, (_, i) => login("hunter", `wrong pass ${i}`, "1.1.1.1")));
  assert.equal(clock.checks, LOGIN_GUARD.free);
  assert.equal(answers.filter((a) => a === "wait 5").length, 3);

  const slow = new Accounts(":memory:", () => clock.now, { derive: async (p, s) => createHash("sha512").update(s + "\0" + p).digest(), queue: { perAddress: 0 } });
  for (let i = 0; i < 12; i++) await assert.rejects(slow.login("hunter", PASS, { who: "1.1.1.1" }), (e: Error) => e.message === BUSY_TEXT);
  accounts.close();
  slow.close();
});

test("G1.34 a crowd of addresses does not lock everybody out of the account API", async () => {
  const { accounts } = make();
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, accounts, origin, true).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => res.end()));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/logout`;
  const post = async (ip: string) => {
    const r = await fetch(url, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": ip }, body: "{}" });
    await r.arrayBuffer();
    return r.status;
  };
  try {
    for (let i = 0; i < 2010; i += 30) await Promise.all(Array.from({ length: 30 }, (_, k) => post(`10.1.${(i + k) >> 8}.${(i + k) & 255}`)));
    assert.equal(await post("9.9.9.9"), 401, "ยังไม่ได้เข้าสู่ระบบ ไม่ใช่คำขอมากเกินไป");
    let last = 0;
    for (let i = 0; i < 21; i++) last = await post("9.9.9.8");
    assert.equal(last, 429, "ด่านต่อที่อยู่ยังทำงาน");
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    accounts.close();
  }
});

test("G1.37 a session in use keeps living, an unused one ends after 7 days, and 30 days after sign-in it always ends", async () => {
  const { clock, accounts } = make();
  const used = (await accounts.register("hunter", PASS)).token;
  const idle = (await accounts.login("hunter", PASS)).token;
  assert.match(used, /^[A-Za-z0-9_-]{43}$/, "คุกกี้รูปเดิม");
  assert.notEqual(used.slice(8), idle.slice(8));
  const hashOf = accounts.admission(accounts.ticket(used))!;
  for (let day = 1; day < 30; day++) {
    clock.now = START + day * DAY;
    assert.equal(accounts.session(used)?.username, "hunter", `วันที่ ${day}`);
    assert.ok(accounts.activeSessionHash(hashOf));
    assert.equal(!!accounts.session(day < 7 ? undefined : idle), false);
  }
  clock.now = START + SESSION_MAX_MS;
  assert.equal(accounts.session(used), undefined, "ครบ 30 วันเข้าสู่ระบบใหม่");
  assert.equal(accounts.activeSessionHash(hashOf), false);
  accounts.close();
});

test("G1.37 a session made by the previous version keeps its fixed end", async () => {
  const { clock, accounts } = make();
  await accounts.register("hunter", PASS);
  const id = (accounts.db.prepare("SELECT id FROM login_accounts").get() as { id: string }).id;
  const token = Buffer.concat([Buffer.from("fedcba987654", "hex"), randomBytes(26)]).toString("base64url");
  accounts.db.prepare("INSERT INTO login_sessions VALUES(?,?,?)").run(createHash("sha256").update(token).digest("hex"), id, START + SESSION_IDLE_MS);
  clock.now = START + 6 * DAY;
  assert.equal(accounts.session(token)?.username, "hunter");
  clock.now = START + 7 * DAY;
  assert.equal(accounts.session(token), undefined);
  accounts.close();
});
