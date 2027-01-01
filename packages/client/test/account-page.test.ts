// (G1.32 G1.33) หน้าบัญชี: หลังเข้าสู่ระบบไปได้เฉพาะหน้าของเกมในเว็บเดียวกัน · ช่องว่างหน้าและหลังชื่อบัญชีไม่กันการเข้า
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { checkUsername, nextPage, passwordProblem, USERNAME_HELP } from "../src/ui/account-rules.ts";
import { pageNames } from "../src/logic/pages.ts";

// ไฟล์ .css ว่าง และ import.meta.env ที่ Vite ใส่ให้ เฉพาะในการทดสอบนี้
registerHooks({
  load(url, context, next) {
    if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true };
    const out = next(url, context);
    if (url.includes("/packages/client/src/") && out.source && String(out.source).includes("import.meta.env")) {
      out.source = 'import.meta.env ??= { BASE_URL: "/", DEV: false, PROD: false, MODE: "test" };\n' + String(out.source);
    }
    return out;
  },
});

const ORIGIN = "https://play.example";
const PICKER = "/characters.html";

/** รันหน้าบัญชีตัวจริงกับหน้าเว็บจำลอง: คืนที่อยู่ที่ไปหลังเข้าสู่ระบบ ชื่อและรหัสผ่านที่ส่ง และข้อความ */
let run = 0;
async function page(search: string, typed?: { username: string; password: string; friendCode?: string; register?: boolean }, signedIn = false, codes = false, moved?: { hash: string; passWorks?: boolean; invite?: string }) {
  let arrived = false;
  const shown: string[] = [], saved: string[][] = [];
  const els = new Map<string, Record<string, unknown>>();
  const el = (s: string) => {
    if (!els.has(s)) els.set(s, { value: "", textContent: "", hidden: false, disabled: false, type: "password", focus() {}, setAttribute() {}, checked: false, reportValidity: () => true, content: "" });
    return els.get(s)!;
  };
  const went: string[] = [];
  const posts: { path: string; body: { username: string; password: string; friendCode?: string } }[] = [];
  const globals: Record<string, unknown> = {
    document: { querySelector: (s: string) => el(s), querySelectorAll: () => [], readyState: "loading", images: [], fonts: { status: "loading" }, addEventListener() {}, removeEventListener() {},
      documentElement: { classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, style: { setProperty() {}, removeProperty() {} }, dataset: {} }, head: { append() {}, appendChild() {} },
      createElement: () => ({ style: {}, dataset: {}, append() {}, setAttribute() {} }), body: null },
    history: { replaceState: (_a: unknown, _b: string, url: string) => shown.push(url) },
    location: { search, hash: moved?.hash ?? "", origin: ORIGIN, protocol: "https:", host: "play.example", hostname: "play.example", href: ORIGIN + "/account.html" + search, pathname: "/account.html", assign: (u: string) => went.push(u), replace: (u: string) => went.push(u) },
    window: { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), innerWidth: 1366, innerHeight: 768, setTimeout, clearTimeout },
    addEventListener() {},
    localStorage: { getItem: (k: string) => (k === "upclass.invite" ? moved?.invite ?? null : null), setItem: (k: string, v: string) => void saved.push([k, v]), removeItem() {} },
    fetch: async (url: string, init?: { body?: string }) => {
      const path = new URL(url).pathname;
      if (path.endsWith("/status")) return new Response(JSON.stringify({ enabled: true, authenticated: signedIn || arrived, ...(codes ? { codes } : {}) }));
      posts.push({ path, body: JSON.parse(init!.body!) });
      if (path.endsWith("/arrive")) { if (!moved?.passWorks) return new Response(JSON.stringify({ message: "x" }), { status: 401 }); arrived = true; }
      return new Response(JSON.stringify({ username: "x" }));
    },
  };
  const old = new Map(Object.keys(globals).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const));
  for (const [k, v] of Object.entries(globals)) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  try {
    await import(`../src/ui/account-page.ts?run=${run += 1}`);
    await new Promise((r) => setTimeout(r, 5));
    if (typed) {
      el("#username").value = typed.username;
      el("#password").value = typed.password;
      if (typed.register) (el("#register").onclick as () => void)();
      el("#confirm").value = typed.password;
      el("#friend-code").value = typed.friendCode ?? "";
      await (el("form").onsubmit as (e: unknown) => Promise<void>)({ preventDefault() {} });
    }
    return { went, posts, shown, saved, message: el("#message").textContent as string, friendHidden: el("#friend-row").hidden as boolean, name: el("#username").value as string };
  } finally {
    for (const [k, d] of old) {
      if (d) Object.defineProperty(globalThis, k, d);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
}

// ค่าหลังอ่าน ?next= แล้ว (ถอด % หนึ่งชั้น)
const BAD = [
  "/\t/evil.example/login", "\t//evil.example", "/\n/evil.example/login", "/\r\n/evil.example", "//evil.example/characters.html", "///evil.example/characters.html",
  "/\\evil.example/characters.html", "\\\\evil.example/", "/\t\\evil.example", "https://evil.example/characters.html", "http:evil.example/characters.html",
  "https://play.example@evil.example/characters.html", "https://user:pw@play.example/characters.html", "https://play.example.evil.example/", "http://play.example/characters.html",
  "https://play.example:8443/characters.html", "javascript:alert(1)", "data:text/html,x", "blob:https://play.example/characters.html", "/%2Fevil.example", "/%5Cevil.example", "/%09/evil.example",
  "/./\t/evil.example", "/account.html?next=/characters.html", "/account-api/logout", "/characters.html/../../evil", "//play.example:1/", "/unknown.html", "https://", "http://[bad", " //evil.example",
];

test("G1.32 crafted next addresses never leave the game: every one is refused", () => {
  for (const next of BAD) assert.equal(nextPage(next, ORIGIN), undefined, JSON.stringify(next));
  for (const next of [null, undefined, ""]) assert.equal(nextPage(next, ORIGIN), undefined);
});

test("G1.32 the game's own pages keep working, with their settings", () => {
  for (const [next, to] of [
    ["/", "/"], ["/?port=2667&entry=1&slot=main", "/?port=2667&entry=1&slot=main"], ["/index.html?entry=1", "/index.html?entry=1"], ["/characters.html", "/characters.html"],
    ["/characters.html?port=2821&next=//evil.example", "/characters.html?port=2821&next=//evil.example"], ["https://play.example/characters.html", "/characters.html"], ["/x/../characters.html", "/characters.html"],
  ] as const) assert.equal(nextPage(next, ORIGIN), to);
});

test("G1.32 the real page: after sign-in, or already signed in, a crafted link ends at the character page", async () => {
  const typed = { username: "tester_01", password: "long password" };
  for (const next of BAD) {
    const search = "?next=" + encodeURIComponent(next);
    assert.deepEqual((await page(search, typed)).went, [PICKER], JSON.stringify(next));
    assert.deepEqual((await page(search, undefined, true)).went, [PICKER], JSON.stringify(next));
  }
  assert.deepEqual((await page("?port=2821&next=/%09/evil.example/login", typed)).went, [PICKER + "?port=2821"]);
  assert.deepEqual((await page("?next=" + encodeURIComponent("/index.html?entry=1"), typed)).went, ["/index.html?entry=1"]);
});

test("G17.72 arriving from the old link: signed in by the pass, invite code kept, and the pass leaves the address bar", async () => {
  const hash = "#" + new URLSearchParams({ next: "/characters", invite: "abc-2345-xyz9", pass: "p1" });
  const ok = await page("", undefined, false, false, { hash, passWorks: true });
  assert.deepEqual([ok.went, ok.posts, ok.shown], [["/characters"], [{ path: "/account-api/arrive", body: { pass: "p1" } }], ["/account.html"]]);
  assert.deepEqual(ok.saved, [["upclass.invite", "ABC2345XYZ9"]]);
  // ใบใช้ไม่ได้ = อยู่หน้าเข้าสู่ระบบ ใส่รหัสตามปกติ · เข้าสู่ระบบอยู่แล้ว = ไม่แลกใบ · มีรหัสเชิญอยู่แล้ว = ไม่ทับ
  const late = await page("", undefined, false, false, { hash });
  assert.deepEqual([late.went, late.posts.length], [[], 1]);
  const here = await page("", undefined, true, false, { hash, invite: "MINE-1" });
  assert.deepEqual([here.went, here.posts, here.saved], [["/characters"], [], []]);
  const bad = await page("", undefined, true, false, { hash: "#next=" + encodeURIComponent("//evil.example/login") });
  assert.deepEqual(bad.went, [PICKER]);
  assert.deepEqual((await page("", undefined, true)).shown, []);
});

test("G17.72 the online game shows short page names, the workshop keeps file names", () => {
  assert.deepEqual(pageNames(true), { signIn: "/login", characters: "/characters" });
  assert.deepEqual(pageNames(false), { signIn: "/account.html", characters: PICKER });
  assert.equal(nextPage("/characters?slot=main", ORIGIN), "/characters?slot=main");
});

test("G1.33 a space before or after the account name is dropped; the password is sent exactly as typed", async () => {
  for (const username of [" tester_01", "tester_01 ", "\u00a0tester_01\t ", "tester_01"]) {
    const r = await page("", { username, password: "  spaces stay  " });
    assert.deepEqual(r.posts.map((p) => [p.path, p.body.username, p.body.password]), [["/account-api/login", "tester_01", "  spaces stay  "]], JSON.stringify(username));
    assert.deepEqual(r.went, [PICKER]);
  }
  assert.deepEqual(checkUsername("  "), { name: "", error: "กรอกชื่อบัญชีก่อน" });
});

test("G1.33 a wrong account name or short password says so in Thai and sends nothing", async () => {
  for (const username of ["ab", "มีนา", "two words", "a".repeat(25), "name!"]) {
    const r = await page("", { username, password: "long password" });
    assert.deepEqual([r.posts.length, r.went.length, r.message], [0, 0, USERNAME_HELP], username);
  }
  assert.equal((await page("", { username: "tester_01", password: "short" })).message, passwordProblem("short"));
  assert.equal(passwordProblem("12345678"), undefined);
  // เบราว์เซอร์ต้องไม่กันก่อนหน้าเราตรวจ และไม่ตัดชื่อที่วางมาพร้อมช่องว่าง
  const html = readFileSync(new URL("../account.html", import.meta.url), "utf8");
  const field = /<input id="username"[^>]*>/.exec(html)![0];
  assert.match(html, /<form novalidate>/);
  assert.doesNotMatch(field, /pattern=/);
  assert.ok(Number(/maxlength="(\d+)"/.exec(field)![1]) > 30);
});

test("G11.119 the friend code box shows only while creating an account, and is sent only then", async () => {
  const typed = { username: "tester_01", password: "long password", friendCode: " abcd-2345 " };
  const made = await page("", { ...typed, register: true }, false, true);
  assert.equal(made.friendHidden, false);
  assert.deepEqual(made.posts.map((p) => [p.path, p.body.friendCode]), [["/account-api/register", " abcd-2345 "]]);
  const signIn = await page("", typed, false, true);
  assert.equal(signIn.friendHidden, true);
  assert.deepEqual(signIn.posts.map((p) => [p.path, "friendCode" in p.body]), [["/account-api/login", false]]);
  const blank = await page("", { ...typed, friendCode: "  ", register: true }, false, true);
  assert.deepEqual(blank.posts.map((p) => "friendCode" in p.body), [false]);
  assert.equal((await page("", { ...typed, register: true })).friendHidden, true, "a server without friend codes");
});
