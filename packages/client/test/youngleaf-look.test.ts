// ตัวกลางท่ามอนทุ่งใบอ่อน (G6.23) · ข้อมูลตรง Codex · จังหวะท่าจากเวลาเซิร์ฟเวอร์ · โล่แตก/สตัน/กลับเข้าฉาก
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { BURST_DONE_S, RigClock, RIG_MS, YOUNGLEAF_KEYS, YOUNGLEAF_LOOKS, lookFlip, lookScale, splitDamage, stunMsOf, youngleafKey } from "../src/art/world/youngleaf-look.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));

test("ความสูงเทียบ Warrior ตรง data/Monster/<key>.json (V2 เจ้าของยืนยัน) · ช่องและตัววาดตรง paint.mjs", () => {
  for (const key of YOUNGLEAF_KEYS) {
    const j = JSON.parse(readFileSync(`${root}data/Monster/${key}.json`, "utf8")) as { design: { visual: { heightVsWarrior: number; scaleVersion: number } } };
    assert.equal(j.design.visual.scaleVersion, 2, key);
    assert.equal(YOUNGLEAF_LOOKS[key].heightVsWarrior, j.design.visual.heightVsWarrior, key);
  }
  const paint = readFileSync(`${root}previews/youngleaf-hunt/paint.mjs`, "utf8");
  assert.ok(paint.includes("const rigs=[glade,glade,forest,shell,shell,forest]"));
  assert.ok(paint.includes(`const anchors=${JSON.stringify(YOUNGLEAF_KEYS.map((k) => YOUNGLEAF_LOOKS[k].anchor))}`));
});

test("รหัสชนิดในเกม → รหัส Codex (codexKey ของทีม ข) · ครบทั้ง 6 ชนิดในห้องทุ่ง · สตันตามโล่ของชนิด", () => {
  assert.deepEqual(FIELD_MONSTER_TYPE_IDS.map(youngleafKey), [...YOUNGLEAF_KEYS]);
  assert.equal(youngleafKey("slime.leaf"), "leaf-slime");
  assert.equal(youngleafKey("puffcap.sleepy"), "puffcap");
  for (const id of FIELD_MONSTER_TYPE_IDS) assert.equal(stunMsOf(id), MONSTER_TYPES[id]?.shield?.stunMs, id);
  assert.equal(stunMsOf("bun.sprout"), 950);
  assert.equal(stunMsOf("no.such"), 1150);
  assert.equal(youngleafKey("puffcap"), "puffcap");
  assert.equal(youngleafKey("monster.rookie-goblin"), "rookie-goblin");
  assert.equal(youngleafKey("youngleaf.pebble-crab"), "pebble-crab");
  assert.equal(youngleafKey("slime.fire"), undefined);
  assert.equal(youngleafKey(""), undefined);
});

test("ขนาดตามความสูง Warrior จริง · หันซ้าย/ขวา", () => {
  const goblin = YOUNGLEAF_LOOKS["rookie-goblin"];
  assert.equal(lookScale(goblin, 144) * goblin.anchor[2], 144 * 0.75);
  const slime = YOUNGLEAF_LOOKS["leaf-slime"];
  assert.equal(lookFlip(slime, 0), true, "ภาพสไลม์หันซ้าย หันขวาต้องกลับ");
  assert.equal(lookFlip(slime, Math.PI), false);
  const crab = YOUNGLEAF_LOOKS["pebble-crab"];
  assert.equal(lookFlip(crab, 0), false, "ภาพปูหันขวาอยู่แล้ว");
  assert.equal(lookFlip(crab, Math.PI), true);
});

test("ท่าตีจาก ActionEvent: ง้าง → พุ่งก่อนจังหวะโดน 116 ms → ตามน้ำหนัก → พัก → ยืน", () => {
  const c = new RigClock(1150);
  c.onState(0, { mode: "idle", hp: 10 }, false);
  assert.equal(c.pose(10)[0], "idle");
  c.onAction("a1", 1000, 1700);
  assert.deepEqual(c.pose(1000), ["windup", 0]);
  const [s1, u1] = c.pose(1000 + (700 - RIG_MS.strike) / 2);
  assert.equal(s1, "windup");
  assert.ok(Math.abs(u1 - 0.5) < 1e-9);
  assert.equal(c.pose(1650)[0], "attack");
  assert.ok(c.pose(1650)[1] < 0.55);
  const after = c.pose(1700 + 50);
  assert.equal(after[0], "attack");
  assert.ok(after[1] > 0.55);
  assert.equal(c.pose(1700 + RIG_MS.follow + 10)[0], "recover");
  assert.equal(c.pose(1700 + RIG_MS.follow + RIG_MS.recover + 1)[0], "idle");
  assert.equal(c.cancelledAction, undefined, "ท่าที่ตีจบตามปกติไม่ถูกยกเลิก");
});

test("โล่แตกกลางท่าง้าง: ยกเลิกท่า (ซ่อนวงเตือน) · สตันถึง stunUntil · ส่วนระเบิดเล่นครั้งเดียว", () => {
  const c = new RigClock(1150);
  c.onAction("a2", 0, 800);
  c.pose(100);
  c.onHit(300, { broke: true, stunUntil: 1450 });
  assert.equal(c.cancelledAction, "a2");
  assert.ok(c.stunned(300));
  const s = c.stun(400)!;
  assert.ok(Math.abs(s.age - 0.1) < 1e-9, "เห็นจังหวะแตกเอง = เล่นตั้งแต่ต้น");
  assert.equal(s.duration, 1.15);
  assert.equal(s.leftMs, 1050);
  assert.notEqual(c.pose(800)[0], "attack", "ท่าที่ถูกยกเลิกไม่ตีต่อ");
  c.onState(500, { mode: "stunned", stunUntil: 1450, hp: 5 }, false);
  assert.ok(Math.abs(c.stun(500)!.age - 0.2) < 1e-9, "สถานะซ้ำไม่เริ่มใหม่");
  assert.equal(c.stunned(1450), false);
  c.onState(1500, { mode: "idle", stunUntil: 0, hp: 5 }, false);
  assert.equal(c.stun(1500), undefined);
});

test("กลับเข้าฉากกลางสตัน: ท่าสตันเล่นต่อจาก stunUntil ไม่ระเบิดซ้ำ", () => {
  const c = new RigClock(1150);
  c.onState(5000, { mode: "stunned", stunUntil: 5600, hp: 9 }, false);
  const s = c.stun(5000)!;
  assert.ok(Math.abs(s.u - 550 / 1150) < 1e-9, "ผ่านไปแล้ว 550 จาก 1150 ms (เวลาแตก = stunUntil - stunMs)");
  assert.ok(s.age >= BURST_DONE_S, "ข้ามส่วนระเบิด");
  assert.equal(s.leftMs, 600);
});

test("ตายแล้วเกิดใหม่: ท่าตาย 760 ms · เกิดใหม่ล้างสตันและท่าค้าง · โดนตีเล่นท่าสะดุ้ง", () => {
  const c = new RigClock(1150);
  c.onAction("a3", 0, 900);
  c.onHit(100, { killed: true });
  assert.deepEqual(c.pose(100 + RIG_MS.death / 2), ["death", 0.5]);
  assert.equal(c.stunned(200), false);
  c.onState(9000, { mode: "idle", hp: 120 }, false);
  assert.equal(c.pose(9001)[0], "idle");
  c.onHit(9100, {});
  assert.equal(c.pose(9150)[0], "hurt");
  c.onState(9400, { mode: "wander", hp: 120 }, true);
  assert.equal(c.pose(9450)[0], "move");
});

test("Bash ของทีม ก: interrupted ยกเลิกท่าง้าง · สตันไม่มี broke = ท่าสตันโดยไม่มีส่วนระเบิด", () => {
  const c = new RigClock(1150);
  c.onAction("a4", 0, 600);
  c.onHit(200, { interrupted: true, stunUntil: 1350 });
  assert.equal(c.cancelledAction, "a4");
  c.onState(200, { mode: "stunned", stunUntil: 1350, hp: 50 }, false);
  const s = c.stun(250)!;
  assert.ok(s.age >= BURST_DONE_S, "ไม่ใช่โล่แตก ไม่เล่นส่วนระเบิด");
  assert.notEqual(c.pose(600)[0], "attack");
});

test("เลขดาเมจแยกโล่/HP/โบนัส · ไม่มีช่องโล่ = ตัวเลขเดียว", () => {
  assert.deepEqual(splitDamage({ damage: 30 }), { shield: 0, hp: 30, bonusPct: 0 });
  assert.deepEqual(splitDamage({ damage: 30, absorbed: 12 }), { shield: 12, hp: 18, bonusPct: 0 });
  assert.deepEqual(splitDamage({ damage: 30, absorbed: 40, bonusPct: 35 }), { shield: 30, hp: 0, bonusPct: 35 });
});
