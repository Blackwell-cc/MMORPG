// (G18.27 แชมป์ 18 ธ.ค. 2026) checkpoint ในเธรดแยก: เธรดเกมไม่ checkpoint เลย · ข้อมูลครบ · ปิดแล้วไม่เหลือ -wal
// สำรอง (VACUUM INTO) ระหว่าง worker ทำงานได้ชุดที่ครบ และกู้คืน (settleSave) ใช้ได้ · ตาข่ายกันพลาดและ worker ตาย
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CommitTiming, shmReader } from "../../src/persistence/commit-timing.ts";
import { CheckpointWorker, checkpointWorkerFromEnv } from "../../src/persistence/checkpoint-worker.ts";
import { createDurableServices, type DurableOptions } from "../../src/persistence/index.ts";
import type { SaveBackend } from "../../src/persistence/types.ts";
import { backupSave, inspectSave, restoreSave } from "../../src/beta/backup.ts";

interface WorkerProbe {
  checkpointWorkerStats(): { alive: boolean; runs: number; fallbacks: number; pendingPages: number; errors: number } | undefined;
  checkpointNowForTest(): Promise<void>;
  killCheckpointWorkerForTest(): Promise<void>;
}
const probe = (save: SaveBackend) => save as unknown as WorkerProbe;

/** ไฟล์บันทึกทุกตัวที่เปิดในเทสต์นี้ ปิดก่อนแล้วจึงลบโฟลเดอร์ (ฮุกเดียว เรียงถูกเสมอ) */
const opened = new WeakMap<TestContext, SaveBackend[]>();

function tempDir(t: TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), "upclass-ckpt-"));
  const list: SaveBackend[] = [];
  opened.set(t, list);
  t.after(async () => {
    for (const save of list) await save.close();
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return dir;
}

function open(t: TestContext, file: string, options: DurableOptions = {}) {
  const s = createDurableServices(file, options);
  const list = opened.get(t);
  if (list) list.push(s.save);
  else t.after(() => s.save.close());
  return s.save;
}

async function kills(save: SaveBackend, playerId: string, from: number, n: number) {
  for (let i = from; i < from + n; i++) await save.applyKillReward({ rewardId: `r${i}`, playerId, expGained: 1, newLevel: 1, newExp: i + 1 });
}

function pendingPages(file: string): number {
  const r = shmReader(file)!;
  try {
    const w = r.read()!;
    return w.mxFrame - w.nBackfill;
  } finally {
    r.close();
  }
}

test("ค่าเริ่มต้น: ไฟล์จริงใช้ worker · ฐานในหน่วยความจำและ UPCLASS_CHECKPOINT_WORKER=0 ไม่ใช้", (t) => {
  const dir = tempDir(t);
  assert.ok(probe(open(t, join(dir, "a.sqlite"))).checkpointWorkerStats()?.alive);
  assert.equal(probe(open(t, ":memory:")).checkpointWorkerStats(), undefined);
  assert.equal(probe(open(t, join(dir, "b.sqlite"), { sqlite: { checkpointWorker: false } })).checkpointWorkerStats(), undefined);
  assert.equal(checkpointWorkerFromEnv({}), true);
  for (const v of ["0", "false", "OFF"]) assert.equal(checkpointWorkerFromEnv({ UPCLASS_CHECKPOINT_WORKER: v }), false, v);
});

test("เธรดเกมไม่ checkpoint เลยแม้ WAL โต (ตัววัด G18.24 นับ 0) · worker ย้ายเข้าไฟล์หลักให้", async (t) => {
  const file = join(tempDir(t), "s.sqlite");
  const timing = new CommitTiming();
  // worker ไม่ทำเองระหว่างเทสต์ (ทุก 60 วินาที) · เกณฑ์เดิม 4 หน้า = ถ้าเกมยัง checkpoint เองจะนับได้หลายครั้ง
  const save = open(t, file, { sqlite: { commitTiming: timing, walAutocheckpointPages: 4, checkpointWorker: { intervalMs: 60_000 } } });
  const p = await save.loadOrCreatePlayer("k", "เอ");
  await kills(save, p.playerId, 0, 80);
  const snap = timing.snapshot();
  assert.equal(snap.all.checkpoints, 0, "เธรดเกมไม่ checkpoint");
  assert.equal(snap.workerCheckpointsDuringCommit, 0);
  assert.ok(pendingPages(file) > 20, `WAL ค้างรอ worker (${pendingPages(file)} หน้า)`);

  await probe(save).checkpointNowForTest();
  assert.equal(pendingPages(file), 0, "worker คัดลอกครบ");
  assert.ok(probe(save).checkpointWorkerStats()!.runs >= 1);
  assert.equal((await save.loadOrCreatePlayer("k", "เอ")).exp, 80);
  assert.ok(snap.checkpointWorker, "/health เห็นสถานะ worker ผ่านตัววัด");
});

test("worker ทำตามเวลาเอง · ปิดแล้วไม่เหลือ -wal/-shm · เปิดใหม่ข้อมูลครบ", async (t) => {
  const file = join(tempDir(t), "s.sqlite");
  const s1 = { save: open(t, file, { sqlite: { checkpointWorker: { intervalMs: 20 } } }) };
  const p = await s1.save.loadOrCreatePlayer("k", "บี");
  for (let round = 0; round < 5; round++) {
    await kills(s1.save, p.playerId, round * 20, 20);
    await new Promise((r) => setTimeout(r, 30));
  }
  assert.ok(probe(s1.save).checkpointWorkerStats()!.runs >= 2, "ทำเองหลายรอบ");
  assert.equal(probe(s1.save).checkpointWorkerStats()!.errors, 0);
  await s1.save.close();
  assert.equal(existsSync(`${file}-wal`), false, "ปิดแล้วไม่เหลือ -wal");
  assert.equal(existsSync(`${file}-shm`), false, "ปิดแล้วไม่เหลือ -shm");
  const again = open(t, file);
  assert.equal((await again.loadOrCreatePlayer("k", "บี")).exp, 100);
});

test("สำรองระหว่าง worker ทำงานได้ชุดครบ · ปิดเซิร์ฟเวอร์แล้วกู้คืน (settleSave) ได้", async (t) => {
  const dir = tempDir(t);
  const file = join(dir, "beta.sqlite");
  const live = { save: open(t, file, { sqlite: { checkpointWorker: { intervalMs: 10 } } }) };
  const a = await live.save.loadOrCreatePlayer("ka", "เอ");
  await live.save.loadOrCreatePlayer("kb", "บี");
  await kills(live.save, a.playerId, 0, 40);
  const backup = backupSave(file, join(dir, "backups"), 7);
  assert.equal(inspectSave(backup.file).ok, true);
  assert.equal(inspectSave(backup.file).players, 2);
  await kills(live.save, a.playerId, 40, 10);
  await live.save.close();

  const r = restoreSave(backup.file, file);
  assert.equal(r.players, 2);
  const back = open(t, file);
  assert.equal((await back.loadOrCreatePlayer("ka", "เอ")).exp, 40, "กลับไปค่าตอนสำรอง");
});

test("ตาข่ายกันพลาด: worker ไม่ทัน WAL ค้างเกินเกณฑ์ = checkpoint ในเธรดเกมแทนและเตือน", async (t) => {
  const file = join(tempDir(t), "s.sqlite");
  const warns: string[] = [];
  const save = open(t, file, { sqlite: { checkpointWorker: { intervalMs: 60_000, guardIntervalMs: 15, maxPendingPages: 5, onWarn: (m) => warns.push(m) } } });
  const p = await save.loadOrCreatePlayer("k", "ซี");
  await kills(save, p.playerId, 0, 30);
  await new Promise((r) => setTimeout(r, 80));
  const st = probe(save).checkpointWorkerStats()!;
  assert.ok(st.fallbacks >= 1, `ตาข่ายทำงาน (${st.fallbacks})`);
  assert.ok(warns.some((m) => m.includes("WAL ค้าง")));
  assert.ok(pendingPages(file) <= 5);
});

test("worker ตายเอง: เตือน และคืน checkpoint อัตโนมัติให้เธรดเกม · บันทึกต่อได้ ปิดได้ปกติ", async (t) => {
  const file = join(tempDir(t), "s.sqlite");
  const warns: string[] = [];
  const save = open(t, file, { sqlite: { checkpointWorker: { intervalMs: 60_000, onWarn: (m) => warns.push(m) } } });
  const p = await save.loadOrCreatePlayer("k", "ดี");
  await probe(save).killCheckpointWorkerForTest();
  assert.equal(probe(save).checkpointWorkerStats()!.alive, false);
  assert.ok(warns.some((m) => m.includes("หยุดเอง")));
  await kills(save, p.playerId, 0, 5);
  assert.equal((await save.loadOrCreatePlayer("k", "ดี")).exp, 5);

  // ระดับตัว worker: เรียกคืนค่าให้เกมจริง
  const hooks = { restored: 0, checkpointHere: () => {}, restoreAutocheckpoint: () => void hooks.restored++, readWalIndex: () => undefined };
  const w = new CheckpointWorker(file, hooks, { intervalMs: 60_000, onWarn: () => {} });
  await w.terminateForTest();
  assert.equal(hooks.restored, 1);
  await w.stop();
  assert.equal(hooks.restored, 1, "ปิดปกติหลังตายไม่เรียกซ้ำ");
});

test("ตัววัด: checkpoint ที่เกิดระหว่าง COMMIT ตอน worker ทำงานพร้อมกัน ไม่นับเป็นของเธรดเกม", () => {
  let now = 0;
  let nBackfill = 0;
  let token = 0;
  const timing = new CommitTiming({ now: () => now });
  timing.attachWalIndex(() => ({ mxFrame: 100, nBackfill }));
  timing.attachCheckpointWorker({ activityToken: () => token, stats: () => ({}) });
  // worker เริ่มและจบระหว่าง COMMIT
  timing.time("a", false, () => {
    now += 1;
    token += 2;
    nBackfill += 10;
  });
  // worker กำลังทำอยู่ตลอด (เลขคี่)
  token = 3;
  timing.time("a", false, () => {
    now += 1;
    nBackfill += 10;
  });
  // worker ไม่ได้ทำอะไร แต่ nBackfill ขยับ = ของเธรดเกม
  token = 4;
  timing.time("a", false, () => {
    now += 1;
    nBackfill += 10;
  });
  const s = timing.snapshot();
  assert.equal(s.workerCheckpointsDuringCommit, 2);
  assert.equal(s.all.checkpoints, 1);
});
