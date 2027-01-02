import {withLevelBreak} from "@upclass/shared/data/slime.ts";
// (G6.79 แชมป์ ทีม H 24 ธ.ค. 2026) แมพที่ไม่มีมอนของ Codex (wild-crowd.ts): ยืมชนิดที่มีอยู่ ค่ามอนเท่าเดิม เกิดใหม่ 20 วินาที
// ไม่โผล่ทับผู้เล่นหรือของบนพื้น · จุดวางได้ทั้งตอนไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ · ทุกจุดอยู่ในป้ายเลเวลของแมพ
// ทางเข้าออกจริงในห้อง (ได้ตั๋ว ย้ายห้อง ยืนที่จุดลง เดินกลับ) ทดสอบเมื่อสวิตช์แมพเปิด: npm run test:live-maps หรือเปิดทุกสวิตช์เอง
import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, S2C, type TransferEvent } from "@upclass/shared";
import { FARM_CROWD, FARM_CROWD_RESPAWN_MS, FARM_MAX_PER_MAP, FARM_PACK_WANDER, FARM_PICK, looseSitesOf } from "@upclass/shared/data/farm-crowd.ts";
import { FARM_PACK_RULES, FIELD_TOTAL, PACK_SHARE } from "@upclass/shared/data/farm-packs.ts";
import { openGround, planCrowd, reachFrom } from "@upclass/shared/data/field-crowd.ts";
import { BELL_PINES, CRYSTAL_CAVERN, EMBERCLIFF_FLATS, FROSTGLASS_BASIN, IRONWHORL_QUARRY, MOON_MIRROR, PLUM_RIDGE, POLLEN, SHADOWVEIL_PAVILION, SPIRIT_WRECK, SUN_RUINS, THUNDER_PLATEAU, WILDWOOD, WIND_RISE, type MapLayout, type MapLink } from "@upclass/shared/data/maps.ts";
import { meadowSiteDef } from "@upclass/shared/data/meadow-crowd.ts";
import { MEADOW_LEVEL_PROFILES } from "@upclass/shared/data/meadow-levels.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { WILD_CROWD, isMeadowKey, pathPatches, wildCrowdInput, wildCrowdPlans, wildSiteDef, type WildCrowdMap } from "@upclass/shared/data/wild-crowd.ts";
import { roomForMap } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { BellPinesRoom, CrystalCavernRoom, EmbercliffFlatsRoom, FrostglassBasinRoom, IronwhorlQuarryRoom, MoonMirrorRoom, PlumRidgeRoom, PollenRoom, ShadowveilPavilionRoom, SpiritWreckRoom, SunRuinsRoom, ThunderPlateauRoom, WildwoodRoom, WindRiseRoom } from "../../src/rooms/FieldRoom.ts";
import { RESPAWN_DROP_CLEAR } from "../../src/rooms/respawn-spot.ts";
import { DropState } from "../../src/rooms/state.ts";
import { linkLayoutFor } from "../../src/world/layouts.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { openReports } from "../../../../tools/farm-crowd-plan.mts";

type WildRoomClass = typeof CrystalCavernRoom | typeof PollenRoom | typeof WindRiseRoom | typeof BellPinesRoom | typeof MoonMirrorRoom | typeof PlumRidgeRoom | typeof SunRuinsRoom | typeof WildwoodRoom
  | typeof ThunderPlateauRoom | typeof EmbercliffFlatsRoom | typeof IronwhorlQuarryRoom | typeof SpiritWreckRoom | typeof FrostglassBasinRoom | typeof ShadowveilPavilionRoom;
/** ชุดที่ 1 (Lv 8–20) · ชุดที่ 2 (Lv 27–44) */
const MAPS: { layout: MapLayout; room: WildRoomClass }[] = [
  { layout: CRYSTAL_CAVERN, room: CrystalCavernRoom },
  { layout: POLLEN, room: PollenRoom },
  { layout: WIND_RISE, room: WindRiseRoom },
  { layout: BELL_PINES, room: BellPinesRoom },
  { layout: MOON_MIRROR, room: MoonMirrorRoom },
  { layout: PLUM_RIDGE, room: PlumRidgeRoom },
  { layout: SUN_RUINS, room: SunRuinsRoom },
  { layout: WILDWOOD, room: WildwoodRoom },
  { layout: THUNDER_PLATEAU, room: ThunderPlateauRoom },
  { layout: IRONWHORL_QUARRY, room: IronwhorlQuarryRoom },
  { layout: SPIRIT_WRECK, room: SpiritWreckRoom },
  { layout: FROSTGLASS_BASIN, room: FrostglassBasinRoom },
  { layout: SHADOWVEIL_PAVILION, room: ShadowveilPavilionRoom },
];
/** เลเวลสูงสุดที่มีแถวให้ยืม (ภูตรากหัวใจ Lv 42) · ป้ายที่สูงกว่านี้ได้ถึงแค่เลเวลนี้ */
const TOP_LEVEL = Math.max(...Object.keys(MONSTER_TYPES).filter((id) => id.startsWith("hollow.") && !id.startsWith("hollow.bp-")&&!id.startsWith("hollow.pr-")&&!/^hollow\.(jc|fg|sw|iq|mm|tp)-/.test(id)).map((id) => Number(id.split(".").at(-1))));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const xy = (p: { x: number; y: number }) => ({ x: p.x, y: p.y });

/** เลเวลที่ชนิดนี้มีแถวในเกม (แถว hollow.<ชนิด>.<เลเวล> หรือแถวทุ่งใบอ่อน) */
function levelsOf(key: string): number[] {
  if (isMeadowKey(key)) return (MEADOW_LEVEL_PROFILES as Record<string, readonly { level: number }[]>)[key]!.map((r) => r.level);
  return Object.keys(MONSTER_TYPES).filter((id) => id.startsWith(`hollow.${key}.`)).map((id) => Number(id.slice(`hollow.${key}.`.length)));
}

/** ศูนย์กลางถิ่นของแต่ละชนิด (ค่าเฉลี่ยจุดอ้างอิง) แบบเดียวกับ habitatPick */
function centers(map: WildCrowdMap): Map<string, { x: number; y: number }> {
  const keys = [...new Set(map.habitats.map((h) => h.key))];
  return new Map(keys.map((k) => {
    const own = map.habitats.filter((h) => h.key === k);
    return [k, { x: own.reduce((t, h) => t + h.x, 0) / own.length, y: own.reduce((t, h) => t + h.y, 0) / own.length }];
  }));
}

test("แมพว่าง: ชนิดที่มีอยู่ ค่ามอนเท่าเดิม เปลี่ยนแค่เกิดใหม่ 20 วินาที · 90–110 ตัว · 5–6 ชนิดต่อแมพ · ในป้ายเลเวล", () => {
  assert.deepEqual(Object.keys(WILD_CROWD).sort(), MAPS.map((m) => m.layout.id).sort());
  for (const id of Object.keys(WILD_CROWD)) assert.equal(FARM_CROWD[id], undefined, `${id} อยู่ทั้งสองรายการ`);
  const mixes = new Map<string, string>();
  for (const { layout } of MAPS) {
    const map = WILD_CROWD[layout.id]!;
    const [lo, hi] = map.band;
    // (G6.111) แมพที่จัดฝูงแล้ว: sites คือตัวในฝูง ตัวเดี่ยวและคู่อยู่ใน looseSitesOf · every = ทุกตัวของแมพ
    const every = [...map.sites, ...(map.packed ? looseSitesOf(layout.id) : [])];
    // (G6.95 รอบ 3) แมพที่จัดฝูงแล้วใช้เพดานฝูง 150 แบบแมพฟาร์มที่จัดฝูง (จำนวนตามความหนาแน่นป่าโพรงไม้ ตรวจใน farm-packs.test.ts)
    assert.ok(every.length >= 90 && map.sites.length <= (map.packed ? Math.ceil(FIELD_TOTAL[layout.id]! * PACK_SHARE) : FARM_MAX_PER_MAP), `${layout.id} ${map.sites.length} ตัว`);
    if (map.packed) assert.equal(every.length, FIELD_TOTAL[layout.id], layout.id);
    // (G6.100) ตัวเดี่ยวและคู่ (def.loose) ต่อท้าย · monster-spread.test.ts ตรวจค่าของตัวเดี่ยว
    const all = wildCrowdPlans(layout.id);
    const plans = all.filter((p) => !p.def.loose);
    assert.equal(all.length - plans.length, map.packed ? looseSitesOf(layout.id).length : 0, layout.id);
    assert.equal(plans.length, map.sites.length);
    // (G6.95 รอบ 3) แมพที่จัดฝูงแล้วเดินเล่นไม่เกิน FARM_PACK_WANDER · ค่าอื่นเท่าเดิม
    const packedDef = <T extends { wanderRadius: number }>(d: T): T => (map.packed ? { ...d, wanderRadius: Math.min(d.wanderRadius, FARM_PACK_WANDER) } : d);
    assert.equal(new Set(all.map((p) => p.id)).size, all.length, `${layout.id} รหัสซ้ำ`);
    for (const [i, p] of plans.entries()) {
      const s = map.sites[i]!;
      assert.equal(p.def.respawnMs, FARM_CROWD_RESPAWN_MS, p.id);
      assert.deepEqual(p.home, xy(s), p.id);
      const herd = { "pollen-bells-01":"pb40-", "sun-ruins-01":"sr-", "crystal-cavern-01": "cave-", "wind-rise-01": "wr-", "bell-pines-01": "bp-", "plum-ridge-01": "pr-", "moon-mirror-01": "mm-", "thunder-plateau-01": "tp-", "ironwhorl-quarry-01":"iq-", "spirit-wreck-01":"sw-", "shadowveil-pavilion-01":"sv-", "frostglass-basin-01":"fg-" }[layout.id];
      if (herd) {
        // The packed coordinates still use the original seed table. Levels now come from the map's own species (G6.48 for Wind Rise).
        const cave = MONSTER_TYPES[p.def.typeId]!;
        assert.ok(cave.codexKey?.startsWith(herd), `${p.id} ${cave.codexKey}`);
        assert.ok(cave.level! >= lo && cave.level! <= hi);
        assert.deepEqual(p.def, { ...packedDef(cave), respawnMs: FARM_CROWD_RESPAWN_MS }, p.id);
        continue;
      } else if (p.def.typeId.startsWith("hollow.pb-")) {
        // (G6.103 G6.47) ทุ่งกระดิ่งเกสรมีมอนของตัวเอง: ชื่อ ภาพ และของดรอปใหม่ · เลือด EXP ดาเมจ และจังหวะโจมตีเท่ามอนเดิมของจุดนั้น
        const old = isMeadowKey(s.key) ? meadowSiteDef(s, FARM_CROWD_RESPAWN_MS) : MONSTER_TYPES[`hollow.${s.key}.${s.level}`]!;
        const fight = (d: typeof p.def) => ({ hp: d.maxHp, exp: d.exp, element: d.element, body: d.bodyRadius, chase: d.chaseSpeed, aggro: d.aggroRadius, shield: d.shield,
          moves: d.attackCycle.map((a) => ({ ...a, move: { ...a.move, moveId: "", name: "", telegraphed: false } })) });
        assert.deepEqual(fight(p.def), fight(withLevelBreak({...old,level:p.def.level})), `${p.id} ค่าสู้ไม่เท่ามอนเดิม`);
      } else if (isMeadowKey(s.key)) {
        // แถวทุ่งใบอ่อน: ค่าเท่ากับมอนเลเวลนี้ในทุ่ง (HP ดาเมจ EXP ของดรอป)
        assert.deepEqual(p.def, packedDef(withLevelBreak(meadowSiteDef(s, FARM_CROWD_RESPAWN_MS))), p.id);
      } else {
        const codexDef = MONSTER_TYPES[`hollow.${s.key}.${s.level}`]!;
        assert.ok(codexDef, p.id);
        assert.deepEqual({ ...p.def, respawnMs: codexDef.respawnMs }, packedDef(codexDef), `${p.id} ค่ามอนไม่ตรงของ Codex`);
      }
      assert.equal(p.def.level, s.level, p.id);
      assert.ok(s.level >= lo && s.level <= hi, `${layout.id} ${s.id} Lv ${s.level} นอกป้าย ${lo}–${hi}`);
      const own = levelsOf(s.key);
      assert.ok(own.includes(s.level), `${layout.id} ${s.id} ${s.key} ไม่มีแถว Lv ${s.level}`);
    }
    // เลเวลครบป้ายของแมพ (ต่ำสุดฝั่งที่มาจากแมพเลเวลต่ำ ถึงสูงสุด) · ศาลาเงาหมอก 39–44 ได้ถึง Lv 42 ที่มีแถว
    const levels = all.map((p) => p.def.level!);
    assert.deepEqual([Math.min(...levels), Math.max(...levels)], [lo, (layout.id==="sun-ruins-01"||layout.id==="shadowveil-pavilion-01"||layout.id==="bell-pines-01"||layout.id==="plum-ridge-01"||layout.id==="moon-mirror-01"||layout.id==="thunder-plateau-01"||layout.id==="frostglass-basin-01"||layout.id==="spirit-wreck-01"||layout.id==="ironwhorl-quarry-01") ? hi : Math.min(hi, TOP_LEVEL)], `${layout.id} เลเวลไม่ครบป้าย`);
    // ตรวจชนิดของจุดตั้งต้น ถ้ำผลึกแปลงจุดเหล่านี้เป็น 6 ชนิดจริงใน crystalPopulation
    const keys = [...new Set(map.habitats.map((h) => h.key))];
    assert.ok(keys.length >= (layout.id === "crystal-cavern-01" ? 4 : 5) && keys.length <= 6, `${layout.id} ${keys.length} ชนิด`);
    for (const k of keys) assert.ok(every.filter((s) => s.key === k).length >= 8, `${layout.id} ${k} น้อยไป`);
    for (const h of map.habitats) assert.ok(levelsOf(h.key).includes(h.level), `${layout.id} ถิ่น ${h.key} Lv ${h.level}`);
    const mix = keys.sort().join(" ");
    assert.equal(mixes.get(mix), undefined, `${layout.id} ชุดชนิดเดียวกับ ${mixes.get(mix)}`);
    mixes.set(mix, layout.id);
  }
  assert.deepEqual(wildCrowdPlans("meadow-01"), []);
  assert.deepEqual(wildCrowdPlans("hollowwood-01"), []);
  assert.throws(() => wildSiteDef({ id: "x0", key: "maple-fang", level: 3, x: 0, y: 0 }));
});

test("แมพว่าง: ไม่ทับของกีดขวาง ไม่อยู่ใต้ต้นไม้ เดินถึงจากประตู ห่างจุดเกิด ประตู และจุดลงจากแมพอื่น · ห่างกัน 160 px · อยู่ใกล้ถิ่น", () => {
  for (const { layout } of MAPS) {
    const map = WILD_CROWD[layout.id]!;
    const R = map.rules;
    const world = compileCollision(layout);
    const entrance = layout.links!.find((l) => l.id === map.entrance)!.arrive;
    const open = openGround(layout, world, R, entrance);
    const reach = reachFrom(world, entrance);
    for (const l of layout.links ?? []) assert.ok(reach(l.arrive.x, l.arrive.y), `${layout.id} ประตู ${l.id} เดินไม่ถึง`);
    const home = centers(map);
    for (const s of map.sites) {
      assert.ok(open(s), `${layout.id} ${s.id} ที่วางไม่ได้`);
      assert.equal(isBlocked(world, s.x, s.y, wildSiteDef(s).bodyRadius), false, `${layout.id} ${s.id} ทับของกีดขวาง`);
      assert.ok(dist(s, layout.spawn) >= R.spawnSafe, `${layout.id} ${s.id} ใกล้จุดเกิด`);
      // จุดลงเมื่อมาจากแมพข้างเคียง = arrive ของประตูในแมพนี้ (world/links.ts arrivalPoint)
      for (const l of layout.links ?? []) assert.ok(dist(s, l) >= R.gateSafe && dist(s, l.arrive) >= R.gateSafe, `${layout.id} ${s.id} ใกล้ประตู ${l.id}`);
      // (G6.95 รอบ 3) แมพที่จัดฝูงแล้ว: ระยะในฝูงและระหว่างฝูงตรวจใน farm-packs.test.ts
      if (!map.packed) for (const o of map.sites) if (o !== s) assert.ok(dist(s, o) >= R.minSpacing, `${layout.id} ${s.id} ชิด ${o.id}`);
      // แมพที่กำหนดกลุ่มตามทาง (ป่าพฤกษา): ทุกจุดอยู่ในกลุ่มใดกลุ่มหนึ่งบนทางเดิน
      // (G6.111) ใช้กับแมพที่ยังไม่จัดฝูง · จัดฝูงแล้วกระจายทั่วแมพ
      if (!map.packed && map.paths && map.patches) {
        const { every, radius } = map.patches;
        assert.ok(pathPatches(map.paths, every).some((c) => dist(s, c) <= radius), `${layout.id} ${s.id} ไม่อยู่ในกลุ่มตามทาง`);
      }
      const near = Math.min(...[...home.values()].map((c) => dist(s, c)));
      // (G6.95 รอบ 3) แมพที่จัดฝูงแล้ว: ฝูงอยู่ในช่องที่ห่างกัน 340 ตัวในฝูงห่างจุดกลางช่องได้ถึง packRadius (ถ้ำผลึกช่องในถิ่นด้วงไม่พอ ฝูงหนึ่งเกินถิ่น ≤ 142 px)
      // (G6.111) เลือกชนิดที่จุดกลางฝูง (ในช่วง habitatSlackPx) ตัวในฝูงห่างจุดกลางได้ packRadius → ส่วนต่างของสองระยะเพิ่มได้ไม่เกิน 2 เท่า
      // ไม่ต้องผ่อนให้ปลาทองระฆังของซากเรือแล้ว
      const slack = FARM_PICK.habitatSlackPx + (map.packed ? 2 * FARM_PACK_RULES.packRadius : 0);
      assert.ok(dist(s, home.get(s.key)!) <= near + slack, `${layout.id} ${s.id} ${s.key} ไกลถิ่น`);
    }
  }
});

test("แมพว่าง: ไม่เปิดสวิตช์ ชุดของลิงก์ออนไลน์ และเปิดทุกแมพ ใช้จุดชุดเดียวกันได้ · ตัววางรันใหม่ได้รายการเดิม", () => {
  for (const { layout } of MAPS) {
    const map = WILD_CROWD[layout.id]!;
    const reports = openReports(layout.id);
    assert.deepEqual(reports.map((r) => r.set), ["none", "live", "all"]);
    const spots = reports.map((r) => new Set(r.spots.map(([x, y]) => `${x},${y}`)));
    for (const r of reports) {
      assert.deepEqual(r.old, [], `${layout.id} ${r.set} มีจุดเดิม`);
      for (const l of r.links) assert.ok(l.reached, `${layout.id} ${r.set} ประตู ${l.id} เดินไม่ถึง`);
    }
    // ชุดเปิดทุกแมพ: ทุกประตูมีปลายทาง (ยกเว้นทางที่ยังไม่มีแมพ)
    const all = reports.find((r) => r.set === "all")!;
    assert.ok(all.links.filter((l) => l.to !== null).length >= 1, layout.id);
    // (G6.95 รอบ 3) แมพที่จัดฝูงแล้ว: ตัวของฝูงอยู่บนตาราง 20 px (ตรวจใน farm-packs.test.ts) · ที่นี่ตรวจจุดเดิม
    for (const s of map.seeds ?? map.sites) spots.forEach((set, i) => assert.ok(set.has(`${s.x},${s.y}`), `${layout.id} ${s.id} วางไม่ได้ในชุด ${reports[i]!.set}`));
    const plan = planCrowd(wildCrowdInput(layout, map, (p) => spots.every((set) => set.has(`${p.x},${p.y}`))));
    // (G6.95 รอบ 3) แมพที่จัดฝูงแล้ว: จุดชุดนี้เป็นจุดเดิม (seeds) ที่ตัววางฝูงใช้ · ฝูงตรวจใน farm-packs.test.ts
    assert.deepEqual(plan.sites, map.seeds ?? map.sites, `${layout.id}: รันใหม่ tools/farm-crowd-plan.mts ${layout.id}`);
  }
});

for (const { layout, room: klass } of MAPS) {
  test(`ห้อง ${layout.id}: มอนครบทุกจุด ตำแหน่งและเลเวลตามรายการ เกิดใหม่ 20 วินาที ไม่ทับของบนพื้น · farmCrowd false = ห้องว่างแบบเดิม`, async (t) => {
    const app = createServer(memorySaves(t));
    app.define("wild-test", klass);
    const server = await bootFreePort(app);
    t.after(() => server.shutdown());
    t.after(resetFieldRoomConfig);
    configureFieldRoom({ manualClock: { t: 1_000_000 }, farmCrowd: false });
    const before = (await server.createRoom("wild-test", {})) as any;
    configureFieldRoom({ manualClock: { t: 1_000_000 } });
    const room = (await server.createRoom("wild-test", {})) as any;
    const map = WILD_CROWD[layout.id]!;
    assert.equal(room.fieldLayout.id, layout.id);
    assert.equal(before.state.monsters.size, 0, `${layout.id} farmCrowd false`);
    assert.equal(room.state.monsters.size, map.sites.length + (map.packed ? looseSitesOf(layout.id).length : 0), layout.id);
    // (G6.100) ตัวเดี่ยวและคู่ (def.loose) ต่อท้าย · monster-spread.test.ts ตรวจค่าของตัวเดี่ยว
    const all = wildCrowdPlans(layout.id);
    const plans = all.filter((p) => !p.def.loose);
    assert.equal(all.length - plans.length, map.packed ? looseSitesOf(layout.id).length : 0, layout.id);
    for (const p of all.filter((x) => x.def.loose)) assert.deepEqual(room.monster(p.id)?.def, p.def, p.id);
    for (const [i, p] of plans.entries()) {
      const m = room.monster(p.id);
      const s = map.sites[i]!;
      assert.ok(m, p.id);
      assert.deepEqual([m.state.x, m.state.y, m.state.level], [s.x, s.y, p.def.level], p.id);
      assert.deepEqual(m.def, p.def, p.id);
      assert.equal(typeof m.spawnClear, "function", `${p.id} ไม่มีตัวกันเกิดทับ`);
    }
    // เกิดใหม่ 20 วินาที · ของตกทับจุดเกิด = เกิดข้าง ๆ · ไม่มีของ = จุดเดิม
    const m = room.monster(plans[0]!.id);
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
    const x = room.monster(plans.at(-1)!.id);
    x.packMates = undefined; // (G6.106) ดูตัวเดียว · ฝูงกลับมาพร้อมกันตรวจใน pack-return.test.ts
    x.die(room.now);
    room.advance(FARM_CROWD_RESPAWN_MS + 100);
    assert.equal(x.alive, true);
    assert.deepEqual([x.state.x, x.state.y], [map.sites.at(-1)!.x, map.sites.at(-1)!.y]);
  });
}

// ---------- ทางเข้าออกจริงในห้อง (ต้องเปิดสวิตช์แมพนั้นและแมพข้างเคียง) ----------

interface Walker {
  sdk: SdkRoom;
  sessionId: string;
  transfers: TransferEvent[];
}

async function until(check: () => boolean, label: string, timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function enter(server: Awaited<ReturnType<typeof bootFreePort>>, room: any, playerKey: string, extra: Record<string, unknown> = {}): Promise<Walker> {
  const sdk = (await server.sdk.joinById(room.roomId, { playerKey, name: "Trav", ...extra })) as SdkRoom;
  const w: Walker = { sdk, sessionId: sdk.sessionId, transfers: [] };
  sdk.onMessage(S2C.transfer, (m: TransferEvent) => w.transfers.push(m));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  await until(() => room.state.players.has(w.sessionId), "ห้องรับผู้เล่น");
  return w;
}

async function leave(room: any, w: Walker): Promise<void> {
  await w.sdk.leave();
  await until(() => !room.state.players.has(w.sessionId), "ห้องเอาตัวละครออกแล้ว");
}

/** กดเดินตรงเข้าวงประตูจนได้ตั๋ว (ผู้เล่นถูกแช่ทันทีที่ได้ตั๋ว) */
async function walkInto(room: any, w: Walker, gate: MapLink): Promise<TransferEvent> {
  const me = room.state.players.get(w.sessionId)!;
  const len = Math.max(1, dist(gate, me));
  const handled = room.waitForMessage(C2S.input);
  w.sdk.send(C2S.input, { seq: 1, moveX: (gate.x - me.x) / len, moveY: (gate.y - me.y) / len });
  await handled;
  for (let ms = 0; ms < 8000 && w.transfers.length === 0; ms += 100) room.advance(100);
  await until(() => w.transfers.length > 0, `ได้ตั๋วที่ประตู ${gate.id} (ยืน ${Math.round(me.x)},${Math.round(me.y)})`);
  return w.transfers.splice(0)[0]!;
}

let trip = 0;
for (const { layout } of MAPS) {
  test(`ห้อง ${layout.id}: เข้าจากแมพข้างเคียงทุกประตู ยืนที่จุดลง ไม่มีมอนใกล้ แล้วเดินกลับได้`, async (t) => {
    const gates = (layout.links ?? []).filter((l) => l.to !== null && roomForMap(l.to) !== undefined);
    if (!roomForMap(layout.id) || gates.length === 0) {
      t.skip(`สวิตช์ ${layout.id} หรือแมพข้างเคียงปิด`);
      return;
    }
    const map = WILD_CROWD[layout.id]!;
    for (const gate of gates) {
      const other = linkLayoutFor(gate.to!)!;
      const back = other.links!.find((l) => l.to === layout.id)!;
      assert.ok(back, `${other.id} ไม่มีประตูกลับ ${layout.id}`);
      const services = memorySaves(t);
      const server = await bootFreePort(createServer(services));
      resetTransferDesk();
      resetPresence();
      configureFieldRoom({ manualClock: { t: 5_000_000 }, arrivalGuardMs: 0 });
      try {
        const here = (await server.createRoom(roomForMap(layout.id)!, {})) as any;
        const there = (await server.createRoom(roomForMap(other.id)!, {})) as any;
        here.autoDispose = false;
        there.autoDispose = false;
        assert.equal(here.state.monsters.size, map.sites.length + (map.packed ? looseSitesOf(layout.id).length : 0), `${layout.id} ห้องจริงไม่มีมอน`);
        const key = `wild-trip-${++trip}`;
        const playerId = (await services.save.loadOrCreatePlayer(key, "Trav")).playerId;
        await services.world.setLastMap(playerId, other.id);
        // เริ่มในแมพข้างเคียงหน้าประตูที่มาแมพนี้ แล้วเดินเข้าวง
        let w = await enter(server, there, key);
        Object.assign(there.state.players.get(w.sessionId)!, xy(back.arrive));
        const inTicket = await walkInto(there, w, back);
        assert.deepEqual([inTicket.toMapId, inTicket.roomName, inTicket.linkId], [layout.id, roomForMap(layout.id), back.id], `${other.id}→${layout.id}`);
        await leave(there, w);
        w = await enter(server, here, key, { transferTicket: inTicket.ticket });
        const landed = xy(here.state.players.get(w.sessionId)!);
        assert.deepEqual(landed, xy(gate.arrive), `${layout.id} จุดลงจาก ${other.id}`);
        assert.equal(isBlocked(here.collision, landed.x, landed.y, PLAYER.bodyRadius), false);
        const nearest = Math.min(...[...here.state.monsters.keys()].map((id: string) => dist(here.monster(id).site, landed)));
        assert.ok(nearest >= map.rules.gateSafe, `${layout.id} มอนห่างจุดลง ${Math.round(nearest)} px`);
        // ยืนนิ่ง 1 วินาทีไม่เด้งกลับ แล้วเดินกลับเข้าประตูเดิม
        here.advance(1000);
        assert.equal(w.transfers.length, 0, `${layout.id} มาถึงแล้วเด้งกลับ`);
        const outTicket = await walkInto(here, w, gate);
        assert.deepEqual([outTicket.toMapId, outTicket.linkId], [other.id, gate.id], `${layout.id}→${other.id}`);
        await leave(here, w);
        w = await enter(server, there, key, { transferTicket: outTicket.ticket });
        assert.deepEqual(xy(there.state.players.get(w.sessionId)!), xy(back.arrive), `${other.id} จุดลงกลับ`);
        await leave(there, w);
        t.diagnostic(`${layout.id} ${gate.id} ↔ ${other.id} ${back.id} ผ่าน · มอนใกล้จุดลงสุด ${Math.round(nearest)} px`);
      } finally {
        await server.shutdown();
        resetFieldRoomConfig();
        resetTransferDesk();
      }
    }
  });
}

test("(G18.99) เปิดห้องซ้ำได้ผังมอนเดิมทุกตัว และห้องหนึ่งแก้ค่าของตัวเองไม่กระทบห้องอื่น", () => {
  for (const id of Object.keys(WILD_CROWD)) {
    const first = wildCrowdPlans(id);
    const want = structuredClone(first);
    for (const p of first) {
      p.home.x += 5000;
      p.id = "changed";
    }
    assert.deepEqual(wildCrowdPlans(id), want, id);
  }
});
