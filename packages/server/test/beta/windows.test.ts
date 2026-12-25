// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) /health ช่วงละ 5 วินาที: แต่ละช่วงนับเฉพาะที่เกิดในช่วงนั้น (รอบ เข้า ออก ข้อความ ความหน่วง)
// ใช้ห้องปลอมผ่าน instrumentRoom (ตัวห่อจริงของโหมดจริง) ไม่ต้องเปิดเซิร์ฟเวอร์
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Room } from "colyseus";
import { WINDOW_MS, closeWindow, instrumentRoom, resetServerStats, serverWindows, startLoopMonitor } from "../../src/beta/instrument.ts";
import { healthBody } from "../../src/beta/http.ts";
import { CommitTiming, setActiveCommitTiming } from "../../src/persistence/commit-timing.ts";

class FakeRoom {
  roomName = "fake";
  roomId = "fake-1";
  clients: unknown[] = [];
  messages: Record<string, (client: unknown, msg: unknown) => void> = { hit: () => {} };
  step: (() => void) | null = null;
  async onAuth(): Promise<boolean> {
    return true;
  }
  onCreate(): void {}
  onJoin(client: unknown): void {
    this.clients.push(client);
  }
  onLeave(client: unknown): void {
    this.clients = this.clients.filter((c) => c !== client);
  }
  setFixedTimestep(step: () => void): void {
    this.step = step;
  }
}

function busy(ms: number): void {
  const t = performance.now();
  while (performance.now() - t < ms) {
    // กินเวลาเธรดจริง
  }
}

function makeRoom(): FakeRoom {
  const Wrapped = instrumentRoom(FakeRoom as unknown as new () => Room, "fake");
  const room = new Wrapped() as unknown as FakeRoom;
  room.onCreate();
  return room;
}

test("ช่วงหนึ่งนับเฉพาะรอบ การเข้า ออก และข้อความในช่วงนั้น · รอบช้าของช่วงก่อนไม่ปนช่วงถัดไป", async () => {
  resetServerStats();
  const room = makeRoom();
  room.setFixedTimestep(() => {});
  const t0 = Date.now();
  closeWindow(t0);
  const a = { id: "a" };
  const b = { id: "b" };
  await room.onJoin(a);
  await room.onJoin(b);
  room.step!();
  for (let i = 0; i < 40; i++) room.step!();
  room.setFixedTimestep(() => busy(25));
  room.step!();
  for (let i = 0; i < 3; i++) room.messages.hit!(a, {});

  const w1 = closeWindow(t0 + WINDOW_MS);
  assert.equal(w1.end, t0 + WINDOW_MS);
  assert.equal(w1.sec, 5);
  assert.equal(w1.joins, 2);
  assert.equal(w1.leaves, 0);
  assert.equal(w1.players, 2);
  assert.ok(w1.rooms >= 1);
  assert.equal(w1.ticks, 42);
  assert.ok(w1.tickMaxMs >= 24, `รอบช้าต้องอยู่ในค่าสูงสุด (${w1.tickMaxMs})`);
  assert.ok(w1.tickP95Ms < 20, `p95 ของ 42 รอบที่ช้าแค่ 1 รอบต้องต่ำ (${w1.tickP95Ms})`);
  // (G18.70) มัธยฐานไม่เกิน p95 และไม่เอารอบช้ารอบเดียวมานับ
  assert.ok(w1.tickP50Ms <= w1.tickP95Ms && w1.tickP50Ms < 20, `p50 (${w1.tickP50Ms}) ต้องต่ำและไม่เกิน p95`);
  assert.equal(w1.messages, 3);
  assert.equal(w1.messageErrors, 0);
  assert.ok(w1.cpuPct >= 0);
  assert.ok(w1.rssMB > 0);

  room.setFixedTimestep(() => {});
  for (let i = 0; i < 5; i++) room.step!();
  room.onLeave(a);
  const w2 = closeWindow(t0 + 2 * WINDOW_MS);
  assert.equal(w2.joins, 0);
  assert.equal(w2.leaves, 1);
  assert.equal(w2.players, 1);
  assert.equal(w2.ticks, 5);
  assert.ok(w2.tickMaxMs < 20, `รอบช้าของช่วงก่อนต้องไม่ปนมา (${w2.tickMaxMs})`);
  assert.equal(w2.messages, 0);

  const w3 = closeWindow(t0 + 3 * WINDOW_MS);
  assert.deepEqual([w3.ticks, w3.tickAvgMs, w3.tickP50Ms, w3.tickP95Ms, w3.tickMaxMs, w3.messages, w3.messageAvgMs], [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(
    serverWindows(t0).map((w) => w.end),
    [t0 + WINDOW_MS, t0 + 2 * WINDOW_MS, t0 + 3 * WINDOW_MS],
  );
  assert.deepEqual(
    serverWindows(t0 + WINDOW_MS).map((w) => w.end),
    [t0 + 2 * WINDOW_MS, t0 + 3 * WINDOW_MS],
    "since = ช่วงที่มีแล้ว → ได้เฉพาะช่วงใหม่",
  );
});

test("เก็บ 360 ช่วงล่าสุด (30 นาที) ทิ้งช่วงเก่า", () => {
  resetServerStats();
  const t0 = 1_000_000;
  for (let i = 1; i <= 365; i++) closeWindow(t0 + i * WINDOW_MS);
  const all = serverWindows(0);
  assert.equal(all.length, 360);
  assert.equal(all[0]!.end, t0 + 6 * WINDOW_MS);
  assert.equal(all[359]!.end, t0 + 365 * WINDOW_MS);
});

test("/health เฉย ๆ ไม่มีช่วง · ?windows=<ms> มีช่วงที่จบหลังเวลานั้นและความยาวช่วง", () => {
  resetServerStats();
  const t0 = Date.now();
  closeWindow(t0 + 1);
  closeWindow(t0 + 2);
  const plain = healthBody({ production: false, version: "t" }, t0);
  assert.equal("windows" in plain, false);
  assert.equal("windowMs" in plain, false);
  const all = healthBody({ production: false, version: "t" }, t0, 0);
  assert.equal(all.windowMs, WINDOW_MS);
  assert.equal((all.windows as unknown[]).length, 2);
  const newer = healthBody({ production: false, version: "t" }, t0, t0 + 1);
  assert.deepEqual((newer.windows as Array<{ end: number }>).map((w) => w.end), [t0 + 2]);
});

test("ความหน่วง event loop แยกช่วง: ช่วงที่เธรดค้าง 150 ms เห็นค่าสูง ช่วงถัดไปที่ว่างไม่เห็น", async () => {
  resetServerStats();
  const stop = startLoopMonitor();
  try {
    await new Promise((r) => setTimeout(r, 100));
    closeWindow();
    // reset() ของฮิสโทแกรมล้างเวลาครั้งก่อนด้วย ช่วงแรกหลังตัดช่วงจึงไม่ถูกนับ (ราว 10 ms) รอให้นับตามปกติก่อน
    await new Promise((r) => setTimeout(r, 50));
    busy(150);
    await new Promise((r) => setTimeout(r, 100));
    const stalled = closeWindow();
    assert.ok(stalled.loopMaxMs >= 140, `ต้องเห็นค้าง ~150 ms (${stalled.loopMaxMs})`);
    assert.ok(stalled.loopP50Ms > 0);
    await new Promise((r) => setTimeout(r, 200));
    const calm = closeWindow();
    assert.ok(calm.loopMaxMs > 0 && calm.loopMaxMs < 100, `ช่วงว่างต้องไม่มีค่าค้างของช่วงก่อน (${calm.loopMaxMs})`);
  } finally {
    stop();
  }
});

test("เปิดวัด COMMIT (G18.24): แต่ละช่วงมี COMMIT และ checkpoint ของช่วงนั้นเท่านั้น · ค่าสูงสุดบอกว่าแน่นอนหรือแค่ไม่เกิน", () => {
  const timing = new CommitTiming();
  setActiveCommitTiming(timing);
  try {
    resetServerStats();
    const t0 = 2_000_000;
    timing.record("applyKillReward", 0.8, false, false);
    timing.record("applyKillReward", 1.5, false, false);
    timing.record("applyKillReward", 12, false, false);
    timing.record("applyKillReward", 300, false, true);
    timing.record("setLastMap", 0.2, true, false);
    const w1 = closeWindow(t0 + WINDOW_MS).commits!;
    assert.deepEqual(Object.keys(w1.byOperation), ["applyKillReward", "setLastMap"]);
    assert.equal(w1.all.count, 5);
    assert.equal(w1.all.totalMs, 314.5);
    assert.deepEqual([w1.all.maxMs, w1.all.maxExact, w1.all.relaxed], [300, true, 1]);
    assert.deepEqual([w1.all.checkpoints, w1.all.checkpointTotalMs, w1.all.checkpointMaxMs, w1.all.checkpointMaxExact], [1, 300, 300, true]);
    assert.equal(w1.byOperation.applyKillReward!.count, 4);
    assert.equal(w1.byOperation.setLastMap!.relaxed, 1);

    timing.record("applyKillReward", 2, false, false);
    timing.record("applyKillReward", 4, false, false);
    const w2 = closeWindow(t0 + 2 * WINDOW_MS).commits!;
    assert.deepEqual(Object.keys(w2.byOperation), ["applyKillReward"], "รายการที่ไม่มีในช่วงนี้ไม่ใส่");
    assert.deepEqual([w2.all.count, w2.all.totalMs], [2, 6]);
    assert.deepEqual([w2.all.maxMs, w2.all.maxExact], [5, false], "ค่าสูงสุดตลอดกาล 300 อยู่ช่วงก่อน: ช่วงนี้บอกได้แค่ไม่เกินขอบช่อง 5 ms");
    assert.equal(w2.all.p95Ms, 5);
    assert.deepEqual([w2.all.checkpoints, w2.all.checkpointMaxMs, w2.all.checkpointMaxExact], [0, 0, true]);

    timing.record("applyKillReward", 100, false, true);
    timing.record("applyKillReward", 50, false, true);
    const w3 = closeWindow(t0 + 3 * WINDOW_MS).commits!;
    assert.deepEqual([w3.all.checkpoints, w3.all.checkpointTotalMs, w3.all.checkpointMaxMs, w3.all.checkpointMaxExact], [2, 150, 150, false]);
    assert.deepEqual([w3.all.maxMs, w3.all.maxExact], [100, false]);

    timing.record("applyKillReward", 80, false, true);
    const w4 = closeWindow(t0 + 4 * WINDOW_MS).commits!;
    assert.deepEqual([w4.all.checkpoints, w4.all.checkpointMaxMs, w4.all.checkpointMaxExact], [1, 80, true], "checkpoint ครั้งเดียว = รู้ค่าแน่นอน");

    const w5 = closeWindow(t0 + 5 * WINDOW_MS).commits!;
    assert.deepEqual([w5.all.count, w5.all.totalMs, w5.all.maxMs, w5.all.maxExact], [0, 0, 0, true]);
    assert.deepEqual(w5.byOperation, {});

    // ตัววัดตัวใหม่ (เริ่มนับใหม่) = นับจากศูนย์ ไม่ลบกับตัวเก่าจนติดลบ
    const fresh = new CommitTiming();
    fresh.record("loadOrCreatePlayer", 3, false, false);
    setActiveCommitTiming(fresh);
    const w6 = closeWindow(t0 + 6 * WINDOW_MS).commits!;
    assert.deepEqual([w6.all.count, w6.all.totalMs], [1, 3]);

    setActiveCommitTiming(undefined);
    assert.equal("commits" in closeWindow(t0 + 7 * WINDOW_MS), false, "ไม่เปิดวัด = ไม่มีช่อง commits");
  } finally {
    setActiveCommitTiming(undefined);
  }
});
