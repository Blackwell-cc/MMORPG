// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) มอนทุกส่วนของทุ่งใบอ่อน: จุดเพิ่มตายตัว (meadow-crowd.ts) เกิดใหม่ 4 วินาที
// ไม่โผล่ทับผู้เล่น ไม่บังของบนพื้น ไม่ข้ามน้ำ · 32 จุดเควสหลักและค่ามอนเดิมไม่เปลี่ยน · แมพอื่นและสวิตช์ปิดเหมือนเดิม
import assert from "node:assert/strict";
import { test } from "node:test";
import { ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MAIN_QUEST_SITES } from "@upclass/shared/data/main-quests.ts";
import {
  MEADOW_CROWD_RESPAWN_MS, MEADOW_CROWD_RULES, MEADOW_CROWD_SITES, meadowCell, meadowCellWant, meadowCrowdPlans, meadowOpenGround, meadowReach, meadowSiteDef,
  meadowStart, meadowUnderCanopy,
} from "@upclass/shared/data/meadow-crowd.ts";
import { meadowVariants } from "@upclass/shared/data/meadow-levels.ts";
import { planCrowd } from "@upclass/shared/data/field-crowd.ts";
import { meadowCrowdInput } from "@upclass/shared/data/meadow-crowd.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, currentFieldRoomConfig, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { acrossStream, streamRuleFor } from "../../src/rooms/monsters.ts";
import { RESPAWN_DROP_CLEAR, RESPAWN_PLAYER_CLEAR, RESPAWN_RETRY_MS, respawnSpot, spawnClearOf } from "../../src/rooms/respawn-spot.ts";
import { DropState } from "../../src/rooms/state.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";

const R = MEADOW_CROWD_RULES;
const ALL = [...MAIN_QUEST_SITES, ...MEADOW_CROWD_SITES];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test("จุดเพิ่ม: รหัสไม่ซ้ำ รวม 100–120 ตัว ทุกจุดใช้แถวเลเวลที่มีอยู่ · 32 จุดเดิมได้ค่ามอนเท่า meadowVariants() ของ Codex", () => {
  const ids = ALL.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ALL.length >= 100 && ALL.length <= 120, `รวม ${ALL.length}`);
  for (const s of MEADOW_CROWD_SITES) assert.doesNotThrow(() => meadowSiteDef(s), s.id);
  const codex = meadowVariants();
  MAIN_QUEST_SITES.forEach((site, i) => {
    assert.deepEqual(meadowSiteDef(site), codex[i]!.def, site.id);
    assert.deepEqual({ ...meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS), respawnMs: codex[i]!.def.respawnMs }, codex[i]!.def, site.id);
  });
  // HP EXP ดาเมจมาจากแถวเดิม: ไม่มีตัวเลขสมดุลใหม่
  for (const p of meadowCrowdPlans()) assert.equal(p.def.respawnMs, MEADOW_CROWD_RESPAWN_MS, p.id);
  assert.equal(MEADOW_CROWD_RESPAWN_MS, 4000);
});

test("จุดเพิ่ม: ไม่ทับน้ำ ต้นไม้ หิน ไม่อยู่ใต้พุ่มไม้หรือแถบป่ารอบแมพ เดินถึงจากประตูหมู่บ้าน ห่างประตู จุดโผล่ จุดเกิดผู้เล่น และมอนตัวอื่น", () => {
  const world = currentFieldRoomConfig().collision;
  const reach = meadowReach(world);
  const open = meadowOpenGround(world);
  for (const s of MEADOW_CROWD_SITES) {
    assert.ok(open(s), s.id);
    assert.ok(s.x >= R.edge.side && s.y >= R.edge.top && s.x <= world.width - R.edge.side && s.y <= world.height - R.edge.bottom, `${s.id} แถบป่ารอบแมพ`);
    assert.ok(!meadowUnderCanopy(s), `${s.id} ใต้พุ่มไม้`);
    assert.ok(!isBlocked(world, s.x, s.y, R.clearance), `${s.id} ทับของกีดขวาง`);
    assert.ok(reach(s.x, s.y), `${s.id} เดินไม่ถึง`);
    assert.ok(dist(s, MEADOW_01.spawn) >= R.spawnSafe, `${s.id} ในวงปลอดภัย`);
    for (const l of MEADOW_01.links ?? []) {
      assert.ok(dist(s, l) >= R.gateSafe && dist(s, l.arrive) >= R.gateSafe, `${s.id} ใกล้ประตู ${l.id}`);
    }
    for (const o of ALL) if (o !== s) assert.ok(dist(s, o) >= R.minSpacing, `${s.id} ชิด ${o.id}`);
  }
});

test("ทุกช่อง 960×720 ที่เดินถึงมีมอนอย่างน้อยตามกติกา · ใกล้ประตูหมู่บ้านสไลม์ใบไม้มากสุด · เลเวลขึ้นตามระยะ", () => {
  const world = currentFieldRoomConfig().collision;
  const open = meadowOpenGround(world);
  const spots = new Map<string, number>();
  for (let y = R.edge.top; y <= world.height - R.edge.bottom; y += 40) {
    for (let x = R.edge.side; x <= world.width - R.edge.side; x += 40) {
      if (!open({ x, y })) continue;
      const c = meadowCell({ x, y });
      spots.set(`${c.col},${c.row}`, (spots.get(`${c.col},${c.row}`) ?? 0) + 1);
    }
  }
  const cols = Math.ceil(world.width / R.cellW);
  const rows = Math.ceil(world.height / R.cellH);
  let walkable = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((spots.get(`${c},${r}`) ?? 0) < R.walkableSpots) continue;
      walkable++;
      const n = ALL.filter((s) => meadowCell(s).col === c && meadowCell(s).row === r).length;
      assert.ok(n >= meadowCellWant(c, r), `ช่อง ${c},${r} มี ${n}`);
    }
  }
  // วันนี้: มุมป่าบนซ้าย บนขวา และช่องประตูหมู่บ้าน (เขตห่างประตู) ไม่มีที่วางพอ · ที่เหลือ 45 ช่องได้ตามกติกา
  assert.equal(walkable, cols * rows - 3);
  const near = ALL.filter((s) => dist(s, meadowStart()) < R.slimeNearPx);
  const byKey = new Map<string, number>();
  for (const s of near) byKey.set(s.key, (byKey.get(s.key) ?? 0) + 1);
  const slimes = byKey.get("leaf-slime") ?? 0;
  for (const [key, n] of byKey) if (key !== "leaf-slime") assert.ok(slimes > n, `${key} ${n} ≥ สไลม์ ${slimes}`);
  for (const s of MEADOW_CROWD_SITES) {
    const d = dist(s, meadowStart());
    if (d < R.slimeNearPx) assert.ok(s.level <= 4, `${s.id} ใกล้ประตูแต่ Lv ${s.level}`);
    if (d > 4000) assert.ok(s.level >= 8, `${s.id} ขอบแมพแต่ Lv ${s.level}`);
  }
});

test("(G6.78) ตัววางทุกแมพ (field-crowd.ts) ให้จุดเพิ่มของทุ่งใบอ่อนเท่าเดิมทุกตัว ทุกค่า ลำดับเดิม", () => {
  const plan = planCrowd(meadowCrowdInput(currentFieldRoomConfig().collision));
  assert.deepEqual(plan.sites, MEADOW_CROWD_SITES);
  assert.equal(JSON.stringify(plan.sites), JSON.stringify(MEADOW_CROWD_SITES));
});

test("spawnClearOf และ respawnSpot: ว่างเกิดที่จุดเดิม · มีคนหรือของเกิดข้างๆ ฝั่งน้ำเดียวกัน · ไม่มีที่ว่างคืน null", () => {
  const world = currentFieldRoomConfig().collision;
  const site = MEADOW_CROWD_SITES[0]!;
  assert.equal(spawnClearOf(site, [{ x: site.x + RESPAWN_PLAYER_CLEAR, y: site.y }], [{ x: site.x, y: site.y + RESPAWN_DROP_CLEAR }]), true);
  assert.equal(spawnClearOf(site, [{ x: site.x + RESPAWN_PLAYER_CLEAR - 1, y: site.y }], []), false);
  assert.equal(spawnClearOf(site, [], [{ x: site.x, y: site.y + RESPAWN_DROP_CLEAR - 1 }]), false);
  assert.deepEqual(respawnSpot(world, site, 22, () => true), { x: site.x, y: site.y });
  assert.equal(respawnSpot(world, site, 22, () => false), null);
  const stream = streamRuleFor(MEADOW_01.id, null).stream!;
  let moved = 0;
  for (const s of ALL) {
    // ผู้เล่นยืนทับจุดเกิดพอดี และมีของตกที่จุดเดียวกัน
    const clear = (p: { x: number; y: number }) => spawnClearOf(p, [s], [s]);
    const spot = respawnSpot(world, s, 22, clear);
    if (!spot) continue;
    moved++;
    assert.ok(dist(spot, s) >= RESPAWN_PLAYER_CLEAR, s.id);
    assert.ok(!isBlocked(world, spot.x, spot.y, 22), s.id);
    assert.equal(acrossStream(stream, s, spot), false, `${s.id} เกิดข้ามน้ำ`);
  }
  assert.ok(moved >= ALL.length * 0.9, `หาจุดข้างๆ ได้ ${moved}/${ALL.length}`);
});

async function fieldRoom(t: import("node:test").TestContext, extra: Record<string, unknown> = {}) {
  const services = memorySaves(t);
  const server = await bootFreePort(createServer(services));
  t.after(() => server.shutdown());
  configureFieldRoom({ questLevelBands: true, manualClock: { t: 1_000_000 }, ...extra });
  t.after(resetFieldRoomConfig);
  return (await server.createRoom(ROOM_FIELD, {})) as any;
}

test("ห้องทุ่งใบอ่อน: ค่าเริ่ม 32 + จุดเพิ่ม เกิดใหม่ 4 วินาที · meadowCrowd false = 32 จุดเดิม 8 วินาที", async (t) => {
  const room = await fieldRoom(t);
  assert.equal(room.state.monsters.size, ALL.length);
  for (const s of ALL) assert.equal(room.state.monsters.get(`band-${s.id}`)?.level, s.level, s.id);
  const m = room.monster("band-x1");
  assert.equal(m.def.respawnMs, 4000);
  m.die(room.now);
  room.advance(3900);
  assert.equal(m.alive, false);
  room.advance(200);
  assert.equal(m.alive, true);
  assert.deepEqual([m.state.x, m.state.y], [m.site.x, m.site.y]);
});

test("ห้องทุ่งใบอ่อน สวิตช์ปิด: 32 จุดเดิม เกิดใหม่ 8 วินาทีที่จุดเดิมทันทีแบบก่อน G6.76", async (t) => {
  const room = await fieldRoom(t, { meadowCrowd: false });
  assert.equal(room.state.monsters.size, MAIN_QUEST_SITES.length);
  const m = room.monster("band-m1");
  assert.equal(m.def.respawnMs, SLIME_LEAF.respawnMs);
  assert.equal(m.spawnClear, undefined);
  m.die(room.now);
  room.advance(7900);
  assert.equal(m.alive, false);
  room.advance(200);
  assert.equal(m.alive, true);
});

test("เกิดใหม่: ของตกอยู่ที่จุดเกิดหรือผู้เล่นยืนทับ = เกิดข้างๆ แล้วชีวิตถัดไปกลับมาที่จุดเดิม · ไม่มีที่ว่าง = รอทีละวินาที", async (t) => {
  const room = await fieldRoom(t);
  const m = room.monster("band-x10");
  const site = { ...m.site };
  // ของตกทับจุดเกิด (ห้องเห็นของในห้องจาก state.drops)
  const drop = new DropState();
  drop.id = "test-drop";
  drop.itemTypeId = "material.slime-gel";
  drop.qty = 1;
  drop.x = site.x;
  drop.y = site.y;
  room.state.drops.set(drop.id, drop);
  m.die(room.now);
  room.advance(4100);
  assert.equal(m.alive, true);
  assert.ok(dist(m.state, drop) >= RESPAWN_DROP_CLEAR, "ไม่บังของ");
  assert.deepEqual(m.home, { x: m.state.x, y: m.state.y }, "บ้านของชีวิตนี้คือจุดที่เกิด");
  assert.deepEqual(m.site, site, "จุดเกิดตามข้อมูลไม่เปลี่ยน");
  room.state.drops.delete(drop.id);
  m.die(room.now);
  room.advance(4100);
  assert.deepEqual([m.state.x, m.state.y], [site.x, site.y], "ของหายแล้วกลับมาเกิดที่จุดเดิม");

  // ผู้เล่นยืนทับจุดเกิด (แทนตัวตอบของห้องให้เห็นคนที่จุดเกิด)
  const room2 = room;
  const clear = m.spawnClear;
  m.spawnClear = (p: { x: number; y: number }) => clear(p) && dist(p, site) >= RESPAWN_PLAYER_CLEAR;
  m.die(room2.now);
  room2.advance(4100);
  assert.equal(m.alive, true);
  assert.ok(dist(m.state, site) >= RESPAWN_PLAYER_CLEAR, "ไม่ทับผู้เล่น");

  // ไม่มีที่ว่างเลย: ยังไม่เกิด ลองใหม่ทุก RESPAWN_RETRY_MS
  m.spawnClear = () => false;
  m.die(room2.now);
  room2.advance(6000);
  assert.equal(m.alive, false);
  m.spawnClear = clear;
  room2.advance(RESPAWN_RETRY_MS + 100);
  assert.equal(m.alive, true);
  assert.deepEqual([m.state.x, m.state.y], [site.x, site.y]);
});
