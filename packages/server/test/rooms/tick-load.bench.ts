// วัดภาระเซิร์ฟเวอร์ต่อรอบคำนวณ (tick 50 ms) บนผังทุ่งใบอ่อน v64 · เจ้าของไฟล์: ลูกทีม ก
// ไม่อยู่ใน npm test (ชื่อไม่ลงท้าย .test.ts) · รันเอง:
//   npx tsx --test packages/server/test/rooms/tick-load.bench.ts
//
// สไลม์ 9 ตัว (เดินเล่นเอง) + ผู้เล่นจำลอง N คนเดินตลอด เปลี่ยนทิศแบบสุ่มทุก 1–3 วินาที (ชนต้นไม้ น้ำ ไถลตามขอบจริง)
// วัดการคำนวณของห้อง (room.advance 1 รอบ) และแยกวัดการเข้ารหัสสถานะ (broadcastPatch) อีกชุด
//
// อ่านผล: แต่ละชุดรัน "จำลองเดิมทุกประการ" สองครั้ง (ตำแหน่งสุดท้ายต้องเท่ากัน)
// - ดิบ = เวลาที่วัดได้จริงในรอบแรก รวมสิ่งรบกวนจากเครื่อง (โปรแกรมอื่นแย่ง CPU, GC)
// - งานจริง = ต่อรอบเอาค่าที่น้อยกว่าของสองครั้ง: ถ้ารอบไหนช้าเพราะงานของห้องเอง จะช้าทั้งสองครั้ง
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { cpus } from "node:os";
import { performance, PerformanceObserver } from "node:perf_hooks";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { ROOM_FIELD } from "@upclass/shared";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
after(async () => {
  await colyseus.shutdown();
});

const WARMUP_TICKS = 200;
const MEASURE_TICKS = 2000;

function stats(samples: number[]) {
  const s = [...samples].sort((a, b) => a - b);
  const pick = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  return { mean, p95: pick(0.95), p99: pick(0.99), max: s[s.length - 1]! };
}
const show = (s: ReturnType<typeof stats>) =>
  `เฉลี่ย ${s.mean.toFixed(2)} · p95 ${s.p95.toFixed(2)} · p99 ${s.p99.toFixed(2)} · สูงสุด ${s.max.toFixed(2)} ms`;

let runSeq = 0;

/** หลังรันชุดใหญ่ที่บล็อกนาน การขอเข้าห้องครั้งแรกอาจโดนตัดการเชื่อมต่อ (ECONNRESET) ลองใหม่ได้ */
async function joinRetry(room: FieldRoom, key: string, name: string): Promise<string> {
  for (let k = 0; ; k++) {
    try {
      return (await join(colyseus, room, key, name)).sessionId;
    } catch (e) {
      if (k >= 3) throw e;
      await new Promise((r) => setTimeout(r, 200));
    }
  }
}

/** ลายนิ้วมือสั้น ๆ ของตำแหน่งสุดท้าย ใช้เทียบว่าโค้ดสองรุ่นจำลองได้ผลเดียวกันทุกประการ */
function fingerprint(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

/** จำลองหนึ่งชุด: คืนเวลาต่อรอบ (หลังอุ่นเครื่อง) เวลา broadcastPatch และตำแหน่งสุดท้ายของผู้เล่น */
async function runScenario(n: number, withPatch: boolean) {
  const tag = ++runSeq;
  const rng = createRng(1000 + n);
  configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(7), playerSpawnJitter: 400 });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const sids: string[] = [];
  for (let i = 0; i < n; i++) {
    sids.push(await joinRetry(room, `key-bench-${tag}-${i}`, `B${i}`));
  }
  // เปลี่ยนทิศเดินตรงที่ห้องเก็บไว้ (เหมือน handleInput) เพื่อไม่ให้การรอข้อความทางเน็ตปนในเวลาที่วัด
  const runtimes = (room as any).runtimes as Map<string, { move: { x: number; y: number } }>;
  const nextTurn = new Map<string, number>();
  const ticks: number[] = [];
  const patches: number[] = [];
  for (let t = 0; t < WARMUP_TICKS + MEASURE_TICKS; t++) {
    for (const sid of sids) {
      if ((nextTurn.get(sid) ?? 0) > t) continue;
      const a = rng() * 2 * Math.PI;
      runtimes.get(sid)!.move = { x: Math.cos(a), y: Math.sin(a) };
      nextTurn.set(sid, t + 20 + Math.floor(rng() * 40));
    }
    const t0 = performance.now();
    room.advance(50);
    const t1 = performance.now();
    if (withPatch) {
      (room as any).broadcastPatch();
      if (t >= WARMUP_TICKS) patches.push(performance.now() - t1);
      // ให้ตัวส่งข้อมูลทางเน็ตได้ทำงาน (เครื่องผู้เล่นจำลองอยู่ในโปรเซสเดียวกัน ถอดรหัสสถานะด้วย)
      await new Promise((r) => setImmediate(r));
    }
    if (t >= WARMUP_TICKS) ticks.push(t1 - t0);
  }
  const final = sids.map((s) => `${room.state.players.get(s)!.x},${room.state.players.get(s)!.y}`).join(";");
  resetFieldRoomConfig();
  return { ticks, patches, final };
}

test("ภาระต่อรอบคำนวณ: สไลม์ 9 + ผู้เล่นเดินตลอด 2 / 10 / 50 คน (แยกงานจริงออกจากสิ่งรบกวน)", async () => {
  console.log(`เครื่อง: ${cpus()[0]?.model} · Node ${process.version} · ${MEASURE_TICKS} รอบต่อชุด (หลังอุ่นเครื่อง ${WARMUP_TICKS} รอบ)`);
  let gcMs = 0;
  let gcN = 0;
  const obs = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      gcMs += e.duration;
      gcN++;
    }
  });
  obs.observe({ entryTypes: ["gc"] });
  for (const n of [2, 10, 50]) {
    const g0 = [gcMs, gcN];
    const a = await runScenario(n, false);
    const g1 = [gcMs, gcN];
    const b = await runScenario(n, false);
    assert.equal(a.final, b.final, "สองครั้งต้องจำลองเหมือนกันทุกประการ");
    const work = a.ticks.map((v, i) => Math.min(v, b.ticks[i]!));
    console.log(`ผู้เล่น ${String(n).padStart(2)} คน · ดิบ:    ${show(stats(a.ticks))} · ตำแหน่งสุดท้าย ${fingerprint(a.final)}`);
    console.log(`            · งานจริง: ${show(stats(work))}`);
    console.log(`            · GC ระหว่างรอบแรก ${g1[1]! - g0[1]!} ครั้ง รวม ${(g1[0]! - g0[0]!).toFixed(0)} ms (เวลาในเกม ${((MEASURE_TICKS + WARMUP_TICKS) * 50) / 1000} วินาที · นับจากตัวแจ้ง GC ของ Node อาจเหลื่อมชุดได้เล็กน้อย)`);
  }
  obs.disconnect();
});

test("ต้นทุนเข้ารหัสและส่งสถานะ (broadcastPatch) ต่อรอบ: ผู้เล่น 50 คน", async () => {
  const r = await runScenario(50, true);
  console.log(`broadcastPatch 50 คน: ${show(stats(r.patches))} · รอบคำนวณชุดเดียวกัน ${show(stats(r.ticks))}`);
});

/** สไลม์ 9 ตัวฝั่งตะวันออกของลำธาร ถูกผู้เล่นฝั่งตะวันตกตีซ้ำทุก 1 วินาที ให้ไล่แล้วชนน้ำ (เลี้ยงหลบ) ตลอดเวลาที่วัด */
async function runStuck() {
  const tag = ++runSeq;
  // ขอบตะวันออกของน้ำ (ตัวรัศมี 22) แถว y 1350–1750 อยู่ที่ x 4786–4932 · วางห่างขอบ 60 ไม่มีสะพานแถวนี้
  const bankEast = [4802, 4788, 4786, 4798, 4818, 4850, 4884, 4914, 4932];
  const slimeSpawns = bankEast.map((x, i) => ({ x: x + 60, y: 1350 + i * 50 }));
  configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(7), slimeSpawns, playerSpawn: { x: 4520, y: 1550 }, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const sid = await joinRetry(room, `key-bench-stuck-${tag}`, "S");
  const me = room.state.players.get(sid)!;
  const brains = [...room.state.monsters.keys()].map((id) => room.monster(id)!);
  const ticks: number[] = [];
  let chasing = 0;
  for (let t = 0; t < WARMUP_TICKS + MEASURE_TICKS; t++) {
    if (t % 20 === 0) for (const b of brains) b.onDamaged(me.id, sid, 1, me, 0);
    const t0 = performance.now();
    room.advance(50);
    const t1 = performance.now();
    if (t >= WARMUP_TICKS) {
      ticks.push(t1 - t0);
      for (const b of brains) if (b.state.mode === "chase") chasing++;
    }
  }
  for (const b of brains) assert.ok(Math.hypot(b.state.x - me.x, b.state.y - me.y) > 120, `${b.id} ข้ามน้ำมาไม่ได้`);
  const final = brains.map((b) => `${b.state.x},${b.state.y}`).join(";");
  resetFieldRoomConfig();
  return { ticks, final, chaseShare: chasing / (MEASURE_TICKS * brains.length) };
}

test("ภาระต่อรอบคำนวณ: สไลม์ 9 ตัวไล่ผู้เล่นข้ามลำธารแล้วติดน้ำพร้อมกัน (ผู้เล่น 1 คน)", async () => {
  const a = await runStuck();
  const b = await runStuck();
  assert.equal(a.final, b.final, "สองครั้งต้องจำลองเหมือนกันทุกประการ");
  const work = a.ticks.map((v, i) => Math.min(v, b.ticks[i]!));
  console.log(`สไลม์ 9 ตัวติดน้ำ · ดิบ:    ${show(stats(a.ticks))} · เวลาที่อยู่ในโหมดไล่ ${(a.chaseShare * 100).toFixed(0)}% · ตำแหน่งสุดท้าย ${fingerprint(a.final)}`);
  console.log(`                · งานจริง: ${show(stats(work))}`);
});
