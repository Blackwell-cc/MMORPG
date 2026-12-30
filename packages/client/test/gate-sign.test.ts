// (G9.91) ป้ายประตูวาร์ปปักอยู่กับที่เหนือวง: ตรวจประตูทุกบานของทุกแมพ รวมแมพที่ยังล็อก
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { MapLayout, MapLink } from "@upclass/shared/data/maps.ts";
import { blockRects, V34 } from "../src/art/hud/v34-layout.ts";
import { railCoversGate, SIGN_FADED, SIGN_GAP, SIGN_SCALE, SIGN_TOP_ROOM, signAlpha, signPlace, type SignBox } from "../src/art/world/gate-sign.ts";
import { paintMeadow, suggested } from "../src/art/world/paint-meadow.ts";
import { paintVillage } from "../src/art/world/paint-village.ts";
import { cameraScale } from "../src/logic/camera-zoom.ts";

// แมพที่ยังล็อกเข้ามาอยู่ในรายการด้วยสวิตช์เดียวกับเซิร์ฟเวอร์ ต้องตั้งก่อนโหลดข้อมูลแมพ
for (const name of ["HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP", "WINDMILL", "AMBER_BRIDGE", "CRYSTAL_CAVERN", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD", "POLLEN_BELLS", "WIND_RISE",
  "MOON_MIRROR", "THUNDER_PLATEAU", "IRONWHORL_QUARRY", "SPIRIT_WRECK", "FROSTGLASS_BASIN", "EMBERCLIFF_FLATS", "SHADOWVEIL_PAVILION", "WINTERSTORM_PASS", "WHITECROWN_GLACIER", "JADECRAG_VALLEY", "CLOUDWING_RIDGE","DAWNSTEAM_GORGE"]) process.env[`UPCLASS_${name}`] = "1";
const { MAP_LAYOUTS } = await import("@upclass/shared/data/maps.ts");

type Point = { x: number; y: number };
const GATES = Object.values(MAP_LAYOUTS).flatMap((layout) => (layout.links ?? []).filter((g) => g.id !== "cave").map((gate) => ({ layout, gate, name: `${layout.id}/${gate.id}` })));
const BASE = cameraScale(100);
const SCREENS = [[1256, 881], [1280, 720], [1366, 768], [1440, 900], [1536, 730], [1600, 900], [1920, 1080], [2560, 1440]] as const;

/** ส่วนของป้าย (0–1) ที่กรอบนี้บัง */
const covered = (sign: SignBox, by: SignBox) =>
  (Math.max(0, Math.min(sign.x + sign.w, by.x + by.w) - Math.max(sign.x, by.x)) * Math.max(0, Math.min(sign.y + sign.h, by.y + by.h) - Math.max(sign.y, by.y))) / (sign.w * sign.h);

/** กรอบ HUD ที่วาดจริง: กล่องสถานะมีสองชิ้น (การ์ดกว้าง และช่องเงินแคบใต้การ์ด) ที่ว่างข้างช่องเงินไม่บังอะไร */
function hudFrames(w: number, h: number, percent: number): [string, SignBox][] {
  const { status, ...rest } = blockRects(w, h, percent);
  const { shell, wallet } = V34.status;
  const k = status.w / shell.w;
  const part = (r: SignBox): SignBox => ({ x: status.x + (r.x - shell.x) * k, y: status.y + (r.y - shell.y) * k, w: r.w * k, h: r.h * k });
  return [["status", part(shell)], ["wallet", part(wallet)], ...Object.entries(rest)];
}

/** กล้องของเกม: ตัวเรากลางจอ ไม่เกินขอบแมพ */
function camera(layout: MapLayout, at: Point, w: number, h: number, zoom: number) {
  const width = w / zoom, height = h / zoom;
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));
  return { x: clamp(at.x - width / 2, layout.width - width), y: clamp(at.y - height / 2, layout.height - height), width, height };
}

function fakeCtx() {
  const calls: { op: string; args: unknown[] }[] = [];
  const grad = { addColorStop() {} };
  const ctx = new Proxy({}, {
    get(_t, key) {
      if (key === "measureText") return (s: string) => ({ width: s.length * 8 });
      if (key === "getTransform") return () => ({ a: SIGN_SCALE });
      if (key === "createLinearGradient" || key === "createRadialGradient") return () => grad;
      return (...args: unknown[]) => void calls.push({ op: String(key), args });
    },
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

/** วาดป้ายด้วยตัววาดจริงของแมพนั้น คืนกล่องบนจอ ความทึบ และจุดกลางป้ายในโลก */
function paint(layout: MapLayout, gate: MapLink, me: Point, w: number, h: number, zoom: number, hide?: (b: SignBox) => boolean) {
  const view = camera(layout, me, w, h, zoom);
  const { ctx, calls } = fakeCtx();
  let placed: { box: SignBox; alpha: number } | undefined;
  const hooks = { hide, onPlaced: (_id: string, box: SignBox, alpha: number) => void (placed = { box, alpha }) };
  if (layout.id === "town-01") paintVillage(ctx, "sign", [gate], view, { ...me, level: 5 }, zoom, 0, {}, [], hooks);
  else paintMeadow(ctx, "sign", [gate], view, { ...me, level: 5 }, zoom, 0, hooks);
  return { view, placed, world: calls.find((c) => c.op === "translate")?.args as [number, number] | undefined };
}

test("มีประตูครบทุกแมพให้ตรวจ", () => {
  assert.ok(Object.keys(MAP_LAYOUTS).length >= 22, `${Object.keys(MAP_LAYOUTS).length} แมพ`);
  assert.ok(GATES.length >= 60, `${GATES.length} ประตู`);
  for (const id of Object.keys(suggested)) assert.ok(MAP_LAYOUTS[id], id);
});

test("ป้ายนิ่งกับพื้น: เดินไปทางไหนก็อยู่จุดเดิมในโลก ไม่ปัดเศษ ทุกประตู", () => {
  for (const { layout, gate, name } of GATES) {
    const at = new Set<string>();
    for (const [dx, dy] of [[0, 0], [-313.37, 41.9], [200.013, -180.77], [7.7, 260.3], [-90.21, 95.5]] as const) {
      const r = paint(layout, gate, { x: gate.x + dx, y: gate.y + dy }, 1920, 1080, BASE);
      assert.ok(r.world && r.placed, name);
      at.add(r.world.join());
      // กล่องบนจอ = พิกัดโลกผ่านกล้องตรง ๆ
      assert.ok(Math.abs(r.placed.box.x + r.placed.box.w / 2 - (gate.x - r.view.x) * BASE) < 1e-6, name);
    }
    assert.equal(at.size, 1, name);
  }
});

test("กฎเดียวทุกประตู: กลางวง ระยะคงที่เหนือวง · ชิดขอบบนของแมพ = ระยะเท่ากันใต้วง · ไม่ทับวง ไม่ล้นแมพ", () => {
  const under: string[] = [];
  for (const { layout, gate, name } of GATES) for (const face of [{ half: 121, tall: 22 }, { half: 145, tall: 37, bottom: 59 }]) {
    if ((layout.id === "town-01") !== (face.tall === 37)) continue;
    const { x, box } = signPlace(gate, face, BASE);
    assert.equal(x, gate.x);
    const frameBottom = box.y + (face.tall * 2 * SIGN_SCALE) / BASE;
    if (gate.y >= SIGN_TOP_ROOM) {
      assert.ok(Math.abs(gate.y - frameBottom - SIGN_GAP) < 1e-9, name);
      assert.ok(box.y + box.h < gate.y - gate.radius * 0.57 * 1.2, `${name} ทับวง`);
    } else {
      under.push(name);
      assert.ok(Math.abs(box.y - gate.y - SIGN_GAP) < 1e-9, name);
    }
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= layout.width && box.y + box.h <= layout.height, `${name} ล้นแมพ`);
  }
  assert.deepEqual(under.sort(), ["embercliff-flats-01/north-trail", "forest-stairs-01/moss-pass", "frostglass-basin-01/shadow-north", "jadecrag-valley-01/north-trail", "moon-mirror-01/pollen-lanterns", "pollen-bells-01/wind-pennants",
    "shadowveil-pavilion-01/north-trail", "thunder-plateau-01/tower-pass", "wind-rise-01/sun-banners", "winterstorm-pass-01/north-trail"]);
});

test("ยืนที่วง: ป้ายอยู่ในจอทั้งใบ ไม่อยู่ใต้กรอบ HUD ทุกประตู ทุกขนาดจอ", () => {
  const under: { where: string; share: number }[] = [];
  for (const { layout, gate, name } of GATES) for (const [w, h] of SCREENS) for (const zoom of [BASE, cameraScale(150)]) {
    const { placed } = paint(layout, gate, gate, w, h, zoom);
    assert.ok(placed, `${name} ${w}×${h}`);
    const b = placed.box;
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h, `${name} ${w}×${h} ล้นจอ`);
    assert.ok(placed.alpha >= SIGN_FADED);
    if (zoom !== BASE) continue;
    for (const percent of [75, 85, 100, 110]) for (const [block, r] of hudFrames(w, h, percent)) {
      if (block === "minimap" && railCoversGate(layout, gate)) continue;
      const share = covered(b, r);
      if (share > 0) under.push({ where: `${name} ${w}×${h} HUD ${percent}% ใต้ ${block}`, share });
    }
  }
  // เฉียดปลายป้ายได้ไม่ถึงหนึ่งในสิบ และเฉพาะ HUD ใหญ่สุด 110%
  assert.deepEqual(under.filter((u) => u.share >= 0.1 || !u.where.includes("HUD 110%")), []);
});

test("ทับตัวเรา = จาง · ห่างแล้วทึบเต็ม · ค่อย ๆ เปลี่ยน", () => {
  const box = signPlace({ x: 1000, y: 1000 }, { half: 121, tall: 22 }, BASE).box;
  const at = (y: number, x = 1000) => signAlpha(box, { x, y });
  assert.equal(at(1000), SIGN_FADED);
  assert.equal(at(1300), 1);
  assert.equal(at(1000, 1400), 1);
  const walk = Array.from({ length: 60 }, (_, i) => at(1000 + i * 4));
  for (let i = 1; i < walk.length; i++) assert.ok(walk[i]! >= walk[i - 1]! && walk[i]! - walk[i - 1]! < 0.1);
});

test("ใต้ธงจบบทสอนไม่วาด · อยู่นอกจอไม่วาด", () => {
  const { layout, gate } = GATES.find((g) => g.name === "town-01/meadow-gate")!;
  const hidden = paint(layout, gate, gate, 1366, 768, BASE, () => true);
  assert.equal(hidden.placed, undefined);
  assert.equal(hidden.world, undefined);
  assert.equal(paint(layout, gate, { x: gate.x, y: gate.y + 2000 }, 1366, 768, BASE).placed, undefined);
});

test("ในเบราว์เซอร์: วาดป้ายเป็นภาพครั้งเดียว แล้ววางภาพเดิมทุกเฟรม", () => {
  let made = 0;
  const g = globalThis as { document?: unknown };
  g.document = { fonts: { check: () => true }, createElement: () => ({ width: 0, height: 0, getContext: () => (made++, fakeCtx().ctx) }) };
  try {
    const { layout, gate } = GATES.find((x) => x.name === "meadow-01/town-gate")!;
    for (let i = 0; i < 5; i++) {
      const { ctx, calls } = fakeCtx();
      const me = { x: gate.x + i * 3.3, y: gate.y - 200 - i * 1.7 };
      paintMeadow(ctx, "sign", [gate], camera(layout, me, 1366, 768, BASE), { ...me, level: 5 }, BASE, 0);
      assert.equal(calls.filter((c) => c.op === "drawImage").length, 1);
      assert.equal(calls.filter((c) => c.op === "fillText").length, 0);
    }
    assert.equal(made, 1);
  } finally {
    delete g.document;
  }
});

test("ไม่มีการหลบกรอบ HUD เหลืออยู่", () => {
  const src = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
  for (const f of ["art/world/world.ts", "art/hud/art-hud.ts", "art/index.ts", "view/renderer.ts"]) assert.doesNotMatch(src(f), /hudFrames|setHudFrames|dodgeSign/, f);
  assert.match(src("art/hud/art-hud.ts"), /"ahud-near-gate", railCoversGate\(MAP_LAYOUTS\[view\.mapId\], view\.self\)/);
});
