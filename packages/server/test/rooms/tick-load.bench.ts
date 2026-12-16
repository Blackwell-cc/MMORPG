// วัดภาระเซิร์ฟเวอร์ต่อรอบคำนวณ (tick 50 ms) บนผังทุ่งใบอ่อน v64 · เจ้าของไฟล์: ลูกทีม ก
// ไม่อยู่ใน npm test (ชื่อไม่ลงท้าย .test.ts) · รันเอง:
//   npx tsx --test packages/server/test/rooms/tick-load.bench.ts
//   (เฉพาะชุดประตูเมือง: เติม --test-name-pattern="ประตูเมือง" · เฉพาะชุด Dash: --test-name-pattern="Dash")
//
// สไลม์ 9 ตัว (เดินเล่นเอง) + ผู้เล่นจำลอง N คนเดินตลอด เปลี่ยนทิศแบบสุ่มทุก 1–3 วินาที (ชนต้นไม้ น้ำ ไถลตามขอบจริง)
// วัดการคำนวณของห้อง (room.advance 1 รอบ) และแยกวัดการเข้ารหัสสถานะ (broadcastPatch) อีกชุด
//
// อ่านผล: แต่ละชุดรัน "จำลองเดิมทุกประการ" สองครั้ง (ตำแหน่งสุดท้ายต้องเท่ากัน)
// - ดิบ = เวลาที่วัดได้จริงในรอบแรก รวมสิ่งรบกวนจากเครื่อง (โปรแกรมอื่นแย่ง CPU, GC)
// - งานจริง = ต่อรอบเอาค่าที่น้อยกว่าของสองครั้ง: ถ้ารอบไหนช้าเพราะงานของห้องเอง จะช้าทั้งสองครั้ง
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import { performance, PerformanceObserver } from "node:perf_hooks";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S, ROOM_FIELD, S2C, type RejectedEvent, type TransferEvent } from "@upclass/shared";
import { DASH } from "@upclass/shared/data/dash.ts";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { setServices, type ServerServices } from "../../src/services.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { join } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let memory: ServerServices;
before(async () => {
  memory = createMemoryServices();
  colyseus = await bootFreePort(createServer(memory));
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

// ---------------------------------------------------------------------------------------------
// (รอบ 4) ประตูเมืองเปิดแล้ว (เมืองเต็ม v69): ผู้เล่น 50 คนเดินในทุ่ง + 50 คนเดินในเมือง
//         + 10 คนเข้าออกประตูต่อเนื่อง (ทุ่ง town-gate ↔ เมือง meadow-gate สลับห้องทุก 2–3 วินาที)
// ต่างจากชุดบน: เดินเวลาตามนาฬิกาจริงทีละ 50 ms (ไม่วนเร็วสุด) ให้การออก/เข้าห้องแทรกระหว่างรอบเหมือนเซิร์ฟเวอร์จริง
// วัด: รอบเริ่มช้ากว่ากำหนดเท่าไร (มีงานอื่นบล็อกเครื่องระหว่างรอบ เช่น สร้าง/ปล่อยผู้เล่น บันทึก SQLite)
//      เวลาคำนวณ + เข้ารหัสส่งสถานะต่อรอบของทุ่งและเมือง · เวลาตั้งแต่ได้ตั๋วจนนั่งในห้องใหม่
// เทียบกับชุดเดียวกันที่ 10 คนนั้นยืนนิ่งในทุ่ง (ไม่เข้าออกประตู) · ใช้ทั้งบริการในหน่วยความจำและ SQLite จริง (ตัวที่ index.ts ใช้)
// ข้อจำกัด: เครื่องผู้เล่นจำลอง 110 เครื่องอยู่ในโปรเซสเดียวกัน การถอดรหัสสถานะของเครื่องผู้เล่นจึงนับรวมใน "รอบเริ่มช้า" ด้วย
//          ไฟล์ SQLite อยู่ในโฟลเดอร์ชั่วคราวของระบบ ดิสก์ใช้ร่วมกับโปรแกรมอื่น ผลจึงแกว่งระหว่างรอบมาก (ดูบันทึกทีม ก)
// SQLite "normal" = ตัวเลือก synchronous ที่ระบบบันทึกของทีม ข มีอยู่แล้ว (ค่าเริ่ม full) วัดไว้เทียบเท่านั้น ไม่ได้เปลี่ยนค่าเริ่ม
// ---------------------------------------------------------------------------------------------

const GATE_WARMUP = 40;
const GATE_TICKS = 600; // 30 วินาทีตามนาฬิกาจริง
// (ทีม ข รอบ 11) จำลองเครื่องช้าแบบทำซ้ำได้ (ค่าเริ่ม 0 = ปิด): UPCLASS_GATE_LAG_MS=1500 → ราว 15% ของรอบบล็อกเธรด 0–1500 ms ตามตารางสุ่มที่มีเมล็ด
//   ใช้ตรวจการนับคนตอนเครื่องช้า ไม่ใช่วัดความเร็ว (เวลาที่บล็อกนับรวมใน "รอบเริ่มช้า")
const GATE_LAG_MS = Number(process.env.UPCLASS_GATE_LAG_MS ?? 0);
const TOWN_GATE = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
const MEADOW_GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
// ทั้งสองฝั่งจุดมาถึงอยู่ใต้วงประตู: เดินขึ้นเหนือตรง ๆ เข้าวง (ทุ่ง 104 px เมือง 179 px)
assert.ok(TOWN_GATE.arrive.y < TOWN_GATE.y && MEADOW_GATE.arrive.y > MEADOW_GATE.y && TOWN_GATE.arrive.x === TOWN_GATE.x && MEADOW_GATE.arrive.x === MEADOW_GATE.x);

interface Hopper {
  key: string;
  sdk: SdkRoom;
  room: "field" | "town" | "moving";
  /** รอบที่เริ่มเดินเข้าจุดเชื่อม (ยืนรอในห้อง 1.4–2.4 วินาทีก่อน แล้วเดินอีก 0.5 วินาทีในทุ่ง 0.8 วินาทีในเมือง) */
  walkAt: number;
  hops: number;
}

/**
 * (ทีม ข รอบ 11) รอให้การย้ายห้องนิ่งจริงก่อนนับคน: ไม่มีงานย้ายค้าง และเงียบอย่างน้อย 100 ms (ข้อความที่ส่งแล้วมาถึงครบ)
 * หลังวงจบไม่เดินรอบเพิ่มจึงไม่มีตั๋วใหม่ แต่ตั๋วจากรอบท้าย ๆ ถึงเครื่องผู้เล่นหลังวงจบได้ (เครื่องช้ายิ่งบ่อย)
 * เดิมรอแค่งานที่เห็นตอนวงจบ: งานที่เริ่มทีหลังออกจากห้องเก่าแล้วแต่ยังไม่นั่งห้องใหม่ตอนนับ → เคยได้ 109/110 ทั้งที่ไม่มีใครหาย
 */
async function settleHops(pending: Set<Promise<void>>, limitMs = 10_000): Promise<void> {
  const until = performance.now() + limitMs;
  for (;;) {
    await Promise.all([...pending]);
    await new Promise((r) => setTimeout(r, 100));
    if (pending.size === 0) return;
    if (performance.now() > until) throw new Error(`ย้ายห้องยังค้าง ${pending.size} งานหลังรอ ${limitMs} ms`);
  }
}

/** รอจนถึงเวลาเป้าหมายโดยวน setImmediate (ให้งานเครือข่ายได้ทำทุกรอบวน) · คืนว่าช้ากว่าเป้ากี่ ms */
async function waitUntil(target: number): Promise<number> {
  await new Promise((r) => setImmediate(r));
  while (performance.now() < target) await new Promise((r) => setImmediate(r));
  return performance.now() - target;
}

async function runGate(hop: boolean, services: ServerServices, ticks = GATE_TICKS) {
  const tag = ++runSeq;
  setServices(services);
  resetTransferDesk();
  resetPresence();
  // สองห้องใช้นาฬิกาคนละตัวแต่เริ่มเท่ากันและเดินพร้อมกันทีละ 50 ms (ตั๋วจากห้องหนึ่งหมดอายุตามเวลาเดียวกับอีกห้อง)
  const fieldClock = { t: 5_000_000 };
  const townClock = { t: 5_000_000 };
  configureFieldRoom({ manualClock: fieldClock, random: createRng(7), playerSpawnJitter: 400 });
  configureTownRoom({ manualClock: townClock, random: createRng(9), playerSpawnJitter: 400 });
  const field = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  field.autoDispose = false;
  town.autoDispose = false;
  const runtimesOf = (r: FieldRoom | TownRoom) => (r as any).runtimes as Map<string, { move: { x: number; y: number } }>;
  const rng = createRng(4242);
  const lagRng = createRng(777 + tag);
  const residents: string[] = [];
  for (let i = 0; i < 50; i++) residents.push(await joinRetry(field, `key-gate-${tag}-r${i}`, `R${i}`));
  // คนในเมือง 50 คน: ตัวละครใหม่เข้าเมืองตรง ๆ (ทางทดสอบของทีม ข) เกิดรอบหน้ากิลด์ ±400
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  const townsfolk: string[] = [];
  try {
    for (let i = 0; i < 50; i++) townsfolk.push(await joinRetry(town as unknown as FieldRoom, `key-gate-${tag}-t${i}`, `T${i}`));
  } finally {
    resetEntry();
  }

  let tick = 0;
  const handoffMs: number[] = [];
  let transfers = 0;
  const pending = new Set<Promise<void>>();
  const errors: unknown[] = [];
  const dwell = () => tick + 28 + Math.floor(rng() * 21);
  const listen = (h: Hopper) => {
    h.sdk.onMessage("*", () => {});
    h.sdk.onMessage(S2C.transfer, (m: TransferEvent) => {
      if (h.room === "moving") return;
      const from = h.room;
      h.room = "moving";
      const started = performance.now();
      const job = (async () => {
        await h.sdk.leave();
        const to = from === "field" ? town : field;
        h.sdk = (await colyseus.sdk.joinById(to.roomId, { playerKey: h.key, name: "Hop", transferTicket: m.ticket })) as SdkRoom;
        listen(h);
        await (h.sdk as any).waitForInitialState();
        handoffMs.push(performance.now() - started);
        h.room = from === "field" ? "town" : "field";
        h.walkAt = dwell();
        h.hops++;
        transfers++;
      })().catch((e: unknown) => {
        errors.push(e);
      });
      pending.add(job);
      void job.finally(() => pending.delete(job));
    });
  };
  const hoppers: Hopper[] = [];
  for (let i = 0; i < 10; i++) {
    const key = `key-gate-${tag}-h${i}`;
    const sdk = (await colyseus.sdk.joinById(field.roomId, { playerKey: key, name: "Hop" })) as SdkRoom;
    await (sdk as any).waitForInitialState();
    // เริ่มที่จุดลงจากเมือง (ใต้ประตู 160) กระจายซ้ายขวาให้เดินขึ้นตรง ๆ เข้าวงประตูไม่พร้อมกัน
    const st = field.state.players.get(sdk.sessionId)!;
    st.x = TOWN_GATE.arrive.x - 27 + i * 6;
    st.y = TOWN_GATE.arrive.y;
    const h: Hopper = { key, sdk, room: "field", walkAt: 0, hops: 0 };
    h.walkAt = hop ? GATE_WARMUP + Math.floor(rng() * 40) : Number.POSITIVE_INFINITY;
    listen(h);
    hoppers.push(h);
  }

  const nextTurn = new Map<string, number>();
  const late: number[] = [];
  const fieldMs: number[] = [];
  const townMs: number[] = [];
  const start = performance.now() + 20;
  for (tick = 0; tick < GATE_WARMUP + ticks; tick++) {
    const lateness = await waitUntil(start + tick * 50);
    for (const [room, sids] of [
      [field, residents],
      [town, townsfolk],
    ] as const) {
      const rts = runtimesOf(room);
      for (const sid of sids) {
        if ((nextTurn.get(sid) ?? 0) > tick) continue;
        const a = rng() * 2 * Math.PI;
        rts.get(sid)!.move = { x: Math.cos(a), y: Math.sin(a) };
        nextTurn.set(sid, tick + 20 + Math.floor(rng() * 40));
      }
    }
    for (const h of hoppers) {
      if (h.room === "moving" || tick !== h.walkAt) continue;
      // ทุ่ง: เดินลงใต้เข้าวงประตูเมือง · เมือง: เดินขึ้นเหนือเข้าประตูไปทุ่ง
      const rt = runtimesOf(h.room === "field" ? field : town).get(h.sdk.sessionId);
      if (rt) rt.move = { x: 0, y: h.room === "field" ? 1 : -1 };
    }
    const t0 = performance.now();
    field.advance(50);
    (field as any).broadcastPatch();
    const t1 = performance.now();
    town.advance(50);
    (town as any).broadcastPatch();
    const t2 = performance.now();
    if (GATE_LAG_MS > 0) {
      const r = lagRng();
      if (r < 0.15) for (const until = performance.now() + (r / 0.15) * GATE_LAG_MS; performance.now() < until; );
    }
    if (tick >= GATE_WARMUP) {
      late.push(lateness);
      fieldMs.push(t1 - t0);
      townMs.push(t2 - t1);
    }
  }
  await settleHops(pending);
  assert.deepEqual(errors, [], "ย้ายห้องไม่มีข้อผิดพลาด");
  // นับรายคน: คนหายหนึ่งกับคนซ้ำหนึ่งต้องไม่หักลบกันจนยอดรวมดูถูก
  const ids = [...field.state.players.values(), ...town.state.players.values()].map((p) => p.id);
  const result = {
    late,
    fieldMs,
    townMs,
    handoffMs,
    transfers,
    perHopper: hoppers.map((h) => h.hops),
    fieldPlayers: field.state.players.size,
    townPlayers: town.state.players.size,
    uniquePlayers: new Set(ids).size,
  };
  await field.disconnect().catch(() => {});
  await town.disconnect().catch(() => {});
  await colyseus.cleanup();
  resetFieldRoomConfig();
  resetTownRoomConfig();
  resetTransferDesk();
  resetPresence();
  setServices(memory);
  return result;
}

test("ประตูเมืองเปิดแล้ว (เมือง v69): ผู้เล่น 50 คนในทุ่ง + 50 คนในเมือง + 10 คนเข้าออกประตูทุก 2–3 วินาที ทุ่งและเมืองไม่กระตุก (เทียบกับไม่มีใครเข้าออก)", async () => {
  console.log(`เครื่อง: ${cpus()[0]?.model} · Node ${process.version} · ${GATE_TICKS} รอบต่อชุดตามนาฬิกาจริง (${(GATE_TICKS * 50) / 1000} วินาที)`);
  const dir = mkdtempSync(joinPath(tmpdir(), "upclass-gate-bench-"));
  // อุ่นเครื่องก่อน (ไม่นับ): ชุดแรกของโปรเซสมีรอบช้าที่ชุดหลังไม่มี (รอบลองแรก: ยืนนิ่งช้าสุด 55 ms ทั้งที่ชุดเดียวกันบน SQLite ช้าสุด 8 ms) น่าจะเพราะโค้ดยังไม่อุ่น (JIT) และ GC
  await runGate(true, memory, 200);
  const sqlite = createDurableServices(joinPath(dir, "save.sqlite"));
  const sqliteNormal = createDurableServices(joinPath(dir, "save-normal.sqlite"), { sqlite: { synchronous: "normal" } });
  // ข้อความที่มาถึงก่อนเครื่องผู้เล่นจำลองลงทะเบียนรับ (ตอนเพิ่งย้ายห้อง) ทำให้ SDK เตือนทุกครั้ง: ไม่พิมพ์ (เขียนจอระหว่างวัดทำให้เครื่องช้า)
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (String(args[0]).includes("not registered for type")) return;
    warn(...args);
  };
  try {
    for (const [name, services] of [
      ["หน่วยความจำ", memory],
      ["SQLite full (ค่าเริ่ม)", sqlite],
      ["SQLite normal", sqliteNormal],
    ] as const) {
      for (const hop of [false, true]) {
        const r = await runGate(hop, services);
        const head = `${name} · ${hop ? "เข้าออกประตู" : "ยืนนิ่ง   "}`;
        const over = (xs: number[], ms: number) => xs.filter((v) => v > ms).length;
        console.log(`${head} · รอบเริ่มช้า: ${show(stats(r.late))} · ช้าเกิน 10 ms ${over(r.late, 10)} รอบ เกิน 25 ms ${over(r.late, 25)} รอบ (จาก ${r.late.length})`);
        console.log(`${" ".repeat(head.length)} · ทุ่ง คำนวณ+ส่ง: ${show(stats(r.fieldMs))}`);
        console.log(`${" ".repeat(head.length)} · เมือง คำนวณ+ส่ง: ${show(stats(r.townMs))}`);
        if (hop) {
          const h = stats(r.handoffMs);
          console.log(
            `${" ".repeat(head.length)} · ย้ายห้อง ${r.transfers} ครั้ง (ต่อคน ${Math.min(...r.perHopper)}–${Math.max(...r.perHopper)}) · ได้ตั๋วจนนั่งห้องใหม่ เฉลี่ย ${h.mean.toFixed(1)} · p95 ${h.p95.toFixed(1)} · สูงสุด ${h.max.toFixed(1)} ms · จบที่ทุ่ง ${r.fieldPlayers} เมือง ${r.townPlayers} คน`,
          );
          assert.ok(r.transfers >= 60, `10 คนย้ายห้องต่อเนื่องจริง (${r.transfers} ครั้งใน 30 วินาที)`);
          assert.equal(r.fieldPlayers + r.townPlayers, 110, "ไม่มีใครหายระหว่างย้ายห้อง");
          assert.equal(r.uniquePlayers, 110, "ทุกคนอยู่ห้องเดียว ไม่ซ้ำ ไม่หาย");
        } else {
          assert.equal(r.transfers, 0);
          assert.deepEqual([r.fieldPlayers, r.townPlayers], [60, 50]);
        }
      }
    }
  } finally {
    console.warn = warn;
    setServices(memory);
    await sqlite.save.close();
    await sqliteNormal.save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

// ---------------------------------------------------------------------------------------------
// (รอบ 8) Dash: ผู้เล่น 50 คนในทุ่งเดินสุ่ม และกด Dash คนละ 1 ครั้งต่อวินาที (ทิศสุ่ม ส่งข้อความจริงผ่าน SDK เหมือนเครื่องผู้เล่น)
// เกณฑ์หัวหน้า: รอบเริ่มช้าเกิน 10 ms ต้องเป็น 0 รอบ · เดินตามนาฬิกาจริงทีละ 50 ms แบบชุดประตูเมือง
// คูลดาวน์จริง 3 วินาที ทำให้กดทุกวินาทีพุ่งได้ราว 1 ใน 3 (ที่เหลือถูกปฏิเสธ dash-cooldown) · อีกชุดตั้งคูลดาวน์ 1 วินาที
// (เฉพาะในตัววัดนี้) ให้ทุกครั้งที่กดได้พุ่งจริง = ภาระสูงสุดของการกดวินาทีละครั้ง
// ---------------------------------------------------------------------------------------------

async function runDash(mode: "none" | "real" | "every-press", ticks = GATE_TICKS) {
  const tag = ++runSeq;
  const clock = { t: 5_000_000 };
  const dash = mode === "every-press" ? { ...DASH, cooldownMs: 1000 } : DASH;
  configureFieldRoom({ manualClock: clock, random: createRng(7), playerSpawnJitter: 400, dash });
  const field = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  field.autoDispose = false;
  const players: { sdk: SdkRoom; sid: string; offset: number; seq: number; rejected: number }[] = [];
  for (let i = 0; i < 50; i++) {
    for (let k = 0; ; k++) {
      try {
        const tp = await join(colyseus, field, `key-dash-${tag}-${i}`, `D${i}`);
        const entry = { sdk: tp.sdk, sid: tp.sessionId, offset: Math.floor((i * 20) / 50), seq: 0, rejected: 0 };
        tp.sdk.onMessage(S2C.rejected, (m: RejectedEvent) => {
          if (m.reason.startsWith("dash-")) entry.rejected++;
        });
        players.push(entry);
        break;
      } catch (e) {
        if (k >= 3) throw e;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
  }
  const runtimes = (field as any).runtimes as Map<string, { move: { x: number; y: number } }>;
  const rng = createRng(4343);
  const nextTurn = new Map<string, number>();
  const late: number[] = [];
  const fieldMs: number[] = [];
  let sent = 0;
  let dashingTicks = 0;
  const start = performance.now() + 20;
  for (let tick = 0; tick < GATE_WARMUP + ticks; tick++) {
    const lateness = await waitUntil(start + tick * 50);
    for (const p of players) {
      if ((nextTurn.get(p.sid) ?? 0) <= tick) {
        const a = rng() * 2 * Math.PI;
        runtimes.get(p.sid)!.move = { x: Math.cos(a), y: Math.sin(a) };
        nextTurn.set(p.sid, tick + 20 + Math.floor(rng() * 40));
      }
      // กด Dash วินาทีละครั้ง (ทุก 20 รอบ) เหลื่อมกันตาม offset ไม่ให้ทุกคนกดพร้อมกัน
      if (mode !== "none" && tick % 20 === p.offset) {
        const a = rng() * 2 * Math.PI;
        p.sdk.send(C2S.dash, { seq: ++p.seq, dirX: Math.cos(a), dirY: Math.sin(a) });
        if (tick >= GATE_WARMUP) sent++;
      }
    }
    const t0 = performance.now();
    field.advance(50);
    (field as any).broadcastPatch();
    const t1 = performance.now();
    if (tick >= GATE_WARMUP) {
      late.push(lateness);
      fieldMs.push(t1 - t0);
      for (const st of field.state.players.values()) if (clock.t < st.dashUntil) dashingTicks++;
    }
  }
  await new Promise((r) => setTimeout(r, 200));
  const rejected = players.reduce((n, p) => n + p.rejected, 0);
  const result = { late, fieldMs, sent, rejected, avgDashing: dashingTicks / ticks, players: field.state.players.size };
  await field.disconnect().catch(() => {});
  await colyseus.cleanup();
  resetFieldRoomConfig();
  resetPresence();
  return result;
}

test("Dash: ผู้เล่น 50 คนในทุ่ง กด Dash คนละครั้งต่อวินาที รอบเริ่มช้าเกิน 10 ms = 0 รอบ (เทียบกับไม่มีใครกด)", async () => {
  console.log(`เครื่อง: ${cpus()[0]?.model} · Node ${process.version} · ${GATE_TICKS} รอบต่อชุดตามนาฬิกาจริง · DASH ${JSON.stringify(DASH)}`);
  await runDash("real", 200); // อุ่นเครื่อง ไม่นับ
  for (const [name, mode] of [
    ["ไม่มีใครกด Dash", "none"],
    ["กดวินาทีละครั้ง คูลดาวน์จริง", "real"],
    ["กดวินาทีละครั้ง ได้พุ่งทุกครั้ง (คูลดาวน์ 1 วินาทีในตัววัด)", "every-press"],
  ] as const) {
    const r = await runDash(mode);
    const over = (xs: number[], ms: number) => xs.filter((v) => v > ms).length;
    const head = `${name}`;
    console.log(`${head} · รอบเริ่มช้า: ${show(stats(r.late))} · ช้าเกิน 10 ms ${over(r.late, 10)} รอบ เกิน 25 ms ${over(r.late, 25)} รอบ (จาก ${r.late.length})`);
    console.log(`${" ".repeat(head.length)} · ทุ่ง คำนวณ+ส่ง: ${show(stats(r.fieldMs))}`);
    if (mode !== "none") {
      console.log(`${" ".repeat(head.length)} · กด ${r.sent} ครั้ง ถูกปฏิเสธ ${r.rejected} · ได้พุ่ง ${r.sent - r.rejected} · กำลังพุ่งพร้อมกันเฉลี่ย ${r.avgDashing.toFixed(1)} คนต่อรอบ`);
      assert.ok(r.sent >= 50 * (GATE_TICKS / 20) - 50, `กดครบ (${r.sent})`);
    }
    assert.equal(r.players, 50);
    assert.equal(over(r.late, 10), 0, `${name}: รอบเริ่มช้าเกิน 10 ms ต้องเป็น 0`);
  }
});
