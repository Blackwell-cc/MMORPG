// (G18.24 แชมป์ 18 ธ.ค. 2026) วัดเวลา COMMIT: เปิดหรือปิดก็ได้ผลการบันทึกเหมือนกันทุกอย่าง · นับ checkpoint ถูก · /health มีช่องเฉพาะตอนเปิด
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  COMMIT_BUCKETS_MS,
  CommitTiming,
  activeCommitTiming,
  commitTimingFromEnv,
  setActiveCommitTiming,
} from "../../src/persistence/commit-timing.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { healthBody } from "../../src/beta/http.ts";
import { tempSaves } from "./temp-save.ts";

const RULES = { maxBagStacks: 10, maxStackQty: 99, stackable: true };

/** ทำรายการชุดเดียวกัน (รวมส่งซ้ำ และรายการที่ล้มกลางทาง) แล้วคืนผลทุกขั้นแบบไม่มีรหัสสุ่มและเวลา */
async function playScript(s: DurableServices): Promise<unknown[]> {
  const save = s.save;
  const p = await save.loadOrCreatePlayer("key-a", "เอ");
  const id = p.playerId;
  const out: unknown[] = [];
  // รหัสผู้เล่นและรหัสกองเป็นค่าสุ่มต่อไฟล์: แทนด้วยลำดับที่เจอ
  const stacks = new Map<string, string>();
  const keep = (v: unknown) =>
    out.push(
      JSON.parse(
        JSON.stringify(v ?? null)
          .split(id)
          .join("<me>")
          .replace(/"stackId":"([^"]+)"/g, (_m, sid: string) => `"stackId":"${stacks.get(sid) ?? stacks.set(sid, `<stack${stacks.size}>`).get(sid)}"`),
      ),
    );
  for (let i = 1; i <= 5; i++) keep(await save.applyKillReward({ rewardId: `room:m${i}:1:${id}`, playerId: id, expGained: 3, newLevel: 1, newExp: 3 * i }));
  keep(await save.applyKillReward({ rewardId: `room:m5:1:${id}`, playerId: id, expGained: 3, newLevel: 1, newExp: 18 })); // ส่งซ้ำ
  keep(await save.commitPickup({ requestId: "pick-1", playerId: id, dropId: "d1", itemTypeId: "slime.gel", qty: 2 }, RULES));
  keep(await save.commitPickup({ requestId: "pick-1", playerId: id, dropId: "d1", itemTypeId: "slime.gel", qty: 2 }, RULES)); // ส่งซ้ำ
  keep(await save.commitPickup({ requestId: "pick-2", playerId: id, dropId: "d1", itemTypeId: "slime.gel", qty: 2 }, RULES)); // ของชิ้นเดิม
  await save.setLastMap(id, "meadow-01");
  keep(await save.getLastMap(id));
  keep(await save.advanceQuest({ playerId: id, questId: "q1", eventId: "e1", goal: 2 }));
  keep(await save.advanceQuest({ playerId: id, questId: "q1", eventId: "e1", goal: 2 })); // ส่งซ้ำ
  await assert.rejects(save.applyKillReward({ rewardId: "nobody", playerId: "no-such-player", expGained: 1, newLevel: 1, newExp: 1 }));
  keep(await save.getInventory(id));
  keep(await save.getQuests(id));
  keep(await save.loadOrCreatePlayer("key-a", "เอ"));
  return out;
}

test("ไม่ตั้ง UPCLASS_COMMIT_TIMING = ไม่สร้างตัววัด (ค่าอื่นที่ไม่ใช่ 1/true/on ก็ไม่เปิด)", () => {
  assert.equal(commitTimingFromEnv({}), undefined);
  for (const v of ["", "0", "false", "off", "yes"]) assert.equal(commitTimingFromEnv({ UPCLASS_COMMIT_TIMING: v }), undefined, v);
  for (const v of ["1", "true", "ON"]) assert.ok(commitTimingFromEnv({ UPCLASS_COMMIT_TIMING: v }) instanceof CommitTiming, v);
});

test("เปิดวัดหรือไม่เปิด ผลการบันทึกทุกขั้นเหมือนกัน (รวมส่งซ้ำ ของชิ้นเดิม และรายการที่ล้ม)", async (t) => {
  setActiveCommitTiming(undefined);
  const off = await playScript(tempSaves(t).open());
  assert.equal(activeCommitTiming(), undefined, "ไม่ตั้งค่า = /health ไม่มีตัววัด");
  const timing = new CommitTiming();
  const on = await playScript(tempSaves(t).open({ sqlite: { commitTiming: timing } }));
  t.after(() => setActiveCommitTiming(undefined));
  assert.deepEqual(on, off);

  const snap = timing.snapshot();
  assert.equal(snap.checkpointDetect, true, "ไฟล์จริงอ่าน -shm ได้");
  // ส่งซ้ำก็ COMMIT (รายการว่าง) นับด้วย · รายการที่ล้มก่อน COMMIT ไม่นับ
  assert.equal(snap.byOperation["applyKillReward"]!.count, 6);
  // (G18.76) ของชิ้นเดิมที่ถูกเก็บไปแล้ว = ผลล้ม: commitPickup ยกเลิกรายการ (ไม่นับ) แล้วจดด้วย recordPickupResult ไม่รอดิสก์
  assert.equal(snap.byOperation["commitPickup"]!.count, 2);
  assert.equal(snap.byOperation["commitPickup"]!.relaxed, 0, "เก็บของสำเร็จยังรอดิสก์");
  assert.equal(snap.byOperation["recordPickupResult"]!.count, 1);
  assert.equal(snap.byOperation["recordPickupResult"]!.relaxed, 1, "ผลล้มไม่รอดิสก์");
  assert.equal(snap.byOperation["advanceQuest"]!.count, 2);
  assert.equal(snap.byOperation["setLastMap"]!.relaxed, 1, "แมพล่าสุด = COMMIT ไม่รอดิสก์");
  assert.equal(snap.byOperation["applyKillReward"]!.relaxed, 0, "รางวัลยังรอดิสก์ (ยังไม่เปลี่ยนความทนทาน)");
  assert.equal(snap.all.count, Object.values(snap.byOperation).reduce((n, s) => n + s.count, 0));
  assert.equal(snap.all.buckets.reduce((a, b) => a + b, 0), snap.all.count);
});

test("นับ checkpoint: WAL เกินเกณฑ์ = มี COMMIT ที่ checkpoint · ปิด autocheckpoint = ไม่มีเลย (ไม่นับผิด)", async (t) => {
  const run = async (pages: number) => {
    const timing = new CommitTiming();
    const { save } = tempSaves(t).open({ sqlite: { commitTiming: timing, walAutocheckpointPages: pages, synchronous: "normal", checkpointWorker: false } });
    const p = await save.loadOrCreatePlayer("k", "บี");
    for (let i = 0; i < 60; i++) await save.applyKillReward({ rewardId: `r${i}`, playerId: p.playerId, expGained: 1, newLevel: 1, newExp: i + 1 });
    await save.close();
    return timing.snapshot();
  };
  const small = await run(4);
  assert.ok(small.all.checkpoints >= 5, `เกณฑ์ 4 หน้า ต้อง checkpoint หลายครั้ง (ได้ ${small.all.checkpoints})`);
  assert.ok(small.byOperation["applyKillReward"]!.checkpoints >= 5);
  assert.ok(small.all.checkpointMaxMs <= small.all.maxMs);
  const none = await run(0);
  assert.equal(none.all.checkpoints, 0);
  assert.equal(none.all.count, small.all.count);
});

test("ฐานในหน่วยความจำ: วัดเวลาได้ แต่บอกว่าไม่ได้ตรวจ checkpoint", async (t) => {
  const timing = new CommitTiming();
  const { createDurableServices } = await import("../../src/persistence/index.ts");
  const s = createDurableServices(":memory:", { sqlite: { commitTiming: timing } });
  t.after(() => s.save.close());
  await s.save.loadOrCreatePlayer("m", "ซี");
  const snap = timing.snapshot();
  assert.equal(snap.checkpointDetect, false);
  assert.equal(snap.all.count, 1);
  assert.equal(snap.all.checkpoints, 0);
});

test("ฮิสโตแกรมและ p95: ขอบบนของช่อง · ช่องสุดท้ายใช้ค่าสูงสุดจริง · COMMIT ที่ล้มไม่นับ", () => {
  let now = 0;
  const timing = new CommitTiming({ now: () => now });
  const times = [0.05, 0.3, 0.3, 0.3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 30];
  for (const ms of times) timing.time("x", false, () => (now += ms));
  assert.throws(() => timing.time("x", false, () => { throw new Error("disk"); }));
  const s = timing.snapshot().byOperation["x"]!;
  assert.equal(s.count, 20);
  assert.equal(s.maxMs, 30);
  assert.equal(s.p95Ms, 5, "19 จาก 20 ≤ 5 ms");
  assert.equal(s.buckets.length, COMMIT_BUCKETS_MS.length);
  timing.record("y", 5000, false, true);
  const y = timing.snapshot().byOperation["y"]!;
  assert.equal(y.p95Ms, 5000, "เกินช่อง 2000 ms = ค่าจริง");
  assert.equal(y.checkpoints, 1);
  assert.equal(y.checkpointMaxMs, 5000);
});

test("/health มีช่อง commits เฉพาะตอนเปิดวัด", (t) => {
  t.after(() => setActiveCommitTiming(undefined));
  setActiveCommitTiming(undefined);
  assert.equal("commits" in healthBody({ production: false, version: "t" }, Date.now()), false);
  const timing = new CommitTiming();
  timing.record("applyKillReward", 12, false, false);
  setActiveCommitTiming(timing);
  const body = healthBody({ production: false, version: "t" }, Date.now()) as { commits?: { byOperation: Record<string, { count: number }> } };
  assert.equal(body.commits?.byOperation["applyKillReward"]?.count, 1);
});
