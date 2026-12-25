// (G18.86 แชมป์ 25 ธ.ค.) ผู้เล่นนอกกล้องไม่วาด: ข้ามเฉพาะงานวาด สถานะเดินเหมือนวาดจริงทุกเฟรม
// เฟรมแรกที่กลับเข้าจอภาพเท่ากับตัวที่วาดตลอด (เดินเข้า วาร์ป ล้ม) · 30 คน 25 คนนอกจอ วาด 5 · ตัวเราวาดเสมอ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WARRIOR_BASIC_COMBO, WARRIOR_BASH, WARRIOR_STORM, WARRIOR_THRUST, WARRIOR_QUAKE } from "@upclass/shared/data/warrior.ts";
import { makeAction, WarriorView } from "../src/art/world/warrior.ts";
import { RIG_ON, type RigArt } from "../src/art/world/warrior-rig.ts";
import { NULL_CTX, isNullCanvas } from "../src/art/world/null-canvas.ts";
import { BODY_REACH, boxOutside, LEVEL_UP_PAINT_S, LEVEL_UP_REACH, outsideView, reachOf, STRIKE_REACH } from "../src/art/world/player-reach.ts";
import { toDemo, toWorld } from "../src/art/world/units.ts";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;

const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
const rigSource = readFileSync(new URL("../src/art/world/warrior-rig.ts", import.meta.url), "utf8");
const NOW = 1000;
const FPS = 60;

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
const art = new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => ({ name: k, width: 512, height: 512, naturalWidth: 512, naturalHeight: 512, complete: true }) }) as unknown as RigArt;

/** สถานะทั้งหมดของตัวละคร (ช่องส่วนตัวของ RigState รวม · ฟังก์ชันข้าม · ท่าสกิลจดเป็นชื่อ) */
function snapshot(p: WarriorView): string {
  const seen = new WeakSet<object>();
  return JSON.stringify({ view: p, rig: p.rig }, (key, value) => {
    if (typeof value === "function") return undefined;
    if (key === "def" && value && typeof value === "object") return (value as { id?: string }).id;
    if (value && typeof value === "object") {
      if (seen.has(value)) return "[seen]";
      seen.add(value);
    }
    if (typeof value === "number" && !Number.isFinite(value)) return String(value);
    return value;
  });
}

/** บทเดิน 300 เฟรม: เดิน ตีปกติ สกิล ตั้งโล่ หายใจ ม้วน วาร์ป ล้ม ลุก · ทุกตัวได้คำสั่งเดียวกัน */
function script(p: WarriorView, i: number, now: number): void {
  if (i === 0) p.moveTo(400, 300, now - 1);
  if (i < 60) p.moveTo(400 + i * 3, 300, now);
  if (i === 20) p.rig.breathe(now);
  if (i === 60) p.startAction(makeAction({ moveId: WARRIOR_BASIC_COMBO[0]!.moveId, comboIndex: 0, kind: "basic", angle: 0, startAt: now, own: false })!);
  if (i === 90) p.startAction(makeAction({ moveId: WARRIOR_BASH.moveId, kind: "skill", angle: 0.4, startAt: now, own: false })!);
  if (i === 100) p.rig.setWard(4, 2, now);
  if (i === 125) p.startAction(makeAction({ moveId: WARRIOR_THRUST.moveId, kind: "skill", angle: Math.PI, startAt: now, own: false })!);
  if (i === 165) p.startAction(makeAction({ moveId: WARRIOR_STORM.moveId, kind: "skill", angle: 0, startAt: now, own: false })!);
  if (i >= 200 && i < 230) p.moveTo(580 - (i - 200) * 4, 300 + (i - 200), now);
  if (i === 232) p.startAction(makeAction({ moveId: WARRIOR_QUAKE.moveId, kind: "skill", angle: 1, startAt: now, own: false })!);
  if (i === 236) p.dash = { startAt: now * 1000, moveS: 0.3, path: [{ x: p.wx, y: p.wy }, { x: p.wx + 120, y: p.wy }], town: false };
  if (i === 250) p.moveTo(p.wx + 900, p.wy - 200, now);
  if (i === 262) p.life = { kind: "down", elapsedMs: 0 };
  if (i === 280) p.life = { kind: "getUp", elapsedMs: 0 };
  if (i === 292) p.life = { kind: "alive" };
  if (i === 262) p.hurt = { time: now, angle: 0.5, amount: 10, contactX: 0, contactY: 0, x: p.wx, y: p.wy };
}

/** ทางวาดของ world.drawWarrior สำหรับนักรบ (ท่าล้ม สะดุ้ง ปกติ) บน ctx ที่ให้ */
function paint(p: WarriorView, ctx: CanvasRenderingContext2D, now: number): void {
  const frame = p.frame(now);
  if (p.life.kind !== "alive") {
    p.draw(ctx, art as never, { type: "idle" }, now, 0, 0, false);
    return;
  }
  p.draw(ctx, art as never, frame, now, p.x, p.y, false);
}

function run(visible: (i: number) => boolean, watch: readonly number[] = []) {
  const p = new WarriorView("p", false);
  p.rigBits = 0;
  const painted = new Map<number, string[]>();
  for (let i = 0; i < 300; i++) {
    const now = NOW + i / FPS;
    script(p, i, now);
    p.tick(now);
    if (visible(i)) {
      const r = recorder();
      paint(p, r.ctx, now);
      if (watch.includes(i)) painted.set(i, r.calls);
    } else paint(p, NULL_CTX, now);
  }
  return { p, painted };
}

test("canvas เปล่า: ทุกคำสั่งเรียกได้ไม่โยน error · ค่าที่อ่านกลับเป็นค่าตั้งต้น · ตั้งค่าได้", () => {
  const c = NULL_CTX as unknown as Record<string, (...a: unknown[]) => unknown>;
  for (const name of ["save", "restore", "translate", "scale", "rotate", "setTransform", "transform", "beginPath", "moveTo", "lineTo", "arc", "ellipse", "roundRect", "rect", "fill", "stroke", "clip", "fillRect", "clearRect", "fillText", "strokeText", "drawImage", "setLineDash", "bezierCurveTo", "quadraticCurveTo", "closePath", "resetTransform"]) {
    assert.equal(typeof c[name], "function", name);
    c[name]!(1, 2, 3, 4, 5, 6);
  }
  const m = NULL_CTX.getTransform();
  assert.deepEqual([m.a, m.b, m.c, m.d, m.e, m.f], [1, 0, 0, 1, 0, 0]);
  assert.equal(NULL_CTX.measureText("ทดสอบ").width, 0);
  NULL_CTX.createLinearGradient(0, 0, 1, 1).addColorStop(0, "#fff");
  assert.equal(NULL_CTX.isPointInPath(0, 0), false);
  NULL_CTX.globalAlpha *= 0.5;
  NULL_CTX.filter = "grayscale(1)";
  assert.ok(isNullCanvas(NULL_CTX));
  assert.ok(!isNullCanvas(recorder().ctx));
});

test("300 เฟรม: ตัวที่ข้ามการวาดตลอดและข้ามบางช่วง สถานะเท่าตัวที่วาดทุกเฟรม (รอบเดิน เท้า ท่า สกิล โล่ หายใจ ม้วน วาร์ป ล้ม)", { skip: !RIG_ON }, () => {
  const always = run(() => true);
  const never = run(() => false);
  const sometimes = run((i) => i % 7 === 3 || (i > 140 && i < 160) || i > 290);
  assert.equal(snapshot(never.p), snapshot(always.p));
  assert.equal(snapshot(sometimes.p), snapshot(always.p));
  // บทเดินผ่านทุกท่าจริง (ไม่ใช่ยืนเฉยแล้วเท่ากันเพราะไม่มีอะไรเกิด)
  assert.equal(always.p.rig.mode, "idle");
  assert.ok(always.p.wx > 1000, "วาร์ปแล้ว");
});

test("เฟรมแรกที่กลับเข้าจอ: ภาพเท่าตัวที่วาดตลอด ทั้งตอนเดินเข้า หลังสกิล หลังม้วนและวาร์ป และตอนล้ม", { skip: !RIG_ON }, () => {
  const first = [40, 130, 170, 255, 270, 299];
  const always = run(() => true, first);
  // นอกจอก่อนแต่ละเฟรมแรก (12 เฟรมก่อนหน้า) แล้วโผล่ที่เฟรมนั้น
  const enter = run((i) => !first.some((f) => i < f && i >= f - 12), first);
  for (const f of first) {
    const a = always.painted.get(f)!;
    const b = enter.painted.get(f)!;
    assert.ok(a.length > 20, `เฟรม ${f} วาดจริง ${a.length} คำสั่ง`);
    assert.deepEqual(b, a, `เฟรม ${f}`);
  }
});

test("โครง V99g บน canvas เปล่า: หยุดหลังเดินสถานะและเตรียมชั้นชุด (เริ่มโหลดภาพเหมือนเดิม) ก่อนคำสั่งวาดแรก", () => {
  const draw = rigSource.slice(rigSource.indexOf("  draw(v: RigActor"), rigSource.indexOf("  /** ท่าที่กำลังเล่นคือสกิลที่ร่ายอยู่ไหม */"));
  const stop = draw.indexOf("if (isNullCanvas(ctx)) return;");
  assert.ok(stop > 0);
  // (ชั้นชุดอาจผ่าน cachedNoviceLayers ของภาพรองเท้าเก็บ claude/lighter-characters: ยังอยู่ก่อนจุดหยุด)
  for (const before of [/this\.phase = \(this\.phase \+ distance \/ STRIDE\) % 1/, /this\.foot =/, /this\.drawnBits = bits/, /(?:class|[nN]ovice)Layers\(outfitLayers\(/, /fittedHead\(/]) {
    const at = draw.search(before);
    assert.ok(at > 0 && at < stop, String(before));
  }
  const after = draw.slice(stop);
  assert.doesNotMatch(after, /this\.[a-zA-Z]+\s*=[^=]/, "หลังจุดหยุดไม่เปลี่ยนสถานะ");
  assert.ok(after.indexOf("orbit(false)") > 0 && after.indexOf("paintBody") > 0);
});

/** 30 คน: ตัวเราตรงกลาง 4 คนในจอ 25 คนนอกจอรอบด้าน (เกินขอบเผื่อ) */
test("30 คน 25 คนนอกจอ: วาด 5 (ตัวเรา + 4) · คนที่เท้าอยู่นอกจอแต่ตัวยื่นเข้ามายังวาด · ตัวเราวาดเสมอ · สกิลที่เล่นอยู่และแสงเลเวลอัปเอื้อมไกลกว่าตัว", () => {
  const view = { x: 1000, y: 800, width: 1366 / 1.5, height: 768 / 1.5 };
  const cx = toDemo(view.x + view.width / 2);
  const cy = toDemo(view.y + view.height / 2);
  const left = toDemo(view.x), right = toDemo(view.x + view.width), top = toDemo(view.y), bottom = toDemo(view.y + view.height);
  const players: Array<{ x: number; y: number; self?: boolean }> = [{ x: cx, y: cy, self: true }];
  players.push({ x: cx - 100, y: cy }, { x: cx + 100, y: cy + 40 }, { x: left - BODY_REACH.side + 1, y: cy }, { x: cx, y: bottom + BODY_REACH.up - 1 });
  for (let i = 0; i < 25; i++) {
    const side = i % 4;
    const d = 2 + i * 17;
    players.push(side === 0 ? { x: left - BODY_REACH.side - d, y: cy } : side === 1 ? { x: right + BODY_REACH.side + d, y: cy } : side === 2 ? { x: cx, y: top - BODY_REACH.down - d } : { x: cx, y: bottom + BODY_REACH.up + d });
  }
  assert.equal(players.length, 30);
  const out = (p: { x: number; y: number; self?: boolean }, extra: { levelUpAge?: number; strike?: boolean } = {}) =>
    outsideView(p.x, p.y, reachOf({ self: !!p.self, levelUpAge: extra.levelUpAge ?? 99, strike: !!extra.strike }), view);
  assert.equal(players.filter((p) => !out(p)).length, 5);
  assert.equal(out({ x: cx + 99999, y: cy, self: true }), false, "ตัวเราวาดเสมอ");
  // (G18.92) สกิลที่วาดกับตัวและแสงเลเวลอัป: ระยะเอื้อมยาวกว่าตัว แต่ไม่ใช่วาดเสมอ
  const nearRight = { x: right + BODY_REACH.side + 20, y: cy };
  assert.equal(out(nearRight), true, "ตัวไม่แตะจอ");
  assert.equal(out(nearRight, { strike: true }), false, "สกิลยื่นเข้าจอ");
  assert.equal(out({ x: right + STRIKE_REACH.side + 1, y: cy }, { strike: true }), true);
  assert.equal(out({ x: left - STRIKE_REACH.side + 1, y: cy }, { strike: true }), false);
  const below = { x: cx, y: bottom + BODY_REACH.up + 200 };
  assert.equal(out(below), true);
  assert.equal(out(below, { levelUpAge: LEVEL_UP_PAINT_S - 0.01 }), false, "แสงจากฟ้ายื่นเข้าจอ");
  assert.equal(out(below, { levelUpAge: LEVEL_UP_PAINT_S + 0.01 }), true, "แสงหมดแล้ว");
  assert.equal(out({ x: cx, y: bottom + LEVEL_UP_REACH.up + 1 }, { levelUpAge: 0 }), true);
  assert.equal(out({ x: cx, y: top - LEVEL_UP_REACH.down - 1 }, { levelUpAge: 0 }), true);
  assert.equal(out(players[10]!, { strike: true, levelUpAge: 0 }), true, "ไกลเกินทุกระยะ");
  // ซูม 100% และ 150% ใช้ขอบเผื่อในหน่วยโลกเดียวกัน (ภาพตัวโตตามซูมพร้อมกล้อง)
  const wide = { ...view, width: 1366, height: 768 };
  assert.equal(outsideView(toDemo(wide.x + wide.width) + BODY_REACH.side - 1, cy, BODY_REACH, wide), false);
  assert.equal(outsideView(toDemo(wide.x + wide.width) + BODY_REACH.side + 1, cy, BODY_REACH, wide), true);
});

test("(G18.92) ระยะเอื้อมของสกิลและแสงเลเวลอัปครอบกรอบที่วัดได้พร้อมเผื่อ · ระยะรวมคิดไว้ก่อน (ไม่สร้างวัตถุทุกเฟรม)", () => {
  // กรอบมากสุดที่วาดจริง หน่วยเดโม: สกิลทุกท่าของนักรบและมือใหม่ (player-reach.mjs หมวด strike:*) · แสงเลเวลอัปตามรูปของ paintAscension
  const strike = { side: 177.1, up: 213, down: 53.8 };
  const light = { side: 110, up: 673, down: 110 };
  for (const [name, measured, state] of [["strike", strike, { strike: true, levelUpAge: 99 }], ["levelUp", light, { strike: false, levelUpAge: 0 }]] as const) {
    const reach = reachOf({ self: false, ...state })!;
    for (const key of ["side", "up", "down"] as const) assert.ok(reach[key] >= measured[key] * 1.04 + 5, `${name} ${key} ${reach[key]} ครอบ ${measured[key]}`);
  }
  for (const state of [{ strike: true, levelUpAge: 99 }, { strike: false, levelUpAge: 0 }, { strike: true, levelUpAge: 0 }, { strike: false, levelUpAge: 99 }]) {
    assert.equal(reachOf({ self: false, ...state }), reachOf({ self: false, ...state }));
    const r = reachOf({ self: false, ...state })!;
    for (const key of ["side", "up", "down"] as const) assert.ok(r[key] >= BODY_REACH[key], "ไม่เล็กกว่าตัว");
  }
  assert.equal(reachOf({ self: false, strike: false, levelUpAge: 99 }), BODY_REACH);
});

test("ป้ายชื่อ: คัดด้วยกรอบป้ายเอง (ยกแล้ว) เผื่อขอบ · แตะกล้องนิดเดียวยังวาด", () => {
  const view = { x: 0, y: 0, width: toWorld(1000), height: toWorld(600) };
  const box = { x: -60, top: 100, width: 100, height: 40 };
  assert.equal(boxOutside(box, 5, view), true);
  assert.equal(boxOutside({ ...box, x: -54 }, 5, view), false);
  assert.equal(boxOutside({ ...box, x: 500, top: -46 }, 5, view), true);
  assert.equal(boxOutside({ ...box, x: 500, top: -44 }, 5, view), false);
});

test("ต่อสายใน world.ts: คัดครั้งเดียวต่อเฟรม · เงา รอยดาบ ตัว ข้ามการวาด · ตัวที่ข้ามยังเรียก drawWarrior กับ canvas เปล่า · ป้ายคิดตำแหน่งก่อนคัด", () => {
  assert.match(world, /const hidden = this\.playersOutside\(view, now\);/);
  assert.match(world, /if \(hidden\.has\(p\)\) continue;\r?\n\s+if \(p\.isSelf\) \{\r?\n\s+ellipse/);
  assert.match(world, /if \(p\.samples\.length && !hidden\.has\(p\)\) paintBlade\(/);
  assert.match(world, /if \(hidden\.has\(p\)\) this\.drawWarrior\(NULL_CTX, img, p, now, rigCalm\); else actors\.push\(\{ y: p\.y, draw: \(\) => \{/);
  const plates = world.slice(world.indexOf("  private drawNameplates("), world.indexOf("  /** ขนาดและตำแหน่งป้ายมอน"));
  assert.ok(plates.indexOf("this.plateLiftOf.set(p, lift)") < plates.indexOf("boxOutside("), "ตำแหน่งป้ายคิดก่อนคัด");
  assert.ok(plates.indexOf("stackPlates(") < plates.indexOf("boxOutside("), "การหลบกันใช้ทุกคน");
  assert.match(plates, /if \(box && !p\.isSelf && this\.cullPlayers && boxOutside\(/);
  // สวิตช์วัดเวลา (?cull=0 · world.cullPlayers): ปิด = ไม่มีใครถูกข้าม · ค่าตั้งต้นเปิด
  assert.match(world, /cullPlayers = typeof location === "undefined" \|\| new URLSearchParams\(location\.search\)\.get\("cull"\) !== "0";/);
  assert.match(world, /const out = new Set<WarriorView>\(\);\r?\n\s+if \(this\.cullPlayers\) for \(const p of this\.players\.values\(\)\) \{/);
  // ตัวเลือกคนที่ข้าม: ตัวเราวาดเสมอ (reachOf) · แสงเลเวลอัปนับเหมือน drawLevelUp
  assert.match(world, /reachOf\(\{ self: p\.isSelf, levelUpAge: now - p\.levelUpAt \+ SKY_START, strike: p\.rig\.strikeLive\(now\) \}\)/);
  // (G18.92) แสงเลเวลอัปของคนนอกจอ: ตัววาดชุด loot ผูกกับ canvas ของโลก ต้องข้ามก่อนเรียก (ไม่วาดลงจอจริงผิดที่)
  assert.match(world, /if \(t > 1\.5\) return;\r?\n[^\n]*\r?\n\s+if \(isNullCanvas\(ctx\)\) return;\r?\n\s+const \{ glow, star, poly, label \} = this\.loot;/);
});
