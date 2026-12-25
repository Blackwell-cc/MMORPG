// (G18.70 แชมป์ ทีม H 25 ธ.ค. 2026) เครื่องมือวัดโหลดหลังมอนเป็นฝูง: บอทใช้ AUTO ของเกม (tools/load/auto-bot.mts)
// แผน map=a+b+c auto=on build=old ของ compare.mts และโฟลเดอร์รุ่นเก่าของ old-build.mts · ไม่เปิดเซิร์ฟเวอร์ ไม่เขียนไฟล์ทดสอบนอกโฟลเดอร์ชั่วคราว
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FIELD_MONSTER_TYPE_IDS } from "@upclass/shared/data/slime.ts";

const repo = fileURLToPath(new URL("../../../../", import.meta.url));
// auto-bot.mts ใช้โค้ด AUTO ของไคลเอนต์ (ต้องมี DOM): โหลดด้วยทางที่ tsc ของเซิร์ฟเวอร์ไม่ตามไป · ตรวจชนิดด้วย tsconfig ของไคลเอนต์
const AUTO_BOT = "../../../../tools/load/auto-bot.mts";
const TYPE = FIELD_MONSTER_TYPE_IDS[0]!;
const mob = (id: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({ id, typeId: TYPE, x, y, hp: 50, maxHp: 50, shield: 0, shieldMax: 0, mode: "idle", ...extra });
const drop = (id: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({ id, itemTypeId: "x", x, y, priorityOwnerId: "", priorityUntil: 0, priorityParty: "", personal: false, ...extra });

test("auto-bot.mts: AUTO ของเกม · ฟันฉับเมื่อมานาพอและคูลดาวน์ครบ ไม่งั้นตีธรรมดา · เดินเข้าหา · ไม่แย่งมอนที่คนอื่นตีอยู่ · เก็บของ · ส่งพื้นที่เฉพาะห้องส่งมอนใกล้", async () => {
  const { AutoPilot, AUTO_SKILLS }: any = await import(AUTO_BOT);
  type Act = { kind: string; target?: { id: string }; skillId?: string };
  assert.deepEqual(AUTO_SKILLS, ["novice.slash"], "Novice ใหม่เรียนฟันฉับอย่างเดียว");
  const me = { id: "me", x: 1000, y: 1000, hp: 100 };
  const base = { me, anchor: { x: 1000, y: 1000 }, drops: [], others: [], serverNow: 0, near: true };
  const p = new AutoPilot();
  // ยังไม่รู้มานา (ยังไม่ได้ S2C.growth) = ตีธรรมดา · ห้องส่งมอนใกล้ = ส่งพื้นที่ล่า 15 เมตรรอบจุดเริ่ม
  const a0: Act[] = p.step({ ...base, mobs: [mob("m1", 1060, 1000)] }, 0);
  assert.deepEqual(a0.find((a) => a.kind === "area"), { kind: "area", area: { x: 1000, y: 1000, r: 960 } });
  assert.deepEqual(a0.filter((a) => a.kind === "attack").map((a) => [a.target!.id, a.skillId]), [["m1", undefined]]);
  p.growth({ mp: 20 });
  const a1: Act[] = p.step({ ...base, mobs: [mob("m1", 1060, 1000)] }, 100);
  assert.deepEqual(a1.filter((a) => a.kind === "attack").map((a) => a.skillId), ["warrior.skill1"], "มานาพอ = ฟันฉับ (ส่งเป็นท่าดาบกวาด)");
  assert.equal(a1.some((a) => a.kind === "area"), false, "พื้นที่เดิมไม่ส่งซ้ำก่อน 5 วินาที");
  const a2: Act[] = p.step({ ...base, mobs: [mob("m1", 1060, 1000)] }, 200);
  assert.equal(a2.some((a) => a.kind === "attack"), false, "คูลดาวน์ฟันฉับและช่วงตีธรรมดายังไม่ครบ");
  const a3: Act[] = p.step({ ...base, mobs: [mob("m1", 1060, 1000)] }, 1500);
  assert.deepEqual(a3.filter((a) => a.kind === "attack").map((a) => a.skillId), ["warrior.skill1"], "1280 ms ผ่านไป มานาเหลือ 14");
  // ไกลเกินระยะตี = เดินเข้าหา
  const far = new AutoPilot().step({ ...base, near: false, mobs: [mob("m2", 1500, 1000)] }, 0);
  assert.deepEqual(far, [{ kind: "move", x: 500, y: 0 }], "ห้องไม่ส่งมอนใกล้ = ไม่ส่งพื้นที่");
  // มอนเสียเลือดแล้วมีคนอื่นยืนใกล้ = มีคนสู้อยู่ ไม่แย่ง
  const fair: Act[] = new AutoPilot().step({ ...base, near: false, mobs: [mob("m3", 1060, 1000, { hp: 20 })], others: [{ id: "o", x: 1100, y: 1000, hp: 100 }] }, 0);
  assert.equal(fair.some((a) => a.kind === "attack"), false);
  // ของที่ตกใต้เท้า: ของเรา/ไม่มีเจ้าของ = เก็บ · ของส่วนตัวของคนอื่น = ไม่เห็น
  const pick: Act[] = new AutoPilot().step({ ...base, near: false, mobs: [], drops: [drop("d1", 1000, 1000)] }, 0);
  assert.deepEqual(pick.find((a) => a.kind === "pickup"), { kind: "pickup", dropId: "d1" });
  const hidden: Act[] = new AutoPilot().step({ ...base, near: false, mobs: [], drops: [drop("d2", 1000, 1000, { personal: true, priorityOwnerId: "o" })] }, 0);
  assert.equal(hidden.some((a) => a.kind === "pickup"), false);
});

test("compare.mts G18.70: map=a+b+c auto=on build=old · ชื่อรอบ · สวิตช์ชุดเกมออนไลน์ · --old-root ต้องมี BUILD.json", async () => {
  const { parsePlan, planTag, fieldMapsOf, mapSwitches, serverRoot } = await import("../../../../tools/load/compare.mts");
  const { LIVE_MAPS, switchesFor } = await import("../../../../tools/test-live-maps.mts");
  const [s] = parsePlan("30:C:on:near=on:area=on:compact=on:owner=on:spread=on:map=meadow-01+hollowwood-01+crystal-cavern-01:town=0:auto=on:build=old");
  assert.deepEqual(s, {
    bots: 30, drive: "C", worker: true, crowd: true, near: true, area: true, compact: true, owner: true, spread: true,
    map: "meadow-01+hollowwood-01+crystal-cavern-01", town: 0, auto: true, build: "old",
  });
  assert.equal(planTag(s!), "C30-on-meadow+hollowwood+crystal-cavern-spread-near-area-compact-owner-t0-auto-oldbuild");
  assert.deepEqual(fieldMapsOf(s!), ["meadow-01", "hollowwood-01", "crystal-cavern-01"]);
  assert.deepEqual(mapSwitches(s!), switchesFor(LIVE_MAPS), "หลายแมพ = สวิตช์แมพชุดเกมออนไลน์");
  assert.equal(planTag(parsePlan("30:C:on:map=meadow-01:auto=off")[0]!), "C30-on-meadow", "auto=off ไม่เปลี่ยนชื่อรอบเดิม");
  for (const bad of ["30:C:on:auto=yes", "30:C:on:build=older", "30:C:on:map=meadow-01+", "30:C:on:map=+meadow-01", "30:C:on:auto=on:auto=off"])
    assert.throws(() => parsePlan(bad), /--plan/, bad);
  assert.equal(path.resolve(serverRoot({})), path.resolve(repo), "ไม่ใส่ build = โค้ดนี้");
  assert.throws(() => serverRoot({ build: "old" }, ""), /--old-root/);
  const empty = mkdtempSync(path.join(tmpdir(), "upc-old-"));
  try {
    assert.throws(() => serverRoot({ build: "old" }, empty), /BUILD\.json/);
  } finally {
    rmSync(empty, { recursive: true, force: true });
  }
});

test("old-build.mts: โฟลเดอร์รุ่นเก่าอยู่ใต้ build/ ของโฟลเดอร์นี้เท่านั้น · bots.mts --auto ค่าผิด = ไม่เริ่ม (รหัส 2)", async () => {
  const { buildDir } = await import("../../../../tools/load/old-build.mts");
  assert.equal(buildDir("b137f3e4", ""), path.resolve(repo, "build", "load-old-b137f3e4"));
  assert.throws(() => buildDir("b137f3e4", tmpdir()), /--dir/);
  const r = spawnSync(process.execPath, ["--import", "tsx", "tools/load/bots.mts", "--auto", "maybe"], { cwd: repo, encoding: "utf8", timeout: 60_000 });
  assert.equal(r.status, 2, r.stderr);
});
