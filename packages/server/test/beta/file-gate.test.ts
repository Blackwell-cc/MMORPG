// (G17.49 G17.50 แชมป์ 29 ธ.ค. 2026) ไฟล์ของเกมส่งให้คนที่เข้าสู่ระบบแล้วเท่านั้น · โหลดกวาดทั้งเกมถูกหยุดและจดไว้
import { test, after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ART_VERSIONS_FILE, mountBetaHttp } from "../../src/beta/http.ts";
import { FileGate, setFileGate, signInFiles, BULK_WINDOW_MS, SESSION_CACHE_MS } from "../../src/beta/file-gate.ts";
import { readBetaConfig } from "../../src/beta/config.ts";
import { enableBetaLog } from "../../src/beta/log.ts";

const dist = mkdtempSync(join(tmpdir(), "upclass-file-gate-"));
const TOKEN = "A".repeat(43), OTHER = "B".repeat(43);
let server: Server, base = "", now = 1_000_000, lookups = 0;
let accounts = new Map<string, string>();
const lines: string[] = [];

const put = (rel: string, text: string) => {
  mkdirSync(join(dist, rel, ".."), { recursive: true });
  writeFileSync(join(dist, rel), text);
};
const newGate = (bulkFiles?: number) => setFileGate(new FileGate({ account: (t) => (lookups++, accounts.get(t)), now: () => now, bulkFiles }));

before(async () => {
  put("account.html", `<head><meta name="upclass-game-files" content="/assets/game-start-a1.js"><script type="module" crossorigin src="/assets/account-a1.js"></script><link rel="stylesheet" href="/assets/account-a1.css"></head><img src="/assets/logo-a1.webp">`);
  put("assets/account-a1.js", `import{t}from"./notice-a1.js";`);
  put("assets/notice-a1.js", `export const t=1`);
  put("assets/account-a1.css", `@font-face{src:url(/art/v62/fonts/Prompt.ttf)}body{background:url("/art/loading/village.webp")}`);
  put("assets/logo-a1.webp", "logo");
  put("art/v62/fonts/Prompt.ttf", "font");
  put("art/loading/village.webp", "village");
  put("index.html", `<!doctype html><script src="/assets/main-a1.js"></script>`);
  put("characters.html", `<!doctype html>`);
  put("assets/main-a1.js", "main");
  put("assets/game-start-a1.js", "game");
  put("art/v64/ground/0-0.webp", "tile");
  put("art/loading/character.webp", "stage");
  put("audio/bed.mp3", "sound");
  put("build-info.json", "{}");
  put(ART_VERSIONS_FILE, JSON.stringify({ v64: "aaaa11112222", v62: "bbbb11112222" }));
  let mw: ((req: never, res: never, next: () => void) => void) | undefined;
  mountBetaHttp({ use: (fn) => void (mw = fn as never) }, { production: true, version: "test", clientDist: dist });
  server = createServer((req, res) => mw!(req as never, res as never, () => { res.statusCode = 404; res.end(); }));
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const addr = server.address();
  base = `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`;
  enableBetaLog((l: string) => lines.push(l));
});
beforeEach(() => { accounts = new Map([[TOKEN, "acc-1"], [OTHER, "acc-2"]]); now += BULK_WINDOW_MS * 2; lookups = 0; lines.length = 0; newGate(); });
after(async () => {
  setFileGate(undefined);
  enableBetaLog(null);
  await new Promise<void>((done) => server.close(() => done()));
  rmSync(dist, { recursive: true, force: true });
});

const get = async (path: string, token?: string, init: RequestInit = {}) => {
  const res = await fetch(base + path, { redirect: "manual", ...init, headers: { ...(token ? { cookie: `x=1; upclass_account=${token}` } : {}), ...(init.headers as Record<string, string>) } });
  const body = await res.text();
  return { status: res.status, body, cache: res.headers.get("cache-control"), to: res.headers.get("location"), h: res.headers };
};
const GAME = ["/assets/main-a1.js", "/assets/game-start-a1.js", "/art/v64/ground/0-0.webp?v=aaaa11112222", "/art/loading/character.webp", "/audio/bed.mp3", "/build-info.json", `/${ART_VERSIONS_FILE}`];

test("G17.49 a stranger gets the sign-in page with everything it needs, and nothing else of the game", async () => {
  for (const p of ["/account.html", "/assets/account-a1.js", "/assets/notice-a1.js", "/assets/account-a1.css", "/assets/logo-a1.webp", "/art/v62/fonts/Prompt.ttf", "/art/loading/village.webp"])
    assert.equal((await get(p)).status, 200, p);
  for (const p of GAME) {
    const r = await get(p);
    assert.equal(r.status, 401, p);
    assert.equal(r.cache, "no-store", p);
    assert.equal((await get(p, "C".repeat(43))).status, 401, `${p} คุกกี้ปลอม`);
    assert.equal((await get(p, undefined, { headers: { range: "bytes=0-1" } })).status, 401, `${p} ขอเป็นช่วง`);
    assert.equal((await get(p, undefined, { method: "HEAD" })).status, 401, `${p} HEAD`);
  }
});

test("G17.49 other spellings of a game file's address do not get around the gate", async () => {
  for (const p of ["/art/v64/ground/%30-0.webp", "/art//v64/ground/0-0.webp", "/account.html/../art/v64/ground/0-0.webp", "/assets/%2e%2e/art/v64/ground/0-0.webp", "/ART/v64/ground/0-0.webp", "/art/v64/ground/0-0.webp#/account.html", "/art/v64/ground/0-0.webp?account.html"]) {
    const r = await get(p);
    assert.ok(r.status === 401 || r.status === 404, `${p} → ${r.status}`);
    assert.notEqual(r.body, "tile", p);
  }
});

test("G17.49 a game page without signing in goes to the sign-in page and remembers where to return", async () => {
  for (const [p, next] of [["/", "/"], ["/index.html?slot=a", "/index.html?slot=a"], ["/characters.html", "/characters.html"]] as const) {
    const r = await get(p);
    assert.equal(r.status, 302, p);
    assert.equal(r.to, `/account.html?next=${encodeURIComponent(next)}`);
    assert.equal(r.cache, "no-store");
  }
  assert.equal((await get("/", TOKEN)).status, 200);
});

test("G17.49 a signed-in player gets every file; only their own browser may keep it", async () => {
  for (const p of GAME) assert.equal((await get(p, TOKEN)).status, 200, p);
  assert.equal((await get("/art/v64/ground/0-0.webp?v=aaaa11112222", TOKEN)).cache, "private, max-age=31536000, immutable");
  assert.equal((await get("/assets/main-a1.js", TOKEN)).cache, "private, max-age=31536000, immutable");
  assert.equal((await get("/art/loading/character.webp", TOKEN)).cache, "private, no-cache");
  assert.equal((await get("/assets/account-a1.js", TOKEN)).cache, "public, max-age=31536000, immutable", "ไฟล์หน้าเข้าสู่ระบบแคชกลางได้");
  const r = await get("/art/loading/character.webp", TOKEN);
  assert.equal(r.h.get("cross-origin-resource-policy"), "same-origin");
  assert.equal((await get("/art/loading/character.webp", undefined, { headers: { "if-none-match": r.h.get("etag")! } })).status, 401, "ถามซ้ำโดยไม่เข้าสู่ระบบ = ไม่บอกว่าไฟล์ยังเหมือนเดิม");
});

test("G17.49 the account is looked up once a minute, and a signed-out cookie stops working within it", async () => {
  for (let i = 0; i < 5; i++) await get("/assets/main-a1.js", TOKEN);
  assert.equal(lookups, 1);
  accounts.delete(TOKEN);
  now += SESSION_CACHE_MS + 1;
  assert.equal((await get("/assets/main-a1.js", TOKEN)).status, 401);
});

test("G17.50 one account sweeping up files is stopped and written down once; others play on; reloads of the same file do not count", async () => {
  newGate(3);
  for (const p of ["/assets/main-a1.js", "/audio/bed.mp3", "/art/loading/character.webp"]) for (let i = 0; i < 3; i++) assert.equal((await get(p, TOKEN)).status, 200);
  const stop = await get("/assets/game-start-a1.js", TOKEN);
  assert.equal(stop.status, 429);
  assert.ok(Number(stop.h.get("retry-after")) > 0 && Number(stop.h.get("retry-after")) <= BULK_WINDOW_MS / 1000);
  assert.equal((await get("/index.html", TOKEN)).status, 200, "หน้าเกมเปิดได้เสมอ");
  assert.equal((await get("/audio/bed.mp3", TOKEN)).status, 200, "ไฟล์ที่โหลดไปแล้วขอซ้ำได้");
  assert.equal((await get("/account.html", TOKEN)).status, 200);
  assert.equal((await get("/assets/game-start-a1.js", OTHER)).status, 200);
  const logged = lines.filter((l) => l.includes("files-bulk"));
  assert.equal(logged.length, 1);
  assert.match(logged[0]!, /"account":"acc-1"/);
  assert.ok(!logged[0]!.includes(TOKEN));
  now += BULK_WINDOW_MS + 1;
  assert.equal((await get("/assets/game-start-a1.js", TOKEN)).status, 200, "พ้นช่วงแล้วโหลดได้ต่อ");
});

test("G17.49 the open list follows the build's own sign-in page; no page = nothing open", () => {
  assert.deepEqual([...signInFiles(dist)].sort(), ["account.html", "art/loading/village.webp", "art/v62/fonts/Prompt.ttf", "assets/account-a1.css", "assets/account-a1.js", "assets/logo-a1.webp", "assets/notice-a1.js"]);
  assert.equal(signInFiles(join(dist, "art")).size, 0);
});

test("G17.49 on in production unless switched off; off elsewhere", () => {
  const env = { UPCLASS_ENV: "production", UPCLASS_OPEN_BETA: "1", UPCLASS_SAVE_FILE: join(dist, "s.sqlite") };
  assert.equal(readBetaConfig(env).fileGate, true);
  assert.equal(readBetaConfig({ ...env, UPCLASS_FILE_GATE: "0" }).fileGate, false);
  assert.equal(readBetaConfig({}).fileGate, false);
});
