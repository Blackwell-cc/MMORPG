// (G17.42 แชมป์ 27 ธ.ค. 2026) ฝั่งหน้าเกม: รุ่นตรง ไม่ตรง ไม่รู้รุ่น · ไม่วนรีเฟรช · รายการแสดงครั้งเดียวต่อรุ่น · นับถอยหลัง
// ใช้หน้าเว็บจำลองเล็ก ๆ: ตรวจว่าแผงขึ้นจริง ข้อความใส่ด้วย textContent และปุ่มไม่ถึงเกม
import { test, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { closingText, GRAND_NEWS, PAGE_BUILD_META, UPDATE_NEWS, type UpdateNews } from "@upclass/shared/update-news.ts";
import { ClosingClock, judgeBuild, NEWS_STORAGE, newsTold, pageBuild, readNews, REFRESH_STORAGE, tellNewsOnce, updateRead, updateUnread } from "../src/logic/update-notice.ts";
import { fetchBetaInfo } from "../src/logic/invite-code.ts";
import { farmAfter, forgetFarm, setFarmSource } from "../src/logic/farm-resume.ts";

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
  // แผงขอรีเฟรชนับถอยหลังทุกวินาที: เวลาในเทสต์เดินเมื่อสั่งเท่านั้น
  mock.timers.reset();
  mock.timers.enable({ apis: ["setInterval", "Date"], now: 1_000_000 });
  setFarmSource(() => undefined);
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
    assert.equal(ui.checkPageBuild({ version: "v", ...(server ? { build: server } : {}) }), false);
    assert.equal(body.children.length, 0);
    assert.equal(ui.pageIsOld(), false);
  }
  assert.equal(session.map.size, 0);
});

test("หน้าเก่า: แผงบังขอรีเฟรชอย่างเดียว ปุ่มคีย์บอร์ดไม่ถึงเกม · รีเฟรชแล้วยังเก่า = บอกครั้งเดียว เล่นต่อได้ ไม่วน", async () => {
  let ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2" }), true);
  assert.ok(texts().includes("มีอัปเดตใหม่"));
  assert.ok(texts().includes("ตัวละครของคุณพักอยู่อย่างปลอดภัย รีเฟรชแล้วกลับมาเล่นตัวเดิมต่อได้เลย"));
  assert.ok(!texts().includes("หัวข้อใหม่"), "(G17.77) รายการอยู่ในแผงหลังรีเฟรช ไม่ให้อ่านซ้ำ");
  assert.ok(texts().includes("รุ่น ver2"));
  assert.ok(texts().includes("รีเฟรชเพื่อเล่นเวอร์ชันใหม่"));
  let reached = 0;
  const game = () => reached++;
  win.addEventListener("keydown", game);
  win.dispatchEvent(new Event("keydown"));
  assert.equal(reached, 0);
  win.removeEventListener("keydown", game);
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2" }), false, "ห้องถัดไปบอกซ้ำ ไม่ซ้อนแผง");
  assert.equal(body.children.length, 1);

  ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2" }), false);
  assert.ok(texts().includes("ยังเป็นเวอร์ชันเก่าอยู่"));
  assert.equal(ui.pageIsOld(), true);
  body.querySelector(".un-go")!.click();
  assert.equal(body.children.length, 0);

  ui = await openPage("old1");
  assert.equal(ui.checkPageBuild({ version: "ver2", build: "new2" }), false);
  assert.equal(body.children.length, 0, "ครั้งที่สามเงียบ");
  assert.equal(ui.checkPageBuild({ version: "ver3", build: "new3" }), true, "มีรุ่นใหม่กว่าอีก = ขอรีเฟรชได้อีกครั้ง");
});

test("ปุ่มรีเฟรชกดได้ครั้งเดียว · จำในเครื่องไม่ได้ = ไม่บังการเล่น", async () => {
  const ui = await openPage("old1");
  let reloads = 0;
  const root = ui.showStalePanel({ version: "v" }, () => reloads++) as unknown as El;
  root.querySelector(".un-go")!.click();
  root.querySelector(".un-go")!.click();
  assert.equal(reloads, 1);
  assert.equal(judgeBuild("a", "b", undefined), "stale", "ค่าเริ่มต้น = sessionStorage");
  assert.equal(judgeBuild("a", "b", { getItem: () => null, setItem: () => { throw new Error("เต็ม"); } }), "still-old");
  assert.equal(session.getItem(REFRESH_STORAGE), "b asked");
});

const LINE = (n: number) => `มีบันทึกอัปเดตใหม่ ${n} เรื่อง กดปุ่มบันทึกอัปเดตเพื่ออ่าน`;

test("(G17.69) เปิด AUTO ค้าง ย้ายแมพ ต่อห้องใหม่ รีเฟรช หรือเปลี่ยนตัวละคร: แชตบรรทัดเดียวครั้งเดียวต่อรุ่น ไม่มีหน้าต่างเด้ง", async () => {
  const said: string[] = [];
  const visit = async (id: string, unread = 2) => {
    const ui = await openPage("b2");
    const c = new ui.UpdateControl((t) => said.push(t));
    for (let room = 0; room < 3; room++) {
      c.on({ version: "v2", build: "b2", news: { ...news, id } });
      c.frame(false, undefined);
      for (let f = 0; f < 50; f++) c.frame(true, unread);
    }
    assert.equal(body.children.length, 0, "ไม่มีหน้าต่าง");
    c.destroy();
  };
  for (let i = 0; i < 4; i++) await visit("2026-12-28-a");
  assert.deepEqual(said, [LINE(2)]);
  await visit("2026-12-29-b", 1);
  assert.deepEqual(said, [LINE(2), LINE(1)], "รุ่นถัดไปบอกใหม่");
  await visit("2026-12-28-a");
  await visit("2026-12-29-b");
  assert.equal(said.length, 2, "ถอยรุ่นแล้วกลับมา ไม่บอกซ้ำ");
});

test("(G17.69) จดว่าบอกแล้วทันทีที่บอก · ยังโหลดหรือบัญชียังไม่ตอบ = รอ · อ่านครบแล้ว = ไม่บอก", async () => {
  const ui = await openPage("b2");
  const said: string[] = [];
  const c = new ui.UpdateControl((t) => { said.push(t); assert.equal(newsTold(news.id), true, "จดก่อนบอก"); });
  c.on({ version: "v2", build: "b2", news });
  c.frame(false, 1);
  c.frame(true, undefined);
  assert.deepEqual(said, []);
  c.frame(true, 1);
  assert.deepEqual(said, [LINE(1)]);
  c.on({ version: "v3", build: "b2", news: { ...news, id: "2026-12-29-b" } });
  c.frame(true, 0);
  c.frame(true, 1);
  assert.equal(said.length, 1);
});

test("(G17.69) ค่าที่จำรูปเดิมยังใช้ได้ · ค่าเสีย = เริ่มใหม่ · จำไม่ได้ = ไม่บอก", () => {
  local.setItem(NEWS_STORAGE, JSON.stringify({ id: "n1", seen: true, fresh: [] }));
  assert.equal(tellNewsOnce("n1"), false);
  local.setItem(NEWS_STORAGE, JSON.stringify({ id: "n1", seen: false, fresh: ["ใหม่"] }));
  assert.equal(tellNewsOnce("n1"), true);
  local.setItem(NEWS_STORAGE, "{พัง");
  assert.equal(tellNewsOnce("n1"), true);
  for (let i = 0; i < 30; i++) tellNewsOnce("m" + i);
  assert.ok(local.getItem(NEWS_STORAGE)!.length < 200);
  assert.equal(tellNewsOnce("n9", { getItem: () => null, setItem: () => { throw new Error("เต็ม"); } }), false);
  assert.equal(tellNewsOnce("n9", undefined), true, "ค่าเริ่มต้น = localStorage");
});

test("(G17.77) หน้าใหม่หลังรีเฟรชเพราะอัปเดต: พักจนกดอ่าน ครั้งเดียวต่อรุ่น · เปิดหน้าเองหรือไม่รู้รุ่น = ไม่พัก", async (t) => {
  assert.equal(updateUnread("new2"), false, "เข้าเกมปกติ");
  let ui = await openPage("old1");
  ui.checkPageBuild({ version: "ver2", build: "new2" });
  assert.equal(updateUnread(), false, "หน้าเก่ายังไม่ใช่รุ่นใหม่");
  ui = await openPage("new2");
  const fresh = new EventTarget(); // หน้าใหม่ไม่มีตัวกันปุ่มของแผงหน้าเก่า
  Object.assign(globalThis, { window: fresh });
  t.after(() => Object.assign(globalThis, { window: win }));
  assert.equal(updateUnread(), true);
  assert.equal(updateUnread("new2", { getItem: () => { throw new Error("ปิดไว้"); }, setItem() {} }), false, "จำในแท็บไม่ได้ = เล่นตามปกติ");

  const said: string[] = [];
  let read = 0;
  const c = new ui.UpdateControl((line) => said.push(line));
  const frame = (resting: boolean, playing = true) => c.frameRest(resting, playing, false, () => { read++; updateRead(); });
  assert.equal(frame(true), true, "ยังไม่รู้รุ่นของเซิร์ฟเวอร์ = พักไว้ก่อน ยังไม่ขึ้นแผง");
  assert.equal(body.children.length, 0);
  c.on({ version: "ver2", build: "new2", news });
  assert.equal(frame(true, false), true);
  assert.equal(body.children.length, 0, "จอโหลดยังไม่ปิด");
  for (let i = 0; i < 3; i++) assert.equal(frame(true), true);
  assert.equal(body.children.length, 1, "แผงเดียว");
  for (const t of ["อัปเดตเรียบร้อยแล้ว", "รุ่น ver2", "หัวข้อใหม่", "<b>ข้อหนึ่ง</b>", "อ่านแล้ว เล่นต่อ"]) assert.ok(texts().includes(t), t);
  assert.ok(texts().some((t) => t.includes("มอนสเตอร์ตีไม่โดน")));
  let reached = 0;
  const game = () => reached++;
  fresh.addEventListener("keydown", game);
  fresh.dispatchEvent(new Event("keydown"));
  assert.equal(reached, 0, "ปุ่มไม่ถึงเกมระหว่างพัก");
  body.querySelector(".un-go")!.click();
  assert.equal(body.children.length, 0);
  fresh.dispatchEvent(new Event("keydown"));
  assert.equal(reached, 1, "กดแล้วปุ่มกลับมาใช้ได้");
  fresh.removeEventListener("keydown", game);
  assert.equal(read, 1);
  assert.equal(updateUnread(), false);
  assert.equal(frame(false), false);
  c.frame(true, 1);
  assert.deepEqual(said, [], "อ่านในแผงแล้ว ไม่บอกซ้ำในแชต");

  ui = await openPage("new2");
  assert.equal(updateUnread(), false, "รีเฟรชเองอีกครั้งในรุ่นเดิม = ไม่พักอีก");
  ui.checkPageBuild({ version: "ver3", build: "new3" });
  await openPage("new3");
  assert.equal(updateUnread(), true, "รุ่นถัดไป = พักอีกครั้ง");
});

test("(G17.77) อีกแท็บอ่านรายการนี้แล้ว หรืออยู่ในเมือง: ยังมีปุ่มเดียวให้กด แต่ไม่ขึ้นรายการซ้ำ และไม่พูดเรื่องมอน", async () => {
  tellNewsOnce(news.id);
  const ui = await openPage("new2");
  const c = new ui.UpdateControl(() => {});
  c.on({ version: "ver2", build: "new2", news });
  c.frameRest(true, true, true, () => {});
  assert.ok(texts().includes("อัปเดตเรียบร้อยแล้ว") && texts().includes("อ่านแล้ว เล่นต่อ"));
  assert.ok(!texts().includes("หัวข้อใหม่") && !texts().some((t) => t.includes("มอนสเตอร์")));
  c.destroy();
  assert.equal(body.children.length, 0, "ออกจากฉากแล้วแผงหาย");
});

test("หน้าเก่าหรือไม่รู้รุ่น ไม่บอกเรื่องใหม่", async () => {
  const ui = await openPage("");
  const said: string[] = [];
  const c = new ui.UpdateControl((t) => said.push(t));
  c.on({ version: "v", build: "b", news });
  c.frame(true, 3);
  assert.equal(said.length + body.children.length, 0);
});

test("G17.79 Soul Binder · require matching release and playable job, then one safe showing even for new accounts", async () => {
  const ui = await openPage("b");
  const log: string[] = [];
  const make = (jobs = ["soul-binder"]) => new ui.UpdateControl(() => {}, undefined, async () => {
    log.push("load");
    return { show: () => log.push("show"), destroy: () => log.push("destroy") };
  }, jobs);
  const settle = () => new Promise((r) => setTimeout(r, 0));
  const launch = { ...news, id: "2027-01-02-soul-binder", date: "2027-01-02" };
  const e = { version: "v", build: "b", news: launch };
  const locked = make(["mage"]);
  locked.on(e);
  locked.frame(true, 0, true);
  const c = make();
  c.on({ ...e, news });
  c.frame(true, 0, true);
  c.on({ ...e, build: "old" });
  c.frame(true, 0, true);
  c.on(e);
  c.frame(true, 0, false);
  c.frame(true, undefined, true);
  c.frame(false, 0, true);
  assert.deepEqual(log, []);
  local = new Mem();
  local.setItem("upclass.signSeen", JSON.stringify(GRAND_NEWS));
  c.frame(true, 0, true);
  await settle();
  c.frame(true, 0, false);
  assert.deepEqual(log, ["load"]);
  assert.equal(JSON.parse(local.getItem("upclass.signSeen")!), GRAND_NEWS);
  c.frame(true, 0, true);
  c.frame(true, 0, false);
  c.frame(true, 0, true);
  assert.equal(JSON.parse(local.getItem("upclass.signSeen")!), launch.id);
  const again = make();
  again.on(e);
  again.frame(true, 0, true);
  again.on({ ...e, news, site: "example.org" });
  again.frame(true, UPDATE_NEWS.length, true);
  await settle();
  assert.deepEqual(log, ["load", "show", "destroy"]);
  local = new Mem();
  const first = make();
  first.on({ ...e, news: { ...launch, id: "2027-01-02-r9", title: "เปิดตัว Soul Binder" } });
  first.frame(true, 0, true);
  await settle();
  first.frame(true, 0, true);
  first.destroy();
  assert.deepEqual(log.slice(3), ["load", "show", "destroy"]);
  local = new Mem();
});

test("(G17.73) ป้ายใหญ่ชื่อเว็บใหม่: ครั้งเดียวต่อบัญชี เฉพาะบัญชีที่ยังไม่อ่าน เริ่มสู้แล้วปิดเลย (G17.75)", async () => {
  const ui = await openPage("b");
  const site = "play.example", at = UPDATE_NEWS.findIndex((n) => n.id === GRAND_NEWS);
  assert.ok(at >= 0);
  const log: string[] = [];
  const make = () => {
    let close = () => {};
    const c = new ui.UpdateControl(() => {}, async (s: string, closed: () => void) => { log.push("open " + s); close = closed; return { show: () => log.push("show"), destroy: () => log.push("destroy") }; });
    return { c, close: () => close() };
  };
  const settle = () => new Promise((r) => setTimeout(r, 0));
  const event = { version: "v", build: "b", news, site };
  const a = make();
  a.c.on({ version: "v", build: "b", news });
  a.c.frame(true, at + 1, true);
  a.c.on({ ...event, site: "<b>x</b>" });
  a.c.frame(true, at + 1, true);
  a.c.on(event);
  a.c.frame(true, undefined, true);
  a.c.frame(true, at + 1, false);
  a.c.frame(false, at + 1, true);
  assert.deepEqual(log, [], "ยังไม่รู้บัญชี กำลังสู้ หรือยังโหลด = รอ");
  a.c.frame(true, at + 1, true);
  a.c.frame(true, at + 1, true);
  await settle();
  a.c.frame(true, at + 1, false);
  assert.deepEqual(log.splice(0), ["open " + site], "ภาพพร้อมตอนกำลังสู้ = ยังไม่ขึ้น และยังไม่ถือว่าเห็น");
  a.c.frame(true, at + 1, true);
  a.c.frame(true, at + 1, true);
  assert.deepEqual(log.splice(0), ["show"]);
  assert.equal(JSON.parse(local!.getItem("upclass.signSeen")!), GRAND_NEWS, "จดทันทีที่ขึ้น ไม่รอกดปิด");
  // AUTO ตี หยุด ตี หยุด: ปิดครั้งแรกแล้วจบ
  for (let i = 0; i < 20; i++) a.c.frame(true, at + 1, i % 2 === 1);
  assert.deepEqual(log.splice(0), ["destroy"]);
  // เข้าห้องใหม่หรือเปลี่ยนแมพ: เซิร์ฟเวอร์บอกชื่อเว็บซ้ำ ก็ไม่ขึ้นอีก
  a.c.on(event);
  a.close();
  a.c.frame(true, at + 1, true);
  const b = make();
  b.c.on(event);
  b.c.frame(true, at + 1, true);
  assert.deepEqual(log, []);
  // เครื่องอื่นของบัญชีเดิม (ค่ามาจากเซิร์ฟเวอร์) และเครื่องที่กดปิดในรุ่นแรก: ไม่เห็นอีก
  for (const [key, value] of [["upclass.signSeen", JSON.stringify(GRAND_NEWS)], ["upclass.update.news", JSON.stringify({ told: ["grand:" + GRAND_NEWS] })]] as const) {
    local = new Mem();
    local.setItem(key, value);
    const other = make();
    other.c.on(event);
    other.c.frame(true, at + 1, true);
    assert.deepEqual(log, [], key);
  }
  // ผู้เล่นใหม่ (อ่านครบ) ไม่เห็น
  local = new Mem();
  const fresh = make();
  fresh.c.on(event);
  fresh.c.frame(true, at, true);
  assert.deepEqual(log, []);
  // ออกจากเกมก่อนภาพโหลดเสร็จ: ไม่มีป้ายค้าง
  const late = make();
  late.c.on(event);
  late.c.frame(true, at + 1, true);
  late.c.destroy();
  await settle();
  assert.deepEqual(log, ["open " + site, "destroy"]);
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

test("(G12.49) ไม่มีใครกดรีเฟรช: นับถอยหลัง 3 นาทีแล้วรีเฟรชเองครั้งเดียว · เซิร์ฟเวอร์ยังไม่พร้อม = รอแล้วลองใหม่", async () => {
  const ui = await openPage("old1");
  let reloads = 0, up = false, asked = 0;
  const root = ui.showStalePanel({ version: "v" }, () => reloads++, undefined, false, async () => { asked++; if (!up) throw new Error("ปิดอยู่"); return true; }) as unknown as El;
  const left = () => root.querySelector(".un-left")!.textContent;
  const pass = async (ms: number) => { mock.timers.tick(ms); for (let i = 0; i < 8; i++) await Promise.resolve(); };
  assert.equal(left(), "ถ้าไม่กด เกมจะรีเฟรชให้เองใน 3:00");
  await pass(61_000);
  assert.equal(left(), "ถ้าไม่กด เกมจะรีเฟรชให้เองใน 1:59");
  await pass(118_000);
  assert.deepEqual([asked, reloads], [0, 0], "ยังไม่ครบเวลา");
  await pass(13_000);
  assert.ok(asked >= 1);
  assert.equal(reloads, 0, "เปิดหน้าไม่ได้ = ไม่ทิ้งผู้เล่นไว้ที่หน้าเสีย");
  assert.equal(left(), "ถ้าไม่กด เกมจะรีเฟรชให้เองใน 0:00");
  up = true;
  await pass(6000);
  await pass(6000);
  assert.equal(reloads, 1);
  await pass(60_000);
  root.querySelector(".un-go")!.click();
  assert.equal(reloads, 1);
});

test("(G12.49) เปิด AUTO ค้างตอนอัปเดต: จดที่ฟาร์มไว้ในแท็บและบอกว่าจะกลับไปฟาร์มต่อ · ไม่ได้เปิด = ไม่จด", async () => {
  let ui = await openPage("old1");
  ui.checkPageBuild({ version: "v2", build: "new2" });
  assert.ok(texts().includes("ถ้าไม่กด เกมจะรีเฟรชให้เองใน 3:00"));
  assert.equal(farmAfter(), undefined);
  setFarmSource(() => ({ name: "Farmer", map: "plum-ridge-01", x: 10, y: 20 }));
  ui = await openPage("old1");
  ui.checkPageBuild({ version: "v3", build: "new3" });
  assert.ok(texts().includes("ถ้าไม่กด เกมจะรีเฟรชให้เองใน 3:00 แล้วกลับไปฟาร์มต่อให้"));
  assert.deepEqual(farmAfter(), { name: "Farmer", map: "plum-ridge-01", x: 10, y: 20 });
  forgetFarm();
  const said: string[] = [];
  ui = await openPage("new3");
  const c = new ui.UpdateControl((t) => said.push(t));
  c.on({ version: "v3", build: "new3", news });
  assert.equal(c.frameRest(true, true, false, () => assert.fail("ไม่มีใครกด")), true);
  assert.equal(body.children.length, 1);
  c.farmAgain();
  assert.equal(body.children.length, 0, "ล่าต่อแล้วแผงปิดเอง");
  c.frame(true, 1);
  assert.deepEqual(said, ["อัปเดตเสร็จแล้ว กลับมาฟาร์มต่อให้แล้ว", LINE(1)], "เรื่องใหม่ยังนับอยู่ที่ปุ่มบันทึกอัปเดต");
});
