// (G17.42 แชมป์ 27 ธ.ค. 2026) ฝั่งหน้าเกม: รุ่นตรง ไม่ตรง ไม่รู้รุ่น · ไม่วนรีเฟรช · รายการแสดงครั้งเดียวต่อรุ่น · นับถอยหลัง
// ใช้หน้าเว็บจำลองเล็ก ๆ: ตรวจว่าแผงขึ้นจริง ข้อความใส่ด้วย textContent และปุ่มไม่ถึงเกม
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closingText, PAGE_BUILD_META, type UpdateNews } from "@upclass/shared/update-news.ts";
import { ClosingClock, judgeBuild, markNewsSeen, NEWS_CALM_MS, NEWS_STORAGE, newsDue, pageBuild, readNews, REFRESH_STORAGE } from "../src/logic/update-notice.ts";
import { fetchBetaInfo } from "../src/logic/invite-code.ts";

class El {
  className = ""; textContent = ""; type = ""; hidden = false; disabled = false; dataset: Record<string, string> = {};
  children: El[] = []; parent: El | undefined; attrs: Record<string, string> = {}; onclick: (() => void) | undefined;
  constructor(readonly tag: string) {}
  set innerHTML(_: string) { throw new Error("ห้ามใช้ innerHTML กับข้อความจากเซิร์ฟเวอร์"); }
  append(...n: El[]) { for (const c of n) { c.parent = this; this.children.push(c); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = undefined; }
  get isConnected(): boolean { return this === body || !!this.parent?.isConnected; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  focus() {}
  click() { if (!this.disabled) this.onclick?.(); }
  all(): El[] { return [this, ...this.children.flatMap((c) => c.all())]; }
  querySelector(sel: string) { return this.all().find((c) => "." + c.className === sel) ?? null; }
}
let body = new El("body");
let built = "";
const win = new EventTarget();
class Mem {
  readonly map = new Map<string, string>();
  getItem(k: string) { return this.map.get(k) ?? null; }
  setItem(k: string, v: string) { this.map.set(k, v); }
}
let local = new Mem();
let session = new Mem();
Object.assign(globalThis, {
  window: win,
  document: {
    createElement: (t: string) => new El(t), head: new El("head"), get body() { return body; }, hidden: false,
    querySelector: (s: string) => (s === `meta[name="${PAGE_BUILD_META}"]` && built ? { content: built } : null),
    addEventListener() {}, removeEventListener() {},
  },
});
for (const [k, get] of [["localStorage", () => local], ["sessionStorage", () => session]] as const) Object.defineProperty(globalThis, k, { configurable: true, get });

let copy = 0;
/** โหลดหน้าใหม่ = โมดูลใหม่ (ตัวแปรในหน้าหาย แต่ที่จำในเครื่องยังอยู่) */
async function openPage(build: string) {
  body = new El("body");
  built = build;
  return (await import(`../src/ui/update-notice.ts?page=${++copy}`)) as typeof import("../src/ui/update-notice.ts");
}
const texts = () => body.all().map((e) => e.textContent).filter(Boolean);
const news: UpdateNews = { id: "2026-12-28-a", date: "2026-12-28", title: "หัวข้อใหม่", items: ["<b>ข้อหนึ่ง</b>", "ข้อสอง"] };

beforeEach(() => {
  local = new Mem();
  session = new Mem();
});

test("รุ่นตรงหรือไม่รู้รุ่น = ไม่ขึ้นแผง · โหมดพัฒนาไม่มี meta", async () => {
  assert.equal(pageBuild({ querySelector: () => null }), "");
  assert.equal(judgeBuild("a", "a"), "ok");
  assert.equal(judgeBuild("", "a"), "ok");
  assert.equal(judgeBuild("a", undefined), "ok");
  for (const [page, server] of [["b1", "b1"], ["", "b1"], ["b1", undefined]] as const) {
    const ui = await openPage(page);
    assert.equal(ui.checkPageBuild({ version: "v", ...(server ? { build: server } : {}), news }), false);
    assert.equal(body.children.length, 0);
    assert.equal(ui.pageIsOld(), false);
  }
  assert.equal(session.map.size, 0);
});

test("หน้าเก่า: แผงบังพร้อมรายการจากเซิร์ฟเวอร์ ปุ่มคีย์บอร์ดไม่ถึงเกม · รีเฟรชแล้วยังเก่า = บอกครั้งเดียว เล่นต่อได้ ไม่วน", async () => {
  let ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2", news }), true);
  assert.ok(texts().includes("มีอัปเดตใหม่"));
  assert.ok(texts().includes("<b>ข้อหนึ่ง</b>"), "ข้อความดิบ ไม่ใช่ HTML");
  assert.ok(texts().includes("รุ่น ver2"));
  assert.ok(texts().includes("รีเฟรชเพื่อเล่นเวอร์ชันใหม่"));
  let reached = 0;
  const game = () => reached++;
  win.addEventListener("keydown", game);
  win.dispatchEvent(new Event("keydown"));
  assert.equal(reached, 0);
  win.removeEventListener("keydown", game);
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2", news }), false, "ห้องถัดไปบอกซ้ำ ไม่ซ้อนแผง");
  assert.equal(body.children.length, 1);

  ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2", news }), false);
  assert.ok(texts().includes("ยังเป็นเวอร์ชันเก่าอยู่"));
  assert.equal(ui.pageIsOld(), true);
  body.querySelector(".un-go")!.click();
  assert.equal(body.children.length, 0);

  ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2", news }), false);
  assert.equal(body.children.length, 0, "ครั้งที่สามเงียบ");
  assert.equal(ui.checkPageBuild({ version: "ver3", build: "new3", news }), true, "มีรุ่นใหม่กว่าอีก = ขอรีเฟรชได้อีกครั้ง");
});

test("ปุ่มรีเฟรชกดได้ครั้งเดียว · จำในเครื่องไม่ได้ = ไม่บังการเล่น", async () => {
  const ui = await openPage("old1");
  let reloads = 0;
  const root = ui.showStalePanel({ version: "v", news }, () => reloads++) as unknown as El;
  root.querySelector(".un-go")!.click();
  root.querySelector(".un-go")!.click();
  assert.equal(reloads, 1);
  assert.equal(judgeBuild("a", "b", undefined), "stale", "ค่าเริ่มต้น = sessionStorage");
  assert.equal(judgeBuild("a", "b", { getItem: () => null, setItem: () => { throw new Error("เต็ม"); } }), "still-old");
  assert.equal(session.getItem(REFRESH_STORAGE), "b asked");
});

const calm = { playing: true, busy: false, who: { name: "เอ", level: 12 } };

test("หน้าใหม่: รายการขึ้นครั้งเดียวต่อรุ่น หลังว่าง 3 วินาที · ลงแชต · ซ่อนตอนสู้ · รุ่นถัดไปขึ้นใหม่", async () => {
  let ui = await openPage("b2");
  const said: string[] = [];
  const c = new ui.UpdateControl((t) => said.push(t));
  c.on({ version: "v2", build: "b2", news });
  c.frame(0, { playing: false, busy: false });
  assert.equal(said.length, 0, "ยังโหลดอยู่");
  c.frame(100, { ...calm, busy: true });
  assert.deepEqual(said, ["อัปเดตใหม่ · หัวข้อใหม่", "• <b>ข้อหนึ่ง</b>", "• ข้อสอง"]);
  c.frame(5000, { ...calm, busy: true });
  assert.equal(body.children.length, 0, "กำลังสู้ ไม่บัง");
  c.frame(6000, calm);
  c.frame(6000 + NEWS_CALM_MS - 1, calm);
  assert.equal(body.children.length, 0);
  c.frame(6000 + NEWS_CALM_MS, calm);
  assert.ok(texts().includes("มีอะไรใหม่"));
  c.frame(9100, { ...calm, busy: true });
  assert.equal(body.children[0]!.hidden, true);
  c.frame(9200, calm);
  c.frame(9200 + NEWS_CALM_MS, calm);
  assert.equal(body.children[0]!.hidden, false);
  body.querySelector(".un-go")!.click();
  assert.equal(body.children.length, 0);
  c.on({ version: "v2", build: "b2", news });
  c.frame(20_000, calm);
  c.frame(30_000, calm);
  assert.equal(body.children.length, 0, "ย้ายแมพ = ได้รายการเดิมอีก ไม่ขึ้นซ้ำ");
  assert.equal(said.length, 3);

  ui = await openPage("b2");
  const again = new ui.UpdateControl((t) => said.push(t));
  again.on({ version: "v2", build: "b2", news });
  for (let t = 0; t < 10_000; t += 500) again.frame(t, calm);
  assert.equal(body.children.length, 0, "เปิดหน้าใหม่ ไม่ขึ้นอีก");
  again.on({ version: "v3", build: "b2", news: { ...news, id: "2026-12-29-b" } });
  for (let t = 10_000; t < 20_000; t += 500) again.frame(t, calm);
  assert.equal(body.children.length, 1);
  again.destroy();
  assert.equal(body.children.length, 0);
});

test("ตัวเพิ่งสร้างไม่เห็น แม้เลเวลขึ้นทีหลัง · ตัวเก่าในเครื่องเดียวกันยังเห็น · ค่าที่จำเสีย = เริ่มใหม่", () => {
  assert.equal(newsDue("n1", { name: "ใหม่", level: 1 }), false);
  assert.equal(newsDue("n1", { name: "ใหม่", level: 5 }), false);
  assert.equal(newsDue("n1", { name: "เก่า", level: 5 }), true);
  assert.equal(markNewsSeen("n1"), true);
  assert.equal(newsDue("n1", { name: "เก่า", level: 5 }), false);
  assert.equal(newsDue("n2", { name: "ใหม่", level: 5 }), true, "รุ่นถัดไปเห็นตามปกติ");
  local.setItem(NEWS_STORAGE, "{พัง");
  assert.equal(newsDue("n1", { name: "เก่า", level: 5 }), true);
});

test("หน้าเก่าหรือไม่รู้รุ่น ไม่ขึ้น 'มีอะไรใหม่'", async () => {
  const ui = await openPage("");
  const said: string[] = [];
  const c = new ui.UpdateControl((t) => said.push(t));
  c.on({ version: "v", build: "b", news });
  for (let t = 0; t < 9000; t += 500) c.frame(t, calm);
  assert.equal(said.length + body.children.length, 0);
});

test("นับถอยหลัง: แชตตอนรู้ 5 และ 1 นาที ไม่ซ้ำเมื่อย้ายแมพ · ยกเลิก = หาย · ไม่ปิดสักที = ซ่อนเอง", () => {
  let now = 0;
  const c = new ClosingClock(() => now);
  assert.deepEqual(c.tick(), {});
  c.set({ id: "a", leftMs: 600_000 });
  assert.deepEqual(c.tick(), { text: "ปิดอัปเดตใน 10:00", say: 10 });
  assert.deepEqual(c.tick(), { text: "ปิดอัปเดตใน 10:00" });
  now = 300_000;
  assert.deepEqual(c.tick(), { text: "ปิดอัปเดตใน 5:00", say: 5 });
  c.set({ id: "a", leftMs: 299_000 });
  assert.deepEqual(c.tick(), { text: "ปิดอัปเดตใน 4:59" }, "ห้องใหม่บอกประกาศเดิม");
  now = 545_000;
  assert.equal(c.tick().say, 1);
  now = 600_000;
  assert.deepEqual(c.tick(), { text: "กำลังปิดอัปเดต…" });
  c.set(undefined);
  assert.deepEqual(c.tick(), {});
  c.set({ id: "b", leftMs: 1000 });
  now += 200_000;
  assert.deepEqual(c.tick(), {});
});

test("ป้ายนับถอยหลังขึ้นและหายตามเซิร์ฟเวอร์ · ข้อมูลเสียไม่ล้ม", async () => {
  const ui = await openPage("b");
  const said: string[] = [];
  const tag = new ui.ClosingTag((t) => said.push(t));
  tag.set({ id: "a", leftMs: 300_000 });
  assert.deepEqual(said, [closingText(5)]);
  assert.match(texts().join(), /ปิดอัปเดตใน 5:00/);
  tag.set({ id: 5, leftMs: "x" });
  assert.equal(body.children.length, 0);
  tag.destroy();
  assert.equal(readNews({ id: "a", title: "b", items: [5, "ค"] })?.items.length, 1);
  assert.equal(readNews({ id: "a", title: "b", items: [] }), undefined);
});

test("GET /beta: อ่านรุ่น รายการ และประกาศ · ช่องที่เสียถูกข้าม", async () => {
  const ask = (extra: object) => fetchBetaInfo("http://x", async () => ({ ok: true, status: 200, json: async () => ({ beta: true, inviteRequired: false, version: "v", ...extra }) }));
  assert.deepEqual(await ask({ build: "b", news, closing: { id: "c", leftMs: 5 } }), { beta: true, inviteRequired: false, version: "v", build: "b", news, closing: { id: "c", leftMs: 5 } });
  assert.deepEqual(await ask({ build: 5, news: "x", closing: {} }), { beta: true, inviteRequired: false, version: "v" });
});

test("ข้อความจากเซิร์ฟเวอร์ไม่ถูกใส่เป็น HTML และฉากเกมต่อสายครบ", () => {
  const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.doesNotMatch(src("src/ui/update-notice.ts"), /innerHTML|insertAdjacentHTML/);
  assert.match(src("src/main.ts"), /link\.on\("updateNotice"/);
  assert.match(src("src/scenes/FieldScene.ts"), /l\.on\("updateNotice", \(e\) => this\.updates\.on\(e\)\)/);
  assert.match(src("src/net/connection.ts"), /onMessage\(S2C\.updateNotice/);
  for (const p of ["playtest/picker.ts", "src/ui/account-page.ts"]) assert.match(src(p), /watchUpdates\(/);
});
