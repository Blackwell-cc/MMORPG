// (G5.85 แชมป์ 25 ธ.ค.) เอฟเฟกต์สามท่าของมือใหม่: แผ่นภาพตรงกับตัววาด เวลาตรงจังหวะโดน ทุกทิศ เลือกจากอาชีพ และ Warrior ได้ภาพเดิม
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { NOVICE_SLASH_AREA, NOVICE_SLASH_MOVE } from "@upclass/shared/data/novice-skills.ts";
import { WARRIOR_BASH, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { WORLD_ART, type WorldArtName } from "../src/art/world/assets.ts";
import { NOVICE_BREATH_S, NOVICE_SHEETS, NOVICE_SLASH_LEAD_S, NOVICE_SLASH_S, paintNoviceBreath, paintNoviceSlash, type NoviceFxArt } from "../src/art/world/novice-fx.ts";
import { NOVICE_STRIKES, STRIKES, strikeOf } from "../src/art/world/warrior-strikes.ts";
import { makeAction, WarriorView } from "../src/art/world/warrior.ts";
import { RIG_ON, type RigArt } from "../src/art/world/warrior-rig.ts";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
const FX = [...new Set(Object.values(NOVICE_SHEETS).map((s) => s.art))];
const NOW = 1000;

/** ctx ปลอม: จดภาพ (ชื่อ ช่องต้นทาง) เส้นและไล่สี */
function fakeCtx() {
  const images: Array<{ name: string; sx: number; sy: number }> = [];
  const calls: string[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1 };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push(key === "scale" || key === "rotate" ? `${key} ${args.map((n) => (n as number).toFixed(2)).join(" ")}` : key);
        if (key === "drawImage") images.push({ name: (args[0] as { name: string }).name, sx: args[1] as number, sy: args[2] as number });
        return key.startsWith("create") ? { addColorStop() {} } : key === "measureText" ? { width: 10 } : undefined;
      };
    },
    set(target, key: string, value) { target[key] = value; return true; },
  });
  const fx = () => images.filter((i) => i.name?.startsWith?.("novice") && (FX as string[]).includes(i.name));
  return { ctx: ctx as unknown as CanvasRenderingContext2D, images, calls, fx };
}
const art = new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => ({ name: k, width: 1696, height: 2048, naturalWidth: 1696, complete: true }) }) as unknown as RigArt;

function caster(novice: boolean, moveId: string, sinceStart: number, angle = 0) {
  const p = new WarriorView("p", false);
  p.novice = novice;
  p.moveTo(500, 500, NOW - 5);
  const a = makeAction({ moveId, kind: "skill", angle, startAt: NOW - sinceStart, own: false })!;
  p.startAction(a);
  return { p, a };
}

test("แผ่นภาพ: ไฟล์จริงขนาดตรงกับช่องที่ตัววาดตัด ตรงกับตัวสร้างภาพ รวมไม่เกิน 400 KB มีใบอนุญาตแนบ", () => {
  const generator = fs.readFileSync(path.join(root, "../../tools/novice-fx/render.mjs"), "utf8");
  let bytes = 0;
  for (const s of Object.values(NOVICE_SHEETS)) {
    const { file, base } = WORLD_ART[s.art as WorldArtName] as { file: string; base?: string };
    assert.equal(base, "art", s.art);
    const b = fs.readFileSync(path.join(root, "public/art", file));
    bytes += b.length;
    assert.deepEqual([b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1], [s.cw * s.cols, s.ch * Math.ceil(s.frames / s.cols)], file);
    assert.ok(generator.includes(`box: [${s.box.join(", ")}]`), `${file} กรอบเดียวกับตัวสร้างภาพ`);
  }
  for (const f of fs.readdirSync(path.join(root, "public/art/novice-skills"))) bytes += fs.statSync(path.join(root, "public/art/novice-skills", f)).size;
  assert.ok(bytes < 400 * 1024, `${bytes} ไบต์`);
  const notice = read("public/art/novice-fx/NOTICE.txt");
  assert.match(notice, /pixelfx/i);
  assert.match(notice, /Copyright \(c\) 2026 Hugo Duprez/);
  assert.match(notice, /THE SOFTWARE IS PROVIDED "AS IS"/);
});

test("ฟันฉับ: เริ่มก่อนจังหวะโดนไม่เกินช่วงเหวี่ยงดาบ จบก่อนกดท่าใหม่ได้ · พัดครอบระยะที่เซิร์ฟเวอร์ตรวจ", () => {
  const beat = WARRIOR_SKILL1.beats[0]!;
  assert.ok(NOVICE_SLASH_LEAD_S * 1000 <= beat.atMs - beat.swingAtMs! + 1, "เสี้ยวไม่ออกก่อนดาบเหวี่ยง");
  assert.ok(beat.atMs + NOVICE_SLASH_S * 1000 < 1280);
  const [l, t, r, b] = NOVICE_SHEETS.slash.box;
  const side = NOVICE_SLASH_AREA.reach * Math.sin((NOVICE_SLASH_AREA.degrees / 2) * Math.PI / 180);
  assert.ok(r >= NOVICE_SLASH_AREA.reach && b >= side && t <= -side && l >= 0, "กรอบภาพถึงสุดระยะ");
  assert.match(fs.readFileSync(path.join(root, "../../tools/novice-fx/fx.mjs"), "utf8"), new RegExp(`SLASH = \\{ reach: ${NOVICE_SLASH_AREA.reach}, spread: ${NOVICE_SLASH_AREA.degrees},`), "ตัวสร้างภาพวาดเท่าพัดที่เซิร์ฟเวอร์ตัดสิน");
  for (const [age, drawn] of [[-0.07, 0], [-0.05, 1], [0, 1], [NOVICE_SLASH_S - 0.001, 1], [NOVICE_SLASH_S, 0]] as const) {
    const f = fakeCtx();
    paintNoviceSlash(f.ctx, art as NoviceFxArt, age, 0, 0, 0, false);
    assert.equal(f.images.length, drawn, `อายุ ${age}`);
  }
  assert.doesNotThrow(() => paintNoviceSlash(fakeCtx().ctx, undefined, 0, 0, 0, 0, false), "ยังไม่มีภาพ = ไม่วาด ไม่พัง");
});

test("ฟันฉับทุกทิศ: หมุนตามมุมท่า หันซ้ายพลิกให้ดาบปาดบนลงล่าง", () => {
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 + 0.1;
    const f = fakeCtx();
    paintNoviceSlash(f.ctx, art as NoviceFxArt, 0, 0, 0, angle, false);
    assert.ok(f.calls.includes(`rotate ${angle.toFixed(2)}`));
    assert.ok(f.calls.includes(`scale 1.00 ${Math.cos(angle) < 0 ? "-1.00" : "1.00"}`), `มุม ${angle}`);
  }
});

test("ท่าเดียวกันคนละอาชีพ: มือใหม่ได้แผ่นภาพใบไม้ Warrior ได้วงเวทและคลื่นไฟเดิม", { skip: !RIG_ON }, () => {
  const hit = WARRIOR_SKILL1.beats[0]!.atMs / 1000;
  const slash = (novice: boolean) => {
    const { p, a } = caster(novice, WARRIOR_SKILL1.moveId, hit + 0.05);
    p.rig.release(a, { x: p.wx, y: p.wy, angle: 0, radius: 320, spread: WARRIOR_SKILL1.spread! }, 0, NOW - 0.05);
    const f = fakeCtx();
    p.rig.paintGround(f.ctx, p as never, NOW, false, art);
    return f;
  };
  assert.deepEqual(slash(true).images.map((i) => i.name), ["noviceSlash"]);
  const warrior = slash(false);
  assert.equal(warrior.fx().length, 0);
  assert.ok(warrior.calls.filter((c) => c === "stroke" || c === "fill").length > 20, "คลื่นไฟและรอยร้าวเดิม");
  // ก่อนโดน: มือใหม่ไม่มีวงเวท มีเสี้ยวเฉพาะช่วงเหวี่ยง · ท่าถูกตัด = ไม่มีเสี้ยว
  const early = (sinceStart: number, cut = false) => {
    const { p } = caster(true, WARRIOR_SKILL1.moveId, sinceStart);
    if (cut) p.rig.cancelCast();
    const f = fakeCtx();
    p.rig.paintGround(f.ctx, p as never, NOW, false, art);
    return f;
  };
  assert.equal(early(0.1).calls.filter((c) => c === "stroke" || c === "fill" || c === "drawImage").length, 0);
  assert.equal(early(hit - 0.03).fx().length, 1);
  assert.equal(early(hit - 0.03, true).fx().length, 0);
});

test("โล่ผลัก: ท่า เวลา จุดชนเดิม เปลี่ยนเฉพาะแสง · เลือกจากอาชีพ", { skip: !RIG_ON }, () => {
  const bash = strikeOf(WARRIOR_BASH.moveId)!;
  const push = strikeOf(WARRIOR_BASH.moveId, true)!;
  assert.equal(STRIKES.get(WARRIOR_BASH.moveId), bash);
  assert.equal(NOVICE_STRIKES.get(WARRIOR_BASH.moveId), push);
  assert.notEqual(push.burst, bash.burst);
  for (const k of ["moveId", "id", "wind", "impact", "durationS", "cues"] as const) assert.deepEqual(push[k], bash[k], k);
  assert.equal(strikeOf("warrior.cleave", true), strikeOf("warrior.cleave"), "ท่าที่มือใหม่ไม่มี = ของเดิม");
  const front = (novice: boolean, landed: boolean) => {
    const { p } = caster(novice, WARRIOR_BASH.moveId, push.impact + 0.1);
    const run = p.rig.run!;
    run.setPath({ x: 500, y: 500, toX: 560, toY: 500 });
    run.touch();
    if (landed) run.addHit("m", 700, 500, NOW - 0.05, 1.23);
    p.rig.paintGround(fakeCtx().ctx, p as never, NOW, false, art); // ชั้นพื้นวาดก่อนเสมอ และตรึงจุดชนในโลก
    const f = fakeCtx();
    p.rig.paintFront(f.ctx, p as never, NOW, false, art);
    return f.fx().map((i) => i.name);
  };
  assert.deepEqual(front(true, true), ["noviceShield", "noviceShove"]);
  assert.deepEqual(front(true, false), ["noviceShield"], "ผลักลม: เห็นหน้าโล่ ไม่มีคลื่นกระแทก");
  assert.deepEqual(front(false, true), []);
});

test("พักหายใจลึก: ครึ่งหลังก่อนตัว ครึ่งหน้าทับตัว จบเอง · ลดการเคลื่อนไหว = ภาพนิ่งจาง", { skip: !RIG_ON }, () => {
  const p = new WarriorView("p", false);
  p.moveTo(500, 500, NOW - 5);
  p.rig.breathe(NOW - 0.4);
  const at = (now: number) => { const f = fakeCtx(); p.draw(f.ctx, art as never, { type: "idle" }, now, p.x, p.y, false); return f; };
  const f = at(NOW);
  const names = f.images.map((i) => i.name);
  assert.ok(names.indexOf("noviceBreathBack") === 0 && names.at(-1) === "noviceBreathFront", names.join());
  assert.equal(at(NOW - 0.4 + NOVICE_BREATH_S + 0.01).fx().length, 0);
  const calm = [0.3, 0.9].map((age) => { const c = fakeCtx(); paintNoviceBreath(c.ctx, art as NoviceFxArt, age, true, true); return c.images[0]!; });
  assert.deepEqual(calm[0], calm[1], "ภาพเดียวกันตลอด");
});

test("ต่อสายในเกม: อาชีพมาจากสถานะที่เซิร์ฟเวอร์ส่งให้ทุกคน ทั้งตัวเราและคนอื่น · พักหายใจเห็นทุกคน", () => {
  const scene = read("src/scenes/FieldScene.ts");
  // (G5.91) ผ่านหน้าตา look (lookOf อ่านสถานะ) ที่ค้างค่าเดิมไว้ระหว่างแสงเปลี่ยนอาชีพ
  assert.match(scene, /novice: !!p\.novice,/);
  assert.match(scene, /lookOf\(p, gearOfRemote\(p\)\)[\s\S]*?r\.sprite\.setNovice\?\.\(look\.novice\)/, "คนอื่น");
  assert.match(scene, /lookOf\(mine, undefined\)[\s\S]*?\bs\.setNovice\?\.\(look\.novice\)/, "ตัวเรา");
  assert.match(scene, /if \(e\.moveId === NOVICE_BREATH\) \{[^}]*playBreath\?\.\(e\.actorId/, "ก่อนแยกว่าเป็นของเรา");
  const world = read("src/art/world/world.ts");
  // (G5.89) ใบไม้ตัดสินจากท่าของผลโดนนั้นเอง (hit-cast.ts) ไม่ใช่ท่าที่ทำอยู่ตอนนี้
  assert.match(world, /const leaf = look\?\.effect === "leaf";/, "ประกายใบไม้เฉพาะสกิลของมือใหม่");
  assert.match(read("src/art/world/hit-cast.ts"), /effect: novice && cast\.skill \? "leaf" : cast\.kind/);
});

test("G5.110 ฟันฉับใช้พัดเล็กของตัวเอง ดาบกวาดของ Warrior ไม่เปลี่ยน", () => {
  const cast = (novice: boolean) => makeAction({ moveId: WARRIOR_SKILL1.moveId, kind: "skill", angle: 0, startAt: 1, own: false, novice })!;
  assert.equal(cast(true).move, NOVICE_SLASH_MOVE);
  assert.equal(cast(false).move, WARRIOR_SKILL1);
  assert.deepEqual([WARRIOR_SKILL1.beats[0]!.reach, Math.round(WARRIOR_SKILL1.spread! * 180 / Math.PI)], [320, 164]);
  assert.ok(NOVICE_SLASH_AREA.reach < 320 * 0.7 && NOVICE_SLASH_AREA.degrees < 164 * 0.7, "สั้นและแคบลงอย่างน้อย 30%");
  for (const k of ["durationMs", "cooldownMs", "moveId"] as const) assert.equal(NOVICE_SLASH_MOVE[k], WARRIOR_SKILL1[k], k);
  assert.match(read("src/art/world/world.ts"), /novice: view\.novice,/, "ท่าของทุกคนเลือกพัดจากอาชีพคนฟัน");
});
