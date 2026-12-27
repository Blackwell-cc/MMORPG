// (G18.92 แชมป์ 25 ธ.ค.) Archer และ Mage นอกกล้อง: ตัววาดหยุดก่อนงานวาดบน canvas เปล่า
// สถานะที่ตัววาดเก็บ (รอบเดิน ท่าร่ายที่จบ มุมเล็งตอนปล่อยสาย ปลายคทาที่ลูกเวทออก) ยังเดินครบทุกเฟรม
// เฟรมแรกที่กลับเข้าจอภาพเท่าตัวที่วาดตลอด · ตัววาดจริงของ Codex บน ctx ปลอม (Node ไม่มีแคนวาส)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import type { ActionEvent, MageBoltEvent } from "@upclass/shared";
import { ARCHER_BASIC, VOLLEY, PIERCE, SEED } from "@upclass/shared/data/archer.ts";
import { MEADOW_HANDS } from "../src/logic/warrior-look.ts";
import { NULL_CTX } from "../src/art/world/null-canvas.ts";
import type { WorldImages } from "../src/art/world/assets.ts";
import type { SlimeView } from "../src/art/world/slime.ts";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;
// ตัววาด Archer/Mage นำเข้าไฟล์ภาพแบบ "?url" ของ Vite: Node ให้เป็นข้อความชื่อไฟล์แทน (เหมือน first-use-warm.test.ts)
register("data:text/javascript," + encodeURIComponent([
  "const PICTURE = ['.png', '.webp', '.jpg', '.jpeg', '.svg'];",
  "export async function resolve(s, c, next) { const b = s.split('?')[0]; if (PICTURE.some((e) => b.endsWith(e))) return { shortCircuit: true, url: 'upclass-picture:' + b }; return next(s, c); }",
  "export async function load(u, c, next) { if (u.startsWith('upclass-picture:')) return { shortCircuit: true, format: 'module', source: 'export default ' + JSON.stringify(u.slice(16)) }; return next(u, c); }",
].join("\n")));

/** ctx ปลอมที่จดทุกคำสั่งพร้อมค่า (ภาพจดเป็นชื่อ ตัวเลขปัด 1e-6) */
function recorder() {
  const calls: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1, filter: "none" };
  const fmt = (v: unknown): string =>
    typeof v === "number" ? (Math.round(v * 1e6) / 1e6).toString() : v && typeof v === "object" && "name" in v ? String((v as { name: string }).name) : typeof v === "string" ? v : typeof v;
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push(`${key}(${args.map(fmt).join(",")})`);
        if (key === "getTransform") return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        if (key === "getImageData") return { data: new Uint8ClampedArray(4 * Number(args[2]) * Number(args[3])), width: args[2], height: args[3] };
        return key.startsWith("create") ? { addColorStop() {} } : key === "measureText" ? { width: 10 } : undefined;
      };
    },
    set(target, key: string, value) {
      calls.push(`${key}=${fmt(value)}`);
      target[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls };
}
/** ภาพที่โหลดเสร็จแล้วทุกไฟล์ (ตัววาดวาดเต็ม ไม่ใช่ภาพสำรอง) */
class ReadyImage {
  src = ""; decoding = ""; width = 512; height = 512; naturalWidth = 512; naturalHeight = 512; complete = true;
  onload: unknown; onerror: unknown;
  decode(): Promise<void> { return Promise.resolve(); }
}
(globalThis as { Image?: unknown }).Image = ReadyImage;
(globalThis as { document?: unknown }).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => recorder().ctx }) };

const { ArcherArt } = await import("../src/art/world/archer-art.ts");
const { MageArt } = await import("../src/art/world/mage-art.ts");
const { WarriorView } = await import("../src/art/world/warrior.ts");
type View = InstanceType<typeof WarriorView>;

const img = new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => ({ name: k, width: 512, height: 512, naturalWidth: 512, naturalHeight: 512, complete: true }) }) as unknown as WorldImages;
const NOW = 1000;
const FPS = 60;
const FRAMES = 260;
const settle = () => new Promise((r) => setTimeout(r, 50));

/** สถานะเป็นข้อความ (ฟังก์ชันข้าม · Map เป็นรายการ) */
function snapshot(value: unknown): string {
  return JSON.stringify(value, (_key, v) => {
    if (typeof v === "function") return undefined;
    if (v instanceof Map) return [...v.entries()];
    if (typeof v === "number" && !Number.isFinite(v)) return String(v);
    return v;
  });
}
const event = (moveId: string, actionId: string, actorId: string): ActionEvent => ({ actionId, actorId, actorKind: "player", moveId, startedAt: 0, resolvesAt: 0, targetId: "m" });

/** เป้าที่เดินตลอด: มุมเล็งหรือปลายคทาที่จำช้าไปเฟรมเดียวจะต่างกัน */
function target(i: number) {
  return { wx: 700 + i * 1.5, wy: 260 + 40 * Math.sin(i / 9), typeId: "leaf-slime", hp: 10, alive: true };
}

/** บท Archer 260 เฟรม: เดิน ยิงปกติ ศรสามดอก ศรผ่าแนวขณะเดิน ศรฝังเมล็ด ล้ม ลุก */
function archerRun(visible: (i: number) => boolean, watch: readonly number[] = []) {
  const art = new ArcherArt();
  art.set("a", true, 0, 0, 0);
  const p = new WarriorView("a", false);
  p.rigBits = MEADOW_HANDS.bow;
  const painted = new Map<number, string[]>();
  const monsters = new Map<string, SlimeView>();
  for (let i = 0; i < FRAMES; i++) {
    const now = NOW + i / FPS;
    monsters.set("m", target(i) as unknown as SlimeView);
    if (i === 0) p.moveTo(400, 300, now - 1);
    if (i < 40 || (i > 120 && i < 170)) p.moveTo(400 + i * 2, 300 + (i % 50), now);
    if (i === 20) art.cast(event(ARCHER_BASIC.moveId, "s1", "a"), now);
    if (i === 70) art.cast(event(VOLLEY.id, "s2", "a"), now);
    if (i === 130) art.cast(event(PIERCE.id, "s3", "a"), now);
    if (i === 190) art.cast({ ...event(SEED.id, "s4", "a"), rate: 1.2 }, now);
    if (i === 230) p.life = { kind: "down", elapsedMs: 0 };
    if (i === 250) p.life = { kind: "alive" };
    p.tick(now);
    if (visible(i)) {
      const r = recorder();
      art.draw(r.ctx, img, p, now, false, monsters);
      if (watch.includes(i)) painted.set(i, r.calls);
    } else art.draw(NULL_CTX, img, p, now, false, monsters);
  }
  return { state: snapshot({ body: (art as unknown as { bodies: Map<string, unknown> }).bodies.get("a"), view: p }), painted, art, p };
}

/** บท Mage 260 เฟรม: เดิน ร่ายขณะยืน ร่ายขณะเดิน (ปล่อยลูกเวทกลางท่า) ล้ม ลุก */
async function mageRun(visible: (i: number) => boolean, watch: readonly number[] = [], bits: number = MEADOW_HANDS.staff) {
  const art = new MageArt();
  art.set("q", true);
  // ชั้นภาพที่โหลดแล้วส่งให้ตัววาดแต่ละตัวแบบ promise
  await settle();
  assert.ok(art.ready(), "ชั้นภาพ Mage พร้อม");
  const p = new WarriorView("q", false);
  p.rigBits = bits;
  const painted = new Map<number, string[]>();
  const monsters = new Map<string, SlimeView>();
  const tips: unknown[] = [];
  for (let i = 0; i < FRAMES; i++) {
    const now = NOW + i / FPS;
    monsters.set("m", target(i) as unknown as SlimeView);
    if (i === 0) p.moveTo(400, 300, now - 1);
    if (i < 40 || (i > 110 && i < 200)) p.moveTo(400 + i * 2, 300 - (i % 40), now);
    if (i === 30) art.cast(event("mage.bolt", "b1", "q"), now, 1);
    if (i === 120) art.cast(event("mage.bolt", "b2", "q"), now, 1.15);
    for (const [at, id] of [[62, "b1"], [150, "b2"]] as const) {
      if (i !== at) continue;
      tips.push(art.spellTip("q", id));
      art.launch({ actionId: id, actorId: "q", targetId: "m", x: 0, y: 0 } as unknown as MageBoltEvent, now);
    }
    if (i === 220) p.life = { kind: "down", elapsedMs: 0 };
    if (i === 245) p.life = { kind: "alive" };
    p.tick(now);
    if (visible(i)) {
      const r = recorder();
      art.draw(r.ctx, img, p, now, false, monsters);
      if (watch.includes(i)) painted.set(i, r.calls);
    } else art.draw(NULL_CTX, img, p, now, false, monsters);
  }
  const inner = art as unknown as { bodies: Map<string, unknown>; shots: Map<string, unknown> };
  return { state: snapshot({ body: inner.bodies.get("q"), shots: inner.shots, view: p }), tips, painted };
}

// ชุดท่า Archer โหลดแบบ import() ตอน set ครั้งแรก · ชั้นภาพ Mage รอ decode
{
  new ArcherArt().set("warm", true);
  new MageArt().set("warm", true);
  await settle();
}

test("ตัวทดสอบวาดเต็มจริง: ชุดท่าและภาพพร้อม ทุกเฟรมที่วาดมีคำสั่งวาดของ Codex", async () => {
  const a = archerRun(() => true, [25, 140]);
  const m = await mageRun(() => true, [45, 140]);
  assert.ok(a.art.ready(), "ชุดท่า Archer โหลดแล้ว");
  for (const calls of [...a.painted.values(), ...m.painted.values()]) {
    assert.ok(calls.length > 100 && calls.some((c) => c.startsWith("drawImage(")), `วาดจริง ${calls.length} คำสั่ง`);
  }
});

test("Archer 260 เฟรม: ตัวที่ข้ามการวาดตลอดและข้ามบางช่วง สถานะเท่าตัวที่วาดทุกเฟรม (รอบเดิน ท่าร่ายที่จบ มุมเล็งตอนปล่อยสาย)", () => {
  const always = archerRun(() => true);
  const never = archerRun(() => false);
  const sometimes = archerRun((i) => i % 7 === 3 || (i > 140 && i < 160) || i > 250);
  assert.equal(never.state, always.state);
  assert.equal(sometimes.state, always.state);
  // บทผ่านมุมเล็งจริง: ยิงขณะเป้าเดิน มุมที่จำไว้ไม่ใช่ 0 และต่างกันระหว่างท่า
  const angles: number[] = [];
  const art = new ArcherArt();
  art.set("z", true);
  const p = new WarriorView("z", false);
  p.rigBits = MEADOW_HANDS.bow;
  const monsters = new Map([["m", target(0) as unknown as SlimeView]]);
  p.moveTo(400, 300, NOW - 1);
  for (const [k, move] of [[0, ARCHER_BASIC.moveId], [1, VOLLEY.id]] as const) {
    const start = NOW + k;
    monsters.set("m", { ...target(0), wy: 200 + 150 * k } as unknown as SlimeView);
    art.cast(event(move, `z${k}`, "z"), start);
    const body = (art as unknown as { bodies: Map<string, { cast?: { angle?: number } }> }).bodies.get("z")!;
    for (let i = 0; i < 60 && body.cast?.angle === undefined; i++) art.draw(NULL_CTX, img, p, start + i / FPS, false, monsters);
    angles.push(body.cast!.angle!);
  }
  assert.ok(angles.every((a) => typeof a === "number" && a !== 0) && angles[0] !== angles[1], `มุม ${angles}`);
});

test("Archer เฟรมแรกที่กลับเข้าจอ: ภาพเท่าตัวที่วาดตลอด (เดินเข้า กลางท่ายิง หลังปล่อยสาย ขณะศรผ่าแนว ตอนล้ม)", () => {
  const first = [30, 45, 90, 150, 165, 200, 240, 255];
  const always = archerRun(() => true, first);
  const enter = archerRun((i) => !first.some((f) => i < f && i >= f - 12), first);
  for (const f of first) {
    const a = always.painted.get(f)!;
    assert.ok(a.length > 50, `เฟรม ${f} วาดจริง ${a.length} คำสั่ง`);
    assert.deepEqual(enter.painted.get(f), a, `เฟรม ${f}`);
  }
});

test("Mage 260 เฟรม: สถานะเท่าตัวที่วาดทุกเฟรม · ลูกเวทออกจากปลายคทาเดียวกัน (คทาดาวและคทาที่สวม)", async () => {
  for (const bits of [MEADOW_HANDS.staff, MEADOW_HANDS.staff | MEADOW_HANDS.book]) {
    const always = await mageRun(() => true, [], bits);
    const never = await mageRun(() => false, [], bits);
    const sometimes = await mageRun((i) => i % 5 === 1 || (i > 130 && i < 150), [], bits);
    assert.equal(never.state, always.state, `bits ${bits}`);
    assert.equal(sometimes.state, always.state, `bits ${bits}`);
    assert.deepEqual(never.tips, always.tips);
    assert.ok(always.tips.length === 2 && always.tips.every((t) => t && typeof (t as { x: number }).x === "number"), `ปลายคทา ${snapshot(always.tips)}`);
    assert.notDeepEqual(always.tips[0], always.tips[1]);
  }
});

test("Mage เฟรมแรกที่กลับเข้าจอ: ภาพเท่าตัวที่วาดตลอด (เดินเข้า กลางท่าร่าย ร่ายขณะเดิน ตอนล้ม)", async () => {
  const first = [35, 50, 125, 140, 170, 230, 250];
  const always = await mageRun(() => true, first);
  const enter = await mageRun((i) => !first.some((f) => i < f && i >= f - 12), first);
  for (const f of first) {
    const a = always.painted.get(f)!;
    assert.ok(a.length > 50, `เฟรม ${f} วาดจริง ${a.length} คำสั่ง`);
    assert.deepEqual(enter.painted.get(f), a, `เฟรม ${f}`);
  }
});

test("จุดหยุดบน canvas เปล่า: หลังเดินสถานะและเตรียมชุดกับหัว (เริ่มโหลดภาพเหมือนเดิม) ก่อนโครงและงานวาดของ Codex", () => {
  const read = (f: string) => readFileSync(new URL(`../src/art/world/${f}`, import.meta.url), "utf8");
  const body = (src: string, from: string, to: string) => src.slice(src.indexOf(from), src.indexOf(to, src.indexOf(from)));
  const archer = body(read("archer-art.ts"), "  draw(c: Ctx, img: WorldImages", "  front(c: Ctx");
  const mage = body(read("mage-art.ts"), "  draw(ctx: Ctx, img: WorldImages", "  front(ctx: Ctx");
  for (const [name, draw, before, after] of [
    ["archer", archer, [/b\.cast = undefined/, /b\.walked \+=/, /b\.prev = /, /art\.tailor \?\?= prepare\(/, /classLayers\(outfitLayers\(/, /fittedHead\(/], [/= leanStride\(posed\(\), "archer"/, /player\(c,images/, /actor\(c,images/, /forgeGlow\(/]],
    ["mage", mage, [/body\.cast = undefined/, /body\.walked \+=/, /body\.prev = /, /classLayers\(outfitLayers\(/, /fittedHead\(/], [/const r = magePose\(/, /studio\.actor\(/, /forgeGlow\(/, /charge\(/, /fireCharge\(/, /firePages\(/]],
  ] as const) {
    const stop = draw.search(/if \(isNullCanvas\((c|ctx)\)\) \{/);
    assert.ok(stop > 0, name);
    for (const re of before) assert.ok(draw.search(re) > 0 && draw.search(re) < stop, `${name} ${re}`);
    for (const re of after) assert.ok(draw.search(re) > stop, `${name} ${re}`);
  }
  // สถานะที่งานวาดเขียนหลังจุดหยุด ทำซ้ำในทางของ canvas เปล่าแล้ว
  assert.match(archer, /if \(isNullCanvas\(c\)\) \{[\s\S]*?b\.cast\.angle == null\) b\.cast\.angle=posed\(\)\.elevation;[\s\S]*?return;/);
  assert.match(mage, /if \(isNullCanvas\(ctx\)\) \{[\s\S]*?if \(body\.cast && castPose\(ms\)\.crystal\) castTip\(\);[\s\S]*?return;/);
});
