import { WORLD_MARKET_CENTER, WORLD_MARKET_PROP, WORLD_MARKET_WIDTH, WORLD_MARKET_APPROVED_WIDTH, WORLD_MARKET_FOOTPRINT, marketPlazaActors, atWorldMarket, WORLD_MARKET_COUNTER } from "../../src/data/world-market-site.ts";
import { AMBER_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
// หมู่บ้านนักผจญภัย town-01 ผังเต็ม v69: ขอบชนของเมืองแยกจากทุ่ง ต้องเดินถึงจุดสำคัญ คนประกอบฉาก และประตูทุ่งได้ทุกจุด
import assert from "node:assert/strict";
import { PINES_OPEN } from "../../src/data/west-access.ts";
import { test } from "node:test";
import { MAP_LAYOUTS, MEADOW_01, PROP_DEFS, TOWN_01, TOWN_01_SPOTS, propDefsOf } from "../../src/data/maps.ts";
import { TOWN_V69_ACTORS, TOWN_V69_PROPOSED_LINKS, TOWN_V69_SOURCE } from "../../src/data/town-v69.generated.ts";
import { TALK_RANGE } from "../../src/data/npcs.ts";
import { compileCollision, isBlocked, moveBody, type CollisionWorld } from "../../src/rules/collision.ts";
import { PLAYER } from "../../src/data/player.ts";

const R = PLAYER.bodyRadius;
const CELL = 8;

/** ช่องที่เดินถึงได้จากจุดเริ่ม (ตาราง CELL พิกเซล) */
function reach(w: CollisionWorld, sx: number, sy: number) {
  const cols = Math.ceil(w.width / CELL);
  const rows = Math.ceil(w.height / CELL);
  const seen = new Uint8Array(cols * rows);
  const free = (c: number, r: number) => {
    const x = c * CELL + CELL / 2;
    const y = r * CELL + CELL / 2;
    return x >= R && y >= R && x <= w.width - R && y <= w.height - R && !isBlocked(w, x, y, R);
  };
  const start = [Math.floor(sx / CELL), Math.floor(sy / CELL)] as const;
  assert.ok(free(...start), `จุดเริ่ม (${sx},${sy}) ยืนได้`);
  const q: number[] = [start[1] * cols + start[0]];
  seen[q[0]!] = 1;
  let count = 1;
  let total = 0;
  for (let i = 0; i < cols * rows; i++) if (free(i % cols, Math.floor(i / cols))) total++;
  while (q.length) {
    const k = q.pop()!;
    const c = k % cols;
    const r = Math.floor(k / cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const nk = nr * cols + nc;
      if (seen[nk] || !free(nc, nr)) continue;
      seen[nk] = 1;
      count++;
      q.push(nk);
    }
  }
  const near = (x: number, y: number, within: number): boolean => {
    const c0 = Math.max(0, Math.floor((x - within) / CELL));
    const c1 = Math.min(cols - 1, Math.floor((x + within) / CELL));
    const r0 = Math.max(0, Math.floor((y - within) / CELL));
    const r1 = Math.min(rows - 1, Math.floor((y + within) / CELL));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        if (seen[r * cols + c] && Math.hypot(c * CELL + CELL / 2 - x, r * CELL + CELL / 2 - y) <= within) return true;
    return false;
  };
  return { share: count / total, near };
}

const TOWN = compileCollision(TOWN_01);
const fromSpawn = reach(TOWN, TOWN_01.spawn.x, TOWN_01.spawn.y);

test("หมู่บ้าน town-01 v69: ลงทะเบียนแล้ว 7680 × 4320 วาดแยกชิ้น จุดเกิดหน้ากิลด์ว่าง ที่มาตรง commit ภาพ", () => {
  assert.equal(MAP_LAYOUTS["town-01"], TOWN_01);
  assert.equal(TOWN_01.id, "town-01");
  assert.deepEqual([TOWN_01.width, TOWN_01.height], [7680, 4320]);
  assert.equal(TOWN_01.paintedInGround, false);
  assert.equal(TOWN_V69_SOURCE, "11142cb4761a9fe7584d2feac5e5a820cb729136");
  assert.deepEqual(TOWN_01.spawn, { x: 3840, y: 1260, clearRadius: 180 });
  assert.equal(isBlocked(TOWN, TOWN_01.spawn.x, TOWN_01.spawn.y, TOWN_01.spawn.clearRadius), false, "จุดเกิดว่างในรัศมี 180");
  assert.equal(TOWN_01.props.length, 1549);
});

test("ขอบชนของเมืองแยกจากทุ่ง: ชื่อซ้ำกันได้แต่ใช้นิยามของแมพตัวเอง", () => {
  const town = propDefsOf(TOWN_01);
  const meadow = propDefsOf(MEADOW_01);
  assert.equal(meadow, PROP_DEFS, "ทุ่งใช้ PROP_DEFS เดิม");
  assert.notEqual(town, meadow);
  for (const p of TOWN_01.props) assert.ok(town[p.id], `เมืองรู้จัก ${p.id}`);
  for (const p of MEADOW_01.props) assert.ok(meadow[p.id], `ทุ่งรู้จัก ${p.id}`);
  const shared = Object.keys(town).filter((id) => id in meadow);
  assert.ok(shared.length >= 10, `ชื่อซ้ำ ${shared.length} ชื่อ: ${shared.join(", ")}`);
  const differs = shared.filter((id) => JSON.stringify(town[id]!.colliders) !== JSON.stringify(meadow[id]!.colliders));
  assert.ok(differs.length > 0, "มีชื่อซ้ำที่ขอบชนต่างกันจริง (ถ้ารวมตารางเดียวจะผิด)");
  // คอมไพล์เมืองด้วยนิยามเมือง ไม่ใช่นิยามทุ่ง
  const withMeadowDefs = compileCollision({ ...TOWN_01, props: TOWN_01.props.filter((p) => p.id in meadow) }, meadow);
  const withTownDefs = compileCollision({ ...TOWN_01, props: TOWN_01.props.filter((p) => p.id in meadow) });
  assert.notDeepEqual(
    [withTownDefs.circles.length, withTownDefs.rects.length, withTownDefs.circles[0], withTownDefs.rects[0]],
    [withMeadowDefs.circles.length, withMeadowDefs.rects.length, withMeadowDefs.circles[0], withMeadowDefs.rects[0]],
  );
  // ทุ่งไม่เปลี่ยน
  const meadowWorld = compileCollision(MEADOW_01);
  assert.equal(meadowWorld.circles.length + meadowWorld.rects.length, PINES_OPEN ? 1178 : 1177);
});

test("เดินถึงได้เกิน 70% ของเมือง จุดสำคัญครบ 11 จุด และคนประกอบฉากทั้ง 45 ตำแหน่ง", () => {
  assert.ok(fromSpawn.share >= 0.7, `เดินถึง ${(100 * fromSpawn.share).toFixed(1)}%`);
  assert.equal(TOWN_01.landmarks?.length, 11);
  for (const l of TOWN_01.landmarks ?? []) assert.ok(fromSpawn.near(l.x, l.y, l.id==="square" ? 140 : 80), `ถึง ${l.name} (${l.x},${l.y})`);
  assert.equal(TOWN_V69_ACTORS.length, 45);
  for (const a of marketPlazaActors(TOWN_V69_ACTORS)) assert.ok(fromSpawn.near(a.x, a.y, 80), `ยืนข้าง ${a.sprite} (${a.x},${a.y}) ได้`);
});

test("NPC ที่คุยได้อยู่ตรง actors ของ v69 และยืนคุยได้ในระยะ", () => {
  const at = (sprite: string, x: number, y: number) => TOWN_V69_ACTORS.some((a) => a.sprite === sprite && a.x === x && a.y === y);
  assert.ok(at("guild-clerk", TOWN_01_SPOTS.clerk.x, TOWN_01_SPOTS.clerk.y), "เจ้าหน้าที่กิลด์ (4055,1206)");
  assert.ok(at("gate-guard", TOWN_01_SPOTS.guardWest.x, TOWN_01_SPOTS.guardWest.y), "ยามหน้ากิลด์ตะวันตก");
  assert.ok(at("gate-guard", TOWN_01_SPOTS.guardEast.x, TOWN_01_SPOTS.guardEast.y), "ยามหน้ากิลด์ตะวันออก");
  assert.ok(at("gate-guard", TOWN_01_SPOTS.gateGuardWest.x, TOWN_01_SPOTS.gateGuardWest.y), "ยามประตูเมืองตะวันตก");
  assert.ok(at("gate-guard", TOWN_01_SPOTS.gateGuardEast.x, TOWN_01_SPOTS.gateGuardEast.y), "ยามประตูเมืองตะวันออก");
  assert.ok(
    TOWN_01.props.some((p) => p.id === "board" && Math.hypot(p.x - TOWN_01_SPOTS.board.x, p.y - TOWN_01_SPOTS.board.y) < 40),
    "กระดาน (3345,1070) คือของประกอบ board ในผัง",
  );
  // ยืนห่างไม่เกิน 3/4 ของระยะคุย ให้เหลือที่ขยับ
  assert.ok(fromSpawn.near(TOWN_01_SPOTS.clerk.x, TOWN_01_SPOTS.clerk.y, TALK_RANGE * 0.75), "ยืนคุยกับเจ้าหน้าที่ได้");
  assert.ok(fromSpawn.near(TOWN_01_SPOTS.board.x, TOWN_01_SPOTS.board.y, TALK_RANGE * 0.75), "ยืนหน้ากระดานได้");
});

test("ประตูตะวันออกเฉียงเหนือ meadow-gate ↔ ทุ่ง town-gate: เปิดทั้งสองฝั่ง จุดมาถึงว่างและอยู่นอกวง ถ้ำยังปิด", () => {
  const gate = TOWN_01.links?.find((l) => l.id === "meadow-gate");
  assert.ok(gate);
  assert.deepEqual(
    { x: gate.x, y: gate.y, radius: gate.radius, arrive: gate.arrive, to: gate.to },
    { x: 6060, y: 550, radius: 56, arrive: { x: 6060, y: 785 }, to: "meadow-01" },
  );
  assert.deepEqual(TOWN_01.links!.map((l) => l.id), ["meadow-gate", "amber-gate", "camp-gate", "steps-gate"]);
  assert.deepEqual(TOWN_01.links!.map(l=>l.to), ["meadow-01",AMBER_OPEN ? "amber-root-01" : null,CAMP_OPEN ? "caravan-camp-01" : null,WEST_OPEN ? "forest-stairs-01" : null]);
  for (const l of TOWN_01.links!) {
    assert.ok(fromSpawn.near(l.x,l.y,l.radius-R), l.id);
    assert.ok(!isBlocked(TOWN,l.arrive.x,l.arrive.y,R));
    assert.ok(Math.hypot(l.x-l.arrive.x,l.y-l.arrive.y)>l.radius+R);
  }
  // ตรงกับที่ Codex เสนอในชุดภาพ ต่างแค่ปลายทาง
  const proposed = TOWN_V69_PROPOSED_LINKS.find((l) => l.id === "meadow-gate");
  assert.deepEqual([proposed?.x, proposed?.y, proposed?.radius, proposed?.arrive], [gate.x, gate.y, gate.radius, gate.arrive]);
  const field = MEADOW_01.links?.find((l) => l.id === "town-gate");
  assert.deepEqual([field?.x, field?.y, field?.radius, field?.arrive, field?.to], [5500, 3990, 56, { x: 5500, y: 3808 }, "town-01"]);
  assert.equal(MEADOW_01.links?.find((l) => l.id === "cave")?.to, null);
  assert.equal(isBlocked(TOWN, gate.arrive.x, gate.arrive.y, R), false, "จุดมาถึงในเมืองยืนได้");
  assert.ok(Math.hypot(gate.arrive.x - gate.x, gate.arrive.y - gate.y) > gate.radius + R, "จุดมาถึงอยู่นอกวงประตู ไม่เด้งกลับ");
  assert.ok(fromSpawn.near(gate.x, gate.y, gate.radius - R), "เดินจากกิลด์ไปถึงในวงประตูได้");
  assert.ok(fromSpawn.near(gate.arrive.x, gate.arrive.y, 8), "จุดมาถึงต่อกับเมืองทั้งผืน");
});

test("เดินจริงด้วย moveBody: เดินลงใต้จากทุ่งและขึ้นเหนือจากเมืองเข้าวงได้", () => {
  const walkInto = (w: CollisionWorld, from: { x: number; y: number }, link: { x: number; y: number; radius: number }) => {
    let p = { ...from };
    for (let i = 0; i < 400; i++) {
      const d = Math.hypot(link.x - p.x, link.y - p.y);
      if (d <= link.radius) return { ok: true, p };
      // ก้าวละ 4.5 พิกเซล (เล็กกว่าก้าวจริง: ความเร็วเดิน 242/วินาที) ตรงไปที่กลางวง
      p = moveBody(w, p.x, p.y, ((link.x - p.x) / d) * 4.5, ((link.y - p.y) / d) * 4.5, R);
    }
    return { ok: false, p };
  };
  const gate = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
  const town = walkInto(TOWN, gate.arrive, gate);
  assert.ok(town.ok, `เมือง: เดินจาก (6060,785) ไม่ถึงวงประตู ค้างที่ (${town.p.x.toFixed(0)},${town.p.y.toFixed(0)})`);
  const meadowWorld = compileCollision(MEADOW_01);
  const field = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
  const meadow = walkInto(meadowWorld, field.arrive, field);
  assert.ok(meadow.ok, `ทุ่ง: เดินจาก (5500,3808) ไม่ถึงวงประตู ค้างที่ (${meadow.p.x.toFixed(0)},${meadow.p.y.toFixed(0)})`);
});

test("market pavilion is centered, 80% scale, blocks its footprint and leaves a ring for crowds",()=>{
  const p=TOWN_01.props.find(p=>p.id===WORLD_MARKET_PROP)!;
  const def=propDefsOf(TOWN_01)[p.id]!;
  const collider=def.colliders[0]!;
  assert.equal(collider.shape,"rect");
  assert.deepEqual({x:p.x+collider.dx,y:p.y+collider.dy},WORLD_MARKET_CENTER);
  assert.equal(WORLD_MARKET_WIDTH,WORLD_MARKET_APPROVED_WIDTH*.8);
  assert.equal(isBlocked(TOWN,WORLD_MARKET_CENTER.x,WORLD_MARKET_CENTER.y,R),true);
  assert.ok(fromSpawn.near(WORLD_MARKET_COUNTER.x,WORLD_MARKET_COUNTER.y,60));
  const crowd=[...Array(24)].map((_,i)=>{const a=i*Math.PI/12;return {x:WORLD_MARKET_CENTER.x+Math.cos(a)*(WORLD_MARKET_FOOTPRINT.w/2+75),y:WORLD_MARKET_CENTER.y+Math.sin(a)*(WORLD_MARKET_FOOTPRINT.h/2+75)};});
  for(const at of crowd){assert.ok(atWorldMarket(TOWN_01.id,at));assert.equal(isBlocked(TOWN,at.x,at.y,R),false);assert.ok(fromSpawn.near(at.x,at.y,35));}
  const relocated=marketPlazaActors(TOWN_V69_ACTORS);
  assert.equal(relocated.length,TOWN_V69_ACTORS.length);
  assert.equal(relocated.filter((a,i)=>a.x!==TOWN_V69_ACTORS[i]!.x||a.y!==TOWN_V69_ACTORS[i]!.y).length,6);
});
