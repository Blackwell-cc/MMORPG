// ลูกทีม ก รอบ 20 (T12): ตัวเตรียมภาพสกิล Q วาดของสกิลครบทุกชิ้นด้วยตัววาดจริง และไม่พังเมื่อไม่มี DOM
import { test } from "node:test";
import assert from "node:assert/strict";
import { skillWarmSteps, skillWarmStat, warmSkillFx, WARM_CANVAS } from "../src/art/skill-warmup.ts";
import type { WorldImages } from "../src/art/world/assets.ts";
import { ATTACK } from "../src/art/world/codex/painters.js";
import { UNIT } from "../src/art/world/units.ts";

/** ctx ปลอม: จดชื่อคำสั่งวาดที่ถูกเรียก (พร้อมอาร์กิวเมนต์แรกของ drawImage) */
function fakeCtx() {
  const calls: string[] = [];
  const images: unknown[] = [];
  const store: Record<string, unknown> = { globalAlpha: 1, lineWidth: 1 };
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

test("มีภาพ: เพิ่มขั้นภาพท่าดาบกวาด วาดทุกเฟรมของท่า", () => {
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
