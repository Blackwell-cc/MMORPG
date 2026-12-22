// Warrior V99g ในเกม (G16.8 · แชมป์ 15 ธ.ค. 2026)
// 1) โมดูลของ Codex ในเกมยังเป็นไบต์ต้นฉบับ (บรรทัดหัว + ไบต์ตรงตาม SOURCE.json)
// 2) เวลาท่าในเกม (WarriorAction จากตารางท่ากลาง) → คีย์ภาพของโครง: เริ่มเหวี่ยง = swingAtMs โดน = atMs จบ = durationMs
//    ค้างตอนโดนไม่ยืดท่า · ดาบกวาดเป็นท่าฟันลง · ปลายดาบตามชิ้นที่สวม · ม้วนหน้าใช้เวลาของภาพท่าพุ่ง
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { makeAction } from "../src/art/world/warrior.ts";
import { TRACKER } from "../src/logic/warrior-look.ts";
import { shieldSocket } from "../src/art/world/codex/warrior-v99g/warrior-play-v101/motion.mjs";
import { RIG_ON, rollOf, sweepOrigin } from "../src/art/world/warrior-rig.ts";
import { motionMs, poseAt, socket, timing } from "../src/art/world/codex/warrior-v99g/warrior-play-v99f/poses.mjs";

const DIR = new URL("../src/art/world/codex/warrior-v99g/", import.meta.url);
const source = JSON.parse(readFileSync(new URL("SOURCE.json", DIR), "utf8"));
const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");

/**
 * (G18.56) ส่วนที่ Codex แก้ในโมดูลที่คัดมาเอง: G1.12 0b535e0b หัวจากหน้าสร้างตัวละคร (customHead) สองบรรทัด
 * ถอดสองบรรทัดนี้ออกแล้วต้องได้ไบต์ต้นฉบับใน SOURCE.json พอดี · แก้มือที่อื่นหรือแก้สองบรรทัดนี้ต่างไป = เทสต์ยังตก
 */
const CODEX_EDITS: Readonly<Record<string, ReadonlyArray<readonly [inGame: string, original: string]>>> = {
  "warrior-rig-v99b/wardrobe.mjs": [
    ["  if(img.customHead) pivot(c,rig.neck,()=>img.customHead.back(c));\n", ""],
    ["()=>img.customHead ? img.customHead.front(c) : head(c,img)", "()=>head(c,img)"],
  ],
};
const originalOf = (path: string, body: Buffer): Buffer => {
  let text = body.toString("utf8");
  const edits = CODEX_EDITS[path];
  if (!edits) return body;
  for (const [inGame, original] of edits) {
    assert.equal(text.split(inGame).length, 2, `${path}: ส่วนที่ Codex แก้ (G1.12) ต้องมีครั้งเดียว`);
    text = text.replace(inGame, () => original);
  }
  return Buffer.from(text, "utf8");
};

test("โมดูล V99g ในเกม = บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับที่ 5c24a01 และจุดยึด G7.72 กับหัว G1.12 ของ Codex (แก้มือไม่ได้)", () => {
  assert.equal(source.set, "warrior-v99g");
  assert.equal(source.source.commit, "5c24a0119067fab16954d1082f66c8ad7e55995f");
  assert.equal(source.manifestStatus, "approved");
  assert.equal(source.modules.length, 12);
  for (const m of source.modules as Array<{ path: string; bytes: number; sha256: string; commit?: string }>) {
    const raw = readFileSync(new URL(m.path, DIR));
    const nl = raw.indexOf(10);
    const head = raw.subarray(0, nl).toString("utf8");
    const revision = m.path === "warrior-play-v99f/poses.mjs" ? "40ec711c80d89d1152360992bf950a46719d4dbc" : source.source.commit;
    assert.equal(m.commit ?? source.source.commit, revision);
    assert.ok(head.startsWith("// คัดจาก previews/" + m.path + " @ " + revision.slice(0, 7) + " "), m.path);
    const body = originalOf(m.path, raw.subarray(nl + 1));
    assert.equal(body.length, m.bytes, m.path);
    assert.equal(sha256(body), m.sha256, `${m.path} ถูกแก้มือ (คัดใหม่ด้วย tools/sync-visual-v99g.mjs)`);
  }
  const rig = source.images.find((i: { served: string }) => i.served === "art/v99g/rig.png");
  assert.equal(sha256(readFileSync(new URL("../../../../../public/art/v99g/rig.png", DIR))), rig.sha256);
});

const basic = (i: number) => makeAction({ moveId: "warrior.basic", comboIndex: i, kind: "basic", angle: 0, startAt: 10, own: true })!;
const skill = (angle = 0) => makeAction({ moveId: WARRIOR_SKILL1.moveId, kind: "skill", angle, startAt: 10, own: true })!;

test("ค่าเริ่มวาดด้วยโครง และท่าในเกมมีโปรไฟล์ V99g", () => {
  assert.equal(RIG_ON, true);
  assert.ok(skill().visual);
});

test("เวลาท่า: เริ่มเหวี่ยง โดน จบ มาจากตารางท่ากลางทุกจังหวะคอมโบและดาบกวาด", () => {
  WARRIOR_BASIC_COMBO.forEach((move, i) => {
    const a = basic(i);
    assert.equal(a.combo, i);
    assert.deepEqual(timing(a), [move.beats[0]!.swingAtMs, move.beats[0]!.atMs, move.durationMs]);
  });
  assert.deepEqual(timing(skill()), [197, 258, 583]);
});

test("นาฬิกาท่า: ไม่มีโดน = เวลาจริง · ค้างตอนโดนหยุดที่จังหวะโดนแล้วไล่ทันจบท่าตรงเวลาเดิม", () => {
  const a = basic(2);
  const [s, h, end] = timing(a);
  assert.ok(Math.abs(motionMs(a, 10 + s / 1000) - s) < 1e-6);
  const hit = skill();
  hit.hitStopped = true;
  hit.holdUntil = 10 + (258 + 66) / 1000;
  assert.equal(Math.round(motionMs(hit, 10 + 0.3)), 258);
  assert.ok(Math.abs(motionMs(hit, 10 + 0.583) - 583) < 1e-6, "ไม่ยืดท่าเพราะค้างตอนโดน");
  assert.ok(end > h && h > s);
});

test("ดาบกวาด V99g: เริ่มและจบที่ท่ายืน · ยกเหนือไหล่ตอนเริ่มเหวี่ยง แล้วฟันลงต่ำตอนโดน", () => {
  const a = skill();
  assert.deepEqual(poseAt(a, 0), poseAt(a, 583));
  const up = socket(poseAt(a, 197), 0).tip;
  const down = socket(poseAt(a, 258), 0).tip;
  assert.ok(up[1] < down[1] - 100, `ปลายดาบตอนเริ่มเหวี่ยง (${up[1]}) ต้องสูงกว่าตอนโดน (${down[1]}) มาก`);
  // ไม่มีโปรไฟล์ V99g = ท่ากวาดขึ้นของ V99f ต่างกัน
  assert.notDeepEqual(poseAt(a, 258), poseAt({ ...a, visual: undefined }, 258));
});

test("ปลายดาบตามชิ้นที่สวม: ดาบหมาป่าครามยาวกว่า · คลื่นออกจากปลายดาบฝั่งที่หัน", () => {
  const a = skill();
  const rig = poseAt(a, 258);
  const len = (b: number) => {
    const { root, tip } = socket(rig, b);
    return Math.hypot(tip[0] - root[0], tip[1] - root[1]);
  };
  assert.ok(len(4) > len(0));
  assert.deepEqual(socket(rig, 15), socket(rig, 4), "ชิ้นอื่นไม่เปลี่ยนจุดติดแสง");
  const right = sweepOrigin(a, 0);
  const left = sweepOrigin(skill(Math.PI), 0);
  assert.equal(skill(Math.PI).facing, -1);
  assert.ok(right[0] > 0 && left[0] < 0);
  assert.ok(Math.abs(right[0] + left[0]) < 1e-9 && right[1] === left[1]);
  assert.notDeepEqual(sweepOrigin(a, 4), right, "เปลี่ยนดาบกลางท่า = จุดปล่อยคลื่นคิดใหม่จากชิ้นปัจจุบัน");
});

test("ม้วนหน้า: ช่วงเวลาภาพท่าพุ่ง 0..1 และทิศตามทางพุ่ง", () => {
  const fx = { startAt: 1000, moveS: 0.25, path: [{ x: 0 }, { x: -80 }] };
  assert.equal(rollOf(undefined, 1100), null);
  assert.equal(rollOf(fx, 999), null);
  assert.deepEqual(rollOf(fx, 1125), { u: 0.5, face: -1 });
  assert.equal(rollOf(fx, 1250), null);
  assert.equal(rollOf({ ...fx, path: [{ x: 5 }, { x: 5.5 }] }, 1100)?.face, 0);
});

test("G7.72 weapon and shield anchors follow the equipped wrist independently", () => {
  for (const action of [basic(0), basic(1), basic(2), skill(0)]) {
    for (const ms of [0, ...timing(action)]) {
      const rig = poseAt(action,ms);
      const bits = TRACKER.sword | TRACKER.shield;
      const h = rig.right.hand;
      const angle = (h.a - 7) * Math.PI / 180;
      const blade = socket(rig,bits);
      assert.ok(Math.hypot(blade.tip[0]-h.x-195*Math.cos(angle),blade.tip[1]-h.y-195*Math.sin(angle)) < 1e-6);
      assert.deepEqual(socket(rig,TRACKER.shield),socket(rig,0));
      assert.deepEqual(shieldSocket(rig,TRACKER.sword),shieldSocket(rig,0));
      const {rim,center,rx,ry} = shieldSocket(rig,bits);
      assert.deepEqual([rx,ry],[52,80]);
      assert.ok(Math.abs(Math.hypot(rim.x-center.x,rim.y-center.y)-52)<1e-6);
    }
  }
});
