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
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { ROOM_FIELD } from "@upclass/shared";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await boot(createServer(createMemoryServices()));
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

/** จำลองหนึ่งชุด: คืนเวลาต่อรอบ (หลังอุ่นเครื่อง) เวลา broadcastPatch และตำแหน่งสุดท้ายของผู้เล่น */
async function runScenario(n: number, withPatch: boolean) {
  const tag = ++runSeq;
  const rng = createRng(1000 + n);
  configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(7), playerSpawnJitter: 400 });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const sids: string[] = [];
  for (let i = 0; i < n; i++) {
    // หลังรันชุดใหญ่ที่บล็อกนาน การขอเข้าห้องครั้งแรกอาจโดนตัดการเชื่อมต่อ (ECONNRESET) ลองใหม่ได้
    for (let k = 0; ; k++) {
      try {
        sids.push((await join(colyseus, room, `key-bench-${tag}-${i}`, `B${i}`)).sessionId);
        break;
      } catch (e) {
        if (k >= 3) throw e;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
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
    console.log(`ผู้เล่น ${String(n).padStart(2)} คน · ดิบ:    ${show(stats(a.ticks))}`);
    console.log(`            · งานจริง: ${show(stats(work))}`);
    console.log(`            · GC ระหว่างรอบแรก ${g1[1]! - g0[1]!} ครั้ง รวม ${(g1[0]! - g0[0]!).toFixed(0)} ms (เวลาในเกม ${((MEASURE_TICKS + WARMUP_TICKS) * 50) / 1000} วินาที · นับจากตัวแจ้ง GC ของ Node อาจเหลื่อมชุดได้เล็กน้อย)`);
  }
  obs.disconnect();
});

test("ต้นทุนเข้ารหัสและส่งสถานะ (broadcastPatch) ต่อรอบ: ผู้เล่น 50 คน", async () => {
  const r = await runScenario(50, true);
  console.log(`broadcastPatch 50 คน: ${show(stats(r.patches))} · รอบคำนวณชุดเดียวกัน ${show(stats(r.ticks))}`);
});
