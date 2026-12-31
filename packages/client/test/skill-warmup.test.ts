// ลูกทีม ก รอบ 20 (T12): ตัวเตรียมภาพสกิล Q วาดของสกิลครบทุกชิ้นด้วยตัววาดจริง และไม่พังเมื่อไม่มี DOM
import { test } from "node:test";
import assert from "node:assert/strict";
import { skillWarmSteps, skillWarmStat, strikeLightTimes, warmSkillFx, WARM_CANVAS } from "../src/art/skill-warmup.ts";
import { STRIKES } from "../src/art/world/warrior-strikes.ts";
import { WARRIOR_GUARD, WARRIOR_RALLY } from "@upclass/shared/data/warrior.ts";
import type { WorldImages } from "../src/art/world/assets.ts";
import { ATTACK } from "../src/art/world/codex/painters.js";
import { UNIT } from "../src/art/world/units.ts";
import { NOVICE_PARTS, setNoviceParts } from "../src/art/world/novice-outfit.mjs";
import { RIG_ON } from "../src/art/world/warrior-rig.ts";

// Node ไม่มี Path2D (ชุดของ Warrior V99g ใช้) · แทนด้วยตัวจดคำสั่งที่ไม่วาดอะไร
globalThis.Path2D ??= class { moveTo() {} lineTo() {} bezierCurveTo() {} quadraticCurveTo() {} arc() {} ellipse() {} closePath() {} rect() {} addPath() {} } as unknown as typeof Path2D;

/** ctx ปลอม: จดชื่อคำสั่งวาดที่ถูกเรียก (พร้อมอาร์กิวเมนต์แรกของ drawImage) */
function fakeCtx() {
  const calls: string[] = [];
  const images: unknown[] = [];
  // (G18.118) ตัวสะดุ้งตัดกรอบวาดตาม matrix ตอนนี้ (filter-plate.ts clipLayers)
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1, canvas: { width: WARM_CANVAS, height: WARM_CANVAS }, getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) };
  const gradient = { addColorStop() {} };
  const ctx = new Proxy(store, {
    get(target, key: string) {
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        calls.push(key);
        if (key === "drawImage") images.push(args[0]);
        if (key.startsWith("create")) return gradient;
        if (key === "measureText") return { width: 10 };
        return undefined;
      };
    },
    set(target, key: string, value) {
      target[key] = value;
      return true;
    },
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, images };
}

const fakeImages = (): WorldImages => {
  const im = (name: string) => ({ name, width: 1696, height: 2048, naturalWidth: 1696, complete: true });
  return new Proxy({} as Record<string, unknown>, { get: (_t, k: string) => im(k) }) as unknown as WorldImages;
};

const NOW = 1000;
const C = WARM_CANVAS / 2 / UNIT;

test("ไม่มีภาพ: เตรียม 3 ขั้น (ชาร์จ รอยดาบ ตอนโดน) ทุกขั้นวาดได้ไม่พัง", () => {
  const steps = skillWarmSteps(undefined, C, C, false);
  assert.deepEqual(
    steps.map((s) => s.name),
    ["charge", "blade", "contact"],
  );
  for (const s of steps) {
    const { ctx, calls } = fakeCtx();
    s.draw(ctx, NOW);
    assert.ok(calls.length > 20, `${s.name} ต้องวาดจริง (เรียก ${calls.length} คำสั่ง)`);
  }
});

test("ชาร์จ: ตราพื้นมีไล่สีวงกลม เส้นประ และแสงปลายดาบ", () => {
  const [charge] = skillWarmSteps(undefined, C, C, false);
  const { ctx, calls } = fakeCtx();
  charge!.draw(ctx, NOW);
  assert.ok(calls.includes("createRadialGradient"), "ไล่สีวงกลมของตราพื้น/แสง");
  assert.ok(calls.includes("setLineDash"), "เส้นประของตราพื้น");
  assert.ok(calls.filter((c) => c === "stroke").length >= 6, "เส้นตราและแสงปลายดาบ");
});

test("รอยดาบ: ไล่สีเส้นตรงของรอยกว้าง + คมดาบ", () => {
  const [, blade] = skillWarmSteps(undefined, C, C, false);
  const { ctx, calls } = fakeCtx();
  blade!.draw(ctx, NOW);
  assert.ok(calls.includes("createLinearGradient"), "รอยดาบไล่สี");
  assert.ok(calls.includes("fill") && calls.includes("stroke"));
});

test("ตอนโดน: คลื่นดาบ (เส้นโค้งหลายชั้น) รอยแตก และควันไล่สีวงกลม", () => {
  const [, , contact] = skillWarmSteps(undefined, C, C, false);
  const { ctx, calls } = fakeCtx();
  contact!.draw(ctx, NOW);
  assert.ok(calls.filter((c) => c === "stroke").length > 100, "คลื่นดาบวาดเส้นสั้นหลายร้อยเส้น");
  assert.ok(calls.includes("createRadialGradient"), "แสงหัวคลื่นและควัน");
  assert.ok(calls.filter((c) => c === "fill").length > 10, "รอยแตกและประกาย");
});

test("มีภาพ (Warrior V99g ค่าเริ่ม): เพิ่มขั้นวงเวท ท่าเหวี่ยง คลื่นและรอยร้าว ด้วยตัววาดของโครง", { skip: !RIG_ON }, () => {
  const images = fakeImages();
  setNoviceParts(Object.fromEntries(NOVICE_PARTS.map(name => [name, images[name as keyof WorldImages]])));
  const steps = skillWarmSteps(images, C, C, false);
  assert.deepEqual(
    steps.map((s) => s.name),
    ["charge", "blade", "contact", "rig-cast", "rig-swing", "rig-roll", "rig-sweep", "rig-thrust", "rig-bash", "rig-cleave", "rig-guard", "rig-rally", "rig-storm", "rig-quake", "rig-valor", "rig-ward", "rig-hurt", "novice-slash", "novice-push", "novice-breath"],
  );
  const [cast, swing, roll, sweep] = steps.slice(3).map((s) => {
    const f = fakeCtx();
    s.draw(f.ctx, NOW);
    return f;
  });
  assert.ok(cast!.calls.includes("createRadialGradient") || cast!.calls.includes("arc"), "วงเวทที่เท้า");
  const names = new Set(swing!.images.map((i) => (i as { name: string }).name));
  assert.ok(names.has("torsoWorn") && names.has("idle"), "Novice B and the idle face");
  assert.ok(names.has("handRelaxRight") && names.has("handRelaxLeft"), "no starter sword or shield");
  assert.ok(names.has("wolfShield"), "ชุดหมาป่าครามก็เตรียม");
  assert.ok(roll!.calls.filter((c) => c === "rotate").length >= 6 && roll!.images.length > 0, "ม้วนหน้า: ชุดหมุนหลายมุม ทั้งสองทิศ");
  assert.ok(sweep!.calls.filter((c) => c === "stroke" || c === "fill").length > 20, "คลื่นและรอยร้าววาดจริง");
});

test("มีภาพ (?warrior=old): เพิ่มขั้นภาพท่าดาบกวาด วาดทุกเฟรมของท่า", { skip: RIG_ON }, () => {
  const steps = skillWarmSteps(fakeImages(), C, C, false);
  assert.equal(steps.at(-1)?.name, "poses");
  const { ctx, images } = fakeCtx();
  steps.at(-1)!.draw(ctx, NOW);
  assert.ok(images.length >= ATTACK.sweep.poses.length, `วาดภาพ ${images.length} ครั้ง ท่ามี ${ATTACK.sweep.poses.length} เฟรม`);
  const names = new Set(images.map((i) => (i as { name: string }).name));
  assert.ok(names.has("combo") || names.has("between"), "ใช้ภาพท่าโจมตี");
});

test("โหมดสงบ (prefers-reduced-motion) ก็วาดได้ไม่พัง", () => {
  for (const s of skillWarmSteps(fakeImages(), C, C, true)) s.draw(fakeCtx().ctx, NOW);
});

test("ไม่มี DOM: ข้ามเงียบ ๆ ไม่พัง และเรียกซ้ำไม่ทำซ้ำ", () => {
  warmSkillFx(undefined, UNIT, false);
  assert.equal(skillWarmStat.skipped, "no-dom");
  skillWarmStat.skipped = "again?";
  warmSkillFx(undefined, UNIT, false);
  assert.equal(skillWarmStat.skipped, "again?", "ครั้งที่สองไม่ทำอะไร");
});

test("(G18.80 รอบ 2) แสงพื้นสกิล Warrior เตรียมหลายช่วง: Y คลื่นโตจนเกือบสุดช่วงแสง · B วงร่ายช่วงต้นถึงก่อนเปิดบัฟ", () => {
  const rally = STRIKES.get(WARRIOR_RALLY.moveId)!;
  const y = strikeLightTimes(rally);
  assert.ok(y.some((t) => t - rally.impact > 0.25 && t - rally.impact < 0.2 + 0.158 + 0.177), "Y: คลื่นลูกที่สองยังทึบเต็ม (pulse delay .158)");
  assert.ok(y.some((t) => t - rally.impact >= 0.5), "Y: คลื่นโตใหญ่");
  assert.ok(y.every((t) => t > 0 && t < rally.lightS), "อยู่ในช่วงที่แสงพื้นวาด");
  const guard = STRIKES.get(WARRIOR_GUARD.moveId)!;
  const b = strikeLightTimes(guard);
  assert.ok(b.filter((t) => t < guard.impact).length >= 3, "B: วงร่ายหลายขนาดก่อนเปิดบัฟ");
  for (const def of STRIKES.values()) {
    const ts = strikeLightTimes(def);
    assert.equal(new Set(ts).size, ts.length, def.id);
    assert.ok(ts.every((t) => Math.abs(t - (def.impact + 0.065)) > 0.01 && Math.abs(t - def.wind * 0.5) > 0.01), `${def.id}: ไม่ซ้ำเวลาที่วาดตัว`);
  }
});
