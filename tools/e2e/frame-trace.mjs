// (G18.80 · แชมป์ 25 ธ.ค. 2026) บันทึก trace ของ Chrome ทุกโพรเซส (เธรดหลัก การ์ดจอ คอมโพสิเตอร์ + ตัวอย่าง V8)
// ช่วงสั้น ๆ รอบเฟรมช้า แล้วสรุปว่าในเฟรมช้าสุดแต่ละเธรดทำอะไร · ใช้กับ first-use.mjs --trace <ปุ่ม|hold>
// ทำไม: ผล G18.80 ของทีม E (long-animation-frame) เฟรม 150–270 ms มีสคริปต์แค่ 4–9 ms และวาดแค่ 4–9 ms
//   ที่เหลือเธรดหลักรอ ต้องเห็นเธรดการ์ดจอ/คอมโพสิเตอร์ด้วยจึงบอกได้ว่ารออะไร
// ไฟล์ trace เปิดได้ใน DevTools (แผง Performance → Load profile) หรือ ui.perfetto.dev
import fs from "node:fs";

/** (G18.80) ชุดเบา: เฉพาะงานของ Skia/Dawn ในโพรเซสการ์ดจอ (ชื่อ pipeline ที่สร้าง shader ที่คอมไพล์) ไว้ trace ช่วงยาว เช่นจอโหลด */
export const GPU_BUILD_CATEGORIES = ["gpu", "skia", "skia.gpu", "disabled-by-default-skia", "disabled-by-default-skia.gpu", "gpu.dawn", "disabled-by-default-gpu.dawn", "disabled-by-default-gpu.service"];

export const TRACE_CATEGORIES = [
  "devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-devtools.timeline.frame",
  "v8", "v8.execute", "disabled-by-default-v8.cpu_profiler", "disabled-by-default-v8.gc",
  "blink", "cc", "gpu", "viz", "toplevel", "renderer.scheduler", "disabled-by-default-gpu.service",
  // (G18.80) งานวาดของ Skia/Dawn ในโพรเซสการ์ดจอ: ชื่อ pipeline และ shader ที่สร้างใหม่
  "skia", "skia.gpu", "disabled-by-default-skia", "disabled-by-default-skia.gpu", "gpu.dawn", "disabled-by-default-gpu.dawn",
];

/** เริ่ม trace ที่ตัวเบราว์เซอร์ (เห็นทุกโพรเซส) · คืนตัวจับไว้ส่งให้ stopTrace */
export async function startTrace(debugPort, categories = TRACE_CATEGORIES) {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${debugPort}/json/version`)).json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => (ws.addEventListener("open", resolve, { once: true }), ws.addEventListener("error", reject, { once: true })));
  const events = [];
  let id = 0;
  const waiting = new Map();
  let complete;
  const done = new Promise((r) => (complete = r));
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Tracing.dataCollected") for (const e of msg.params.value) events.push(e);
    if (msg.method === "Tracing.tracingComplete") complete();
    if (msg.id && waiting.has(msg.id)) (waiting.get(msg.id)(msg), waiting.delete(msg.id));
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const i = ++id;
    waiting.set(i, (msg) => (msg.error ? reject(new Error(`${method}: ${msg.error.message}`)) : resolve(msg.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  await send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { recordMode: "recordAsMuchAsPossible", includedCategories: categories } });
  return { ws, send, events, done };
}

/** หยุด trace รอข้อมูลครบ ปิดการเชื่อมต่อ · คืนเหตุการณ์ทั้งหมด */
export async function stopTrace(h, timeoutMs = 30_000) {
  await h.send("Tracing.end");
  await Promise.race([h.done, new Promise((r) => setTimeout(r, timeoutMs))]);
  h.ws.close();
  return h.events;
}

export function writeTrace(file, events) {
  fs.writeFileSync(file, JSON.stringify({ traceEvents: events }));
}

/** รวมช่วงที่ซ้อนกันแล้วตัดให้อยู่ใน [from, to] · คืนเวลารวม */
export function busyWithin(spans, from, to) {
  const cut = spans.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
  let total = 0, end = -Infinity;
  for (const [a, b] of cut) {
    if (a > end) (total += b - a), (end = b);
    else if (b > end) (total += b - end), (end = b);
  }
  return total;
}

/**
 * สรุปเฟรมช้าในหน่วยเวลาของหน้า (performance.now ms)
 * mark = ข้อความ console.timeStamp ที่หน้าเรียกตอนเวลา markPageMs (ใช้เทียบนาฬิกา trace กับหน้า)
 * คืน: เวลาว่าง/ทำงานของแต่ละเธรด และเหตุการณ์ยาวสุดที่ทับเฟรมนั้น
 */
export function summarizeFrame(events, { mark, markPageMs, from, to, minMs = 3, top = 14 }) {
  const stamp = events.find((e) => e.name === "TimeStamp" && (e.args?.data?.message === mark || e.args?.data?.name === mark));
  if (!stamp) return { error: `ไม่พบ TimeStamp ${mark} ใน trace` };
  const offsetUs = stamp.ts - markPageMs * 1000;
  const lo = from * 1000 + offsetUs, hi = to * 1000 + offsetUs;
  const thread = new Map(), proc = new Map();
  for (const e of events) {
    if (e.ph !== "M") continue;
    if (e.name === "thread_name") thread.set(`${e.pid}:${e.tid}`, e.args?.name ?? "?");
    if (e.name === "process_name") proc.set(e.pid, e.args?.name ?? "?");
  }
  const label = (e) => `${proc.get(e.pid) ?? e.pid}/${thread.get(`${e.pid}:${e.tid}`) ?? e.tid}`;
  // เหตุการณ์ X (มี dur) และคู่ B/E
  const spans = [];
  const open = new Map();
  for (const e of events) {
    if (e.ph === "X" && typeof e.dur === "number") spans.push({ e, a: e.ts, b: e.ts + e.dur });
    else if (e.ph === "B") {
      const k = `${e.pid}:${e.tid}`;
      (open.get(k) ?? open.set(k, []).get(k)).push(e);
    } else if (e.ph === "E") {
      const s = open.get(`${e.pid}:${e.tid}`)?.pop();
      if (s) spans.push({ e: s, a: s.ts, b: e.ts });
    }
  }
  const inFrame = spans.filter((s) => s.b > lo && s.a < hi);
  const byThread = new Map();
  for (const s of inFrame) {
    const k = label(s.e);
    (byThread.get(k) ?? byThread.set(k, []).get(k)).push([s.a, s.b]);
  }
  const busy = [...byThread].map(([k, list]) => [k, Math.round(busyWithin(list, lo, hi) / 100) / 10]).sort((p, q) => q[1] - p[1]).slice(0, 8);
  const longest = inFrame
    .map((s) => ({ ms: Math.round((Math.min(s.b, hi) - Math.max(s.a, lo)) / 100) / 10, name: s.e.name, cat: s.e.cat, thread: label(s.e),
      ...(s.e.args?.data?.functionName ? { fn: s.e.args.data.functionName } : {}), ...(s.e.args?.data?.url ? { url: String(s.e.args.data.url).split("/").pop()?.split("?")[0] } : {}) }))
    .filter((x) => x.ms >= minMs)
    .sort((p, q) => q.ms - p.ms)
    .slice(0, top);
  return { frameMs: Math.round(to - from), busy, longest };
}
