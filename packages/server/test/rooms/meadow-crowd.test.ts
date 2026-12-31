// (G6.92 แชมป์ ทีม G 25 ธ.ค. 2026) เจ้าของ: มอนเกาะกลุ่มและมีมากขึ้น เว้นเส้นทางเดิน · รายการตายตัวเปลี่ยนเป็นกลุ่ม (MEADOW_PACKS · field-packs.ts)
// 32 จุดเควสหลักอยู่ครบในกลุ่ม (ชนิด เลเวล ค่ามอนเดิม) · ห่างขอบถนนในภาพ 120 · เควสล่ามีมอนในช่วงเลเวลไม่น้อยกว่าก่อน
// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) มอนทุกส่วนของทุ่งใบอ่อน: จุดเพิ่มตายตัว (meadow-crowd.ts) เกิดใหม่ 4 วินาที
// ไม่โผล่ทับผู้เล่น ไม่บังของบนพื้น ไม่ข้ามน้ำ · 32 จุดเควสหลักและค่ามอนเดิมไม่เปลี่ยน · แมพอื่นและสวิตช์ปิดเหมือนเดิม
import assert from "node:assert/strict";
import { test } from "node:test";
import { ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MAIN_QUEST_SITES } from "@upclass/shared/data/main-quests.ts";
import {
  MEADOW_CROWD_RESPAWN_MS, MEADOW_CROWD_RULES, MEADOW_CROWD_SITES, MEADOW_PACK_RULES, MEADOW_PACK_SITES, MEADOW_PACKS, MEADOW_QUEST_TALK_POINTS, meadowCrowdPlans,
  meadowPackInput, meadowPackOpen, meadowQuestNeeds, meadowReach, meadowRoadGap, meadowSiteDef, meadowStart, meadowUnderCanopy,
  MEADOW_PACK_SWAPS, planMeadowPacks, swapPackPlaces, MEADOW_LOOSE_RULES, MEADOW_LOOSE_SITES,
} from "@upclass/shared/data/meadow-crowd.ts";
import { meadowVariants } from "@upclass/shared/data/meadow-levels.ts";
import { planPacks, ROAD_REACH, roadGapOf } from "@upclass/shared/data/field-packs.ts";
import { MEADOW_ROADS } from "@upclass/shared/data/meadow-roads.ts";
import { MEADOW_QUEST_SITE_AT } from "@upclass/shared/data/meadow-packs.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { isBlocked } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, currentFieldRoomConfig, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { acrossStream, streamRuleFor } from "../../src/rooms/monsters.ts";
import { RESPAWN_DROP_CLEAR, RESPAWN_MONSTER_CLEAR, RESPAWN_PLAYER_CLEAR, RESPAWN_RETRY_MS, aliveMonsters, respawnSpot, spawnClearOf } from "../../src/rooms/respawn-spot.ts";
import { DropState } from "../../src/rooms/state.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";

const R = MEADOW_CROWD_RULES;
const P = MEADOW_PACK_RULES;
/** ทุกตัวในตำแหน่งที่วางจริง (32 จุดเดิมย้ายเข้ากลุ่ม) */
const ALL = MEADOW_PACK_SITES;
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
/** ก่อน G6.92: 32 จุดเดิม + 75 จุดเพิ่มของ G6.76 */
const BEFORE = 107;

test("(G6.92) กลุ่ม: รหัสไม่ซ้ำ รวมทั้งทุ่ง 284 ในกลุ่มไม่เกิน 45% · 32 จุดเดิมอยู่ครบหนึ่งครั้ง ค่ามอนเท่า meadowVariants() · เดินเล่นไม่เกิน 40", () => {
  const ids = MEADOW_PACK_SITES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(MEADOW_PACK_SITES.length, MAIN_QUEST_SITES.length + MEADOW_CROWD_SITES.length);
  // (G6.111) กลุ่มเล็กลง ตัวที่ดึงออกไปเป็นตัวเดี่ยวและคู่ · รวมทั้งทุ่งเท่าเดิม 284 ในกลุ่มไม่เกินราว 45%
  const total = ALL.length + MEADOW_LOOSE_SITES.length;
  assert.equal(total, MEADOW_LOOSE_RULES.limit);
  assert.equal(total, 284);
  assert.ok(ALL.length >= BEFORE && ALL.length <= P.limit && ALL.length / total <= 0.455, `ในกลุ่ม ${ALL.length} รวม ${total}`);
  for (const m of MAIN_QUEST_SITES) {
    const placed = MEADOW_PACK_SITES.filter((s) => s.id === m.id);
    assert.equal(placed.length, 1, m.id);
    assert.deepEqual([placed[0]!.key, placed[0]!.level], [m.key, m.level], m.id);
  }
  for (const s of MEADOW_CROWD_SITES) assert.doesNotThrow(() => meadowSiteDef(s), s.id);
  const codex = meadowVariants();
  MAIN_QUEST_SITES.forEach((site, i) => {
    assert.deepEqual(meadowSiteDef(site), codex[i]!.def, site.id);
    assert.deepEqual({ ...meadowSiteDef(site, MEADOW_CROWD_RESPAWN_MS), respawnMs: codex[i]!.def.respawnMs }, codex[i]!.def, site.id);
  });
  // HP EXP ดาเมจมาจากแถวเดิม: ไม่มีตัวเลขสมดุลใหม่ · เดินเล่นไม่เกิน 40 (สไลม์ใบไม้เดิม 160 ทำกลุ่มแตก)
  // (G6.100) ตัวเดี่ยวและคู่ (def.loose) เดินเล่น MEADOW_LOOSE_RULES.wander
  for (const p of meadowCrowdPlans()) {
    assert.equal(p.def.respawnMs, MEADOW_CROWD_RESPAWN_MS, p.id);
    assert.ok(p.def.wanderRadius <= (p.def.loose ? MEADOW_LOOSE_RULES.wander : P.wander), `${p.id} เดินเล่น ${p.def.wanderRadius}`);
  }
  assert.equal(MEADOW_CROWD_RESPAWN_MS, 20_000);
});

test("(G6.92) ทุกตัว: ห่างขอบถนนในภาพ ≥ 120 · ไม่ทับน้ำ ต้นไม้ หิน ไม่อยู่ใต้พุ่มไม้หรือแถบป่ารอบแมพ เดินถึงจากประตูหมู่บ้าน ห่างประตู จุดเกิด จุดคุยเควส และตัวอื่น ≥ 95", () => {
  const world = currentFieldRoomConfig().collision;
  const reach = meadowReach(world);
  const open = meadowPackOpen(world);
  for (const s of ALL) {
    assert.ok(open(s), s.id);
    assert.ok(meadowRoadGap(s) >= P.roadClear, `${s.id} ห่างถนน ${meadowRoadGap(s).toFixed(0)}`);
    assert.ok(s.x >= R.edge.side && s.y >= R.edge.top && s.x <= world.width - R.edge.side && s.y <= world.height - R.edge.bottom, `${s.id} แถบป่ารอบแมพ`);
    assert.ok(!meadowUnderCanopy(s), `${s.id} ใต้พุ่มไม้`);
    assert.ok(!isBlocked(world, s.x, s.y, R.clearance), `${s.id} ทับของกีดขวาง`);
    assert.ok(reach(s.x, s.y), `${s.id} เดินไม่ถึง`);
    assert.ok(dist(s, MEADOW_01.spawn) >= R.spawnSafe, `${s.id} ในวงปลอดภัย`);
    for (const l of MEADOW_01.links ?? []) assert.ok(dist(s, l) >= R.gateSafe && dist(s, l.arrive) >= R.gateSafe, `${s.id} ใกล้ประตู ${l.id}`);
    for (const q of MEADOW_QUEST_TALK_POINTS) assert.ok(dist(s, q) >= P.questSafe, `${s.id} ใกล้จุดคุยเควส`);
    for (const o of ALL) if (o !== s) assert.ok(dist(s, o) >= P.memberMin, `${s.id} ชิด ${o.id}`);
  }
  // ถนนที่ลากจากภาพ (meadow-roads.ts): อยู่ในแมพ ยาวรวมเกือบทั้งแมพ · ช่อง 960×720 ส่วนใหญ่มีถนนผ่าน
  let length = 0;
  const cells = new Set<string>();
  for (const r of MEADOW_ROADS) {
    for (const [x, y] of r.line) assert.ok(x >= 0 && y >= 0 && x <= world.width && y <= world.height);
    for (let i = 1; i < r.line.length; i++) length += Math.hypot(r.line[i]![0] - r.line[i - 1]![0], r.line[i]![1] - r.line[i - 1]![1]);
    for (const [x, y] of r.line) cells.add(`${Math.floor(x / 960)},${Math.floor(y / 720)}`);
  }
  assert.ok(length > 40_000, `ถนนยาวรวม ${length.toFixed(0)}`);
  assert.ok(cells.size >= 30, `ถนนผ่าน ${cells.size} ช่อง`);
});

test("(G6.92) กลุ่มละ 3–5 ตัว ส่วนใหญ่ 3–4 · ในกลุ่มห่างตัวที่ใกล้สุด 95–130 · ชนิดเดียวกัน (จุดเดิมต่างชนิดเลเวลห่างไม่เกิน 2) · กลุ่มถัดไปไม่ไกลเกินจอ", () => {
  let big = 0;
  for (const p of MEADOW_PACKS) {
    assert.ok(p.members.length >= 3 && p.members.length <= 5, `${p.id} ${p.members.length} ตัว`);
    if (p.members.length === 5) big++;
    for (const m of p.members) {
      const near = Math.min(...p.members.filter((o) => o !== m).map((o) => dist(m, o)));
      assert.ok(near >= P.memberMin && near <= P.memberMax, `${p.id} ${m.id} ห่างเพื่อนในกลุ่ม ${near.toFixed(0)}`);
      assert.ok(dist(m, p) <= P.packRadius + 40, `${p.id} ${m.id} ไกลกลางกลุ่ม`);
      if (/^x/.test(m.id)) assert.deepEqual([m.key, m.level], [p.key, p.level], `${p.id} ${m.id}`);
      else assert.ok(Math.abs(m.level - p.level) <= 2, `${p.id} ${m.id} Lv ${m.level} ในกลุ่ม Lv ${p.level}`);
    }
  }
  assert.ok(big <= MEADOW_PACKS.length * 0.2, `กลุ่ม 5 ตัว ${big}/${MEADOW_PACKS.length}`);
  const nn = MEADOW_PACKS.map((p) => Math.min(...MEADOW_PACKS.filter((o) => o !== p).map((o) => dist(p, o)))).sort((a, b) => a - b);
  const median = nn[nn.length >> 1]!;
  assert.ok(median >= 480 && median <= 650, `ศูนย์กลางถึงกลุ่มที่ใกล้สุด (มัธยฐาน) ${median.toFixed(0)}`);
  // จอ 1920 ที่ซูม 0.805 เห็นกว้าง 2385: กลุ่มที่ใกล้สุดอยู่ในระยะครึ่งจอ (1192) ทุกกลุ่ม
  assert.ok(nn[nn.length - 1]! <= 1192, `ไกลสุด ${nn[nn.length - 1]!.toFixed(0)}`);
});

test("(G6.92) เลเวลและเควส: ใกล้ประตูหมู่บ้านสไลม์ใบไม้มากสุดและไม่เกิน Lv 4 · ขอบแมพไกลเลเวลสูง · เควสล่าทุกข้อมีมอนในช่วงเลเวลไม่น้อยกว่าก่อน", () => {
  const near = ALL.filter((s) => dist(s, meadowStart()) < R.slimeNearPx);
  const byKey = new Map<string, number>();
  for (const s of near) byKey.set(s.key, (byKey.get(s.key) ?? 0) + 1);
  const slimes = byKey.get("leaf-slime") ?? 0;
  assert.ok(slimes > 0);
  for (const [key, n] of byKey) if (key !== "leaf-slime") assert.ok(slimes > n, `${key} ${n} ≥ สไลม์ ${slimes}`);
  for (const s of ALL) {
    const d = dist(s, meadowStart());
    if (d < R.slimeNearPx) assert.ok(s.level <= 4, `${s.id} ใกล้ประตูแต่ Lv ${s.level}`);
    if (d > 4500) assert.ok(s.level >= 7, `${s.id} ขอบแมพแต่ Lv ${s.level}`);
  }
  const needs = meadowQuestNeeds();
  assert.equal(needs.length, 5);
  for (const n of needs) {
    const have = ALL.filter((s) => s.key === n.key && s.level >= n.min && s.level <= n.max).length;
    assert.ok(have >= n.count, `${n.key} Lv ${n.min}–${n.max}: ${have} < ${n.count}`);
  }
});

test("(G6.92) เป้าเควสล่าและจุดล่าถัดไปชี้ตำแหน่งที่วางจริงของจุดเควส (ในกลุ่ม) ไม่ใช่จุดเดิมของ Codex", () => {
  assert.equal(Object.keys(MEADOW_QUEST_SITE_AT).length, MAIN_QUEST_SITES.length);
  for (const site of MAIN_QUEST_SITES) {
    const placed = MEADOW_PACK_SITES.find((s) => s.id === site.id)!;
    assert.deepEqual(MEADOW_QUEST_SITE_AT[site.id], { x: placed.x, y: placed.y }, site.id);
  }
  // ตัวอย่างจากรอบเล่น: ปูหิน m17 ย้ายจาก 4130,2770 เข้ากลุ่มปู
  assert.notDeepEqual(MEADOW_QUEST_SITE_AT.m17, { x: 4130, y: 2770 });
});

test("(G6.92) ตัววางกลุ่ม (field-packs.ts) แล้วแลกที่ (G6.97) ให้ MEADOW_PACKS เท่าเดิมทุกตัว ทุกค่า ลำดับเดิม", () => {
  const plan = planMeadowPacks(currentFieldRoomConfig().collision);
  assert.equal(JSON.stringify(plan), JSON.stringify(MEADOW_PACKS));
});

test("(G6.97) ผู้เล่นใหม่ออกประตูหมู่บ้าน: กลุ่มที่ใกล้สุดและสไลม์ใบไม้ตัวที่ใกล้สุดเป็น Lv 1–2 · แลกแค่จุดยืน รหัส ชนิด เลเวลเดิม", () => {
  const start = meadowStart();
  const nearestPack = [...MEADOW_PACKS].sort((a, b) => dist(a, start) - dist(b, start))[0]!;
  assert.ok(nearestPack.members.every((m) => m.level <= 2), `${nearestPack.id} Lv ${nearestPack.members.map((m) => m.level).join("/")}`);
  const slimes = ALL.filter((s) => s.key === "leaf-slime").sort((a, b) => dist(a, start) - dist(b, start));
  assert.ok(slimes[0]!.level <= 2, `สไลม์ใกล้สุด ${slimes[0]!.id} Lv ${slimes[0]!.level}`);
  // สไลม์ 6 ตัวแรกที่เดินถึงจากประตูเป็น Lv 1–2 ทั้งหมด (ตัวเลเวลต่ำในกลุ่มยืนฝั่งประตู)
  const firstHard = slimes.findIndex((s) => s.level > 2);
  assert.ok(firstHard >= 6, `สไลม์ Lv 3 ขึ้นไปตัวแรกเป็นตัวที่ ${firstHard + 1} (${slimes[firstHard]?.id} ที่ ${dist(slimes[firstHard]!, start).toFixed(0)})`);
  // เทียบกับตัววางกลุ่มก่อนแลก: จุดยืนชุดเดิม ตัวเดิม ทุกกลุ่มอื่นไม่ขยับ
  const before = planPacks(meadowPackInput(currentFieldRoomConfig().collision));
  const swapped = new Set(MEADOW_PACK_SWAPS.flatMap((s) => [s.a, s.b]));
  const spots = (packs: typeof MEADOW_PACKS) => packs.filter((p) => swapped.has(p.id)).flatMap((p) => p.members.map((m) => `${m.x},${m.y}`)).sort();
  assert.deepEqual(spots(MEADOW_PACKS), spots(before));
  const who = (packs: typeof MEADOW_PACKS) => packs.flatMap((p) => p.members.map((m) => `${m.id} ${m.key} ${m.level}`)).sort();
  assert.deepEqual(who(MEADOW_PACKS), who(before));
  for (const p of before.filter((p) => !swapped.has(p.id))) assert.deepEqual(MEADOW_PACKS.find((q) => q.id === p.id), p, p.id);
  for (const p of before.filter((p) => swapped.has(p.id))) {
    const now = MEADOW_PACKS.find((q) => q.id === p.id)!;
    assert.deepEqual([now.key, now.level], [p.key, p.level], p.id);
  }
  // ตัวที่อยู่ต่อยืนที่เดิม
  for (const s of MEADOW_PACK_SWAPS) for (const id of s.stay ?? []) {
    const was = before.flatMap((p) => p.members).find((m) => m.id === id)!;
    const now = MEADOW_PACKS.find((p) => p.id === s.a)!.members.find((m) => m.id === id)!;
    assert.deepEqual([now.x, now.y], [was.x, was.y], id);
  }
});

test("(G6.97) swapPackPlaces: แลกจุดยืนสองกลุ่ม · ตัวที่อยู่ต่อย้ายไปกลุ่ม a · จำนวนไม่พอดีจุด = ผิด", () => {
  const m = (id: string, x: number, y: number) => ({ id, key: "leaf-slime", level: 1, x, y });
  const a = { id: "a", key: "leaf-slime", level: 1, x: 0, y: 0, members: [m("a1", 0, 0), m("a2", 100, 0)] };
  const b = { id: "b", key: "leaf-slime", level: 1, x: 1000, y: 0, members: [m("b1", 1000, 0), m("b2", 1100, 0), m("b3", 1000, 100)] };
  const [na, nb] = swapPackPlaces([a, b], [{ a: "a", b: "b", stay: ["b3"] }]);
  assert.deepEqual(na!.members.map((x) => [x.id, x.x, x.y]), [["a1", 1000, 0], ["a2", 1100, 0], ["b3", 1000, 100]]);
  assert.deepEqual(nb!.members.map((x) => [x.id, x.x, x.y]), [["b1", 0, 0], ["b2", 100, 0]]);
  assert.deepEqual([na!.x, na!.y, nb!.x, nb!.y], [1033, 33, 50, 0]);
  // near: เลเวลต่ำยืนจุดใกล้ near ก่อน
  const lv = (id: string, level: number, x: number) => ({ id, key: "leaf-slime", level, x, y: 0 });
  const c = { id: "c", key: "leaf-slime", level: 2, x: 0, y: 0, members: [lv("c3", 3, 0), lv("c1", 1, 100)] };
  const d = { id: "d", key: "leaf-slime", level: 2, x: 0, y: 0, members: [lv("d2", 2, 500), lv("d1", 1, 900)] };
  const [nc, nd] = swapPackPlaces([c, d], [{ a: "c", b: "d" }], { x: 0, y: 0 });
  assert.deepEqual(nc!.members.map((x) => [x.id, x.x]), [["c3", 900], ["c1", 500]]);
  assert.deepEqual(nd!.members.map((x) => [x.id, x.x]), [["d2", 100], ["d1", 0]]);
  assert.throws(() => swapPackPlaces([a, b], [{ a: "a", b: "b" }]));
  assert.throws(() => swapPackPlaces([a, b], [{ a: "a", b: "zz" }]));
});

test("(G6.92) roadGapOf: บนเส้นกลาง = -ครึ่งความกว้าง · ห่างออกมาเพิ่มตามระยะ · ไกลเกิน ROAD_REACH คืน ROAD_REACH", () => {
  const gap = roadGapOf([{ half: 60, line: [[1000, 1000], [2000, 1000]] }]);
  assert.equal(gap({ x: 1500, y: 1000 }), -60);
  assert.equal(gap({ x: 1500, y: 1180 }), 120);
  assert.equal(gap({ x: 2100, y: 1000 }), 40);
  assert.equal(gap({ x: 5000, y: 5000 }), ROAD_REACH);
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

test("ห้องทุ่งใบอ่อน: ค่าเริ่ม 32 + จุดเพิ่ม เกิดใหม่ 20 วินาที · meadowCrowd false = 32 จุดเดิม 8 วินาที", async (t) => {
  const room = await fieldRoom(t);
  assert.equal(room.state.monsters.size, ALL.length + MEADOW_LOOSE_SITES.length);
  for (const s of MEADOW_LOOSE_SITES) assert.equal(room.state.monsters.get(`band-${s.id}`)?.level, s.level, s.id);
  for (const s of ALL) assert.equal(room.state.monsters.get(`band-${s.id}`)?.level, s.level, s.id);
  const m = room.monster("band-x1");
  assert.equal(m.def.respawnMs, MEADOW_CROWD_RESPAWN_MS);
  m.packMates = undefined; // (G6.106) ดูจุดเกิดของตัวเดียว ฝูงกลับมาพร้อมกันอยู่ใน pack-return.test.ts
  m.die(room.now);
  room.advance(MEADOW_CROWD_RESPAWN_MS - 100);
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
  m.packMates = undefined; // (G6.106) ดูตัวเดียว · ฝูงกลับมาพร้อมกันตรวจใน pack-return.test.ts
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
  room.advance(MEADOW_CROWD_RESPAWN_MS + 100);
  assert.equal(m.alive, true);
  assert.ok(dist(m.state, drop) >= RESPAWN_DROP_CLEAR, "ไม่บังของ");
  assert.deepEqual(m.home, { x: m.state.x, y: m.state.y }, "บ้านของชีวิตนี้คือจุดที่เกิด");
  assert.deepEqual(m.site, site, "จุดเกิดตามข้อมูลไม่เปลี่ยน");
  room.state.drops.delete(drop.id);
  m.die(room.now);
  room.advance(MEADOW_CROWD_RESPAWN_MS + 100);
  assert.deepEqual([m.state.x, m.state.y], [site.x, site.y], "ของหายแล้วกลับมาเกิดที่จุดเดิม");

  // ผู้เล่นยืนทับจุดเกิด (แทนตัวตอบของห้องให้เห็นคนที่จุดเกิด)
  const room2 = room;
  const clear = m.spawnClear;
  m.spawnClear = (p: { x: number; y: number }) => clear(p) && dist(p, site) >= RESPAWN_PLAYER_CLEAR;
  m.die(room2.now);
  room2.advance(MEADOW_CROWD_RESPAWN_MS + 100);
  assert.equal(m.alive, true);
  assert.ok(dist(m.state, site) >= RESPAWN_PLAYER_CLEAR, "ไม่ทับผู้เล่น");

  // ไม่มีที่ว่างเลย: ยังไม่เกิด ลองใหม่ทุก RESPAWN_RETRY_MS
  m.spawnClear = () => false;
  m.die(room2.now);
  room2.advance(MEADOW_CROWD_RESPAWN_MS + 2000);
  assert.equal(m.alive, false);
  m.spawnClear = clear;
  room2.advance(RESPAWN_RETRY_MS + 100);
  assert.equal(m.alive, true);
  assert.deepEqual([m.state.x, m.state.y], [site.x, site.y]);
});

/**
 * (G18.84 แชมป์ E 25 ธ.ค. 2026) ระยะจากมอนที่เกิดใหม่ถึงเพื่อนและมอนที่ยังมีชีวิตตัวที่ใกล้สุด วัดทันทีที่เกิด
 * (ในทิกที่เกิด ก่อนตัวอื่นขยับ) · วัดหลัง advance จบไม่ได้: เพื่อนยังเดินต่ออีก 2–3 ทิก (ราว 3 px) จึงต่ำกว่าเกณฑ์ได้
 * ทั้งที่เกิดถูกกฎ (วัด 3000 รอบ: ตอนเกิดต่ำสุด 60.0 · ตอนจบต่ำกว่า 60 อยู่ 4 รอบ)
 */
function watchSpawn(room: any, m: any, mate: any): () => { mate: number; nearest: number } {
  let seen: { mate: number; nearest: number } | undefined;
  const update = m.update.bind(m);
  m.update = (host: unknown, dt: number) => {
    const was = m.alive;
    update(host, dt);
    if (was || !m.alive) return;
    let nearest = Infinity;
    for (const o of room.monsterBrains.values()) if (o !== m && o.alive) nearest = Math.min(nearest, dist(o.state, m.state));
    seen = { mate: dist(m.state, mate.state), nearest };
  };
  return () => {
    assert.ok(seen, "ยังไม่เกิด");
    const got = seen;
    seen = undefined;
    return got;
  };
}

test("(G6.92) เกิดใหม่ไม่ทับเพื่อนในกลุ่มที่ยังมีชีวิต · กลับมาที่จุดเดิมเมื่อว่าง · มอนในห้องเดินเล่นไม่เกิน 40", async (t) => {
  assert.equal(spawnClearOf({ x: 0, y: 0 }, [], [], [{ x: RESPAWN_MONSTER_CLEAR, y: 0 }]), true);
  assert.equal(spawnClearOf({ x: 0, y: 0 }, [], [], [{ x: RESPAWN_MONSTER_CLEAR - 1, y: 0 }]), false);
  assert.deepEqual([...aliveMonsters([{ alive: true, state: { x: 1, y: 2 } }, { alive: false, state: { x: 3, y: 4 } }])], [{ x: 1, y: 2 }]);
  const room = await fieldRoom(t);
  for (const id of room.state.monsters.keys()) assert.ok(room.monster(id).def.wanderRadius <= (room.monster(id).def.loose ? MEADOW_LOOSE_RULES.wander : MEADOW_PACK_RULES.wander), id);
  const pack = MEADOW_PACKS.find((p) => p.key === "leaf-slime" && p.members.length >= 4)!;
  const [a, b] = pack.members;
  const m = room.monster(`band-${a!.id}`);
  const mate = room.monster(`band-${b!.id}`);
  const atSpawn = watchSpawn(room, m, mate);
  m.packMates = undefined; // (G6.106) เหมือนตัวที่กลับมาก่อนเพื่อนเพราะรอครบ capMs
  m.die(room.now);
  // เพื่อนในกลุ่มเดินมายืนทับจุดเกิด
  mate.state.x = m.site.x;
  mate.state.y = m.site.y;
  room.advance(MEADOW_CROWD_RESPAWN_MS + 100);
  assert.equal(m.alive, true);
  const seen = atSpawn();
  assert.ok(seen.mate >= RESPAWN_MONSTER_CLEAR, `ไม่ทับเพื่อน (ตอนเกิดห่าง ${seen.mate.toFixed(1)})`);
  assert.ok(seen.nearest >= RESPAWN_MONSTER_CLEAR, `ไม่ทับมอนตัวไหนในห้อง (ตอนเกิดห่าง ${seen.nearest.toFixed(1)})`);
  assert.ok(dist(m.state, m.site) <= 200, "เกิดข้างกลุ่ม");
  // (G18.84) ตัวอื่นเดินเล่นสุดระยะก็ยังห่างจุดเกิดไม่น้อยกว่าเกณฑ์: จุดเดิมว่างเสมอเมื่อเพื่อนกลับบ้าน (ข้างล่างไม่สุ่มพัง)
  for (const [id, o] of room.monsterBrains) if (o !== m) assert.ok(dist(o.site, m.site) - o.def.wanderRadius >= RESPAWN_MONSTER_CLEAR, id);
  mate.state.x = b!.x;
  mate.state.y = b!.y;
  m.die(room.now);
  room.advance(MEADOW_CROWD_RESPAWN_MS + 100);
  assert.ok(atSpawn().nearest >= RESPAWN_MONSTER_CLEAR);
  assert.deepEqual([m.state.x, m.state.y], [m.site.x, m.site.y], "ว่างแล้วกลับจุดเดิม");
});
