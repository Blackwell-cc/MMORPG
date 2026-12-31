// (G6.78 แชมป์ ทีม H 23 ธ.ค. 2026) แมพฟาร์ม (farm-crowd.ts): จุดเดิมของ Codex คงเดิม + จุดเพิ่มตายตัว เกิดใหม่ 20 วินาที
// ไม่โผล่ทับผู้เล่นหรือของบนพื้น · ค่ามอน (HP ดาเมจ EXP ของดรอป) เท่าเดิม · จุดเพิ่มใช้ได้ทั้งตอนไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ
import assert from "node:assert/strict";
import { test } from "node:test";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, FARM_MAX_PER_MAP, FARM_PACK_WANDER, FARM_PICK, LOOSE_WANDER, farmCrowdInput, farmCrowdPlans, farmSiteDef, looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACK_RULES } from "@upclass/shared/data/farm-packs.ts";
import { openGround, planCrowd, reachFrom } from "@upclass/shared/data/field-crowd.ts";
import { AMBER_SITES, CAMP_SITES, FOREST_SITES, MILL_SITES, STAIRS_SITES, TOWER_SITES } from "@upclass/shared/data/forest-monsters.ts";
import { AMBER_ROOT, CARAVAN_CAMP, FOREST_STAIRS, HOLLOWWOOD_01, WATCHTOWER, WINDMILL_BLUFF, type MapLayout } from "@upclass/shared/data/maps.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import type { YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { AmberRootRoom, CaravanCampRoom, ForestStairsRoom, HollowwoodRoom, WatchtowerRoom, WindmillBluffRoom } from "../../src/rooms/FieldRoom.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { DropState } from "../../src/rooms/state.ts";
import { RESPAWN_DROP_CLEAR } from "../../src/rooms/respawn-spot.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { openReports } from "../../../../tools/farm-crowd-plan.mts";

type FarmRoomClass = typeof HollowwoodRoom | typeof ForestStairsRoom | typeof WatchtowerRoom | typeof CaravanCampRoom | typeof WindmillBluffRoom | typeof AmberRootRoom;
const MAPS: { layout: MapLayout; codex: readonly YoungleafSite[]; room: FarmRoomClass }[] = [
  { layout: HOLLOWWOOD_01, codex: FOREST_SITES, room: HollowwoodRoom },
  { layout: FOREST_STAIRS, codex: STAIRS_SITES, room: ForestStairsRoom },
  { layout: WATCHTOWER, codex: TOWER_SITES, room: WatchtowerRoom },
  { layout: CARAVAN_CAMP, codex: CAMP_SITES, room: CaravanCampRoom },
  { layout: WINDMILL_BLUFF, codex: MILL_SITES, room: WindmillBluffRoom },
  { layout: AMBER_ROOT, codex: AMBER_SITES, room: AmberRootRoom },
];
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

function oldSites(layout: MapLayout, codex: readonly YoungleafSite[]) {
  return planYoungleaf(compileCollision(layout), layout.spawn, codex).map((p) => ({ id: p.id, key: p.def.codexKey!, level: p.def.level!, x: p.home.x, y: p.home.y }));
}

test("แมพฟาร์ม: จุดเพิ่มใช้แถวมอนที่มีอยู่ ค่ามอนเท่าเดิม เปลี่ยนแค่เกิดใหม่ 20 วินาที · รหัสไม่ซ้ำ", () => {
  assert.equal(FARM_CROWD_RESPAWN_MS, 20_000);
  assert.deepEqual(Object.keys(FARM_CROWD).sort(), MAPS.map((m) => m.layout.id).sort());
  for (const { layout, codex } of MAPS) {
    const farm = FARM_CROWD[layout.id]!;
    const old = oldSites(layout, codex);
    // จุดเดิมของ Codex อยู่ครบ · รวมไม่เกิน FARM_MAX_PER_MAP (ทุ่งใบอ่อน 107) · แมพเล็กได้น้อยกว่าตามความหนาแน่นเดิม
    // แมพที่ตั้ง spotsPerMonster (พื้นโล่งมาก) ต้องได้ใกล้เพดาน
    // (G6.95) แมพที่จัดฝูงแล้วรวมไม่เกินเพดานของฝูง (farm-packs.test.ts ตรวจกติกาฝูง)
    // (G6.111) แมพที่จัดฝูงแล้ว farm.sites คือตัวในฝูง · ขั้นต่ำของแมพนับตัวเดี่ยวและคู่ด้วย
    const total = old.length + farm.sites.length;
    const every = total + (farm.packed ? looseSitesOf(layout.id).length : 0);
    assert.equal(old.length, codex.length, layout.id);
    assert.ok(total <= (farm.packed ? FARM_PACK_RULES.limit : FARM_MAX_PER_MAP) && every >= 55 && every - old.length >= 20, `${layout.id} รวม ${every}`);
    if (farm.spotsPerMonster !== undefined) assert.ok(total >= FARM_MAX_PER_MAP - 10, `${layout.id} รวม ${total}`);
    // (G6.100) ตัวเดี่ยวและคู่ (def.loose) ต่อท้าย · monster-spread.test.ts ตรวจค่าของตัวเดี่ยว
    const all = farmCrowdPlans(layout.id);
    const plans = all.filter((p) => !p.def.loose);
    assert.equal(plans.length, farm.sites.length);
    assert.equal(all.length - plans.length, farm.packed ? looseSitesOf(layout.id).length : 0);
    const ids = [...old.map((o) => o.id), ...all.map((p) => p.id)];
    assert.equal(new Set(ids).size, ids.length, `${layout.id} รหัสซ้ำ`);
    for (const p of plans) {
      const codexDef = MONSTER_TYPES[p.def.typeId]!;
      assert.ok(codexDef, p.id);
      // (G6.95) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER · ค่าอื่นเท่าของ Codex
      assert.deepEqual({ ...p.def, respawnMs: codexDef.respawnMs, wanderRadius: codexDef.wanderRadius }, codexDef, `${p.id} ค่ามอนไม่ตรงของ Codex`);
      assert.equal(p.def.respawnMs, FARM_CROWD_RESPAWN_MS, p.id);
      assert.equal(p.def.wanderRadius, farm.packed ? Math.min(codexDef.wanderRadius, FARM_PACK_WANDER) : codexDef.wanderRadius, p.id);
    }
    for (const s of farm.sites) assert.equal(farmSiteDef(s), MONSTER_TYPES[`hollow.${s.key}.${s.level}`], s.id);
  }
  assert.deepEqual(farmCrowdPlans("meadow-01"), []);
});

test("แมพฟาร์ม: จุดเพิ่มไม่ทับของกีดขวาง ไม่อยู่ใต้ต้นไม้ เดินถึงจากประตู ห่างจุดเกิดผู้เล่น ประตู และมอนตัวอื่น · มอนอยู่ใกล้ถิ่น เลเวลในช่วงของชนิด", () => {
  for (const { layout, codex } of MAPS) {
    const farm = FARM_CROWD[layout.id]!;
    const R = farm.rules;
    const world = compileCollision(layout);
    const entrance = layout.links!.find((l) => l.id === farm.entrance)!.arrive;
    const open = openGround(layout, world, R, entrance);
    const reach = reachFrom(world, entrance);
    const old = oldSites(layout, codex);
    // ทุกประตูในผังเดินถึงกันได้ (เดินถึงจากประตูเลเวลต่ำ = เดินถึงจากทุกประตู)
    for (const l of layout.links ?? []) assert.ok(reach(l.arrive.x, l.arrive.y), `${layout.id} ประตู ${l.id} เดินไม่ถึง`);
    // (G6.95) แมพที่จัดฝูงแล้ว: ที่วาง ระยะห่าง ถิ่น และจุดเดิมที่ย้าย ตรวจตามกติกาฝูงใน farm-packs.test.ts
    if (farm.packed) continue;
    const keys = [...new Set(old.map((o) => o.key))];
    const center = (k: string) => {
      const own = old.filter((o) => o.key === k);
      return { x: own.reduce((t, o) => t + o.x, 0) / own.length, y: own.reduce((t, o) => t + o.y, 0) / own.length };
    };
    for (const s of farm.sites) {
      assert.ok(open(s), `${layout.id} ${s.id} ที่วางไม่ได้`);
      for (const o of [...old, ...farm.sites]) if (o !== s) assert.ok(dist(s, o) >= R.minSpacing, `${layout.id} ${s.id} ชิด ${o.id}`);
      const near = Math.min(...keys.map((k) => dist(s, center(k))));
      assert.ok(dist(s, center(s.key)) <= near + FARM_PICK.habitatSlackPx, `${layout.id} ${s.id} ${s.key} ไกลถิ่น`);
      const levels = old.filter((o) => o.key === s.key).map((o) => o.level);
      assert.ok(s.level >= Math.min(...levels) && s.level <= Math.max(...levels), `${layout.id} ${s.id} Lv ${s.level}`);
    }
    // ทุกชนิดได้จุดเพิ่ม
    for (const k of keys) assert.ok(farm.sites.some((s) => s.key === k), `${layout.id} ${k} ไม่มีจุดเพิ่ม`);
    // (G6.83) จุดเดิมที่ย้าย: มีอยู่จริง วางได้ตามกติกาจุดเพิ่ม (ตาราง 40 px) ห่างมอนทุกตัวอย่างน้อย minSpacing
    for (const [id, p] of Object.entries(farm.moved ?? {})) {
      assert.ok(old.some((o) => o.id === id), `${layout.id} ย้าย ${id} ไม่มีจุดนี้`);
      assert.ok((p.x - R.edge.side) % 40 === 0 && (p.y - R.edge.top) % 40 === 0 && open(p), `${layout.id} ย้าย ${id} ที่วางไม่ได้`);
      for (const o of [...old.filter((o) => o.id !== id), ...farm.sites]) assert.ok(dist(p, o) >= R.minSpacing, `${layout.id} ย้าย ${id} ชิด ${o.id}`);
    }
  }
});

test("แมพฟาร์ม: ไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ ใช้จุดเพิ่มชุดเดียวกันได้ · ตัววางให้ผลตรงรายการทุกตัว", () => {
  for (const { layout } of MAPS) {
    const farm = FARM_CROWD[layout.id]!;
    const reports = openReports(layout.id);
    assert.deepEqual(reports.map((r) => r.set), ["none", "live", "all"]);
    const live = reports.find((r) => r.set === "live")!;
    const spots = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
    for (const r of reports) {
      // จุดเดิมของ Codex ไม่ย้ายตามสวิตช์ · ทุกประตูของชุดนั้นเดินถึง
      assert.deepEqual(r.old, live.old, `${layout.id} ${r.set} จุดเดิมย้าย`);
      for (const l of r.links) assert.ok(l.reached, `${layout.id} ${r.set} ประตู ${l.id} เดินไม่ถึง`);
    }
    // (G6.95) แมพที่จัดฝูงแล้ว: ตาราง 20 px และตัววางฝูงตรวจใน farm-packs.test.ts
    if (farm.packed) continue;
    for (const s of farm.sites) spots.forEach((set, i) => assert.ok(set.has(`${s.x},${s.y}`), `${layout.id} ${s.id} วางไม่ได้ในชุด ${reports[i]!.set}`));
    const entrance = layout.links!.find((l) => l.id === farm.entrance)!.arrive;
    const plan = planCrowd(farmCrowdInput(layout, farm.rules, (p) => spots.every((set) => set.has(`${p.x},${p.y}`)), live.old, entrance, farm.spotsPerMonster));
    assert.deepEqual(plan.sites, farm.sites, `${layout.id}: รันใหม่ tools/farm-crowd-plan.mts ${layout.id}`);
  }
});

/** ห้องแมพนี้สองห้องบนเซิร์ฟเวอร์ทดสอบเดียว (ห้องจับคู่ของ Colyseus ใช้ร่วมกันทั้ง process): farmCrowd false และค่าเริ่ม */
async function farmRooms(t: import("node:test").TestContext, klass: FarmRoomClass) {
  const services = memorySaves(t);
  const app = createServer(services);
  app.define("farm-test", klass);
  const server = await bootFreePort(app);
  t.after(() => server.shutdown());
  t.after(resetFieldRoomConfig);
  configureFieldRoom({ manualClock: { t: 1_000_000 }, farmCrowd: false });
  const before = (await server.createRoom("farm-test", {})) as any;
  configureFieldRoom({ manualClock: { t: 1_000_000 } });
  const room = (await server.createRoom("farm-test", {})) as any;
  return { before, room };
}

for (const { layout, codex, room: klass } of MAPS) {
  test(`ห้อง ${layout.id}: จุดเดิมของ Codex ตำแหน่งเดิม + จุดเพิ่ม เกิดใหม่ 20 วินาที ไม่ทับของบนพื้น · farmCrowd false = จุดเดิม 8 วินาทีแบบก่อน G6.78`, async (t) => {
    const { before, room } = await farmRooms(t, klass);
    const old = oldSites(layout, codex);
    const farm = FARM_CROWD[layout.id]!;
    assert.equal(before.state.monsters.size, old.length, layout.id);
    assert.equal(room.state.monsters.size, old.length + farm.sites.length + looseSitesOf(layout.id).length, layout.id);
    for (const o of old) {
      const a = before.monster(o.id);
      const b = room.monster(o.id);
      // (G6.83) ตัวที่ทับตัวอื่นย้ายตาม farm.moved เมื่อเปิดแมพฟาร์ม · ตัวอื่นอยู่ที่เดิม
      const to = farm.moved?.[o.id];
      assert.deepEqual([a.state.x, a.state.y], [o.x, o.y], `${layout.id} ${o.id} ปิดแมพฟาร์มแล้วย้าย`);
      assert.deepEqual([b.state.x, b.state.y, b.state.level], [to?.x ?? a.state.x, to?.y ?? a.state.y, a.state.level], `${layout.id} ${o.id} ย้าย`);
      assert.equal(a.def.respawnMs, 8000, o.id);
      assert.equal(a.spawnClear, undefined, o.id);
      assert.equal(b.def.respawnMs, FARM_CROWD_RESPAWN_MS, o.id);
      // (G6.95) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER
      assert.equal(b.def.wanderRadius, farm.packed ? Math.min(a.def.wanderRadius, FARM_PACK_WANDER) : a.def.wanderRadius, o.id);
      assert.deepEqual({ ...b.def, respawnMs: 8000, wanderRadius: a.def.wanderRadius }, a.def, `${o.id} ค่ามอนเปลี่ยน`);
    }
    for (const s of farm.sites) {
      const m = room.monster(`hollow.${s.key}.${s.level}-${s.id}`);
      assert.deepEqual([m.state.x, m.state.y, m.state.level], [s.x, s.y, s.level], s.id);
    }
    // (G6.95) แมพที่จัดฝูงแล้ว: ทุกตัวในห้องเดินเล่นไม่เกิน FARM_PACK_WANDER
    // (G6.100) ยกเว้นตัวเดี่ยวและคู่ (def.loose) ที่เดินเล่น LOOSE_WANDER
    if (farm.packed) for (const m of room.monsterBrains.values()) assert.ok(m.def.wanderRadius <= (m.def.loose ? LOOSE_WANDER : FARM_PACK_WANDER), `${layout.id} ${m.id} เดินเล่น ${m.def.wanderRadius}`);
    // ตัวเดิมของ Codex เกิดใหม่ 20 วินาที · ของตกทับจุดเกิด = เกิดข้างๆ
    const m = room.monster(old[0]!.id);
    const drop = new DropState();
    drop.id = "test-drop";
    drop.itemTypeId = "material.slime-gel";
    drop.qty = 1;
    drop.x = m.site.x;
    drop.y = m.site.y;
    room.state.drops.set(drop.id, drop);
    m.packMates = undefined; // (G6.106) ดูตัวเดียว · ฝูงกลับมาพร้อมกันตรวจใน pack-return.test.ts
    m.die(room.now);
    room.advance(FARM_CROWD_RESPAWN_MS - 100);
    assert.equal(m.alive, false);
    room.advance(200);
    assert.equal(m.alive, true);
    assert.ok(dist(m.state, drop) >= RESPAWN_DROP_CLEAR, `${layout.id} เกิดทับของ`);
    room.state.drops.delete(drop.id);
    // จุดเพิ่มเกิดใหม่ 20 วินาทีที่จุดเดิม
    const x = room.monster(`hollow.${farm.sites[0]!.key}.${farm.sites[0]!.level}-x1`);
    x.packMates = undefined; // (G6.106) ดูตัวเดียว · ฝูงกลับมาพร้อมกันตรวจใน pack-return.test.ts
    x.die(room.now);
    room.advance(FARM_CROWD_RESPAWN_MS + 100);
    assert.equal(x.alive, true);
    assert.deepEqual([x.state.x, x.state.y], [farm.sites[0]!.x, farm.sites[0]!.y]);
  });
}
