// (G17.35 แชมป์ 23 ธ.ค. 2026) คิวตรวจรหัสผ่าน: ตรวจพร้อมกัน 2 ที่เหลือรอตามลำดับ แทนการตอบ 429 ทันที
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { once } from "node:events";
import { Accounts, AccountError, BUSY_TEXT, PASSWORD_QUEUE, type AccountOptions } from "../../src/auth/accounts.ts";
import { accountSetup } from "../../src/auth/setup.ts";

const pass = "A long adventurer passphrase";
const quick = (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();

/** ตัวตรวจรหัสผ่านแทน scrypt: hold = ค้างจนกว่าจะ releaseAll · นับว่าตรวจพร้อมกันมากสุดกี่ครั้งและลำดับที่เริ่ม */
function fakeCheck() {
  const pending: Array<() => void> = [];
  const state = { hold: false, running: 0, most: 0, started: [] as string[], failNext: false };
  const derive = async (password: string, salt: string) => {
    state.running++;
    state.most = Math.max(state.most, state.running);
    state.started.push(password);
    try {
      if (state.hold) await new Promise<void>((r) => pending.push(r));
      else await new Promise<void>((r) => setTimeout(r, 5));
      if (state.failNext) {
        state.failNext = false;
        throw new Error("disk hiccup");
      }
      return quick(password, salt);
    } finally {
      state.running--;
    }
  };
  const releaseAll = () => {
    state.hold = false;
    for (const r of pending.splice(0)) r();
  };
  return { derive, state, releaseAll };
}

/** ให้ตัวตรวจที่ได้ที่แล้วเริ่มทำงาน (คำขอที่รอคิวยังรอ) */
const settle = () => new Promise<void>((r) => setImmediate(r));

function make(options: AccountOptions = {}) {
  const check = fakeCheck();
  const accounts = new Accounts(":memory:", Date.now, { derive: check.derive, ...options });
  return { accounts, check };
}

async function addUsers(accounts: Accounts, n: number) {
  for (let i = 0; i < n; i++) await accounts.register(`hunter${i}`, `${pass} ${i}`);
}

const busy = (e: unknown) => e instanceof AccountError && e.status === 429 && e.message === BUSY_TEXT;

test("ten people logging in at once all get in: two checks at a time, first come first served", async () => {
  const { accounts, check } = make();
  try {
    await addUsers(accounts, 10);
    check.state.most = 0;
    check.state.started.length = 0;
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => accounts.login(`hunter${i}`, `${pass} ${i}`, { who: `203.0.113.${i}` })),
    );
    assert.deepEqual(results.map((r) => r.username), Array.from({ length: 10 }, (_, i) => `hunter${i}`));
    assert.equal(check.state.most, PASSWORD_QUEUE.running);
    assert.deepEqual(check.state.started, Array.from({ length: 10 }, (_, i) => `${pass} ${i}`));
    assert.deepEqual(accounts.passwordQueue, { running: 0, waiting: 0 });
  } finally {
    accounts.close();
  }
});

test("the queue holds 2 checking + 20 waiting: the 23rd is refused at once, the 22 still finish", async () => {
  const { accounts, check } = make();
  try {
    await addUsers(accounts, 22);
    check.state.hold = true;
    const inLine = Array.from({ length: 22 }, (_, i) => accounts.login(`hunter${i}`, `${pass} ${i}`, { who: `203.0.113.${i}` }));
    await settle();
    assert.deepEqual(accounts.passwordQueue, { running: 2, waiting: 20 });
    const started = Date.now();
    await assert.rejects(accounts.login("hunter0", `${pass} 0`, { who: "198.51.100.99" }), busy);
    assert.ok(Date.now() - started < 50, "refused without waiting");
    check.releaseAll();
    const done = await Promise.all(inLine);
    assert.equal(done.length, 22);
    assert.deepEqual(accounts.passwordQueue, { running: 0, waiting: 0 });
  } finally {
    accounts.close();
  }
});

test("one address can hold at most 8 places; other addresses still get in line", async () => {
  const { accounts, check } = make();
  const limit = PASSWORD_QUEUE.perAddress;
  assert.equal(limit, 8);
  try {
    await addUsers(accounts, limit + 2);
    check.state.hold = true;
    const same = "198.51.100.7";
    const mine = Array.from({ length: limit }, (_, i) => accounts.login(`hunter${i}`, `${pass} ${i}`, { who: same }));
    await settle();
    await assert.rejects(accounts.login(`hunter${limit}`, `${pass} ${limit}`, { who: same }), busy);
    const other = accounts.login(`hunter${limit + 1}`, `${pass} ${limit + 1}`, { who: "203.0.113.50" });
    await settle();
    assert.deepEqual(accounts.passwordQueue, { running: 2, waiting: limit + 1 - 2 });
    check.releaseAll();
    assert.equal((await Promise.all([...mine, other])).length, limit + 1);
    // ที่คืนแล้ว: ที่อยู่เดิมเข้าคิวได้อีก
    assert.equal((await accounts.login(`hunter${limit}`, `${pass} ${limit}`, { who: same })).username, `hunter${limit}`);
  } finally {
    accounts.close();
  }
});

test("a failed check frees its place: the next person in line still gets checked", async () => {
  const { accounts, check } = make({ queue: { running: 1 } });
  try {
    await addUsers(accounts, 2);
    check.state.hold = true;
    check.state.failNext = true;
    const first = accounts.login("hunter0", `${pass} 0`, { who: "a" });
    const second = accounts.login("hunter1", `${pass} 1`, { who: "b" });
    await settle();
    assert.deepEqual(accounts.passwordQueue, { running: 1, waiting: 1 });
    check.releaseAll();
    await assert.rejects(first, /disk hiccup/);
    assert.equal((await second).username, "hunter1");
    assert.deepEqual(accounts.passwordQueue, { running: 0, waiting: 0 });
  } finally {
    accounts.close();
  }
});

test("waiting longer than the limit gets the old busy message; leaving the line frees the place", async () => {
  const { accounts, check } = make({ queue: { running: 1, waiting: 1, waitMs: 40 } });
  try {
    await addUsers(accounts, 4);
    check.state.hold = true;
    const running = accounts.login("hunter0", `${pass} 0`, { who: "a" });
    await settle();
    await assert.rejects(accounts.login("hunter1", `${pass} 1`, { who: "b" }), busy);
    const leaving = new AbortController();
    const gone = accounts.login("hunter2", `${pass} 2`, { who: "c", signal: leaving.signal });
    await settle();
    assert.equal(accounts.passwordQueue.waiting, 1);
    leaving.abort();
    await assert.rejects(gone, (e) => e instanceof AccountError && e.status === 499);
    assert.equal(accounts.passwordQueue.waiting, 0);
    const next = accounts.login("hunter3", `${pass} 3`, { who: "c" });
    await settle();
    assert.equal(accounts.passwordQueue.waiting, 1);
    check.releaseAll();
    assert.equal((await running).username, "hunter0");
    assert.equal((await next).username, "hunter3");
  } finally {
    accounts.close();
  }
});

test("unknown names and short passwords keep today's answers; unknown names still take a full check", async () => {
  const { accounts, check } = make();
  try {
    await addUsers(accounts, 1);
    const before = check.state.started.length;
    await assert.rejects(accounts.login("nobody", pass), (e) => e instanceof AccountError && e.status === 401);
    assert.equal(check.state.started.length, before + 1);
    await assert.rejects(accounts.login("hunter0", "short"), (e) => e instanceof AccountError && e.status === 401);
    await assert.rejects(accounts.register("newcomer", "short"), (e) => e instanceof AccountError && e.status === 400);
    assert.equal(check.state.started.length, before + 1, "rule failures never reach the check");
    // สมัครแล้วเปิดเซสชันเลย: ตรวจรหัสผ่านครั้งเดียว
    await accounts.register("newcomer", pass);
    assert.equal(check.state.started.length, before + 2);
    assert.equal((await accounts.login("newcomer", pass)).username, "newcomer");
  } finally {
    accounts.close();
  }
});

async function http(accounts: Accounts) {
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, accounts, origin, true).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/`;
  const post = (path: string, body: unknown, ip: string, signal?: AbortSignal) =>
    fetch(url + path, { method: "POST", signal, headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": ip }, body: JSON.stringify(body) });
  return { post, close: () => new Promise<void>((r) => server.close(() => r())) };
}

test("HTTP with the real 128 MiB check: 10 sign-ups from 10 addresses at once all succeed; one address sending 10 gets 8", async () => {
  const accounts = new Accounts(":memory:");
  const api = await http(accounts);
  try {
    const many = await Promise.all(Array.from({ length: 10 }, (_, i) => api.post("register", { username: `crowd${i}`, password: pass }, `203.0.113.${i}`)));
    assert.deepEqual(many.map((r) => r.status), Array(10).fill(200));
    const same = await Promise.all(Array.from({ length: 10 }, (_, i) => api.post("login", { username: `crowd${i}`, password: pass }, "198.51.100.7")));
    const statuses = same.map((r) => r.status).sort();
    assert.deepEqual(statuses, [...Array(8).fill(200), 429, 429]);
    const refused = await Promise.all(same.filter((r) => r.status === 429).map((r) => r.json() as Promise<{ message: string }>));
    assert.ok(refused.every((b) => b.message === BUSY_TEXT));
  } finally {
    await api.close();
    accounts.close();
  }
});

test("HTTP: closing the page while waiting leaves the line", async () => {
  const { accounts, check } = make();
  const api = await http(accounts);
  try {
    await addUsers(accounts, 3);
    check.state.hold = true;
    const a = api.post("login", { username: "hunter0", password: `${pass} 0` }, "203.0.113.1");
    const b = api.post("login", { username: "hunter1", password: `${pass} 1` }, "203.0.113.2");
    const page = new AbortController();
    const c = api.post("login", { username: "hunter2", password: `${pass} 2` }, "203.0.113.3", page.signal);
    for (let i = 0; i < 100 && accounts.passwordQueue.waiting < 1; i++) await new Promise((r) => setTimeout(r, 10));
    assert.deepEqual(accounts.passwordQueue, { running: 2, waiting: 1 });
    page.abort();
    await assert.rejects(c);
    for (let i = 0; i < 100 && accounts.passwordQueue.waiting > 0; i++) await new Promise((r) => setTimeout(r, 10));
    assert.equal(accounts.passwordQueue.waiting, 0);
    check.releaseAll();
    assert.deepEqual([(await a).status, (await b).status], [200, 200]);
  } finally {
    await api.close();
    accounts.close();
  }
});
