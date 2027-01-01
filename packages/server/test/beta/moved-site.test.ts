// (G17.72 แชมป์ 1 ม.ค. 2027) ลิงก์เดิมของเกมพาไปชื่อใหม่โดยยังอยู่ในบัญชีเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { Accounts } from "../../src/auth/accounts.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { FileGate, setFileGate } from "../../src/beta/file-gate.ts";
import { mountBetaHttp } from "../../src/beta/http.ts";
import { MOVE_PASS_MS, MovedSite, movedSiteFrom, setMovedSite } from "../../src/beta/moved-site.ts";

const OLD = "https://old.example", NEW = "https://new.example";
type Mw = (req: unknown, res: unknown, next: () => void) => void;

async function site(run: (ask: (host: string, path: string, opts?: { post?: unknown; origin?: string; cookie?: string }) => Promise<{ status: number; body: string; headers: Record<string, string | string[] | undefined> }>, tools: { accounts: Accounts; tick: (ms: number) => void }) => Promise<void>) {
  let now = 1_800_000_000_000;
  const accounts = new Accounts(":memory:", () => now), moved = new MovedSite(OLD, NEW, () => now);
  const dist = mkdtempSync(join(tmpdir(), "upclass-moved-"));
  for (const f of ["index", "account", "characters"]) writeFileSync(join(dist, f + ".html"), `<!doctype html><title>${f}</title>`);
  writeFileSync(join(dist, "art.webp"), "art");
  const chain: Mw[] = [];
  accountSetup({}, accounts, NEW, true, undefined, undefined, undefined, undefined, moved).server!.express!({ use: (fn: Mw) => chain.push(fn) } as never);
  mountBetaHttp({ use: (fn) => void chain.push(fn as never) }, { production: true, version: "test", clientDist: dist });
  setFileGate(new FileGate({ account: (t) => accounts.session(t)?.id, now: () => now }));
  setMovedSite(moved);
  const server = createServer((req, res) => {
    const step = (i: number): void => (chain[i] ? chain[i]!(req, res, () => step(i + 1)) : void res.writeHead(404).end());
    step(0);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = (server.address() as { port: number }).port;
  const ask = (host: string, path: string, { post, origin, cookie }: { post?: unknown; origin?: string; cookie?: string } = {}) =>
    new Promise<{ status: number; body: string; headers: Record<string, string | string[] | undefined> }>((done, fail) => {
      const req = request({ host: "127.0.0.1", port, path, method: post === undefined ? "GET" : "POST", headers: { Host: host, ...(origin ? { Origin: origin } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(post === undefined ? {} : { "Content-Type": "application/json" }) } }, (res) => {
        let body = "";
        res.on("data", (d) => (body += d)).on("end", () => done({ status: res.statusCode!, body, headers: res.headers }));
      });
      req.on("error", fail).end(post === undefined ? undefined : JSON.stringify(post));
    });
  try {
    await run(ask, { accounts, tick: (ms) => void (now += ms) });
  } finally {
    setFileGate(undefined);
    setMovedSite(undefined);
    await new Promise<void>((done) => server.close(() => done()));
    accounts.close();
    rmSync(dist, { recursive: true, force: true });
  }
}
const cookieOf = (r: { headers: Record<string, string | string[] | undefined> }) => String([r.headers["set-cookie"]].flat()[0]).split(";")[0]!;
const player = { username: "tester_01", password: "a long made up passphrase" };

test("G17.72 short page names open the same pages, and the file names keep working", async () => {
  await site(async (ask) => {
    assert.match((await ask("new.example", "/login")).body, /<title>account/);
    assert.match((await ask("new.example", "/account.html")).body, /<title>account/);
    const away = await ask("new.example", "/characters?slot=main");
    assert.deepEqual([away.status, away.headers.location], [302, "/login?next=" + encodeURIComponent("/characters?slot=main")]);
    const cookie = cookieOf(await ask("new.example", "/account-api/register", { post: player, origin: NEW }));
    for (const p of ["/characters", "/characters.html"]) assert.match((await ask("new.example", p, { cookie })).body, /<title>characters/);
    assert.match((await ask("new.example", "/", { cookie })).body, /<title>index/);
  });
});

test("G17.72 every page of the old link becomes the moving page, signed in or not; files and the API still answer", async () => {
  await site(async (ask, { accounts }) => {
    const { token } = await accounts.register(player.username, player.password, []);
    const cookie = "upclass_account=" + token;
    for (const path of ["/", "/index.html", "/login", "/account.html?next=%2F", "/characters", "/characters.html?slot=main"]) for (const c of ["", cookie]) {
      const r = await ask("old.example", path, { cookie: c });
      assert.equal(r.status, 200, path);
      assert.match(r.body, /href="https:\/\/new\.example\/"/, path);
      assert.equal(r.headers["cache-control"], "no-store");
    }
    assert.equal((await ask("old.example", "/art.webp")).status, 401);
    assert.equal((await ask("old.example", "/art.webp", { cookie })).body, "art");
    assert.equal(JSON.parse((await ask("old.example", "/beta")).body).version, "test");
    // แท็บที่เปิดค้างบนชื่อเดิมยังขอตั๋วเข้าห้องได้
    const ticket = await ask("old.example", "/account-api/ticket", { post: {}, origin: OLD, cookie });
    assert.deepEqual([ticket.status, ticket.headers["access-control-allow-origin"]], [200, OLD]);
    // หัว Origin ของชื่อเดิมใช้กับชื่อใหม่ไม่ได้ และเว็บอื่นยังเข้าไม่ได้ทั้งสองชื่อ
    assert.equal((await ask("new.example", "/account-api/ticket", { post: {}, origin: OLD, cookie })).status, 403);
    for (const host of ["old.example", "new.example"]) assert.equal((await ask(host, "/account-api/ticket", { post: {}, origin: "https://other.example", cookie })).status, 403);
  });
});

test("G17.72 a pass from the old link signs the same account in at the new name, once, for two minutes", async () => {
  await site(async (ask, { accounts, tick }) => {
    const { token } = await accounts.register(player.username, player.password, []);
    const cookie = "upclass_account=" + token;
    const pass = async () => JSON.parse((await ask("old.example", "/account-api/move", { post: {}, origin: OLD, cookie })).body).pass as string;
    const arrive = (p: unknown, c?: string) => ask("new.example", "/account-api/arrive", { post: { pass: p }, origin: NEW, cookie: c });
    const first = await pass(), here = await arrive(first);
    assert.deepEqual([here.status, JSON.parse(here.body)], [200, { username: player.username }]);
    assert.equal(accounts.session(cookieOf(here).split("=")[1])?.username, player.username);
    assert.match(String(here.headers["set-cookie"]), /HttpOnly.*Secure/);
    assert.equal((await arrive(first)).status, 401, "used once");
    const late = await pass();
    tick(MOVE_PASS_MS);
    assert.equal((await arrive(late)).status, 401, "too late");
    for (const wrong of [undefined, 7, "", "x".repeat(300), "A".repeat(43)]) assert.equal((await arrive(wrong)).status, 401);
    // ไม่ได้เข้าสู่ระบบ = ไม่มีใบ · ขอใบจากชื่อใหม่หรือเว็บอื่นไม่ได้
    assert.equal((await ask("old.example", "/account-api/move", { post: {}, origin: OLD })).status, 401);
    assert.equal((await ask("new.example", "/account-api/move", { post: {}, origin: NEW, cookie })).status, 401);
    assert.equal((await ask("old.example", "/account-api/move", { post: {}, origin: "https://other.example", cookie })).status, 403);
    assert.equal((await ask("old.example", "/account-api/arrive", { post: { pass: await pass() }, origin: OLD })).status, 401);
    // อยู่ในบัญชีอื่นบนชื่อใหม่แล้ว ใบของคนอื่นไม่สลับบัญชีให้
    const second = "upclass_account=" + (await accounts.register("tester_02", player.password, [])).token;
    const kept = await arrive(await pass(), second);
    assert.deepEqual([JSON.parse(kept.body).username, kept.headers["set-cookie"]], ["tester_02", undefined]);
  });
});

test("G17.72 the moving page carries the pass, the invite code and the way back behind the #", async () => {
  const script = /<script>([\s\S]*)<\/script>/.exec(new MovedSite(OLD, NEW).page())![1]!;
  const go = async (pathname: string, search: string, invite: string | null, answer: () => Promise<unknown>) => {
    let to = "";
    await runInNewContext(script, { URLSearchParams, AbortSignal, location: { pathname, search, replace: (u: string) => void (to = u) }, localStorage: { getItem: () => invite }, fetch: answer });
    const [page, hash] = to.split("#");
    return { page, ...Object.fromEntries(new URLSearchParams(hash)) };
  };
  const ok = async () => ({ ok: true, json: async () => ({ pass: "p1" }) }), no = async () => ({ ok: false }), down = async () => { throw new Error("offline"); };
  assert.deepEqual(await go("/", "?play=mage&slot=main", "ABC-1", ok), { page: NEW + "/login", next: "/?play=mage&slot=main", invite: "ABC-1", pass: "p1" });
  assert.deepEqual(await go("/account.html", "?next=%2Fcharacters.html", null, no), { page: NEW + "/login", next: "/characters.html" });
  assert.deepEqual(await go("/login", "", null, down), { page: NEW + "/login" });
});

test("G17.72 the setting: off when empty or the same name, refused when it is not a web address", () => {
  assert.equal(movedSiteFrom({}, NEW), undefined);
  assert.equal(movedSiteFrom({ UPCLASS_MOVED_FROM: NEW + "/" }, NEW), undefined);
  assert.equal(movedSiteFrom({ UPCLASS_MOVED_FROM: OLD }, undefined), undefined);
  const on = movedSiteFrom({ UPCLASS_MOVED_FROM: OLD + "/" }, NEW + "/")!;
  assert.deepEqual([on.from, on.to, on.isOld("OLD.example"), on.isOld("new.example"), on.isOld(undefined)], [OLD, NEW, true, false, false]);
  assert.throws(() => movedSiteFrom({ UPCLASS_MOVED_FROM: "old.example" }, NEW));
  assert.throws(() => movedSiteFrom({ UPCLASS_MOVED_FROM: "ftp://old.example" }, NEW));
});
