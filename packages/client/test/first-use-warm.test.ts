// (G18.12 แชมป์) ภาพที่จ่ายแค่ครั้งแรก เตรียมใต้จอโหลด: คิวงานทีละชิ้นต่อเฟรม ไม่รอของที่ยังไม่พร้อม
// และงานจริงวาดด้วยตัววาดเดียวกับเกม (ctx ปลอม: Node ไม่มีแคนวาส)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { firstWarmMode, firstWarmOff, warmFrameJobs, warmClassOf, warmMonsterTypes, WarmQueue, WARM_FRAME_JOBS, WARM_FRAME_MS, type WarmJob } from "../src/logic/first-use-warm.ts";
import { restShare } from "../src/logic/entry-rest.ts";
import type { WarmStage } from "../src/art/first-use-warm.ts";
import type { WorldImages } from "../src/art/world/assets.ts";
import { DropGlowPainter } from "../src/art/world/drop-glow.ts";
import { ForestView } from "../src/art/world/forest-view.ts";
import { SlimeView } from "../src/art/world/slime.ts";
import { YoungleafView } from "../src/art/world/youngleaf-view.ts";
import { NOVICE_PARTS, setNoviceParts } from "../src/art/world/novice-outfit.mjs";
import { KNIFE_MOVES } from "@upclass/shared/data/assassin.ts";
import { book } from "@upclass/shared/data/cleric-plan.ts";
import { MONSTER_TYPES, FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";
import { forestArt } from "@upclass/shared/data/forest-monsters.ts";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;

// ตัววาด Archer/Mage นำเข้าไฟล์ภาพแบบ "?url" ของ Vite: Node ให้เป็นข้อความชื่อไฟล์แทน (ต้องลงทะเบียนก่อนนำเข้า)
// tsx ตัด "?url" ออกก่อนถึงตัวนี้: ดูจากนามสกุลไฟล์ภาพ
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; return next(u, c); }",
].join("\n")));
/** Node ไม่มี Image: ภาพที่ไม่มีวันโหลดเสร็จ (ตัววาดใช้ภาพสำรองหรือข้าม) */
class StubImage {
  src = "";
  naturalWidth = 0;
  complete = false;
  decode(): Promise<void> {
    return new Promise(() => {});
  }
}
(globalThis as { Image?: unknown }).Image ??= StubImage;
const { DROP_SCALE, firstUseJobs, runPlain, splitPass, warmMonsterView, withPlainPass, ovalGradientJob, filteredImageJobs, WORLD_IMAGE_FILTERS, colorOnlyFilter } = await import("../src/art/first-use-warm.ts");
const { CLERIC_SCHOOLS, MAGE_WARM_SPELLS } = await import("../src/art/class-warm.ts");

const src = (p: string): string => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

/** ctx ปลอม: จดคำสั่งวาด และค่าที่ตั้ง (filter font) */
function fakeCtx() {
  const calls: string[] = [];
  const sets: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1, filter: "none" };
  const gradient = { addColorStop() {} };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (..._args: unknown[]) => {
        calls.push(key);
        if (key.startsWith("create")) return gradient;
        if (key === "measureText") return { width: 10 };
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        return undefined;
      };
    },
    set(target, key: string, value) {
      target[key] = value;
      if (key === "filter" || key === "font") sets.push(`${key}=${String(value)}`);
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, sets };
}

const fakeImages = (): WorldImages => {
  const im = (name: string) => ({ name, width: 512, height: 512, naturalWidth: 512, complete: true });
  return new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => im(k) }) as unknown as WorldImages;
};

const clock = (step = 0) => {
  let t = 0;
  return () => (t += step);
};
const stage = (): WarmStage & { calls: string[]; sets: string[] } => {
  const f = fakeCtx();
  return { ctx: f.ctx, now: 100, calls: f.calls, sets: f.sets };
};

// ---------- คิว ----------

test("คิว: ทำทีละชิ้นต่อเฟรม (ค่าเริ่ม) งบเวลาไม่กี่ ms · ชื่อซ้ำไม่เพิ่ม", () => {
  assert.equal(WARM_FRAME_JOBS, 1);
  assert.ok(WARM_FRAME_MS > 0 && WARM_FRAME_MS <= 6, "ไม่กี่ ms ต่อเฟรม แถบโหลดยังขยับ");
  const ran: string[] = [];
  const q = new WarmQueue<string>();
  const mk = (key: string): WarmJob<string> => ({ key, run: (s) => ran.push(`${key}@${s}`) });
  assert.equal(q.add([mk("a"), mk("b"), mk("c")]), 3);
  assert.equal(q.add([mk("a"), mk("d")]), 1, "a ซ้ำ ข้าม");
  assert.deepEqual(q.items(), { done: 0, total: 4 });
  assert.equal(q.step("f1", clock()), 1);
  assert.equal(q.step("f2", clock()), 1);
  assert.deepEqual(ran, ["a@f1", "b@f2"]);
  assert.deepEqual(q.items(), { done: 2, total: 4 });
  assert.equal(q.step("f3", clock(), 100, 10), 2, "งบมากพอ ทำหลายชิ้นได้");
  assert.equal(q.pending(), 0);
  assert.equal(q.step("f4", clock()), 0);
  assert.equal(restShare(q.items()), 1);
});

test("(G18.80 รอบ 3) สองชิ้นต่อเฟรมเฉพาะแบบรอบวาดเดียวกัน: ปกติกับปกติ plain กับ plain · alone เฟรมละชิ้น", () => {
  assert.equal(warmFrameJobs("?mute=1"), 1);
  assert.equal(warmFrameJobs("?warmjobs=2"), 2);
  assert.equal(warmFrameJobs("?warmjobs=9"), 1);
  const ran: string[] = [];
  const q = new WarmQueue<string>();
  const mk = (key: string, pass?: "plain" | "alone"): WarmJob<string> => ({ key, ...(pass ? { pass } : {}), run: (f) => ran.push(`${key}@${f}`) });
  q.add([mk("a"), mk("a:plain", "plain"), mk("b"), mk("b:plain", "plain"), mk("c"), mk("c:plain", "plain"), mk("j", "alone"), mk("k", "alone")]);
  const step = (f: string) => q.step(f, clock(), 100, 2);
  for (const f of ["f1", "f2", "f3", "f4", "f5", "f6"]) step(f);
  assert.deepEqual(ran, ["a@f1", "b@f1", "a:plain@f2", "b:plain@f2", "c@f3", "c:plain@f4", "j@f5", "k@f6"]);
});

test("(G18.80 รอบ 3) งาน plain ชิ้นที่สองในเฟรมเดียวกันไม่ล้างแคนวาสซ้ำ (ล้างซ้ำ = ทิ้งชิ้นแรก)", () => {
  const calls: string[] = [];
  const ctx = { canvas: { width: 10, height: 10 }, save() {}, restore() {}, setTransform() {}, clearRect: () => calls.push("clear") };
  const st = { ctx: ctx as unknown as CanvasRenderingContext2D, now: 1 };
  runPlain(st, { key: "a", run: () => calls.push("a") });
  runPlain(st, { key: "b", run: () => calls.push("b") });
  assert.deepEqual(calls, ["clear", "a", "b"]);
  runPlain({ ctx: st.ctx, now: 2 }, { key: "c", run: () => calls.push("c") });
  assert.deepEqual(calls.slice(3), ["clear", "c"], "เฟรมใหม่ (stage ใหม่) ล้างใหม่");
  const pairs = withPlainPass([{ key: "x", run: () => {} }]);
  assert.deepEqual(pairs.map((j) => j.pass), [undefined, "plain"]);
  assert.deepEqual(withPlainPass([{ key: "x", run: () => {} }], "joined").map((j) => j.pass), ["alone"]);
});

test("(G18.80 รอบ 3) คิวจดงานที่ทำตามลำดับพร้อมเวลา (ไว้จัดอันดับงานแพง) · ตัวขับใส่ความยาวเฟรมถัดไป", () => {
  const q = new WarmQueue<string>();
  q.add([{ key: "a", run: () => {} }, { key: "b", run: () => {} }]);
  q.step("f", clock(1));
  q.step("f", clock(1));
  assert.deepEqual(q.runs.map((r) => r.key), ["a", "b"]);
  assert.ok(q.runs.every((r) => typeof r.ms === "number"));
  const drv = src("art/first-use-warm.ts");
  assert.match(drv, /queue\.runs\[i\]!\.frameMs = Math\.round\(t - lastAt\)/);
  assert.match(drv, /runs: queue\.runs/);
});

test("คิว: งบเวลาหมดหยุดในเฟรมนั้น (ทำอย่างน้อย 1 ชิ้นเสมอ)", () => {
  const q = new WarmQueue<number>();
  let n = 0;
  let t = 0;
  const now = () => t;
  // ชิ้นละ 3 ms: งบ 4 ms ทำได้ 2 ชิ้น (ชิ้นที่ 2 เริ่มที่ 3 ms ยังไม่ถึงงบ ชิ้นที่ 3 เริ่มไม่ได้แล้ว)
  q.add(["a", "b", "c", "d"].map((key) => ({ key, run: () => void ((n += 1), (t += 3)) })));
  assert.equal(q.step(0, now, 4, 10), 2);
  assert.equal(n, 2);
  // งบ 0: ยังทำ 1 ชิ้น (ไม่ค้าง)
  assert.equal(q.step(0, now, 0, 10), 1);
  assert.equal(q.stat.done, 3);
});

test("คิว: ของยังไม่พร้อม = ไม่นับ ไม่ทำ ไม่ขวาง · พร้อมเมื่อไรนับและทำ", () => {
  let atlas = false;
  const order: string[] = [];
  const q = new WarmQueue<null>();
  q.add([
    { key: "mob", ready: () => atlas, run: () => order.push("mob") },
    { key: "fx", run: () => order.push("fx") },
  ]);
  assert.deepEqual(q.items(), { done: 0, total: 1 }, "ภาพมอนยังไม่มา: จอโหลดไม่รอ");
  q.step(null, clock());
  assert.deepEqual(order, ["fx"], "ข้ามชิ้นที่ยังไม่พร้อม");
  assert.deepEqual(q.items(), { done: 1, total: 1 });
  assert.equal(restShare(q.items()), 1, "ของที่พร้อมครบ = จอเปิดได้");
  atlas = true;
  assert.deepEqual(q.items(), { done: 1, total: 2 });
  q.step(null, clock());
  assert.deepEqual(order, ["fx", "mob"]);
  assert.equal(q.pending(), 0);
});

test("คิว: งานพังหรือตัวตรวจพัง = จบ นับข้อผิดพลาด ไม่ค้างจอโหลด", () => {
  const q = new WarmQueue<null>();
  q.add([
    { key: "boom", run: () => { throw new Error("x"); } },
    { key: "bad-ready", ready: () => { throw new Error("y"); }, run: () => {} },
    { key: "ok", run: () => {} },
  ]);
  q.step(null, clock(), 100, 10);
  assert.equal(q.pending(), 0);
  assert.equal(q.stat.errors, 2);
  assert.deepEqual(q.stat.failed.sort(), ["bad-ready", "boom"]);
  assert.deepEqual(q.items(), { done: 3, total: 3 });
});

test("คิว: เวลาบนเธรดหลักรวมและชิ้นที่นานสุด", () => {
  const q = new WarmQueue<null>();
  q.add([{ key: "a", run: () => {} }, { key: "b", run: () => {} }]);
  q.step(null, clock(2), 100, 10);
  assert.ok(q.stat.mainMs > 0);
  assert.ok(q.stat.worstKey === "a" || q.stat.worstKey === "b");
});

test("อาชีพ ชนิดมอน และสวิตช์วัดเทียบ", () => {
  assert.equal(warmClassOf("warrior"), "warrior");
  assert.equal(warmClassOf("novice"), "novice");
  assert.equal(warmClassOf("archer"), "archer");
  assert.equal(warmClassOf("hunter-trainee"), "warrior", "อาชีพเริ่มเดิมใช้สกิล Warrior");
  assert.equal(warmClassOf(undefined), undefined);
  assert.equal(warmClassOf("thief"), undefined);
  assert.deepEqual(warmMonsterTypes(["a", "b", "a", undefined, "", "c"]), ["a", "b", "c"]);
  assert.equal(firstWarmOff("?firstwarm=0&mute=1"), true);
  assert.equal(firstWarmOff("?mute=1"), false);
});

// ---------- งานจริง ----------

const keys = (jobs: { key: string }[]) => jobs.map((j) => j.key);

test("แผน Warrior ในทุ่งแรก: สกิลครบ 5 ปุ่ม + ภาพโดนทั่วไป + มอนทุกชนิดในแมพ", () => {
  const images = fakeImages();
  setNoviceParts(Object.fromEntries(NOVICE_PARTS.map((name) => [name, images[name as keyof WorldImages]])));
  const jobs = firstUseJobs({ img: images, cls: "warrior", monsterTypes: [...FIELD_MONSTER_TYPE_IDS, "nope.unknown"], calm: false });
  const k = keys(jobs);
  for (const want of ["skill:rig-hurt", "skill:rig-bash", "skill:rig-thrust", "skill:rig-cleave", "skill:rig-rally", "skill:rig-ward", "skill:rig-roll", "fx:sparks", "fx:numbers", "fx:hurt", "fx:levelup", "fx:drops", "fx:slam"]) {
    assert.ok(k.includes(want), want);
  }
  for (const t of FIELD_MONSTER_TYPE_IDS) {
    for (const s of ["hit", "stun", "death", "attack"]) assert.ok(k.includes(`mob:${t}:${s}`), `${t} ${s}`);
    assert.equal(k.includes(`mob:${t}:break`), !!MONSTER_TYPES[t]!.shield, `${t}: โล่แตกเฉพาะชนิดที่มีโล่`);
  }
  assert.ok(!k.some((x) => x.includes("nope.unknown")), "ชนิดที่ไม่รู้จักไม่เตรียม");
  assert.equal(new Set(k).size, k.length, "ชื่องานไม่ซ้ำ");
  assert.ok(k.indexOf("skill:rig-bash") < k.indexOf("fx:sparks"), "สกิลของเราก่อน");
});

test("Novice ไม่มีสกิล Warrior · เมืองไม่มีมอน = ไม่มีวงเตือน", () => {
  const novice = keys(firstUseJobs({ img: fakeImages(), cls: "novice", monsterTypes: [], calm: false }));
  // (G5.85) มือใหม่มีแสงสกิลของตัวเอง ไม่ใช้วงเวทและคลื่นไฟของดาบกวาดแล้ว
  for (const want of ["skill:rig-hurt", "skill:rig-swing", "skill:rig-roll", "skill:novice-slash", "skill:novice-push", "skill:novice-breath"]) assert.ok(novice.includes(want), want);
  assert.ok(!novice.includes("skill:rig-cast") && !novice.includes("skill:rig-sweep"));
  const warrior = keys(firstUseJobs({ img: fakeImages(), cls: "warrior", monsterTypes: [], calm: false }));
  assert.ok(warrior.includes("skill:rig-sweep") && !warrior.some((k) => k.startsWith("skill:novice-")), "Warrior เตรียมแสงของตัวเอง");
  assert.ok(!novice.includes("skill:rig-bash") && !novice.includes("skill:rig-ward"));
  assert.ok(!novice.includes("fx:slam"));
});

test("Archer: สกิลทุกแบบของตัวเอง ไม่มีท่า Warrior · ภาพโดนทั่วไปและมอนในแมพครบ · รอชุดท่าและภาพโหลดก่อน", () => {
  const archer = keys(firstUseJobs({ img: fakeImages(), cls: "archer", monsterTypes: ["slime.leaf"], calm: false }));
  for (const want of ["archer:basic", "archer:volley", "archer:pierce", "archer:tempest", "archer:rain", "archer:brand", "archer:seed", "archer:thorns", "archer:buffs", "archer:passives", "archer:roots"]) {
    assert.ok(archer.includes(want), want);
  }
  assert.ok(!archer.some((x) => x.startsWith("skill:") || x.startsWith("mage:")));
  assert.ok(archer.includes("fx:numbers") && archer.includes("mob:slime.leaf:hit"));
  assert.ok(archer.indexOf("archer:basic") < archer.indexOf("fx:sparks"), "สกิลของเราก่อน");
  const job = firstUseJobs({ img: fakeImages(), cls: "archer", monsterTypes: [], calm: false }).find((j) => j.key === "archer:basic")!;
  assert.equal(job.ready?.(), false, "Node ไม่มีภาพ: ชุดท่ายังไม่พร้อม คิวไม่นับ");
});

test("Mage: ตัวร่าย ทุกเวทในสมุด (ไม่รวมสกิลติดตัว) และสถานะ · เวทวาดด้วยเส้นล้วน ไม่ต้องรอภาพ", () => {
  const mage = firstUseJobs({ img: fakeImages(), cls: "mage", monsterTypes: ["slime.leaf"], calm: false });
  const k = keys(mage);
  assert.ok(k.includes("mage:basic") && k.includes("mage:status"));
  assert.ok(MAGE_WARM_SPELLS.length === 12, `เวท ${MAGE_WARM_SPELLS.length} บท`);
  // (G18.119) งานละธาตุ: ทุกเวทอยู่ในงานของธาตุตัวเอง
  for (const id of MAGE_WARM_SPELLS) assert.ok(k.includes(`mage:${id.split(".")[1]}`), id);
  assert.deepEqual(k.filter((x) => /^mage:\w+$/.test(x) && !/basic|status/.test(x)).sort(), ["mage:earth", "mage:fire", "mage:ice", "mage:lightning"]);
  assert.ok(!MAGE_WARM_SPELLS.some((id) => id.endsWith(".passive")), "สกิลติดตัวไม่มีภาพ");
  assert.ok(!k.some((x) => x.startsWith("skill:") || x.startsWith("archer:")));
  assert.equal(mage.find((j) => j.key === "mage:fire")!.ready?.(), true);
  assert.equal(mage.find((j) => j.key === "mage:basic")!.ready?.(), false, "ภาพชั้นของ Mage ยังไม่โหลด");
  assert.ok(k.indexOf("mage:basic") < k.indexOf("fx:sparks"));
});

test("G18.119 Assassin: เตรียมตีปกติ ทุกท่ากดใช้ มีดขว้างและกองพิษ", () => {
  const k = keys(firstUseJobs({ img: fakeImages(), cls: "assassin", monsterTypes: ["slime.leaf"], calm: false }));
  assert.equal(KNIFE_MOVES.size, 10);
  assert.deepEqual([...new Set([...KNIFE_MOVES.values()].map((m) => m.element))].sort(), ["dark", "poison", "wind"], "ธาตุใหม่ต้องมีงานเตรียมด้วย");
  for (const id of ["basic", "wind", "poison", "dark", "flights"]) assert.ok(k.includes(`assassin:${id}`), id);
  assert.ok(!k.some((x) => /^(mage|skill|archer|cleric):/.test(x)), "ไม่เตรียมของอาชีพอื่น");
});

test("G18.119 Cleric: เตรียมท่าของตัวเองครบเก้าท่า ไม่ใช่เวทของ Mage", () => {
  assert.equal(warmClassOf("cleric"), "cleric");
  const jobs = firstUseJobs({ img: fakeImages(), cls: "cleric", monsterTypes: ["slime.leaf"], calm: false });
  const k = keys(jobs);
  const active = [...book.values()].filter((s) => s.kind !== "passive").map((s) => s.codexId);
  assert.deepEqual([...active].sort(), Object.values(CLERIC_SCHOOLS).flat().sort(), "ท่ากดใช้ทุกท่าอยู่ในงานใดงานหนึ่ง");
  for (const id of ["basic", ...Object.keys(CLERIC_SCHOOLS)]) assert.ok(k.includes(`cleric:${id}`), id);
  assert.ok(!k.some((x) => /^(mage|skill|archer):/.test(x)), "ไม่เตรียมของอาชีพอื่น");
  assert.ok(k.indexOf("cleric:basic") < k.indexOf("fx:sparks"), "สกิลของเราก่อน");
  assert.equal(jobs.find((j) => j.key === "cleric:basic")!.ready?.(), false, "Node ไม่มีภาพ: ตัวละครยังไม่พร้อม คิวไม่นับ");
  // Cleric มี mageTrial ด้วย: ฉากต้องถาม clericTrial ก่อน
  assert.match(src("scenes/FieldScene.ts"), /me\?\.clericTrial \? "cleric" : me\?\.mageTrial \? "mage"/);
});

/** แสงของตกสร้างภาพเล็กด้วย document.createElement("canvas"): Node ไม่มี document ใช้ตัวปลอมชั่วคราว */
function withFakeDocument(made: string[], fn: () => void): void {
  const doc = globalThis.document;
  Object.assign(globalThis, {
    document: { createElement: (tag: string) => { made.push(tag); return { width: 0, height: 0, getContext: () => fakeCtx().ctx }; } },
  });
  try {
    fn();
  } finally {
    Object.assign(globalThis, { document: doc });
  }
}

test("ทุกงานวาดได้ไม่พัง (ภาพปกติและโหมดลดเอฟเฟกต์)", () => {
  const images = fakeImages();
  setNoviceParts(Object.fromEntries(NOVICE_PARTS.map((name) => [name, images[name as keyof WorldImages]])));
  withFakeDocument([], () => {
    for (const calm of [false, true]) {
      const all = ["warrior", "archer", "mage", "assassin", "cleric"].flatMap((cls) => firstUseJobs({ img: images, cls: cls as "warrior", monsterTypes: FIELD_MONSTER_TYPE_IDS, calm }));
      for (const j of all) {
        const st = stage();
        j.run(st);
        assert.ok(st.calls.length > 0, `${j.key} ต้องวาดจริง`);
        assert.equal(st.calls.filter((c) => c === "save").length, st.calls.filter((c) => c === "restore").length, `${j.key} save/restore ครบคู่`);
      }
    }
  });
});

test("สไลม์โดนตี: แสงขาววาบด้วย ctx.filter (ของที่การ์ดจอต้องเตรียมครั้งแรก) · สตันวาดภาพแตกของ Codex", () => {
  const jobs = firstUseJobs({ img: fakeImages(), cls: undefined, monsterTypes: ["slime.leaf"], calm: false });
  const hit = stage();
  jobs.find((j) => j.key === "mob:slime.leaf:hit")!.run(hit);
  assert.ok(hit.sets.includes("filter=brightness(0) invert(1)"), hit.sets.join(" "));
  const plain = stage();
  const v = warmMonsterView("x", "slime.leaf");
  v.moveTo(0, 0, 99);
  v.tick(100);
  v.draw(plain.ctx, fakeImages(), 100);
  const stun = stage();
  jobs.find((j) => j.key === "mob:slime.leaf:stun")!.run(stun);
  assert.ok(stun.calls.length > plain.calls.length * 3, `สตันวาดมากกว่าตัวเปล่า (${stun.calls.length} > ${plain.calls.length})`);
  const death = stage();
  jobs.find((j) => j.key === "mob:slime.leaf:death")!.run(death);
  assert.ok(death.calls.includes("drawImage"), "ชิ้นสไลม์แตกตัว");
});

test("ตัวมอนแบบเดียวกับ world.createMonster · ภาพยังไม่มา = งานยังไม่พร้อม", () => {
  assert.equal(warmMonsterView("a", "slime.leaf").constructor, SlimeView);
  const leaf = FIELD_MONSTER_TYPE_IDS.find((t) => t !== "slime.leaf")!;
  assert.ok(warmMonsterView("b", leaf) instanceof YoungleafView);
  const hollow = [...forestArt.keys()].find((t) => t.startsWith("hollow."));
  if (hollow) assert.ok(warmMonsterView("c", hollow) instanceof ForestView);
  const world = src("art/world/world.ts");
  assert.match(world, /init\.typeId\.startsWith\("hollow\."\) \? new ForestView\(init\.id,init\.typeId\) : key && key !== "leaf-slime" \? new YoungleafView\(init\.id, init\.typeId, YOUNGLEAF_LOOKS\[key\]\) : new SlimeView\(init\.id, init\.typeId\)/, "ถ้า world.ts เปลี่ยนวิธีเลือกตัวมอน แก้ warmMonsterView ตาม");
  // Node ไม่มี Image: แผ่นภาพมอนใบอ่อนไม่มีทางพร้อม
  const job = firstUseJobs({ img: fakeImages(), cls: undefined, monsterTypes: [leaf], calm: false }).find((j) => j.key === `mob:${leaf}:hit`)!;
  assert.equal(job.ready?.(), false);
});

test("แสงของตกใช้ภาพร่วมกันทั้งหน้า: ตัวเตรียมวาดแล้ว ตัววาดของโลกไม่สร้างแคนวาสใหม่", () => {
  const made: string[] = [];
  withFakeDocument(made, () => {
    // ตัวเตรียม (หรือเทสต์ก่อนหน้า) วาดทุกเกรดแล้ว: ภาพแสงอยู่ในที่เก็บร่วม
    const jobs = firstUseJobs({ img: fakeImages(), cls: undefined, monsterTypes: [], calm: false });
    jobs.find((j) => j.key === "fx:drops")!.run(stage());
    const after = made.length;
    // ตัววาดใหม่ (แบบ world.ts) ทุกเกรดทั้งพื้น ลำแสง แสงรอบไอคอน และเงา: ไม่ต้องสร้างภาพเอง
    const world = new DropGlowPainter();
    for (const tier of [0, 1, 2, 3] as const) {
      world.ground(fakeCtx().ctx, tier, 0, 0, 1, 1, 0.6, 100, false);
      world.halo(fakeCtx().ctx, tier, 0, 0, 1, 100, false);
    }
    world.spot(fakeCtx().ctx, "#213331", 0, 0, 30, 9, 0.8);
    assert.equal(made.length, after, "ไม่มีแคนวาสใหม่");
  });
});

test("ต่อเข้าเกม: ตัวเตรียมสร้างหลังโลก · จอโหลดนับเป็นกลุ่มของที่เหลือ · ทำเฉพาะตอนจอบังและของในจอครบ", () => {
  assert.match(src("art/world/world.ts"), /export const DROP_ART_SCALE = 0\.8;/);
  assert.equal(DROP_SCALE, 0.8);
  const index = src("art/index.ts");
  assert.ok(index.indexOf("createArtWorld(scene)") < index.indexOf("createFirstUseWarm(scene, hud)"), "postrender ของเราต่อจากโลก");
  assert.ok(index.indexOf("createArtHud(scene)") < index.indexOf("createFirstUseWarm(scene, hud)"), "(G18.82) HUD สร้างก่อน");
  const scene = src("scenes/FieldScene.ts");
  assert.match(scene, /this\.firstUse = r\.warm;/);
  assert.match(scene, /if \(!viewReady\) return 0;[\s\S]*?const jobId = me\?\.archerTrial \? "archer" : me\?\.assassinTrial \? "assassin" : me\?\.clericTrial \? "cleric" : me\?\.mageTrial \? "mage" : this\.growthJob;\s*this\.firstUse\?\.plan\(\{ jobId, monsterTypes: this\.mapMonsterTypes\(\) \}\);\s*return restShare\([^;]*this\.world\.mapRestItems\?\.\(\), this\.firstUse\?\.items\(\)\);/);
  assert.match(scene, /if \(!coverUp\) this\.restOpen = false;(?:(?!this\.restOpen = )[\s\S]){0,1400}this\.firstUse\?\.setActive\(this\.restOpen\);/, "จอเปิด = หยุดในเฟรมนั้น");
  assert.match(scene, /this\.firstUse\?\.destroy\?\.\(\);/);
  const warm = src("art/first-use-warm.ts");
  assert.match(warm, /const POST_RENDER = "postrender";/);
  assert.doesNotMatch(warm, /from "\.\/world\/world\.ts"/, "ไม่ import world.ts");
  assert.doesNotMatch(warm, /\bcue\(|playSound|AudioContext/, "ไม่มีเสียง");
});

test("Archer: ชุดท่าโหลดแล้ว ลูกศร แสงปล่อยศร และจุดโดนในชั้นหน้าวาดได้ไม่พัง", async () => {
  // ตัววาด Archer โหลดชุดท่าเองตอน set() · รอให้โหลดเสร็จแล้ววาดอีกรอบ (เส้นทางเดียวกับในเกม)
  await import("../src/art/world/codex/archer/archer.mjs");
  await new Promise((r) => setTimeout(r, 0));
  withFakeDocument([], () => {
    const jobs = firstUseJobs({ img: fakeImages(), cls: "archer", monsterTypes: ["slime.leaf"], calm: false }).filter((j) => j.key.startsWith("archer:"));
    let calls = 0;
    for (const j of jobs) {
      const st = stage();
      j.run(st);
      calls += st.calls.length;
      assert.equal(st.calls.filter((c) => c === "save").length, st.calls.filter((c) => c === "restore").length, `${j.key} save/restore ครบคู่`);
    }
    assert.ok(calls > 0);
  });
});

test("G18.119 ตีปกติของ Mage และ Cleric เตรียมลูกพลังที่เพิ่งออกจากคทาหลายทิศ (กรอบตัดหางโดนภาพจริงเฉพาะช่วงนั้น)", async () => {
  const { clericJobs, mageJobs } = await import("../src/art/class-warm.ts");
  const { MageArt } = await import("../src/art/world/mage-art.ts");
  const old = MageArt.prototype.launch;
  for (const [plan, key] of [[mageJobs, "mage:basic"], [clericJobs, "cleric:basic"]] as const) {
    const turns = new Set<string>();
    MageArt.prototype.launch = function (this: InstanceType<typeof MageArt>, ...args: Parameters<typeof old>) {
      const [e] = args;
      if (e.air) turns.add(Math.atan2(e.air.y - e.y, e.air.x - e.x).toFixed(2));
      old.apply(this, args);
    };
    try {
      withFakeDocument([], () => plan(fakeImages(), false, () => warmMonsterView("warm:bolts", "slime.leaf")).find((j) => j.key === key)!.run(stage()));
    } finally {
      MageArt.prototype.launch = old;
    }
    assert.equal(turns.size, 4, key);
  }
});

test("G18.94: class skill warming uses the equipped class kit, including the real weapon path", async () => {
  const { archerJobs, mageJobs } = await import("../src/art/class-warm.ts");
  const { classGear } = await import("../src/logic/class-change.ts");
  const { hasMain, hasOff, lookBits } = await import("../src/logic/warrior-look.ts");
  const { ArcherArt } = await import("../src/art/world/archer-art.ts");
  const { MageArt } = await import("../src/art/world/mage-art.ts");
  const target = () => warmMonsterView("warm:kit-target", "slime.leaf");
  for (const { cls, Painter, plan, key } of [
    { cls: "archer", Painter: ArcherArt, plan: archerJobs, key: "archer:volley" },
    { cls: "mage", Painter: MageArt, plan: mageJobs, key: "mage:basic" },
  ] as const) {
    const expected = lookBits(classGear(cls, {}));
    assert.ok(hasMain(expected));
    // Older kit data follows the existing class weapon fallback.
    assert.ok(hasMain(lookBits(classGear(cls, {}, {}))));
    if (cls === "mage") assert.ok(hasOff(expected));
    const seen: number[] = [];
    const oldDraw = Painter.prototype.draw;
    Painter.prototype.draw = function (this: InstanceType<typeof Painter>, ...args: Parameters<typeof oldDraw>) {
      seen.push(args[2].rigBits);
      oldDraw.apply(this as never, args);
    };
    try {
      withFakeDocument([], () => {
        const jobs = plan(fakeImages(), false, target);
        const match = jobs.find((job) => job.key === key)!;
        withPlainPass([match], "pairs").forEach((job) => job.run(stage()));
        assert.ok(seen.length >= 2, cls);
        assert.ok(seen.every((bits) => bits === expected && hasMain(bits)), cls);
      });
    } finally {
      Painter.prototype.draw = oldDraw;
    }
  }
  assert.equal(lookBits(classGear("novice", {})), 0);
});

test("ภาพ Archer/Mage ใช้ร่วมทุกตัววาดในหน้า: ตัวเตรียมไม่สร้างแคนวาสชุดผ้าซ้ำกับโลก", async () => {
  const { ArcherArt } = await import("../src/art/world/archer-art.ts");
  const world = new ArcherArt();
  const warm = new ArcherArt();
  world.set("a", true);
  warm.set("b", true);
  const textures = (art: object) => (art as { textures?: object }).textures;
  assert.ok(textures(world));
  assert.equal(textures(world), textures(warm), "ภาพและชุดผ้า (tailor) ชุดเดียว");
  assert.match(src("art/world/mage-art.ts"), /void sharedScholar\(\)\.then\(art => \{ this\.art = art; \}\)/);
  assert.match(src("art/world/mage-art.ts"), /scholarLoad \?\?= loadScholar\(\)\.catch\(/);
});
// (G18.80) ศรผ่าแนวครั้งแรกค้างเพราะของที่เตรียมลงรอบวาดแบบ msaa load ส่วนเกมวาดในรอบวาดแรกของเฟรม
test("(pairs) ทุกงานมีคู่ :plain ต่อท้ายทันที: ล้างแคนวาสก่อน filter และเงาไม่มีผลเฉพาะตอนวาดคู่นี้", () => {
  const ran: string[] = [];
  const ready = () => true;
  const jobs = withPlainPass([{ key: "a", ready, run: () => ran.push("a") }, { key: "b", run: () => ran.push("b") }], "pairs");
  assert.deepEqual(jobs.map((j) => j.key), ["a", "a:plain", "b", "b:plain"]);
  assert.equal(jobs[1]!.ready, ready, "คู่พร้อมเมื่องานเดิมพร้อม");
  assert.equal(jobs[3]!.ready, undefined);

  class FakeCtx {
    calls: string[] = [];
    canvas = { width: 640, height: 360 };
    #filter = "none";
    #blur = 0;
    get filter() { return this.#filter; }
    set filter(v: string) { this.#filter = v; this.calls.push(`filter=${v}`); }
    get shadowBlur() { return this.#blur; }
    set shadowBlur(v: number) { this.#blur = v; this.calls.push(`blur=${v}`); }
    save() { this.calls.push("save"); }
    restore() { this.calls.push("restore"); }
    setTransform(...a: number[]) { this.calls.push(`setTransform(${a.join(",")})`); }
    clearRect(...a: number[]) { this.calls.push(`clearRect(${a.join(",")})`); }
  }
  const c = new FakeCtx();
  const seen: unknown[] = [];
  const job: WarmJob<WarmStage> = { key: "fx", run: (st) => {
    st.ctx.filter = "brightness(1.45)";
    st.ctx.shadowBlur = 12;
    seen.push(st.ctx.filter, st.ctx.shadowBlur);
  } };
  runPlain({ ctx: c as unknown as CanvasRenderingContext2D, now: 1 }, job);
  assert.deepEqual(c.calls, ["save", "setTransform(1,0,0,1,0,0)", "clearRect(0,0,640,360)", "restore"], "ล้างทั้งแคนวาสในหน่วยจอ แล้วคืนการแปลงเดิม");
  assert.deepEqual(seen, ["none", 0], "ระหว่างวาดคู่ :plain ตั้ง filter/เงาไม่มีผล");
  c.filter = "blur(2px)";
  c.shadowBlur = 3;
  assert.deepEqual([c.filter, c.shadowBlur], ["blur(2px)", 3], "วาดเสร็จ ctx กลับเป็นปกติ");
  assert.throws(() => runPlain({ ctx: new FakeCtx() as unknown as CanvasRenderingContext2D, now: 1 }, { key: "x", run: () => { throw new Error("พัง"); } }));
  const after = new FakeCtx();
  try { runPlain({ ctx: after as unknown as CanvasRenderingContext2D, now: 1 }, { key: "x", run: () => { throw new Error("พัง"); } }); } catch { /* คิวนับว่าพัง */ }
  after.filter = "blur(1px)";
  assert.equal(after.filter, "blur(1px)", "งานพังก็คืน ctx");
});

test("(joined) งานเดียวต่อเฟรมเท่าเดิม: วาดแบบรอบแรก ตัดรอบวาด แล้ววาดแบบเดิม · single = แบบเดิม", () => {
  assert.equal(firstWarmMode("?mute=1"), "pairs", "ค่าเริ่มครบที่สุด");
  assert.equal(firstWarmMode("?firstwarm=joined"), "joined");
  assert.equal(firstWarmMode("?firstwarm=single&mute=1"), "single");
  assert.equal(firstWarmMode("?firstwarm=0"), "pairs", "ปิดเตรียมใช้ firstWarmOff");
  class FakeCtx {
    calls: string[] = [];
    canvas = { width: 640, height: 360 };
    #filter = "none";
    globalAlpha = 1;
    globalCompositeOperation = "source-over";
    fillStyle = "#000";
    get filter() { return this.#filter; }
    set filter(v: string) { this.#filter = v; this.calls.push(`filter=${v}`); }
    save() { this.calls.push("save"); }
    restore() { this.calls.push("restore"); this.#filter = "none"; }
    setTransform() {}
    clearRect() { this.calls.push("clear"); }
    fillRect() { this.calls.push(`fillRect:${this.#filter}`); }
  }
  const c = new FakeCtx();
  const order: string[] = [];
  const ready = () => true;
  const jobs = withPlainPass([{ key: "a", ready, run: (st) => { order.push(`a:${st.ctx.filter}`); st.ctx.filter = "drop-shadow(0 0 4px red)"; } }, { key: "b", run: () => order.push("b") }], "joined");
  assert.deepEqual(jobs.map((j) => j.key), ["a", "b"], "จำนวนงานเท่าเดิม (จอโหลดไม่ยาวขึ้นตามจำนวนเฟรม)");
  assert.equal(jobs[0]!.ready, ready);
  jobs[0]!.run({ ctx: c as unknown as CanvasRenderingContext2D, now: 1 });
  assert.deepEqual(order, ["a:none", "a:none"], "วาดสองแบบ: แบบรอบแรก (filter ไม่มีผล) แล้วแบบเดิม");
  assert.deepEqual(c.calls.filter((k) => k === "clear" || k.startsWith("fillRect")), ["clear", "fillRect:blur(1px)"], "ล้างก่อน แล้วตัดรอบด้วยจุด blur ก่อนแบบเดิม");
  assert.equal(c.filter, "drop-shadow(0 0 4px red)", "แบบเดิมตั้ง filter ได้ตามจริง");
  const split = new FakeCtx();
  splitPass(split as unknown as CanvasRenderingContext2D);
  assert.deepEqual([split.calls[0], split.calls.at(-1), split.filter, split.globalAlpha], ["save", "restore", "none", 1], "จุดตัดรอบไม่ทิ้ง filter ไว้");
  const plain = [{ key: "x", run: () => {} }];
  assert.deepEqual(withPlainPass(plain, "single").map((j) => j.key), ["x"]);
  assert.notEqual(withPlainPass(plain, "single")[0]!.run, undefined);
});

test("ตัวขับเตรียมทุกงานที่วางแผนตามโหมด (ศร Archer อยู่ในนั้น)", () => {
  assert.match(src("art/first-use-warm.ts"), /queue\.add\(withPlainPass\(firstUseJobs\([^\n]*\), mode\)\)/);
  const keys = withPlainPass(firstUseJobs({ img: fakeImages(), cls: "archer", monsterTypes: ["slime.leaf"], calm: false }), "joined").map((j) => j.key);
  assert.ok(keys.includes("archer:pierce") && keys.includes("archer:pierce-mid") && keys.includes("archer:pierce-near"));
  assert.ok(!keys.some((k) => k.endsWith(":plain")), "joined ไม่มีคู่แยก");
  for (const cls of ["archer", "warrior", "mage", "novice", undefined] as const) assert.ok(firstUseJobs({ img: fakeImages(), cls, monsterTypes: [], calm: false }).some((j) => j.key === "align:fills"), `สี่เหลี่ยมพอดีพิกเซล: ${cls}`);
  // (G18.80 รอบ 3) brand: วงรีไล่สีหลายสีจาง · Y: ภาพพอดีพิกเซลผ่าน filter สี (รอบวาด x1 และ x4)
  for (const cls of ["archer", "warrior", "mage", "novice", undefined] as const) {
    const ks = firstUseJobs({ img: fakeImages(), cls, monsterTypes: [], calm: false }).map((j) => j.key);
    for (const k of ["align:ovals", "align:filters", "align:filters-msaa"]) assert.ok(ks.includes(k), `${String(cls)} ${k}`);
  }
  for (const f of ["brightness(1.56)", "grayscale(1)", "brightness(0) invert(1)"]) assert.ok((WORLD_IMAGE_FILTERS as readonly string[]).includes(f), f);
  for (const j of [ovalGradientJob(), ...filteredImageJobs()]) {
    const c = fakeCtx();
    j.run({ ctx: c.ctx, now: 1 });
    assert.equal(c.ctx.globalAlpha, 1, `${j.key} คืนค่าความจาง`);
    if (j.key === "align:ovals") assert.ok(c.calls.length > 10, j.key); // ภาพผ่าน filter ต้องมี document (ไม่มีใน node: ข้าม ไม่พัง)
  }
  const archer = withPlainPass(firstUseJobs({ img: fakeImages(), cls: "archer", monsterTypes: ["slime.leaf"], calm: false })).map((j) => j.key);
  assert.ok(archer.includes("archer:pierce") && archer.includes("archer:pierce:plain"));
  for (const k of ["archer:pierce-mid", "archer:pierce-near"]) assert.ok(archer.includes(k) && archer.includes(`${k}:plain`), k);
  assert.equal(new Set(archer).size, archer.length, "ชื่อไม่ซ้ำ");
});

test("(G18.80 รอบ 4) คู่ :plain ของงาน filter เก็บ filter สีล้วน (ได้รอบวาดแรก + filter สี แบบที่ brand ค้าง) · blur ไม่มีผล · งานอื่นปิดหมดตามเดิม", () => {
  assert.equal(colorOnlyFilter("brightness(0) invert(1)"), true);
  assert.equal(colorOnlyFilter("blur(1px)"), false);
  assert.equal(colorOnlyFilter("drop-shadow(0 0 2px #000)"), false);
  assert.equal(colorOnlyFilter("none"), false);
  class Proto { real = "none"; set filter(v: string) { this.real = v; } get filter() { return this.real; } clearRect() {} save() {} restore() {} setTransform() {} shadowBlur = 0; canvas = { width: 4, height: 4 }; }
  const ctx = new Proto();
  const seen: string[] = [];
  const draw = (st: WarmStage) => { for (const v of ["grayscale(1)", "blur(2px)"]) { st.ctx.filter = v; seen.push((ctx as Proto).real); } };
  runPlain({ ctx: ctx as unknown as CanvasRenderingContext2D, now: 0 }, { key: "f", colorFilters: true, run: draw });
  assert.deepEqual(seen, ["grayscale(1)", "none"]);
  seen.length = 0;
  ctx.real = "none";
  runPlain({ ctx: ctx as unknown as CanvasRenderingContext2D, now: 0 }, { key: "g", run: draw });
  assert.deepEqual(seen, ["none", "none"], "งานทั่วไป: คู่ :plain ไม่ใช้ filter เลย");
  const jobs = filteredImageJobs();
  assert.ok(jobs.every((j) => j.colorFilters === true));
  assert.ok(withPlainPass(jobs).filter((j) => j.key.endsWith(":plain")).length === 2);
  assert.match(src("art/first-use-warm.ts"), /c\.fillRect\(-11\.3, -11\.3, 22\.6, 22\.6\)/, "align:ovals มีกล่องไล่สีแบบแสงไฟ brand");
});

test("(G18.80 รอบ 6) เลขดาเมจและเลขที่เราโดน: ตัดรอบก่อนวาด (ได้แบบ msaa load) · คู่ :plain ปิด filter = รอบวาดใหม่ตามเดิม", () => {
  const jobs = firstUseJobs({ img: fakeImages(), cls: "warrior", monsterTypes: [], calm: false });
  for (const key of ["fx:numbers", "fx:hurt"]) {
    const j = jobs.find((x) => x.key === key)!;
    const c = fakeCtx();
    j.run({ ctx: c.ctx, now: 5 });
    assert.equal(c.sets[0], "filter=blur(1px)", `${key}: จุดตัดรอบมาก่อนวาด`);
  }
  const plain = withPlainPass(jobs).find((x) => x.key === "fx:numbers:plain");
  assert.ok(plain, "ยังมีคู่ :plain");
});
