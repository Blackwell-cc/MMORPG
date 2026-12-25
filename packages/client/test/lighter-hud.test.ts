// (G18.85 แชมป์ ทีม H) แถบลัดวาดใหม่เฉพาะช่องที่เปลี่ยน วงคูลดาวน์ราว 15 ครั้งต่อวินาที ตัวเลขและ "พร้อม" ตรงเฟรม
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cooldownFace, cooldownKey, ringSteps, type CooldownFace } from "../src/art/hud/hud-math.ts";
import { AUTO_REACH, devicePixels, hotbarChange, overlaps, ringRegion, slotFaceKeys, slotReach, SPRIG_REACH, type FaceKeys, type SlotShape } from "../src/art/hud/hotbar-redraw.ts";
import { slotBox } from "../src/art/hud/v34-layout.ts";

const FPS = 60;
const FRAME = 1000 / FPS;

/** กุญแจแบบเดิมก่อน G18.85: วงทีละ 2 องศา */
const oldKey = (f: CooldownFace): string => (f.active ? `${f.label}|${Math.round(f.fraction * 180)}` : "");

test("ring: about 15 steps a second, never more than the old 2° steps, ready the same frame", () => {
  assert.equal(ringSteps(410), 6);
  assert.equal(ringSteps(1280), 19);
  assert.equal(ringSteps(3000), 45);
  assert.equal(ringSteps(60_000), 180, "ไม่เกิน 2 องศาแบบเดิม");
  assert.equal(ringSteps(20), 1);
  for (const total of [410, 1280, 3000, 12_000, 30_000]) {
    let changesNew = 0, changesOld = 0, lastNew = "", lastOld = "";
    for (let t = 0; t <= total + 2 * FRAME; t += FRAME) {
      const face = cooldownFace(total - t, total);
      const k = cooldownKey(face), o = oldKey(face);
      if (k !== lastNew) changesNew++;
      if (o !== lastOld) changesOld++;
      lastNew = k;
      lastOld = o;
      // พร้อมแล้ว = "" ในเฟรมเดียวกันเสมอ
      assert.equal(k === "", total - t <= 0, `${total} ms ที่ ${t.toFixed(1)}`);
    }
    // ตัวเลขช่วงวินาทีสุดท้ายเปลี่ยนทุก 0.1 วินาที (ต้องตรง) จึงเผื่อ 10 ครั้ง
    const labels = total >= 1000 ? Math.ceil(total / 1000) + 10 : 0;
    assert.ok(changesNew <= Math.ceil((total / 1000) * 15) + labels + 2, `${total}: ${changesNew}`);
    assert.ok(changesNew <= changesOld, `${total}: ใหม่ ${changesNew} > เดิม ${changesOld}`);
  }
});

/**
 * การสู้จำลอง 20 วินาทีที่ 60 FPS แบบที่ฉากส่งจริงทุกเฟรม (hotbar-control update · potion-control updateSlots · FieldScene setCooldown basic/skill1 · refreshDash)
 * AUTO ใช้สกิลช่อง 1–4 ทันทีที่พร้อม ตีปกติต่อเนื่อง ยา 7 8 สองครั้ง วิ่งสามครั้ง
 */
function fight() {
  const SKILLS = [
    { key: "1", skillId: "novice.slash", cd: 1280 },
    { key: "2", skillId: "warrior.thrust", cd: 3000 },
    { key: "3", skillId: "warrior.bash", cd: 6000 },
    { key: "4", skillId: "warrior.cleave", cd: 12_000 },
  ];
  const POTIONS = [{ key: "7", itemTypeId: "potion.hp.small", cd: 10_000, uses: [2000, 13_000], count: 9 }, { key: "8", itemTypeId: "potion.mp.small", cd: 10_000, uses: [2500, 13_500], count: 5 }];
  const readyAt = new Map<string, number>(SKILLS.map((s) => [s.key, 0]));
  let basicReady = 0;
  const dashUses = [5000, 9000, 15_000];
  const frames: { t: number; skills: { key: string; skillId: string; dim: boolean; cooldown: CooldownFace }[]; items: { key: string; itemTypeId: string; count: number; dim: boolean; cooldown: CooldownFace }[]; basic: CooldownFace; skill1: CooldownFace; dash: CooldownFace }[] = [];
  for (let t = 0; t < 20_000; t += FRAME) {
    for (const s of SKILLS) if (t >= readyAt.get(s.key)!) readyAt.set(s.key, t + s.cd);
    if (t >= basicReady) basicReady = t + 410;
    const dashAt = [...dashUses].reverse().find((u) => u <= t);
    frames.push({
      t,
      skills: SKILLS.map((s) => ({ key: s.key, skillId: s.skillId, dim: false, cooldown: cooldownFace(readyAt.get(s.key)! - t, s.cd) })),
      items: POTIONS.map((p) => {
        const used = p.uses.filter((u) => u <= t);
        const last = used.at(-1);
        return { key: p.key, itemTypeId: p.itemTypeId, count: p.count - used.length, dim: false, cooldown: cooldownFace(last === undefined ? 0 : last + p.cd - t, p.cd) };
      }),
      basic: cooldownFace(basicReady - t, 410),
      skill1: cooldownFace(readyAt.get("1")! - t, 1280),
      dash: cooldownFace(dashAt === undefined ? 0 : dashAt + 2000 - t, 2000),
    });
  }
  return frames;
}

/** ช่องบนแถบ: วิ่ง คลิก และ 1–8 (แบบ SLOTS ใน art-hud) */
const ELEMENTS = ["dash", "basic", "1", "2", "3", "4", "5", "6", "7", "8"];

test("scripted fight: hotbar paints before and after, and the shown numbers never lag", () => {
  const frames = fight();
  // ---- เดิม: กุญแจรวมทั้งแถว (วงทีละ 2 องศา) และ setCooldown("skill1") ก็ทำให้วาดใหม่ทั้งแถบ ----
  let oldFull = 0;
  {
    let skillKey = "", itemKey = "", basic = "", skill1 = "", dash = "";
    for (const f of frames) {
      let dirty = false;
      const sk = f.skills.map((s) => `${s.key}|${s.skillId}|0|0|${oldKey(s.cooldown)}`).join(";");
      if (sk !== skillKey) (skillKey = sk), (dirty = true);
      const ik = f.items.map((i) => `${i.key}|${i.itemTypeId}|${i.count}|0|${oldKey(i.cooldown)}`).join(";");
      if (ik !== itemKey) (itemKey = ik), (dirty = true);
      if (oldKey(f.basic) !== basic) (basic = oldKey(f.basic)), (dirty = true);
      if (oldKey(f.skill1) !== skill1) (skill1 = oldKey(f.skill1)), (dirty = true);
      if (oldKey(f.dash) !== dash) (dash = oldKey(f.dash)), (dirty = true);
      if (dirty) oldFull++;
    }
  }
  const oldPaints = oldFull * ELEMENTS.length;
  // ---- ใหม่: แบบเดียวกับ art-hud (slotFaceKeys + hotbarChange · basic/dash เฉพาะช่อง · skill1 ไม่ได้วาดบนแถบ) ----
  let full = 0, partialPaints = 0;
  const shown = new Map<string, CooldownFace>();
  const paintsPerSecond = new Map<string, number[]>();
  let skillKeys: FaceKeys | undefined, itemKeys: FaceKeys | undefined, basic = "", dash = "";
  for (const f of frames) {
    const exact = new Map<string, CooldownFace>([["dash", f.dash], ["basic", f.basic], ...f.skills.map((s) => [s.key, s.cooldown] as const), ...f.items.map((i) => [i.key, i.cooldown] as const)]);
    let all = false;
    const some = new Set<string>();
    const sk = slotFaceKeys(f.skills, (s) => `${s.key}|${s.skillId}|0|${s.dim ? 1 : 0}`);
    const sc = hotbarChange(skillKeys, sk);
    if (sc !== "same") (skillKeys = sk), sc === "full" ? (all = true) : sc.forEach((k) => some.add(k));
    const ik = slotFaceKeys(f.items, (i) => `${i.key}|${i.itemTypeId}|${i.count}|${i.dim ? 1 : 0}`);
    const ic = hotbarChange(itemKeys, ik);
    if (ic !== "same") (itemKeys = ik), ic === "full" ? (all = true) : ic.forEach((k) => some.add(k));
    if (cooldownKey(f.basic) !== basic) (basic = cooldownKey(f.basic)), some.add("basic");
    if (cooldownKey(f.dash) !== dash) (dash = cooldownKey(f.dash)), some.add("dash");
    const painted = all ? ELEMENTS : [...some];
    if (all) full++;
    else partialPaints += painted.length;
    for (const k of painted) {
      if (exact.has(k)) shown.set(k, exact.get(k)!);
      const sec = Math.floor(f.t / 1000);
      const list = paintsPerSecond.get(k) ?? paintsPerSecond.set(k, []).get(k)!;
      list[sec] = (list[sec] ?? 0) + 1;
    }
    // สิ่งที่ผู้เล่นเห็นต้องตรงกับที่ทำได้จริงทุกเฟรม: ตัวเลขเดียวกัน และพร้อม/ยังไม่พร้อมเหมือนกัน
    for (const [k, face] of exact) {
      const s = shown.get(k);
      assert.ok(s, `${k} ยังไม่เคยวาด`);
      assert.equal(s.active, face.active, `${k} ที่ ${f.t.toFixed(0)} ms: พร้อม/ไม่พร้อมไม่ตรง`);
      assert.equal(s.label, face.label, `${k} ที่ ${f.t.toFixed(0)} ms: ตัวเลข ${s.label} แต่จริง ${face.label}`);
    }
  }
  const newPaints = full * ELEMENTS.length + partialPaints;
  console.log(`# การสู้จำลอง 20 วิ 60 FPS: เดิมวาดทั้งแถบ ${oldFull} ครั้ง = ${oldPaints} ช่อง · ใหม่วาดทั้งแถบ ${full} ครั้ง + เฉพาะช่อง ${partialPaints} = ${newPaints} ช่อง (${Math.round((newPaints / oldPaints) * 100)}%)`);
  assert.equal(full, 1 + 4, "วาดทั้งแถบครั้งแรก + ทุกครั้งที่จำนวนยาเปลี่ยน (ดื่ม 4 ครั้ง) เท่านั้น");
  assert.ok(oldFull > 1100, `เดิมวาดเกือบทุกเฟรม: ${oldFull}/${frames.length}`);
  assert.ok(newPaints <= oldPaints * 0.2, `${newPaints} / ${oldPaints}`);
  // วงของแต่ละช่องขยับไม่เกินราว 15 ครั้งต่อวินาที (+10 ครั้งของตัวเลขทศนิยมในวินาทีสุดท้าย)
  for (const [k, list] of paintsPerSecond) for (const [sec, n] of list.entries()) if (n) assert.ok(n <= 26, `${k} วินาทีที่ ${sec}: ${n}`);
});

test("faces: a new skill, a count change or a dimmed slot repaints the whole bar; ring changes only that slot", () => {
  const look = (f: { key: string; id: string; dim?: boolean }) => `${f.key}|${f.id}|${f.dim ? 1 : 0}`;
  const a = slotFaceKeys([{ key: "1", id: "s", cooldown: cooldownFace(1000, 3000) }, { key: "2", id: "t" }], look);
  assert.equal(hotbarChange(undefined, a), "full");
  assert.equal(hotbarChange(a, slotFaceKeys([{ key: "1", id: "s", cooldown: cooldownFace(999, 3000) }, { key: "2", id: "t" }], look)), "same");
  assert.deepEqual(hotbarChange(a, slotFaceKeys([{ key: "1", id: "s", cooldown: cooldownFace(500, 3000) }, { key: "2", id: "t" }], look)), ["1"]);
  assert.deepEqual(hotbarChange(a, slotFaceKeys([{ key: "1", id: "s", cooldown: cooldownFace(0, 3000) }, { key: "2", id: "t" }], look)), ["1"], "พร้อมแล้ว = วาดช่องนั้นทันที");
  assert.equal(hotbarChange(a, slotFaceKeys([{ key: "1", id: "x", cooldown: cooldownFace(1000, 3000) }, { key: "2", id: "t" }], look)), "full");
  assert.equal(hotbarChange(a, slotFaceKeys([{ key: "1", id: "s", cooldown: cooldownFace(1000, 3000) }], look)), "full", "ช่องหายไป");
  assert.equal(hotbarChange(a, slotFaceKeys([{ key: "1", id: "s", dim: true, cooldown: cooldownFace(1000, 3000) }, { key: "2", id: "t" }], look)), "full");
  const dim = slotFaceKeys([{ key: "1", id: "s", dim: true, cooldown: cooldownFace(1000, 3000) }], look);
  assert.equal(hotbarChange(dim, slotFaceKeys([{ key: "1", id: "s", dim: true, cooldown: cooldownFace(200, 3000) }], look)), "same", "ช่องจางไม่วาดวง");
});

test("regions: a ring tick repaints only its own slot, plus the leaves over slot 1; device pixels are whole", () => {
  // แบบ SLOTS ใน art-hud: กล่อง Shift / คลิก (ACTION_BOX 548, 893 → ช่อง x 553 + 117i, y 897, 115 × 48) แล้วช่อง 1–8
  const shapes: SlotShape[] = [
    { kind: "dash", box: { x: 553, y: 897, w: 115, h: 48 } },
    { kind: "basic", box: { x: 670, y: 897, w: 115, h: 48 } },
    ...Array.from({ length: 8 }, (_, i): SlotShape => ({ kind: "slot", box: slotBox(i) })),
  ];
  shapes.forEach((d, i) => {
    const r = ringRegion(d);
    const icon = d.kind === "slot" ? { x: d.box.x, y: d.box.y, w: 68, h: 68 } : { x: d.box.x, y: d.box.y + 2, w: 44, h: 44 };
    assert.ok(r.x < icon.x && r.y < icon.y && r.x + r.w > icon.x + icon.w && r.y + r.h > icon.y + icon.h, `${i}: วงอยู่ในกรอบ`);
    const touched = shapes.filter((o) => overlaps(slotReach(o), r)).map((o) => shapes.indexOf(o));
    if (d.kind === "slot") assert.deepEqual(touched, [i], `ช่อง ${i - 1}: ไม่ต้องวาดช่องข้าง ๆ`);
    assert.equal(overlaps(AUTO_REACH, r), false, `${i}: ไม่แตะ AUTO`);
    assert.equal(overlaps(SPRIG_REACH, r), i === 2, `${i}: ช่อใบไม้ทับเฉพาะช่อง 1`);
  });
  const frame = { x: 540, y: 883, w: 850, h: 182 };
  for (const px of [0.85, 1.275, 1.5, 2.55]) {
    const size = { width: Math.ceil(frame.w * px), height: Math.ceil(frame.h * px) };
    for (const d of shapes) {
      const r = ringRegion(d);
      const p = devicePixels(r, frame, px, size);
      for (const v of [p.x, p.y, p.w, p.h]) assert.ok(Number.isInteger(v));
      assert.ok(p.x <= (r.x - frame.x) * px && p.x + p.w >= (r.x + r.w - frame.x) * px, "ขยายออก ไม่ตัดขอบวง");
      assert.ok(p.y <= (r.y - frame.y) * px && p.y + p.h >= (r.y + r.h - frame.y) * px);
    }
  }
});

test("art-hud uses the planner: skill1 cooldown no longer repaints the bar, partial paints go through one clipped region", () => {
  const src = fs.readFileSync(new URL("../src/art/hud/art-hud.ts", import.meta.url), "utf8");
  const setCooldown = src.slice(src.indexOf("  setCooldown(slot: HotbarSlot"), src.indexOf("  setItemSlots("));
  assert.match(setCooldown, /slot === "basic"/);
  assert.doesNotMatch(setCooldown.replace(/\/\/.*$/gm, ""), /this\.hotbarDirty = true/, "คูลดาวน์ skill1 ไม่ได้วาดบนแถบ (ช่องสกิลใช้ setSkillSlots)");
  assert.match(src, /slotFaceKeys\(faces/);
  assert.match(src, /hotbarChange\(this\.skillKeys/);
  assert.match(src, /hotbarChange\(this\.itemKeys/);
  assert.match(src, /beginRegion\(/);
  assert.match(src, /hotbarDraws/);
});
