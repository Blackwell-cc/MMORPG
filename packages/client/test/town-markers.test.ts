import { WORLD_MARKET_NPC, WORLD_MARKET_PROP, WORLD_MARKET_MARKER } from "@upclass/shared/data/world-market-site.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { shownMarkers, type MarkerSpec } from "../src/logic/town-markers.ts";
import { TOWN_01 } from "@upclass/shared/data/town-01.ts";
import { TOWN_V69_ACTORS, TOWN_V69_MARKERS } from "@upclass/shared/data/town-v69.generated.ts";
import { npcsOnMap } from "@upclass/shared/data/npcs.ts";

const npc = (id: string, name: string, role: "talk" | "board" | "ambient", x: number, y: number) => ({ id, name, role, x, y, mapId: "town-01", lines: [] });
const NPCS = [
  npc("guild-clerk", "เจ้าหน้าที่กิลด์", "talk", 4055, 1206),
  npc("quest-board", "กระดานภารกิจ", "board", 3345, 1070),
  npc("gate-guard-west", "ยามประตู", "ambient", 3610, 1021),
];
const MARKERS: MarkerSpec[] = [
  { kind: "talk", id: "guild-clerk", label: "เจ้าหน้าที่กิลด์", x: 4055, y: 1206, offsetY: 167 },
  { kind: "interact", id: "board", label: "กระดานภารกิจ", x: 3345, y: 1070, offsetY: 213 },
  { kind: "exit", id: "gate", label: "ทางไปทุ่งใบอ่อน", x: 6060, y: 550, offsetY: 249 },
  // คนประกอบฉากที่เซิร์ฟเวอร์ยังไม่มีบท: ไม่มีป้าย
  { kind: "talk", id: "smith", label: "ช่างตีเหล็ก", x: 1390, y: 1720, offsetY: 167 },
  // ยามยืนตรงจุด NPC แต่เป็น ambient: ไม่มีป้าย
  { kind: "talk", id: "guard", label: "ยาม", x: 3610, y: 1021, offsetY: 167 },
];
const GATE = { id: "meadow-gate", label: "ทางไปทุ่งใบอ่อน", x: 6060, y: 550, radius: 56, arrive: { x: 6060, y: 785 } };

test("town labels: only server NPCs that can be talked to or opened, plus open exits", () => {
  const shown = shownMarkers(MARKERS, NPCS, [{ ...GATE, to: "meadow-01" }]);
  assert.deepEqual(shown, [
    { kind: "talk", label: "เจ้าหน้าที่กิลด์", x: 4055, y: 1206 - 167, npcId: "guild-clerk" },
    { kind: "interact", label: "กระดานภารกิจ", x: 3345, y: 1070 - 213, npcId: "quest-board" },
    { kind: "exit", label: "ทางไปทุ่งใบอ่อน", x: 6060, y: 550 - 249, linkId: "meadow-gate" },
  ]);
});

test("town labels: a closed exit (no destination) or a marker outside the link circle shows nothing", () => {
  const closed = shownMarkers(MARKERS, NPCS, [{ ...GATE, to: null }]);
  assert.equal(closed.some((m) => m.kind === "exit"), false);
  const far = shownMarkers(MARKERS, NPCS, [{ ...GATE, x: 6060 + 57, to: "meadow-01" }]);
  assert.equal(far.some((m) => m.kind === "exit"), false);
});

test("town labels: the label name comes from the server NPC, the spot must match within 4 px", () => {
  const renamed = shownMarkers([{ ...MARKERS[0]!, label: "ชื่อในภาพ" }], NPCS, []);
  assert.equal(renamed[0]?.label, "เจ้าหน้าที่กิลด์");
  assert.equal(shownMarkers([{ ...MARKERS[0]!, x: 4055 + 4 }], NPCS, []).length, 1);
  assert.equal(shownMarkers([{ ...MARKERS[0]!, x: 4055 + 5 }], NPCS, []).length, 0);
});

// ---------- ข้อมูลจริงของเมือง v69 (ภาพ/ป้ายของ Codex ตรงกับ NPC และจุดเชื่อมของเซิร์ฟเวอร์) ----------

test("v69 town: every server NPC stands on a scenery actor (body drawn by the scene, not twice)", () => {
  for (const n of npcsOnMap("town-01")) {
    if (n.role === "board" || n.id === WORLD_MARKET_NPC) continue; // กระดานเป็นของประกอบ (props) ไม่ใช่คน
    const actor = TOWN_V69_ACTORS.find((a) => Math.hypot(a.x - n.x, a.y - n.y) <= 4);
    assert.ok(actor, `${n.id} at (${n.x},${n.y}) has no actor in TOWN_V69_ACTORS`);
  }
  const board = npcsOnMap("town-01").find((n) => n.role === "board")!;
  assert.ok(TOWN_01.props.some((p) => p.id === "board" && Math.hypot(p.x - board.x, p.y - board.y) <= 4), "board prop under the quest-board NPC");
});

test("v69 town: labels shown = clerk + board + the open gate; scenery-only NPCs and guards get none", () => {
  const shown = shownMarkers(TOWN_V69_MARKERS as MarkerSpec[], npcsOnMap("town-01"), TOWN_01.links ?? []);
  assert.deepEqual(
    shown.map((s) => s.npcId ?? s.linkId).sort(),
    ["guild-clerk", "kai", "luna", "meadow-gate", "potion-seller", "quest-board", "smith", "storage-clerk", "town-buyer", "trainer"],
  );
  // (G10.64) ไคและลูน่า: ภาพไม่มีป้ายให้ ป้ายชื่อขึ้นเหนือหัวสูงเท่าคนอื่น · ลูน่ายืนชิดมีนา ป้ายจึงยกเหนือป้ายมีนาหนึ่งแถว
  const mina = shown.find((s) => s.npcId === "guild-clerk")!;
  for (const id of ["kai", "luna"]) {
    const n = npcsOnMap("town-01").find((x) => x.id === id)!;
    assert.deepEqual(shown.filter((s) => s.npcId === id).map((s) => [s.label, s.x, s.y]), [[n.name, n.x, id === "luna" ? mina.y - 44 : n.y - 167]], id);
  }
  // (คลัง N10 · 14 ธ.ค.) เจ้าหน้าที่คลังมีป้ายแล้ว: ป้ายขึ้นที่ merchant คนที่ 4420, 2990 (ไม่ใช่พ่อค้าตลาดที่รหัสป้ายซ้ำกัน)
  const clerk = shown.find((s) => s.npcId === "storage-clerk")!;
  assert.deepEqual([clerk.label, clerk.x], ["เรน · เจ้าหน้าที่คลัง", 4420]); // (G8.21) ชื่อ G8.24 + คำบอกหน้าที่
  // (ร้านยารอบ 2 · 14 ธ.ค.) แม่ค้าน้ำยาเป็นร้านแล้ว: ป้ายในฉากขึ้นด้วยชื่อจากเซิร์ฟเวอร์
  assert.equal(shown.find((s) => s.npcId === "potion-seller")?.label, "พริม · แม่ค้าน้ำยา");
  // (อุปกรณ์ ขั้น B · 14 ธ.ค.) ช่างตีเหล็กเป็นร้านแล้ว: ป้ายในฉากขึ้นด้วยชื่อจากเซิร์ฟเวอร์
  assert.equal(shown.find((s) => s.npcId === "smith")?.label, "บรอน · ช่างตีเหล็ก");
  const gate = (TOWN_01.links ?? []).find((l) => l.to === "meadow-01")!;
  const exit = shown.find((s) => s.kind === "exit")!;
  assert.equal(exit.x, gate.x);
  assert.ok(exit.y < gate.y, "exit label floats above the gate");
});

test("v69 town: the buy-back shop stands on the market merchant spot and shows only its own label", () => {
  const shown = shownMarkers(TOWN_V69_MARKERS as MarkerSpec[], npcsOnMap("town-01"), TOWN_01.links ?? []);
  const merchant = TOWN_V69_MARKERS.find((m) => m.label === "พ่อค้าตลาด")!;
  const buyer = npcsOnMap("town-01").find((n) => n.id === "town-buyer")!;
  assert.deepEqual({ x: buyer.x, y: buyer.y }, { x: merchant.x, y: merchant.y }, "town-buyer stands where the scenery label พ่อค้าตลาด sits");
  const atShop = shown.filter((s) => s.x === merchant.x && s.y === merchant.y - merchant.offsetY);
  assert.deepEqual(atShop.map((s) => [s.npcId, s.label]), [["town-buyer", "โทบี้ · พ่อค้ารับซื้อของ"]]);
  assert.ok(!shown.some((s) => s.label === "พ่อค้าตลาด"), "the scenery name is never drawn");
});

test("the plaza market has a real prop and its own clickable marker",()=>{
  const market=npcsOnMap("town-01").find(n=>n.id===WORLD_MARKET_NPC)!;
  assert.ok(market.market);
  assert.ok(TOWN_01.props.some(p=>p.id===WORLD_MARKET_PROP));
  const shown=shownMarkers([...TOWN_V69_MARKERS,WORLD_MARKET_MARKER],npcsOnMap("town-01"),TOWN_01.links??[]);
  assert.equal(shown.filter(s=>s.npcId===WORLD_MARKET_NPC).length,1);
});
