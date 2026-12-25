// (G18.80 แชมป์) สรุป trace ของเครื่องมือวัดเฟรม (tools/e2e/frame-trace.mjs): เทียบนาฬิกา รวมเวลาทำงานต่อเธรด เหตุการณ์ยาวสุด
import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error เครื่องมือ .mjs ไม่มีชนิด
import { busyWithin, summarizeFrame } from "../../../tools/e2e/frame-trace.mjs";

test("busyWithin รวมช่วงที่ซ้อนกันครั้งเดียว และตัดส่วนนอกเฟรม", () => {
  assert.equal(busyWithin([[0, 10], [5, 15], [20, 30]], 0, 100), 25);
  assert.equal(busyWithin([[-10, 10], [90, 120]], 0, 100), 20);
  assert.equal(busyWithin([], 0, 100), 0);
});

test("summarizeFrame: เทียบเวลาหน้ากับ trace ด้วย TimeStamp แล้วบอกว่าเธรดไหนทำอะไรในเฟรมช้า", () => {
  // หน้าเรียก console.timeStamp ที่ performance.now() = 1000 ms · นาฬิกา trace ตอนนั้น = 5_000_000 µs
  const at = (pageMs: number) => 5_000_000 + (pageMs - 1000) * 1000;
  const events = [
    { ph: "M", name: "process_name", pid: 1, tid: 0, args: { name: "Renderer" } },
    { ph: "M", name: "thread_name", pid: 1, tid: 1, args: { name: "CrRendererMain" } },
    { ph: "M", name: "process_name", pid: 2, tid: 0, args: { name: "GPU Process" } },
    { ph: "M", name: "thread_name", pid: 2, tid: 7, args: { name: "CrGpuMain" } },
    { ph: "I", name: "TimeStamp", pid: 1, tid: 1, ts: at(1000), args: { data: { message: "fu:pierce:1" } } },
    // เฟรมช้า 1700–1900: สคริปต์ 6 ms บนเธรดหลัก · การ์ดจอวาด 178 ms
    { ph: "X", name: "FunctionCall", cat: "devtools.timeline", pid: 1, tid: 1, ts: at(1702), dur: 6000, args: { data: { functionName: "step", url: "http://x/phaser.js?v=1" } } },
    { ph: "X", name: "RasterDecoderImpl::DoEndRasterCHROMIUM", cat: "gpu", pid: 2, tid: 7, ts: at(1710), dur: 178_000 },
    { ph: "B", name: "GC", pid: 1, tid: 1, ts: at(1850) },
    { ph: "E", name: "GC", pid: 1, tid: 1, ts: at(1854) },
    // นอกเฟรม: ไม่นับ
    { ph: "X", name: "Other", pid: 2, tid: 7, ts: at(1500), dur: 50_000 },
  ];
  const s = summarizeFrame(events, { mark: "fu:pierce:1", markPageMs: 1000, from: 1700, to: 1900 });
  assert.equal(s.frameMs, 200);
  assert.deepEqual(s.busy[0], ["GPU Process/CrGpuMain", 178]);
  assert.deepEqual(s.busy[1], ["Renderer/CrRendererMain", 10]);
  assert.equal(s.longest[0].name, "RasterDecoderImpl::DoEndRasterCHROMIUM");
  assert.deepEqual(s.longest[1], { ms: 6, name: "FunctionCall", cat: "devtools.timeline", thread: "Renderer/CrRendererMain", fn: "step", url: "phaser.js" });
  assert.ok(!s.longest.some((x: { name: string }) => x.name === "Other"));
  assert.match(summarizeFrame(events, { mark: "missing", markPageMs: 0, from: 0, to: 1 }).error, /ไม่พบ/);
});
