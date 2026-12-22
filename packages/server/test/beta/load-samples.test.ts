// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) ตัวแยกช่วงของเครื่องมือทดสอบโหลด (tools/load/samples.mts) ไม่ต่อเซิร์ฟเวอร์
// ขั้นของแต่ละช่วง · ตัวสรุป p50/p95 · ช่วงฝั่งบอท (ping) · ต่อช่วงจากเซิร์ฟเวอร์ไม่ซ้ำ · สรุปแยกขั้น (ช่วงบอทเข้าไม่ปนช่วงวัด)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BotWindows,
  KILL_REWARD_OP,
  STALL_MS,
  Spread,
  appendWindows,
  phaseOf,
  stallList,
  summarizePhases,
  tagPhases,
  type BotWindow,
  type Marks,
  type ServerWindowLike,
} from "../../../../tools/load/samples.mts";

const marks: Marks = { joinStart: 1_000, joinEnd: 8_000, measureStart: 40_000, leaveStart: 220_000 };

test("ขั้นของช่วง: แตะช่วงบอทเข้า/ออกนับเป็นขั้นนั้น ที่เหลือดูจุดกึ่งกลาง", () => {
  assert.equal(phaseOf(-4_000, 900, marks), "idle");
  assert.equal(phaseOf(-4_000, 1_000, marks), "idle", "จบพอดีตอนเริ่มเข้า = ยังไม่แตะ");
  assert.equal(phaseOf(500, 5_500, marks), "join");
  assert.equal(phaseOf(7_000, 12_000, marks), "join", "ยังมีบอทกำลังเข้า");
  assert.equal(phaseOf(8_000, 13_000, marks), "warmup", "เริ่มพอดีตอนเข้าครบ");
  assert.equal(phaseOf(35_000, 40_000, marks), "warmup");
  assert.equal(phaseOf(37_500, 42_500, marks), "measure", "กึ่งกลางถึงเวลาเริ่มวัด");
  assert.equal(phaseOf(215_000, 220_000, marks), "measure");
  assert.equal(phaseOf(216_000, 221_000, marks), "leave");
  assert.equal(phaseOf(300_000, 305_000, marks), "leave");
  assert.equal(phaseOf(50_000, 55_000, { joinStart: 1_000 }), "join", "ยังเข้าไม่ครบ = ยังเป็นช่วงเข้า");
  assert.equal(phaseOf(50_000, 55_000, {}), "idle");
});

test("ตัวสรุป: p50 p95 สูงสุดแบบ nearest-rank · ว่าง = 0 · ข้ามค่าที่ไม่ใช่ตัวเลข", () => {
  const s = new Spread();
  assert.deepEqual(s.stats(), { n: 0, p50: 0, p95: 0, max: 0 });
  for (const v of [5, 1, 3, Number.NaN, 2, 4]) s.add(v);
  assert.deepEqual(s.stats(), { n: 5, p50: 3, p95: 5, max: 5 });
  const big = new Spread();
  for (let i = 1; i <= 100; i++) big.add(i);
  assert.deepEqual(big.stats(), { n: 100, p50: 50, p95: 95, max: 100 });
  big.clear();
  assert.equal(big.count, 0);
});

test("ช่วงฝั่งบอท: อัตราต่อวินาทีจากส่วนต่าง · ping ของช่วงนั้นเท่านั้น · นับ ping ช้า", () => {
  const c = { sent: 0, attacks: 0, recvBytes: 0, patches: 0, errors: 0 };
  const w = new BotWindows(10_000, c);
  for (const ms of [2, 3, 4, 250]) w.ping(ms);
  const one = w.cut(15_000, { sent: 50, attacks: 10, recvBytes: 51_200, patches: 75, errors: 1 }, 7, 18.24);
  assert.deepEqual(one, {
    end: 15_000,
    sec: 5,
    online: 7,
    sentPerSec: 10,
    attacksPerSec: 2,
    recvKBps: 10,
    patchesPerSec: 15,
    pings: 4,
    pingP50Ms: 3,
    pingP95Ms: 250,
    pingMaxMs: 250,
    slowPings: 1,
    botLoopMaxMs: 18.2,
    errors: 1,
  });
  w.ping(5);
  const two = w.cut(20_000, { sent: 60, attacks: 10, recvBytes: 51_200, patches: 75, errors: 1 }, 7, 15);
  assert.equal(two.sentPerSec, 2);
  assert.equal(two.attacksPerSec, 0);
  assert.equal(two.errors, 0);
  assert.equal(two.pings, 1);
  assert.equal(two.pingMaxMs, 5, "ping ช้าของช่วงก่อนต้องไม่ปน");
  assert.equal(two.slowPings, 0);
  const empty = w.cut(25_000, { sent: 60, attacks: 10, recvBytes: 51_200, patches: 75, errors: 1 }, 0, 0);
  assert.deepEqual([empty.pings, empty.pingP95Ms, empty.pingMaxMs], [0, 0, 0]);
  assert.equal(w.list.length, 3);
});

test("ต่อช่วงจากเซิร์ฟเวอร์: ข้ามที่มีแล้ว เรียงตามเวลา คืนเวลาจบล่าสุด", () => {
  const list: Array<{ end: number; n: string }> = [];
  assert.equal(appendWindows(list, []), 0);
  assert.equal(appendWindows(list, [{ end: 10, n: "a" }, { end: 5, n: "b" }]), 10);
  assert.equal(appendWindows(list, [{ end: 10, n: "a2" }, { end: 15, n: "c" }, { end: 8, n: "old" }]), 15);
  assert.deepEqual(list.map((w) => w.n), ["b", "a", "c"]);
});

function sw(end: number, p: Partial<ServerWindowLike> = {}): ServerWindowLike {
  return { end, sec: 5, joins: 0, leaves: 0, loopP99Ms: 20, loopMaxMs: 30, tickP95Ms: 1, tickMaxMs: 2, cpuPct: 5, ...p };
}

test("สรุปแยกขั้น: ช่วงบอทเข้าที่สะดุดไม่ปนค่าของช่วงวัด · ขั้นที่ไม่มีช่วงไม่ใส่", () => {
  const server = tagPhases(
    [
      sw(5_000, { joins: 10, loopP99Ms: 210, loopMaxMs: 480 }),
      sw(10_000, { joins: 5, loopP99Ms: 180, loopMaxMs: 300 }),
      sw(45_000),
      sw(50_000, { loopP99Ms: 25, loopMaxMs: STALL_MS }),
      sw(55_000, { loopP99Ms: 22, loopMaxMs: 40, tickP95Ms: 3, tickMaxMs: 9 }),
      sw(225_000, { leaves: 15, loopP99Ms: 150, loopMaxMs: 400 }),
    ],
    marks,
  );
  assert.deepEqual(server.map((w) => w.phase), ["join", "join", "measure", "measure", "measure", "leave"]);
  const bots = new BotWindows(40_000, { sent: 0, attacks: 0, recvBytes: 0, patches: 0, errors: 0 });
  const zero = { sent: 0, attacks: 0, recvBytes: 0, patches: 0, errors: 0 };
  bots.ping(3);
  bots.ping(120);
  bots.cut(45_000, zero, 15, 20);
  bots.ping(4);
  bots.cut(50_000, zero, 15, 16);
  bots.cut(55_000, zero, 15, 16);
  tagPhases(bots.list, marks);

  const s = summarizePhases(server, bots.list);
  assert.deepEqual(Object.keys(s), ["join", "measure", "leave"]);
  assert.deepEqual(s.join, {
    serverWindows: 2,
    stallWindows: 2,
    joins: 15,
    leaves: 0,
    loopP99Ms: { median: 195, worst: 210 },
    loopMaxMs: { median: 390, worst: 480 },
    tickP95MsWorst: 1,
    tickMaxMs: 2,
    cpuPctAvg: 5,
    botWindows: 0,
    pingP95Ms: { median: 0, worst: 0 },
    pingMaxMs: 0,
    slowPings: 0,
    pings: 0,
    botLoopMaxMs: 0,
  });
  const m = s.measure!;
  assert.equal(m.serverWindows, 3);
  assert.equal(m.stallWindows, 1, "ถึง STALL_MS พอดีนับว่าสะดุด");
  assert.deepEqual(m.loopP99Ms, { median: 22, worst: 25 });
  assert.deepEqual(m.loopMaxMs, { median: 40, worst: 100 });
  assert.equal(m.tickP95MsWorst, 3);
  assert.equal(m.tickMaxMs, 9);
  assert.equal(m.botWindows, 3);
  assert.deepEqual(m.pingP95Ms, { median: 62, worst: 120 }, "ช่วงที่ไม่มี ping ไม่นับในค่ากลาง");
  assert.equal(m.pingMaxMs, 120);
  assert.equal(m.slowPings, 1);
  assert.equal(m.pings, 3);
  assert.equal(m.botLoopMaxMs, 20);
  assert.equal(s.leave!.leaves, 15);
  assert.equal(s.leave!.stallWindows, 1);
});

function cw(count: number, totalMs: number, checkpoints = 0, checkpointMaxMs = 0) {
  return { count, totalMs, maxMs: count ? totalMs : 0, checkpoints, checkpointTotalMs: checkpointMaxMs, checkpointMaxMs };
}

test("COMMIT ต่อขั้น (G18.24): ช่วงสะดุดตรงกับ checkpoint ค่าตีมอน หรือไม่มี COMMIT เลย · ไม่มีข้อมูล COMMIT = ไม่ใส่", () => {
  const kills = (n: number, ms: number) => ({ [KILL_REWARD_OP]: cw(n, ms) });
  const server = tagPhases(
    [
      sw(45_000, { commits: { all: cw(10, 12), byOperation: kills(10, 12) } }),
      sw(50_000, { loopP99Ms: 30, loopMaxMs: 420, commits: { all: cw(9, 415, 1, 390), byOperation: kills(9, 415) } }),
      sw(55_000, { loopMaxMs: 150, commits: { all: cw(0, 0), byOperation: {} } }),
      sw(60_000, { loopMaxMs: 120, commits: { all: cw(4, 60), byOperation: kills(4, 60) } }),
    ],
    marks,
  );
  const m = summarizePhases(server, []).measure!;
  assert.deepEqual(m.commits, {
    windows: 4,
    count: 23,
    totalMs: 487,
    maxMs: 415,
    checkpoints: 1,
    checkpointMaxMs: 390,
    killRewards: 23,
    killRewardMs: 487,
    stallWindowsWithCheckpoint: 1,
    stallWindowsWithKillRewards: 2,
    stallWindowsWithoutCommits: 1,
  });
  assert.equal(summarizePhases([sw(45_000, { phase: "measure" })], []).measure!.commits, undefined);

  const stalls = stallList(server);
  assert.deepEqual(stalls.map((s) => s.end), [50_000, 55_000, 60_000]);
  assert.deepEqual(stalls[0], {
    end: 50_000,
    phase: "measure",
    loopMaxMs: 420,
    loopP99Ms: 30,
    tickMaxMs: 2,
    joins: 0,
    leaves: 0,
    commits: 9,
    commitMs: 415,
    commitMaxMs: 415,
    checkpoints: 1,
    checkpointMaxMs: 390,
    killRewards: 9,
    killRewardMs: 415,
  });
  assert.equal("commits" in stallList([sw(1, { loopMaxMs: 200 })])[0]!, false, "ไม่เปิดวัด = ไม่มีช่อง COMMIT");
});

// (G18.23 G18.28 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวเทียบหลายรอบ tools/load/compare.mts: แผนรอบและแถวของขั้นวัด (ไม่ต่อเซิร์ฟเวอร์)
test("compare.mts: แผน จำนวน:ไดรฟ์:worker · แถวขั้นวัด p50 p99 max สะดุด ping COMMIT ค่าตีมอน checkpoint ในเธรดเกม", async () => {
  const { parsePlan, measureRow } = await import("../../../../tools/load/compare.mts");
  assert.deepEqual(parsePlan("12:C:on, 30:c:off"), [{ bots: 12, drive: "C", worker: true, crowd: true }, { bots: 30, drive: "C", worker: false, crowd: true }]);
  // (G6.76) ตัวที่ 4: old = 32 จุดเดิมของทุ่งใบอ่อน · new = ชุดปัจจุบัน
  assert.deepEqual(parsePlan("10:C:on:old,10:C:on:new"), [{ bots: 10, drive: "C", worker: true, crowd: false }, { bots: 10, drive: "C", worker: true, crowd: true }]);
  for (const bad of ["12:C", "0:C:on", "12:CD:on", "12:C:yes", "x:C:on", "10:C:on:both", "10:C:on:old:x"]) assert.throws(() => parsePlan(bad), /--plan/, bad);
  const kills = (n: number, ms: number) => ({ [KILL_REWARD_OP]: cw(n, ms) });
  const server = tagPhases(
    [
      sw(5_000, { joins: 30, loopMaxMs: 900, loopP99Ms: 800 }),
      sw(45_000, { loopP50Ms: 15, loopP99Ms: 16, loopMaxMs: 20, tickP95Ms: 2, commits: { all: cw(10, 6), byOperation: kills(10, 6) } } as Partial<ServerWindowLike>),
      sw(50_000, { loopP50Ms: 16, loopP99Ms: 40, loopMaxMs: 130, tickP95Ms: 6, commits: { all: cw(12, 9, 1, 4), byOperation: kills(11, 5) } } as Partial<ServerWindowLike>),
      sw(55_000, { loopP50Ms: 15, loopP99Ms: 18, loopMaxMs: 25, tickP95Ms: 3, commits: { all: cw(9, 4), byOperation: kills(9, 4) } } as Partial<ServerWindowLike>),
      sw(230_000, { leaves: 30, loopMaxMs: 700 }),
    ],
    marks,
  );
  const ping = (end: number, p95: number, max: number, recvKBps = 0): BotWindow => ({
    end, sec: 5, online: 30, sentPerSec: 0, attacksPerSec: 0, recvKBps, patchesPerSec: 0, pings: 30, pingP50Ms: 2, pingP95Ms: p95, pingMaxMs: max, slowPings: 0, botLoopMaxMs: 1, errors: 0,
  });
  const bots = tagPhases([ping(5_000, 400, 900, 600), ping(45_000, 3, 5, 30), ping(50_000, 9, 140, 90), ping(55_000, 4, 6, 60)], marks);
  // Join and leave windows stay out: only the three measure windows count.
  assert.deepEqual(measureRow(server, bots), {
    windows: 3,
    stallWindows: 1,
    loopP50Ms: 15,
    loopP99Ms: { median: 18, worst: 40 },
    loopMaxMs: 130,
    pingP95Ms: 4,
    pingMaxMs: 140,
    tickP95Ms: { median: 3, worst: 6 },
    recvKBpsPerBot: 2,
    killRewards: 30,
    killRewardAvgMs: 0.5,
    gameCheckpointsMeasure: 1,
    gameCheckpointMaxMs: 4,
  });
  // A server without commit timing: no kills, no checkpoints, nothing invented.
  const bare = measureRow(tagPhases([sw(45_000, { loopP99Ms: 16 })], marks), []);
  assert.deepEqual([bare.windows, bare.killRewards, bare.killRewardAvgMs, bare.gameCheckpointsMeasure, bare.loopP50Ms, bare.pingP95Ms], [1, 0, 0, 0, 0, 0]);
});
