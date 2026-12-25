// (G5.91 แชมป์ 26 ธ.ค. 2026 · หัวหน้าสั่ง) เปลี่ยนอาชีพสด: ตัวของอาชีพวาดนอกจอหนึ่งครั้งก่อนจังหวะสลับ และภาพสกิลเตรียมเงียบ ๆ หลังข้อความจาง
// คิว ตัวขับ และตัววาดเป็นของจริง · แคนวาส ฉาก และนาฬิกาเป็นของปลอม (ความเร็วเฟรมจริงต้องวัดในเบราว์เซอร์)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { CLASS_ARMS, ITEM } from "@upclass/shared/data/items.ts";
import { CLASS_FX, ClassChangeWatch, classGear } from "../src/logic/class-change.ts";
import { WarmQueue, type WarmJob } from "../src/logic/first-use-warm.ts";
import { BODY_WAIT_MS, QUIET_REST_MS, QuietWarm, SETTLE_FRAMES, STAND_MS, StandStill } from "../src/logic/quiet-warm.ts";

const src = (p: string): string => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const FRAME = 16;
const tick = (): Promise<void> => new Promise((r) => setImmediate(r));

/** คิวจริง + ที่วาดปลอม: ran = งานที่วาดพร้อมเวลา · การ์ดจอรับงานเมื่อเรียก release (auto = รับทันที) */
function rig(auto = true) {
  const state = { t: 0, idles: 0 };
  const ran: { key: string; at: number }[] = [];
  const waiting: (() => void)[] = [];
  const queue = new WarmQueue<string>();
  const quiet = new QuietWarm<string>(queue, {
    clock: () => state.t,
    stage: () => "off-screen",
    flush: () => (auto ? Promise.resolve() : new Promise<void>((r) => waiting.push(r))),
    idle: () => { state.idles++; },
  });
  const job = (key: string, ready?: () => boolean): WarmJob<string> => ({ key, ...(ready ? { ready } : {}), run: (where) => { assert.equal(where, "off-screen"); ran.push({ key, at: state.t }); } });
  const body = (cls: string, ready?: () => boolean) => () => [job(`body:${cls}`, ready), job(`body:${cls}:plain`, ready)];
  /** หนึ่งเฟรมของฉาก: อัปเดต (ขอ) แล้ววาด */
  const frame = async (ask?: () => void): Promise<number> => {
    state.t += FRAME;
    const before = ran.length;
    ask?.();
    quiet.frame();
    await tick();
    return ran.length - before;
  };
  return { state, ran, waiting, queue, quiet, job, body, frame };
}

test("หน้าเลือกอาชีพเปิดดูอาชีพหนึ่ง: วาดเฉพาะตัวของอาชีพนั้น เฟรมละไม่เกินหนึ่งชิ้น พักระหว่างชิ้น และครั้งเดียว", async () => {
  const r = rig();
  let ready = false;
  for (let i = 0; i < 60; i++) assert.ok((await r.frame(() => { ready = r.quiet.bodyReady("mage", r.body("mage")); })) <= 1);
  assert.equal(ready, true);
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage", "body:mage:plain"], "อาชีพอื่นไม่ถูกวาด · ไม่วาดซ้ำ");
  assert.ok(r.ran[1]!.at - r.ran[0]!.at >= QUIET_REST_MS);
  // เปลี่ยนไปดูอาชีพอื่น แล้วกลับมาดูอาชีพเดิม
  for (let i = 0; i < 60; i++) await r.frame(() => r.quiet.bodyReady("archer", r.body("archer")));
  for (let i = 0; i < 60; i++) await r.frame(() => assert.equal(r.quiet.bodyReady("mage", r.body("mage")), true));
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage", "body:mage:plain", "body:archer", "body:archer:plain"]);
});

test("ไม่ได้ขอ = ไม่วาด (ปิดหน้าเลือกอาชีพกลางทาง) · ขอใหม่แล้วทำต่อ", async () => {
  const r = rig();
  await r.frame(() => r.quiet.bodyReady("mage", r.body("mage")));
  for (let i = 0; i < 40; i++) await r.frame();
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage"]);
  await r.frame(() => r.quiet.bodyReady("mage", r.body("mage")));
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage", "body:mage:plain"]);
});

test("แสงรอ: ตัวของอาชีพวาดก่อนสลับเสมอ แล้วโลกได้เฟรมปกติก่อนสลับ", async () => {
  const r = rig();
  const w = new ClassChangeWatch<string>();
  let swapAt = -1, pictures = false;
  const see = (job: "novice" | "mage") => w.observe("me", job, job, r.state.t / 1000, () => pictures && r.quiet.bodyReady("mage", r.body("mage")), () => { swapAt = r.state.t; });
  await r.frame(() => see("novice"));
  const lit = r.state.t + FRAME;
  for (let i = 0; i < 200 && swapAt < 0; i++) {
    pictures = r.state.t - lit > 1000;
    await r.frame(() => see("mage"));
  }
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage", "body:mage:plain"]);
  assert.ok(swapAt >= r.ran.at(-1)!.at + SETTLE_FRAMES * FRAME, `สลับ ${swapAt} หลังวาด ${r.ran.at(-1)!.at}`);
  assert.ok(swapAt - lit < 1000 + 500, "ภาพครบแล้วรอเพิ่มไม่ถึงครึ่งวินาที");
});

test("เตรียมไว้ตั้งแต่เปิดดู: แสงไม่รอเพิ่ม สลับตอนสว่างสุดพอดี", async () => {
  const r = rig();
  for (let i = 0; i < 60; i++) await r.frame(() => r.quiet.bodyReady("archer", r.body("archer")));
  const w = new ClassChangeWatch<string>();
  let swapAt = -1;
  const see = (job: "novice" | "archer") => w.observe("me", job, job, r.state.t / 1000, () => r.quiet.bodyReady("archer", r.body("archer")), () => { swapAt = r.state.t; });
  await r.frame(() => see("novice"));
  const lit = r.state.t + FRAME;
  for (let i = 0; i < 100 && swapAt < 0; i++) await r.frame(() => see("archer"));
  assert.ok(swapAt - lit <= CLASS_FX.peakS * 1000 + FRAME, `${swapAt - lit} ms`);
  assert.equal(r.ran.length, 2);
});

test("การ์ดจอหรือหัวไม่มา: ชิ้นต่อไปไม่ซ้อน และแสงรอไม่เกิน BODY_WAIT_MS (น้อยกว่าเวลารอภาพของแสง)", async () => {
  assert.ok(BODY_WAIT_MS < CLASS_FX.maxWaitS * 1000);
  const r = rig(false);
  let ready = false;
  const ask = () => { ready = r.quiet.bodyReady("mage", r.body("mage")); };
  while (r.state.t < BODY_WAIT_MS) { await r.frame(ask); if (r.state.t < BODY_WAIT_MS) assert.equal(ready, false); }
  assert.deepEqual(r.ran.map((x) => x.key), ["body:mage"], "ชิ้นที่สองรอการ์ดจอรับชิ้นแรก");
  await r.frame(ask);
  assert.equal(ready, true, "ไม่รอต่อ");
  const h = rig();
  for (let i = 0; h.state.t <= BODY_WAIT_MS + FRAME; i++) await h.frame(() => { ready = h.quiet.bodyReady("mage", h.body("mage", () => false)); });
  assert.equal(ready, true);
  assert.equal(h.ran.length, 0);
});

test("สกิลของอาชีพใหม่: เริ่มเมื่อฉากบอกว่าว่าง หยุดตอนสู้ ทีละชิ้น ไม่ซ้ำ แล้วคืนแคนวาส · งานค้างของจอโหลดไม่ทำที่นี่", async () => {
  const r = rig();
  r.queue.add([r.job("mob:left-over")]);
  r.quiet.addSkills(["a", "b", "c", "d"].map((k) => r.job(k)));
  for (let i = 0; i < 30; i++) assert.equal(await r.frame(), 0, "ข้อความยังอยู่");
  r.quiet.skillsOn = true;
  while (r.ran.length < 2) assert.ok((await r.frame()) <= 1);
  r.quiet.skillsOn = false;
  for (let i = 0; i < 30; i++) assert.equal(await r.frame(), 0, "กำลังสู้");
  assert.equal(r.quiet.skillsLeft(), 2);
  r.quiet.skillsOn = true;
  for (let i = 0; i < 60; i++) await r.frame();
  assert.deepEqual(r.ran.map((x) => x.key), ["a", "b", "c", "d"]);
  for (let i = 1; i < r.ran.length; i++) assert.ok(r.ran[i]!.at - r.ran[i - 1]!.at >= QUIET_REST_MS);
  assert.equal(r.quiet.skillsLeft(), 0);
  assert.ok(r.state.idles > 0);
  assert.equal(r.queue.pending(), 1, "งานมอนของแมพยังรอจอโหลดครั้งหน้า");
});

test("เดินอยู่ไม่เตรียมสกิล: ต้องยืนนิ่งครบ STAND_MS · ขยับอีก = หยุดทันทีและนับใหม่ · แก้ตำแหน่งไม่ถึงพิกเซลไม่นับ", async () => {
  const r = rig();
  const feet = new StandStill();
  r.quiet.addSkills(Array.from({ length: 40 }, (_, i) => r.job(`s${i}`)));
  let x = 100;
  const step = (dx: number) => r.frame(() => { x += dx; r.quiet.skillsOn = feet.still(x, 50, r.state.t); });
  for (let i = 0; i < 200; i++) assert.equal(await step(2), 0, "กำลังเดิน");
  const stop = r.state.t;
  for (let i = 0; i < 300 && r.ran.length < 3; i++) await step(i % 2 ? 0.2 : -0.2);
  assert.equal(r.ran.length, 3);
  assert.ok(r.ran[0]!.at - stop >= STAND_MS - FRAME, `เริ่ม ${r.ran[0]!.at - stop} ms หลังหยุด`);
  for (let i = 0; i < 200; i++) assert.equal(await step(2), 0, "เดินต่อ: หยุดตั้งแต่เฟรมแรก");
  for (let i = 0; i < 300 && r.ran.length < 4; i++) await step(0);
  assert.equal(r.ran[3]!.key, "s3", "ทำต่อจากเดิม");
});

test("ของที่วาดเตรียม: มีชุดอาชีพ = ชุดนั้นทับของเดิม · ยังไม่มี = อาวุธของอาชีพ มือรองว่าง", () => {
  const worn = { body: "top.training-shirt", "right-hand": ITEM.starterSword, "left-hand": "shield.x" } as Parameters<typeof classGear>[1];
  const kit = { CLASS_KITS: { mage: [["right-hand", "staff.x"], ["body", "robe.x"]] } };
  assert.deepEqual(classGear("mage", worn, kit), { ...worn, "right-hand": "staff.x", body: "robe.x" });
  const plain = classGear("mage", worn, {});
  assert.equal(plain["right-hand"], CLASS_ARMS.mage);
  assert.equal(plain["left-hand"], undefined);
  assert.equal(plain.body, worn.body);
});

// ---------- ตัวขับจริง (createFirstUseWarm) กับฉากปลอม ----------

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; return next(u, c); }",
].join("\n")));
class StubImage { src = ""; naturalWidth = 0; complete = false; decode(): Promise<void> { return new Promise(() => {}); } }
(globalThis as { Image?: unknown }).Image ??= StubImage;
const { createFirstUseWarm } = await import("../src/art/first-use-warm.ts");

function fakeCanvas() {
  const calls: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1, filter: "none" };
  const cv = { width: 0, height: 0, calls, getContext: () => ctx };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key === "canvas") return cv;
      if (key in target) return target[key];
      return () => {
        calls.push(key);
        if (key.startsWith("create")) return { addColorStop() {} };
        if (key === "measureText") return { width: 10 };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return undefined;
      };
    },
    set(target, key: string, value) { target[key] = value; return true; },
  });
  return cv;
}

test("ตัวขับจริง: ตัวนักดาบวาดบนแคนวาสที่ไม่แสดงครั้งเดียว ไม่แตะแคนวาสของโลก · สกิลมาหลังเปิดให้ทำ", async () => {
  const world = fakeCanvas();
  Object.assign(world, { width: 1366, height: 768 });
  const made: ReturnType<typeof fakeCanvas>[] = [];
  const hooks: (() => void)[] = [];
  const g = globalThis as unknown as { window?: unknown; document?: unknown; __upclassFirstUse?: { runs: { key: string }[] } };
  const old = { window: g.window, document: g.document };
  g.window = { devicePixelRatio: 1 };
  g.document = { createElement: () => { const c = fakeCanvas(); made.push(c); return c; }, querySelector: () => null };
  try {
    const picture = { width: 512, height: 512, naturalWidth: 512, complete: true };
    const scene = {
      game: { canvas: { parentElement: { querySelector: () => world } }, events: { on: (_e: string, f: () => void) => hooks.push(f), off() {} } },
      cameras: { main: { zoom: 1 } },
      textures: { exists: () => true, get: () => ({ getSourceImage: () => picture }) },
    } as unknown as Parameters<typeof createFirstUseWarm>[0];
    const warm = createFirstUseWarm(scene);
    const frames = async (n: number, each?: () => void) => { for (let i = 0; i < n; i++) { each?.(); for (const f of hooks) f(); await new Promise((r) => setTimeout(r, 5)); } };
    const total = () => warm.items().total;
    const wait = async (what: () => boolean, each?: () => void) => { for (let i = 0; i < 400 && !what(); i++) await frames(1, each); };
    // จอโหลดแรกของ Novice (งานทั่วไป + ท่า Novice) ทำบนแคนวาสของโลกจนครบ แล้วจอเปิด
    warm.plan({ jobId: "novice", monsterTypes: [] });
    warm.setActive(true);
    await wait(() => warm.items().done === warm.items().total);
    warm.setActive(false);
    const first = total();
    assert.ok(first > 0);
    world.calls.length = 0;
    let ready = false;
    const look = { gear: { "right-hand": ITEM.starterSword } };
    await frames(1, () => { ready = warm.bodyReady!("warrior", look); });
    assert.equal(ready, false, "ยังไม่ได้วาด");
    await wait(() => ready, () => { ready = warm.bodyReady!("warrior", look); });
    assert.equal(ready, true);
    assert.deepEqual(warm.items(), { done: first + 2, total: first + 2 }, "ตัวนักดาบสองแบบรอบวาด");
    const screens = made.filter((c) => c.width === 1024 && c.height === 768);
    assert.equal(screens.length, 1);
    assert.ok(screens[0]!.calls.length > 20, `วาดจริง ${screens[0]!.calls.length} คำสั่ง`);
    assert.equal(world.calls.length, 0, "ไม่แตะแคนวาสที่ผู้เล่นเห็น");
    await frames(10, () => { warm.bodyReady!("warrior", look); });
    assert.equal(total(), first + 2, "ขอซ้ำไม่เพิ่มงาน");
    warm.quietSkills!("warrior", false);
    await frames(5);
    assert.equal(total(), first + 2, "ยังไม่ให้ทำ: ไม่วางงานสกิล");
    warm.quietSkills!("warrior", true);
    const all = total();
    assert.ok(all > first + 2);
    await wait(() => warm.items().done >= first + 4);
    assert.equal(total(), all);
    warm.quietSkills!("warrior", false);
    const at = warm.items().done;
    await frames(40);
    assert.equal(warm.items().done, at, "ไม่ว่าง: หยุด");
    assert.equal(world.calls.length, 0);
    warm.setActive(true);
    await frames(3);
    assert.ok(warm.items().done > at && world.calls.length > 0, "จอโหลดบัง: ทำต่อบนแคนวาสของโลกเหมือนเดิม");
    warm.plan({ jobId: "warrior", monsterTypes: [] });
    assert.equal(total(), all, "จอโหลดครั้งหน้าไม่วางสกิลของอาชีพนี้ซ้ำ");
  } finally {
    g.window = old.window;
    g.document = old.document;
  }
});

// ---------- การต่อในฉาก ----------

test("ฉาก: แสงของเรารอตัวที่วาดเตรียม · เตรียมจากหน้าเลือกอาชีพเฉพาะตอนไม่มีจอโหลด · สกิลหลังข้อความจาง", () => {
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /\(job\) => this\.classBodyReady\(job, this\.activeGear\(\)\), \(run\) => this\.onClassSwap\(run\)\)/);
  assert.match(scene, /this\.warmClassArt\(!coverUp && picturesFree && !this\.lineCalm\.fighting\(now\), this\.standStill\.still\(this\.predictor\.x, this\.predictor\.y, now\)\);/);
  const body = scene.slice(scene.indexOf("private warmClassArt("), scene.indexOf("private sendClassChange("));
  assert.match(body, /if \(free && looking && me\?\.novice && !run\) this\.classBodyReady\(looking, classGear\(looking, this\.activeGear\(\)\)\);/);
  assert.match(body, /quietSkills\?\.\(this\.liveClass, free && still && !!this\.liveClass && !run && !this\.classTitle\?\.visible\)/);
  // ผู้เล่นคนอื่นไม่รอการวาดเตรียมของเรา
  assert.equal(scene.split("this.classBodyReady(").length, 3);
  // ส่งงานให้การ์ดจอด้วยโค้ดเดียวกับ skill-warmup (ไม่ทำสำเนา)
  assert.equal(src("art/first-use-warm.ts").includes("createImageBitmap("), false);
});
