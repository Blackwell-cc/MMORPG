// วัดภาระเซิร์ฟเวอร์ต่อรอบคำนวณ (tick 50 ms) บนผังทุ่งใบอ่อน v64 · เจ้าของไฟล์: ลูกทีม ก
// ไม่อยู่ใน npm test (ชื่อไม่ลงท้าย .test.ts) · รันเอง:
//   npx tsx --test packages/server/test/rooms/tick-load.bench.ts
//
// สไลม์ 9 ตัว (เดินเล่นเอง) + ผู้เล่นจำลอง N คนเดินตลอด เปลี่ยนทิศแบบสุ่มทุก 1–3 วินาที (ชนต้นไม้ น้ำ ไถลตามขอบจริง)
// วัดเฉพาะการคำนวณของห้อง (room.advance 1 รอบ) ไม่รวมการเข้ารหัสและส่งสถานะทางเน็ตของ Colyseus
import { test, before, after } from "node:test";
import { cpus } from "node:os";
import { performance } from "node:perf_hooks";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { ROOM_FIELD } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked, moveBody } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { moveBodyNoSink } from "../../src/rooms/monsters.ts";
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
  return { mean, p50: pick(0.5), p95: pick(0.95), p99: pick(0.99), max: s[s.length - 1]! };
}
const ms = (v: number) => v.toFixed(3);

test("ภาระต่อรอบคำนวณ: สไลม์ 9 + ผู้เล่นเดินตลอด 2 / 10 / 50 คน", async () => {
  console.log(`เครื่อง: ${cpus()[0]?.model} · Node ${process.version} · ${MEASURE_TICKS} รอบต่อชุด (หลังอุ่นเครื่อง ${WARMUP_TICKS} รอบ)`);
  for (const n of [2, 10, 50]) {
    const rng = createRng(1000 + n);
    configureFieldRoom({ manualClock: { t: 1_000_000 }, random: createRng(7), playerSpawnJitter: 400 });
    const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
    const sids: string[] = [];
    for (let i = 0; i < n; i++) sids.push((await join(colyseus, room, `key-bench-${n}-${i}`, `B${i}`)).sessionId);
    // เปลี่ยนทิศเดินตรงที่ห้องเก็บไว้ (เหมือน handleInput) เพื่อไม่ให้การรอข้อความทางเน็ตปนในเวลาที่วัด
    const runtimes = (room as any).runtimes as Map<string, { move: { x: number; y: number } }>;
    const nextTurn = new Map<string, number>();
    const steer = (tick: number) => {
      for (const sid of sids) {
        if ((nextTurn.get(sid) ?? 0) > tick) continue;
        const a = rng() * 2 * Math.PI;
        runtimes.get(sid)!.move = { x: Math.cos(a), y: Math.sin(a) };
        nextTurn.set(sid, tick + 20 + Math.floor(rng() * 40));
      }
    };
    const samples: number[] = [];
    for (let t = 0; t < WARMUP_TICKS + MEASURE_TICKS; t++) {
      steer(t);
      const t0 = performance.now();
      room.advance(50);
      const dt = performance.now() - t0;
      if (t >= WARMUP_TICKS) samples.push(dt);
    }
    const st = stats(samples);
    let moving = 0;
    for (const sid of sids) if (room.state.players.get(sid)!.hp > 0) moving++;
    console.log(
      `ผู้เล่น ${String(n).padStart(2)} คน + สไลม์ 9: เฉลี่ย ${ms(st.mean)} ms · p50 ${ms(st.p50)} · p95 ${ms(st.p95)} · p99 ${ms(st.p99)} · สูงสุด ${ms(st.max)} (งบ 50 ms ต่อรอบ, ยังเดิน ${moving}/${n})`,
    );
    resetFieldRoomConfig();
    await colyseus.cleanup();
  }
});

test("ต้นทุนการเดิน 1 ครั้ง: moveBody เทียบ moveBodyNoSink (ก้าว 11 พิกเซล r16 = 2 ก้าวย่อย)", () => {
  const world = compileCollision(MEADOW_01);
  const rng = createRng(3);
  const starts: { x: number; y: number; dx: number; dy: number }[] = [];
  while (starts.length < 5000) {
    const x = 2640 + rng() * 2400;
    const y = 1360 + rng() * 1600;
    if (isBlocked(world, x, y, 16)) continue;
    const a = rng() * 2 * Math.PI;
    starts.push({ x, y, dx: Math.cos(a) * 11, dy: Math.sin(a) * 11 });
  }
  const run = (fn: typeof moveBody) => {
    for (const s of starts) fn(world, s.x, s.y, s.dx, s.dy, 16); // อุ่นเครื่อง
    const t0 = performance.now();
    for (let k = 0; k < 4; k++) for (const s of starts) fn(world, s.x, s.y, s.dx, s.dy, 16);
    return ((performance.now() - t0) * 1000) / (starts.length * 4);
  };
  // สลับรันสองรอบ เอารอบหลัง (รอบแรกเครื่องยังปรับโค้ดไม่เสร็จ ตัวที่รันก่อนจะดูช้ากว่าจริง)
  run(moveBody);
  run(moveBodyNoSink);
  const plain = run(moveBody);
  const guarded = run(moveBodyNoSink);
  const t0 = performance.now();
  for (const s of starts) isBlocked(world, s.x, s.y, 16);
  const blocked = ((performance.now() - t0) * 1000) / starts.length;
  console.log(
    `ขอบชน ${world.circles.length + world.rects.length} รูป: moveBody ${plain.toFixed(1)} µs · moveBodyNoSink ${guarded.toFixed(1)} µs · isBlocked ${blocked.toFixed(1)} µs (สุ่ม 5000 จุดในเขตล่า)`,
  );
});
