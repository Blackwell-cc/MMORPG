// เดินในเมืองเต็ม v69 ด้วยคำสั่งเดินจริงผ่านห้องเมือง (ผังจริง ขอบชนของเมืองเอง) · เจ้าของไฟล์: ลูกทีม ก
// เส้นทางหาด้วย BFS บนตาราง 16 พิกเซล (ช่องที่ตัวผู้เล่น + 6 ยืนได้) แล้วตัดมุมเมื่อเดินตรงได้
// จากนั้นกดเดินไปทีละจุดเหมือนผู้เล่นกดทิศ ตรวจทุกรอบคำนวณว่าตัวไม่ซ้อนของ และไปถึงภายในเวลาที่ควร
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type TransferEvent } from "@upclass/shared";
import { TOWN_01, propDefsOf } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, sendAndWait, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
after(async () => {
  await colyseus.shutdown();
});
afterEach(async () => {
  resetTownRoomConfig();
  resetEntry();
  resetTransferDesk();
  resetPresence();
  await colyseus.cleanup();
});

const TOWN: CollisionWorld = compileCollision(TOWN_01);
const R = PLAYER.bodyRadius;
/** ยอมให้ซ้อนได้ไม่เกินเศษทศนิยมจากการคำนวณ */
const EPS = 0.01;
const overlaps = (x: number, y: number) => isBlocked(TOWN, x, y, R - EPS);
/** ก้าวต่อรอบคำนวณ (220 px/วินาที × 50 ms) */
const STEP = (PLAYER.walkSpeed * 50) / 1000;
const LANDMARK = new Map((TOWN_01.landmarks ?? []).map((l) => [l.id, l]));
const GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;

// ---------- หาเส้นทาง (ใช้ในเทสต์เท่านั้น เกมจริงผู้เล่นเดินเอง) ----------

const CELL = 16;
const COLS = Math.ceil(TOWN.width / CELL);
const ROWS = Math.ceil(TOWN.height / CELL);
/** ช่องที่ยืนได้แบบมีที่เหลือ 6 พิกเซลรอบตัว (เดินตามเส้นแล้วไม่ถูกขอบดันจนหลุดแนว) */
const FREE = (() => {
  const free = new Uint8Array(COLS * ROWS);
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const x = i * CELL + CELL / 2;
      const y = j * CELL + CELL / 2;
      if (x > R + 6 && y > R + 6 && x < TOWN.width - R - 6 && y < TOWN.height - R - 6 && !isBlocked(TOWN, x, y, R + 6)) free[j * COLS + i] = 1;
    }
  }
  return free;
})();
const cellOf = (p: Point) => Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL);
const centerOf = (c: number): Point => ({ x: (c % COLS) * CELL + CELL / 2, y: Math.floor(c / COLS) * CELL + CELL / 2 });

/** ช่องว่างที่ใกล้จุดนี้ที่สุด (ค้นเป็นวงออกไป) */
function nearestFreeCell(p: Point): number {
  const ci = Math.floor(p.x / CELL);
  const cj = Math.floor(p.y / CELL);
  for (let ring = 0; ring < 40; ring++) {
    let best = -1;
    let bestD = Infinity;
    for (let j = cj - ring; j <= cj + ring; j++) {
      for (let i = ci - ring; i <= ci + ring; i++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== ring || i < 0 || j < 0 || i >= COLS || j >= ROWS) continue;
        if (!FREE[j * COLS + i]) continue;
        const c = centerOf(j * COLS + i);
        const d = Math.hypot(c.x - p.x, c.y - p.y);
        if (d < bestD) [best, bestD] = [j * COLS + i, d];
      }
    }
    if (best >= 0) return best;
  }
  throw new Error(`ไม่มีช่องว่างใกล้ (${p.x}, ${p.y})`);
}

/** เส้นตรง a→b เดินได้ไหม (ตรวจทุก 6 พิกเซล ตัวผู้เล่น + 3) */
function clearLine(a: Point, b: Point): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 6));
  for (let k = 0; k <= n; k++) {
    if (isBlocked(TOWN, a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n, R + 3)) return false;
  }
  return true;
}

/** จุดเลี้ยวจาก from ถึง to: BFS 8 ทิศบนช่องว่าง แล้วตัดมุมเมื่อเดินตรงได้ */
function planPath(from: Point, to: Point): Point[] {
  const start = nearestFreeCell(from);
  const goal = nearestFreeCell(to);
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  prev[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length && prev[goal] === -1; q++) {
    const c = queue[q]!;
    const i = c % COLS;
    const j = Math.floor(c / COLS);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
      const n = nj * COLS + ni;
      if (prev[n] !== -1 || !FREE[n]) continue;
      // เดินทแยงได้เมื่อสองช่องข้างว่าง (ไม่ตัดมุมของ)
      if (di !== 0 && dj !== 0 && (!FREE[j * COLS + ni] || !FREE[nj * COLS + i])) continue;
      prev[n] = c;
      queue.push(n);
    }
  }
  assert.notEqual(prev[goal], -1, `หาทางจาก (${from.x.toFixed(0)},${from.y.toFixed(0)}) ถึง (${to.x},${to.y}) ไม่ได้`);
  const cells: number[] = [];
  for (let c = goal; c !== start; c = prev[c]!) cells.push(c);
  const pts = [from, ...cells.reverse().map(centerOf)];
  const out: Point[] = [];
  let k = 0;
  while (k < pts.length - 1) {
    let far = k + 1;
    for (let m = pts.length - 1; m > k + 1; m--) {
      if (clearLine(pts[k]!, pts[m]!)) {
        far = m;
        break;
      }
    }
    out.push(pts[far]!);
    k = far;
  }
  return out;
}

const lengthOf = (from: Point, path: Point[]) => path.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? path[i - 1]! : from).x, p.y - (i ? path[i - 1]! : from).y), 0);

// ---------- ห้องเมือง ----------

async function openTown(key: string) {
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  configureTownRoom({ manualClock: { t: 1_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const asField = room as unknown as FieldRoom;
  const a = await join(colyseus, asField, key, "Walker");
  const transfers: TransferEvent[] = [];
  a.sdk.onMessage(S2C.transfer, (m: TransferEvent) => transfers.push(m));
  const me = room.state.players.get(a.sessionId)!;
  let seq = 0;
  let held: Point = { x: 0, y: 0 };
  const press = async (dir: Point) => {
    if (Math.abs(dir.x - held.x) < 1e-3 && Math.abs(dir.y - held.y) < 1e-3) return;
    held = dir;
    await sendAndWait(asField, a as TestPlayer, C2S.input, { seq: ++seq, moveX: dir.x, moveY: dir.y });
  };
  return { room, a, me, transfers, press };
}

type Town = Awaited<ReturnType<typeof openTown>>;

/** กดเดินตามจุดเลี้ยว ตรวจไม่ซ้อนของทุกรอบ คืนเวลาที่ใช้ (วินาที) · stop(true) = หยุดก่อนถึง (เช่นได้ตั๋วที่ประตู) */
async function walkPath(town: Town, path: Point[], label: string, stop: () => boolean = () => false): Promise<number> {
  const { room, me, press } = town;
  const budget = Math.ceil((lengthOf(me, path) / STEP) * 1.25) + 40;
  let ticks = 0;
  for (const wp of path) {
    while (Math.hypot(wp.x - me.x, wp.y - me.y) > STEP && !stop()) {
      assert.ok(ticks < budget, `${label}: เดินไม่ถึงในเวลา ${budget} รอบ ค้างที่ (${me.x.toFixed(0)}, ${me.y.toFixed(0)}) จะไป (${wp.x}, ${wp.y})`);
      const d = Math.hypot(wp.x - me.x, wp.y - me.y);
      await press({ x: (wp.x - me.x) / d, y: (wp.y - me.y) / d });
      room.advance(50);
      ticks++;
      assert.ok(!overlaps(me.x, me.y), `${label}: ตัวซ้อนของที่ (${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
      // ให้ข้อความจากห้อง (เช่นตั๋วที่ประตู) มาถึงเครื่องผู้เล่นระหว่างรอบ
      await new Promise((r) => setImmediate(r));
    }
    if (stop()) break;
  }
  await press({ x: 0, y: 0 });
  return (ticks * 50) / 1000;
}

test("เมือง v69 ผังจริง: เดินด้วยคำสั่งเดินจากจุดเกิดไปตลาด แล้วไปจุดสำคัญไกล ๆ 3 จุด แล้วเข้าประตูไปทุ่ง ไม่ซ้อนของตลอดทาง", async (t) => {
  const town = await openTown("key-town-walk-v69");
  const { me, transfers } = town;
  assert.deepEqual({ x: me.x, y: me.y }, { x: TOWN_01.spawn.x, y: TOWN_01.spawn.y }, "เกิดที่หน้ากิลด์");
  assert.ok(!overlaps(me.x, me.y));

  // ตลาด แล้วจุดไกลสามมุม: โรงสี (ตะวันตกเฉียงเหนือ) โรงเตี๊ยม (ตะวันตก) คอกม้า (ใต้) · ประตูไว้ท้ายสุดเพราะเข้าวงแล้วได้ตั๋วและถูกแช่
  for (const id of ["market", "mill", "inn", "stable"]) {
    const l = LANDMARK.get(id)!;
    const target = centerOf(nearestFreeCell(l));
    const from = { x: me.x, y: me.y };
    const path = planPath(from, target);
    const secs = await walkPath(town, path, id);
    const off = Math.hypot(me.x - target.x, me.y - target.y);
    assert.ok(off <= STEP + 1, `${id}: ถึง (${me.x.toFixed(0)}, ${me.y.toFixed(0)}) ห่างเป้า ${off.toFixed(1)}`);
    const len = lengthOf(from, path);
    t.diagnostic(`${l.name}: ทาง ${len.toFixed(0)} px เลี้ยว ${path.length} ครั้ง ใช้ ${secs.toFixed(1)} วินาที (เดินตรงไม่ติดเลยใช้ ${(len / PLAYER.walkSpeed).toFixed(1)})`);
  }
  assert.equal(transfers.length, 0, "ไม่ได้ตั๋วระหว่างเดินในเมือง");

  const path = planPath({ x: me.x, y: me.y }, { x: GATE.x, y: GATE.y });
  const secs = await walkPath(town, path, "ประตูไปทุ่ง", () => transfers.length > 0);
  await until(() => transfers.length === 1, "ได้ตั๋วไปทุ่งที่ประตู");
  assert.equal(transfers[0]!.linkId, "meadow-gate");
  assert.equal(transfers[0]!.toMapId, "meadow-01");
  assert.ok(Math.hypot(me.x - GATE.x, me.y - GATE.y) <= GATE.radius, `หยุดในวงประตู (${me.x.toFixed(0)}, ${me.y.toFixed(0)})`);
  t.diagnostic(`ประตูไปทุ่ง: ใช้ ${secs.toFixed(1)} วินาที ได้ตั๋วที่ (${me.x.toFixed(0)}, ${me.y.toFixed(0)})`);
});

/** กล่องขอบชนชิ้นแรกของอาคาร (ตัวอาคารหลัก) ในพิกัดโลก · p = ชิ้นที่วาง (ไม่ใส่ = ชิ้นแรกของชนิดนี้) */
function mainBox(id: string, p = TOWN_01.props.find((q) => q.id === id)!) {
  const defs = propDefsOf(TOWN_01);
  const c = defs[id]!.colliders[0]!;
  assert.equal(c.shape, "rect", `${id} ตัวหลักเป็นกล่อง`);
  if (c.shape !== "rect") throw new Error("unreachable");
  const cx = p.x + c.dx;
  const cy = p.y + c.dy;
  return { x0: cx - c.w / 2, y0: cy - c.h / 2, x1: cx + c.w / 2, y1: cy + c.h / 2 };
}

test("เมือง v69 ผังจริง: ดันผนังกิลด์และอาคาร 2 วินาที (ตรง ทแยง เข้ามุม) ไม่จมในของ หยุดชิดผนังพอดี", async (t) => {
  const town = await openTown("key-town-push-v69");
  const { room, me, press } = town;
  const guild = mainBox("guild-hall");
  /**
   * วางตัวที่ start แล้วกดทิศ dir ค้าง 2 วินาที ตรวจไม่ซ้อนของทุกรอบ คืนตำแหน่งสุดท้าย
   * ดันตรง: ต้องจบชิดของ · ดันทแยง: ไถลตามผนังได้ (สุดผนังแล้วอ้อมมุมออกไปก็ถูก) ตรวจแค่ไม่จม
   */
  const push = async (label: string, start: Point, dir: Point) => {
    assert.ok(!overlaps(start.x, start.y), `${label}: จุดเริ่มยืนได้`);
    me.x = start.x;
    me.y = start.y;
    const len = Math.hypot(dir.x, dir.y);
    await press({ x: dir.x / len, y: dir.y / len });
    for (let i = 0; i < 40; i++) {
      room.advance(50);
      assert.ok(!overlaps(me.x, me.y), `${label}: จมในของที่รอบ ${i} (${me.x.toFixed(2)}, ${me.y.toFixed(2)})`);
    }
    await press({ x: 0, y: 0 });
    // ดันตรงจนชิดของจริง: ขยับต่ออีก 1 พิกเซลตามทิศที่กดจะชน
    if (dir.x === 0 || dir.y === 0) {
      assert.ok(isBlocked(TOWN, me.x + dir.x / len, me.y + dir.y / len, R), `${label}: ดันจนชิดของ (หยุดที่ ${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
    }
    t.diagnostic(`${label}: หยุดที่ (${me.x.toFixed(1)}, ${me.y.toFixed(1)})`);
    return { x: me.x, y: me.y };
  };

  // หน้ากิลด์ระหว่างเสาสองต้น ดันขึ้นตรง: หยุดที่ผนังล่าง + รัศมีตัว ไม่เลื่อนข้าง
  const front = await push("ผนังหน้ากิลด์ ดันขึ้นตรง", { x: 3840, y: guild.y1 + 120 }, { x: 0, y: -1 });
  assert.ok(Math.abs(front.y - (guild.y1 + R)) < 0.5, `หยุดชิดผนังที่ y ${guild.y1 + R} ได้ ${front.y.toFixed(2)}`);
  assert.ok(Math.abs(front.x - 3840) < 0.5, "ไม่เลื่อนข้าง");
  // ดันทแยงเข้ามุมระหว่างผนังหน้ากิลด์กับเสาซ้าย/ขวา (ช่องมุมที่ชนสองชิ้นพร้อมกัน)
  await push("มุมผนังกิลด์กับเสาซ้าย ดันทแยง", { x: 3760, y: guild.y1 + 120 }, { x: -1, y: -1 });
  await push("มุมผนังกิลด์กับเสาขวา ดันทแยง", { x: 3920, y: guild.y1 + 120 }, { x: 1, y: -1 });
  // หลังกิลด์ ดันลงตรง
  const back = await push("ผนังหลังกิลด์ ดันลงตรง", { x: 3840, y: guild.y0 - 120 }, { x: 0, y: 1 });
  assert.ok(Math.abs(back.y - (guild.y0 - R)) < 0.5, `หยุดชิดผนังหลังที่ y ${guild.y0 - R} ได้ ${back.y.toFixed(2)}`);
  // ข้างกิลด์ ดันเข้าทางตะวันออกและตะวันตก
  await push("ผนังข้างกิลด์ฝั่งตะวันตก ดันเข้า", { x: guild.x0 - 120, y: (guild.y0 + guild.y1) / 2 }, { x: 1, y: 0 });
  await push("ผนังข้างกิลด์ฝั่งตะวันออก ดันเข้า", { x: guild.x1 + 120, y: (guild.y0 + guild.y1) / 2 }, { x: -1, y: 0 });

  // กำแพงไม้ (wall 300×37) 3 ท่อนที่ใกล้กิลด์สุด: ดันจากด้านใต้และเหนือ ตรงและทแยง
  const gx = (guild.x0 + guild.x1) / 2;
  const gy = (guild.y0 + guild.y1) / 2;
  const walls = TOWN_01.props
    .filter((q) => q.id === "wall")
    .sort((a, b) => Math.hypot(a.x - gx, a.y - gy) - Math.hypot(b.x - gx, b.y - gy))
    .slice(0, 3);
  assert.equal(walls.length, 3, "เมืองมีกำแพงไม้");
  for (const w of walls) {
    const b = mainBox("wall", w);
    const mid = (b.x0 + b.x1) / 2;
    for (const [side, y, dy] of [["ใต้", b.y1 + 80, -1], ["เหนือ", b.y0 - 80, 1]] as const) {
      const start = nearestFree(TOWN, mid, y, R);
      await push(`กำแพงไม้ (${w.x},${w.y}) จากด้าน${side} ดันตรง`, start, { x: 0, y: dy });
      await push(`กำแพงไม้ (${w.x},${w.y}) จากด้าน${side} ดันทแยง`, start, { x: 1, y: dy });
    }
  }

  // อาคารอื่น: ดันจากหน้าอาคาร (ด้านใต้) ขึ้นตรงและทแยง จุดเริ่มเลื่อนไปที่ว่างใกล้สุดถ้าตรงนั้นมีของประดับ
  for (const id of ["inn", "forge", "mill", "store", "stable"]) {
    const b = mainBox(id);
    const mid = (b.x0 + b.x1) / 2;
    const start = nearestFree(TOWN, mid, b.y1 + 100, R);
    await push(`${id} ดันขึ้นตรง`, start, { x: 0, y: -1 });
    await push(`${id} ดันทแยงซ้าย`, start, { x: -1, y: -1 });
    await push(`${id} ดันทแยงขวา`, start, { x: 1, y: -1 });
  }
});
