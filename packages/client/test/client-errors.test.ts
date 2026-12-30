// (G9.124) ข้อผิดพลาดในหน้าเกม: ไม่มีข้อมูลส่วนตัว · ครั้งเดียวต่อข้อความ ไม่เกิน 5 ต่อหน้า · ไม่มีห้อง = เก็บไว้ส่งทีหลัง · เซิร์ฟเวอร์รุ่นเก่าไม่ได้รับ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanErrorAt, cleanErrorText, firstFrame, type ClientErrorMessage } from "@upclass/shared/client-error.ts";
import { ClientErrors, ERROR_QUEUE_KEY, ERRORS_PER_PAGE } from "../src/logic/client-errors.ts";
import { errorPlace } from "../src/logic/error-place.ts";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

function tab() {
  const kept = new Map<string, string>();
  return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
}

function fakeLink() {
  const on = new Map<string, Array<(e: never) => void>>();
  const sent: ClientErrorMessage[] = [];
  const link = {
    open: true,
    sent,
    on(event: string, cb: (e: never) => void) {
      on.set(event, [...(on.get(event) ?? []), cb]);
      return () => {};
    },
    sendClientError(m: ClientErrorMessage) {
      if (!link.open) return false;
      sent.push(m);
      return true;
    },
    fire: (event: string, e: unknown) => on.get(event)?.forEach((cb) => cb(e as never)),
  };
  return link;
}

const make = (store = tab()) => new ClientErrors({ store, page: () => "build222", mobile: () => false });
const place = () => ({ map: "meadow-01", job: "cleric", names: ["Champ99", "สมชาย"] });

test("ข้อมูลส่วนตัวไม่หลุด: ชื่อ อีเมล รหัส ลิงก์ แชต ที่อยู่เครือข่าย · ข้อความผิดพลาดยังอ่านรู้เรื่อง · กรองซ้ำได้ผลเดิม", () => {
  const cases: Array<[string, string]> = [
    ["TypeError: Cannot read properties of undefined (reading 'players')", "TypeError: Cannot read properties of undefined (reading 'players')"],
    ["TypeError: undefined is not an object (evaluating 'this.room.state')", "TypeError: undefined is not an object (evaluating 'this.room.state')"],
    ["Error: Failed to fetch dynamically imported module: https://play.example.com/assets/game-start-Bx3kL9aQ.js?invite=UPC-AAAA-1", "Error: Failed to fetch dynamically imported module: game-start-Bx3kL9aQ.js"],
    ["Error: open https://play.example.com/join/secret", "Error: open <link>"],
    ["Error: player Champ99 not found", "Error: player <name> not found"],
    ["Error: mail someone.a@example.com bad", "Error: mail <mail> bad"],
    ["Error: code UPC-AAAA-BB12 rejected", "Error: code <code> rejected"],
    ["Error: token=abc123 bad", "Error: token=<code> bad"],
    ["Error: seat 8f1c0d2e-1111-4222-8333-444455556666 gone", "Error: seat <code> gone"],
    ["Error: socket 203.0.113.77 closed", "Error: socket <ip> closed"],
  ];
  for (const [raw, want] of cases) {
    assert.equal(cleanErrorText(raw, ["Champ99"]), want);
    assert.equal(cleanErrorText(want, ["Champ99"]), want, "กรองซ้ำได้ผลเดิม");
  }
  const chat = cleanErrorText(`SyntaxError: Unexpected token 'h', "hello สวัสดี my phone 0812345678" is not valid JSON`);
  for (const secret of ["hello", "สวัสดี", "phone", "0812345678"]) assert.ok(!chat.includes(secret), chat);
  assert.ok(!cleanErrorText("Error: สมชาย ขายดาบ").includes("สมชาย"));
  assert.ok(cleanErrorText(`Error: ${"x ".repeat(5000)}`).length <= 200);
  assert.ok(!/[\x00-\x1f]/.test(cleanErrorText("Error: a\u0000b\u001b[31mc\nd")));
});

test("บรรทัดแรกของ stack: ชื่อไฟล์ ไม่มีโฮสต์ ทั้งแบบ Chrome และ Safari", () => {
  assert.equal(firstFrame("TypeError: x\n    at tick (https://play.example.com/assets/game-start-Bx3.js:1:234)\n    at b (https://h/x.js:2:3)"), "tick game-start-Bx3.js:1:234");
  assert.equal(firstFrame("tick@https://play.example.com/assets/game-start-Bx3.js:1:234\nb@https://h/x.js:2:3"), "tick game-start-Bx3.js:1:234");
  assert.equal(firstFrame("Error\n    at https://play.example.com/src/a.ts?t=17:9:1"), "a.ts:9:1");
  assert.equal(firstFrame("TypeError: ไม่มีไฟล์"), undefined);
  assert.equal(firstFrame(undefined), undefined);
  assert.equal(cleanErrorAt("https://h/a.js:1:2"), undefined);
});

test("ส่งครั้งเดียวต่อข้อความ ไม่เกิน 5 ต่อหน้า พร้อมรุ่น แมพ อาชีพ เครื่อง · ไม่มีชื่อผู้เล่นในข้อความที่ส่ง", () => {
  const link = fakeLink();
  const errors = make();
  errors.attach(link, place);
  link.fire("updateNotice", { version: "v", errors: true });
  for (let i = 0; i < 3; i++) errors.report("frame", Object.assign(new TypeError(`monster ${i} of Champ99 is missing`), { stack: "x\n at tick (https://h/assets/g.js:1:2)" }));
  assert.deepEqual(link.sent, [{ kind: "frame", text: "TypeError: monster 0 of <name> is missing", device: "pc", at: "tick g.js:1:2", page: "build222", map: "meadow-01", job: "cleric" }]);
  for (const c of "abcdefgh") errors.report("error", new Error(`broken ${c}`));
  assert.equal(link.sent.length, ERRORS_PER_PAGE);
  assert.ok(!JSON.stringify(link.sent).includes("Champ99"));
});

test("เซิร์ฟเวอร์รุ่นเก่าไม่บอกว่ารับได้ = ไม่ส่งเลย (ไม่งั้นถูกตัดการเชื่อมต่อ) · หลุดแล้วต่อใหม่ต้องได้คำบอกใหม่ก่อน", () => {
  const link = fakeLink();
  const errors = make();
  errors.attach(link, place);
  errors.report("error", new Error("one"));
  link.fire("status", "connected");
  link.fire("updateNotice", { version: "old" });
  assert.equal(link.sent.length, 0);
  link.fire("updateNotice", { version: "new", errors: true });
  assert.equal(link.sent.length, 1);
  link.fire("status", "reconnecting");
  link.fire("status", "connected");
  errors.report("error", new Error("two"));
  assert.equal(link.sent.length, 1, "อาจเป็นเซิร์ฟเวอร์อีกรุ่น");
  link.fire("updateNotice", { version: "new", errors: true });
  assert.equal(link.sent.length, 2);
});

test("จอโหลดค้าง: เก็บในแท็บ หน้าถัดไปส่ง ครั้งเดียว · ใช้แมพและอาชีพล่าสุดที่รู้แม้ห้องใหม่ยังไม่มีตัวเรา", () => {
  const store = tab();
  const first = fakeLink();
  const before = make(store);
  let here: ReturnType<typeof place> | { map: string } = place();
  before.attach(first, () => here);
  first.fire("updateNotice", { errors: true });
  before.report("error", new Error("first"));
  here = { map: "town-01" };
  before.report("loading", "loading stuck: own character missing, reloaded by itself", { later: true });
  assert.equal(first.sent.length, 1, "หน้ากำลังจะปิด: ไม่ส่งตอนนี้");
  const next = fakeLink();
  const after = make(store);
  after.attach(next, place);
  next.open = false;
  next.fire("updateNotice", { errors: true });
  assert.equal(next.sent.length, 0);
  next.open = true;
  next.fire("status", "connected");
  assert.deepEqual(next.sent.map((m) => [m.kind, m.map, m.job]), [["loading", "town-01", "cleric"]]);
  next.fire("status", "connected");
  assert.equal(next.sent.length, 1);
  assert.equal(store.getItem(ERROR_QUEUE_KEY), "[]");
});

test("window error / unhandledrejection ถึงตัวรายงาน · เสียงรบกวนและสคริปต์นอกเกมไม่นับ · ของแปลกไม่ทำให้พัง", () => {
  const link = fakeLink();
  const errors = make();
  const listeners = new Map<string, (e: unknown) => void>();
  const page = { addEventListener: (t: string, f: (e: unknown) => void) => listeners.set(t, f), removeEventListener: (t: string) => listeners.delete(t) };
  const stop = errors.watch(page as never);
  errors.attach(link, () => {
    throw new Error("state not ready");
  });
  link.fire("updateNotice", { errors: true });
  const fire = (t: string, e: unknown) => listeners.get(t)!(e);
  fire("error", { message: "Script error." });
  fire("error", { message: "ResizeObserver loop completed with undelivered notifications." });
  fire("error", { error: Object.assign(new Error("ad"), { stack: "Error: ad\n at a (chrome-extension://abc/x.js:1:1)" }) });
  assert.equal(link.sent.length, 0);
  fire("error", { message: "Uncaught boom", filename: "https://play.example.com/assets/index-a1.js", lineno: 3, colno: 4 });
  fire("unhandledrejection", { reason: new RangeError("late") });
  fire("unhandledrejection", { reason: { chat: "secret words" } });
  fire("unhandledrejection", { reason: undefined });
  assert.deepEqual(link.sent.map((m) => [m.kind, m.text, m.kind === "error" ? m.at : ""]), [
    ["error", "Uncaught boom", "index-a1.js:3:4"], ["rejection", "RangeError: late", ""], ["rejection", "non-error object", ""], ["rejection", "non-error undefined", ""],
  ]);
  stop();
  assert.equal(listeners.size, 0);
  const broken = new ClientErrors({ store: { getItem: () => "{พัง", setItem: () => { throw new Error("full"); } }, page: () => "", mobile: () => true });
  broken.report("error", new Error("still fine"));
});

test("แมพ อาชีพ ชื่อ จากห้อง: ห้องที่ยังไม่มีรายชื่อผู้เล่น (เหตุของ G9.123) ไม่ทำให้พัง", () => {
  const me = { name: "เอ", clericTrial: true };
  const state = { mapId: "meadow-01", players: new Map<string, { name: string; clericTrial?: boolean }>([["s1", me], ["s2", { name: "Bee" }]]) };
  assert.deepEqual(errorPlace({ sessionId: "s1", state } as never), { map: "meadow-01", job: "cleric", names: ["เอ", "Bee"] });
  assert.deepEqual(errorPlace({ sessionId: "s1", state: { mapId: "town-01" } } as never), { map: "town-01", job: undefined, names: [] });
  assert.deepEqual(errorPlace({ sessionId: "", state: undefined } as never), { map: undefined, job: undefined, names: [] });
});

test("ต่อสายครบ: หน้าแรก ฉาก ทั้งก้าวของเกม และจอโหลดก่อนโหลดหน้าใหม่ทุกจุด", () => {
  assert.match(src("src/main.ts"), /clientErrors\.watch\(window\)/);
  assert.match(src("src/game-start.ts"), /clientErrors\.attach\(link/);
  assert.match(src("src/game-start.ts"), /clientErrors\.report\("step", err\)/);
  assert.match(src("src/scenes/FieldScene.ts"), /clientErrors\.report\("frame", err\)/);
  const cover = src("src/ui/map-loading.ts");
  assert.equal(cover.match(/location\.reload\(\)/g)?.length, 2);
  assert.equal(cover.match(/this\.reportStuck\([^)]*\);\s*location\.reload\(\)/g)?.length, 2);
  // iPhone รุ่นเก่าอ่าน lookbehind ไม่ได้ = ไฟล์แรกของหน้าเกมพังทั้งไฟล์
  assert.doesNotMatch(readFileSync(new URL("../../shared/src/client-error.ts", import.meta.url), "utf8"), /\(\?<[=!]/);
});
