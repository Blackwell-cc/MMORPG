import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PINES_OPEN, PLUM_OPEN } from "@upclass/shared/data/west-access.ts";
import { MAP_PICTURES, MAP_UI, QUEST_UI, DIALOG_PORTRAIT_WINDOW, borderImage } from "../src/art/ui/v71-art.ts";
import { IDLE_PAD, idleFrameAt, idleFrameRect, npcPhase, portraitPlacement, speakerAt, stillRect, type IdleSheet } from "../src/logic/npc-idle.ts";
import { TOWN_V69_ACTORS } from "@upclass/shared/data/town-v69.generated.ts";
import { npcsOnMap } from "@upclass/shared/data/npcs.ts";

const art = (path: string) => fileURLToPath(new URL(`../public/art/v71/${path}`, import.meta.url));
const json = (path: string) => JSON.parse(readFileSync(art(path), "utf8")) as Record<string, unknown>;
/** ขนาดภาพ PNG จากหัวไฟล์ */
const pngSize = (path: string): [number, number] => {
  const b = readFileSync(art(path));
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

type Sprite = { file: string; cell: [number, number]; worldWidth: number; worldHeight: number; nineSlice?: Record<string, number>; portraitWindow?: number[] };

test("v71 quest UI numbers match quest/manifest.json and the PNG files", () => {
  const m = json("quest/manifest.json") as { status: string; sprites: Record<string, Sprite> };
  assert.equal(m.status, "approved");
  const ids: Record<string, string> = { dialog: "dialog", next: "next", nextHover: "next-hover", nextPressed: "next-pressed", board: "quest-board", row: "quest-row", tracker: "tracker", stamp: "stamp", check: "check", keyE: "key-e", close: "close", crest: "guild-crest", notice: "notice", ledger: "ledger", corner: "corner" };
  for (const [key, piece] of Object.entries(QUEST_UI)) {
    const s = m.sprites[ids[key]!];
    assert.ok(s, key);
    assert.equal(piece.file, s.file, key);
    assert.deepEqual(piece.cell, s.cell, key);
    assert.deepEqual(piece.size, [s.worldWidth, s.worldHeight], key);
    assert.deepEqual(pngSize(`quest/${s.file}`), s.cell, `${key} png`);
    if (s.nineSlice) assert.deepEqual("nineSlice" in piece ? piece.nineSlice : undefined, s.nineSlice, key);
  }
  assert.deepEqual([...DIALOG_PORTRAIT_WINDOW], m.sprites.dialog!.portraitWindow);
});

test("v71 map UI numbers match map/manifest.json; one WebP 1920x1080 per map", () => {
  const m = json("map/manifest.json") as { status: string; sprites: Record<string, Sprite>; maps: Record<string, Sprite> };
  assert.equal(m.status, "approved");
  const ids: Record<string, string> = { frame: "frame", viewport: "viewport", compass: "compass", close: "close", self: "self", other: "other", landmark: "landmark", exit: "exit", lock: "lock", markLabel: "mark-label", exitLabel: "exit-label", closedLabel: "closed-label", transfer: "transfer", townBadge: "town-01-badge", meadowBadge: "meadow-01-badge" };
  for (const [key, piece] of Object.entries(MAP_UI)) {
    const s = m.sprites[ids[key]!];
    assert.ok(s, key);
    assert.equal(piece.file, s.file, key);
    assert.deepEqual(piece.cell, s.cell, key);
    assert.deepEqual(piece.size, [s.worldWidth, s.worldHeight], key);
    assert.deepEqual(pngSize(`map/${s.file}`), s.cell, `${key} png`);
    if (s.nineSlice) assert.deepEqual("nineSlice" in piece ? piece.nineSlice : undefined, s.nineSlice, key);
  }
  for (const [mapId, file] of Object.entries(MAP_PICTURES)) {
    const s = m.maps[mapId === "meadow-01" && PINES_OPEN ? "meadow-pines" : mapId === "hollowwood-01" && PLUM_OPEN ? "hollowwood-plum" : mapId];
    assert.ok(s, mapId);
    assert.equal(s.file, file);
    assert.deepEqual(s.cell, [1920, 1080]);
    const layout = MAP_LAYOUTS[mapId];
    assert.ok(layout, mapId);
    assert.deepEqual([s.worldWidth, s.worldHeight], [layout.width, layout.height], mapId);
    const head = readFileSync(art(`map/${file}`)).subarray(0, 12).toString("latin1");
    assert.ok(head.startsWith("RIFF") && head.endsWith("WEBP"), `${file} is WebP`);
  }
});

test("9-slice as CSS border-image: edges shown at half the source size, middle stretched", () => {
  assert.equal(borderImage("/a.png", QUEST_UI.dialog.nineSlice), 'url("/a.png") 110 96 128 308 fill / 55px 48px 64px 154px stretch');
});

const NPC = json("npc/manifest.json") as { status: string; cast: Record<string, IdleSheet & { status: string }> };

test("v71 idle sheets: 6x4 cells of the v70 still plus a clear border; image size matches; visible height stays 125", () => {
  assert.equal(NPC.status, "approved");
  assert.equal(Object.keys(NPC.cast).length, 8);
  for (const [id, s] of Object.entries(NPC.cast)) {
    assert.equal(s.status, "approved", id);
    assert.equal(s.columns, 6, id);
    assert.equal(s.frames, 24, id);
    assert.equal(s.frameMs.length, 24, id);
    assert.ok(Math.abs(s.frameMs.reduce((a, b) => a + b, 0) - s.durationS * 1000) < 1, `${id} frame times add up to durationS`);
    assert.deepEqual(pngSize(`npc/${s.file}`), [s.cell[0] * 6, s.cell[1] * 4], id);
    assert.deepEqual(s.anchor, [s.cell[0] / 2, s.cell[1]], `${id} anchored at the feet`);
    // ช่องสูง worldHeight แต่ตัวคนจริง (หักขอบบน 20) ยังสูง 125
    const visible = (s.worldHeight * (s.cell[1] - IDLE_PAD.top)) / s.cell[1];
    assert.ok(Math.abs(visible - 125) < 0.01, `${id} visible ${visible}`);
  }
});

test("idle frame timing follows frameMs, wraps, and phases differ per spot", () => {
  const s = NPC.cast["guild-clerk"]!;
  assert.equal(idleFrameAt(0, s), 0);
  assert.equal(idleFrameAt(0.282, s), 0);
  assert.equal(idleFrameAt(0.284, s), 1);
  assert.equal(idleFrameAt(s.durationS - 0.001, s), 23);
  assert.equal(idleFrameAt(s.durationS + 0.001, s), 0);
  assert.equal(idleFrameAt(-0.001, s), 23);
  const phases = TOWN_V69_ACTORS.map((a) => npcPhase(a.x, a.y));
  assert.ok(phases.every((p) => p >= 0 && p < 1));
  assert.equal(new Set(phases.map((p) => p.toFixed(6))).size, TOWN_V69_ACTORS.length, "45 spots, 45 different phases");
  assert.deepEqual(idleFrameRect(s, 7), { sx: 295, sy: 494, sw: 295, sh: 494 });
});

test("portrait: frame 0 minus the clear border is the v70 still; head-to-waist 250x280 bottom-centre on 254x292", () => {
  const s = NPC.cast["guild-clerk"]!;
  assert.deepEqual(stillRect(s), { sx: 10, sy: 20, sw: 275, sh: 474 });
  const p = portraitPlacement(275);
  assert.deepEqual({ dx: p.dx, dy: p.dy, dw: p.dw, dh: p.dh }, { dx: 2, dy: 12, dw: 250, dh: 280 });
  assert.equal(p.sw, 275);
  assert.equal(p.sh, 308);
});

test("speaker = the townsperson standing on the server NPC's spot (sprite and flip), not a guess by name", () => {
  const clerk = npcsOnMap("town-01").find((n) => n.id === "guild-clerk")!;
  assert.deepEqual(speakerAt(clerk, TOWN_V69_ACTORS), { sprite: "guild-clerk", x: 4055, y: 1206, flip: true, role: "talk" });
  // ไม่มีใครยืนตรงนั้น: ไม่มีภาพ
  assert.equal(speakerAt({ x: 100, y: 100 }, TOWN_V69_ACTORS), undefined);
  // ห่าง 5 พิกเซลขึ้นไปไม่นับ
  assert.equal(speakerAt({ x: 4055 + 5, y: 1206 }, TOWN_V69_ACTORS), undefined);
  // คุยได้ทุกคนที่เซิร์ฟเวอร์มี: ทุก NPC ที่ไม่ใช่กระดานมีคนยืนตรงจุด · เจ้าหน้าที่ตลาดโลกอยู่ในภาพศาลาแล้ว (G6.224)
  for (const n of npcsOnMap("town-01").filter((n) => n.role !== "board" && !n.market)) assert.ok(speakerAt(n, TOWN_V69_ACTORS), n.id);
});

test("name tags: close players stack (self stays put, the one in front keeps its place); far apart = no lift", async () => {
  const { stackPlates } = await import("../src/logic/nameplates.ts");
  const plate = (id: string, x: number, y: number, self = false) => ({ id, x, top: y - 170, width: 160, height: 38, depth: y, self });
  // ยืนห่างกัน: ไม่ยก
  assert.deepEqual([...stackPlates([plate("a", 100, 500), plate("b", 400, 500)]).values()], [0, 0]);
  // ยืนซ้อนกัน: ตัวเราอยู่ที่เดิม อีกคนยกขึ้นเหนือป้ายเรา (สูงป้าย + ช่อง 2)
  const lift = stackPlates([plate("me", 100, 500, true), plate("b", 110, 520)]);
  assert.equal(lift.get("me"), 0);
  assert.equal(lift.get("b"), 20 + 38 + 2);
  // สามคนไม่มีตัวเรา: คนหน้าสุดอยู่ที่เดิม คนถัดไปยกเป็นชั้น ไม่มีป้ายไหนทับกัน
  const three = stackPlates([plate("x", 100, 500), plate("y", 105, 505), plate("z", 95, 510)]);
  assert.equal(three.get("z"), 0);
  const tops = ["x", "y", "z"].map((id) => ({ id, top: ({ x: 330, y: 335, z: 340 } as Record<string, number>)[id]! - three.get(id)! })).sort((a, b) => a.top - b.top);
  for (let i = 1; i < tops.length; i++) assert.ok(tops[i]!.top - tops[i - 1]!.top >= 40, JSON.stringify(tops));
});
