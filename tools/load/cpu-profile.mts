// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) แยก .cpuprofile ของเซิร์ฟเวอร์ว่า CPU หมดไปกับงานอะไร
// นับเวลาของตัวเอง (self time) ทุกตัวอย่าง แล้วจัดหมวดจากสายการเรียก (ใครเรียกใคร) ไม่ใช่จากชื่อฟังก์ชันเดียว
//   node --import tsx tools/load/cpu-profile.mts <ไฟล์.cpuprofile> [--top 25]
// ใช้กับไฟล์จาก load-server.mts (cpu-rounds.mts สั่งผ่าน IPC) หรือ node --cpu-prof ก็ได้
import { readFileSync } from "node:fs";

export type ProfileNode = { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] };
export type CpuProfile = { nodes: ProfileNode[]; startTime: number; endTime: number; samples: number[]; timeDeltas: number[] };

/** หมวดงาน เรียงตามที่แสดงในตาราง */
export const KINDS = [
  "สมองมอน", "ชน/หาทาง", "จดค่าที่เปลี่ยน", "ผู้เล่นและรอบห้อง", "เลือกมอนใกล้ตัว", "เข้ารหัสสถานะ", "ข้อความออก",
  "ส่ง WebSocket", "ข้อความเข้า", "เขียนเซฟ", "เก็บขยะ", "อื่น ๆ",
] as const;
export type Kind = (typeof KINDS)[number];

const inPath = (url: string, part: string) => url.includes(part);

/**
 * หมวดของสายการเรียกหนึ่งสาย · path[0] = ฟังก์ชันที่กำลังทำงาน ตัวสุดท้าย = ต้นทาง
 * กฎเรียงจากเฉพาะไปกว้าง: ส่งผ่านซ็อกเก็ตและเขียนเซฟนับเป็นของตัวเองแม้รอบห้องเป็นคนเรียก
 */
export function kindOf(path: readonly ProfileNode["callFrame"][]): Kind {
  const has = (test: (f: ProfileNode["callFrame"]) => boolean) => path.some(test);
  const file = (part: string) => has((f) => inPath(f.url, part));
  const fn = (name: string) => has((f) => f.functionName === name);
  if (path[0]!.functionName === "(garbage collector)") return "เก็บขยะ";
  if (file("/server/src/persistence/") || file("node:sqlite")) return "เขียนเซฟ";
  if (file("/ws/lib/sender.js") || file("/ws/lib/websocket.js") && fn("send") || fn("writev") || fn("writeBuffer")) return "ส่ง WebSocket";
  if (file("/rooms/near-monsters.ts") || file("/rooms/area-events.ts")) return "เลือกมอนใกล้ตัว";
  if (fn("broadcastPatch") || fn("applyPatches") || fn("getFullState")) return "เข้ารหัสสถานะ";
  if (file("/rules/collision.ts") || file("/rooms/stream-banks.ts") || file("/rooms/shot-path.ts")) return "ชน/หาทาง";
  // ตั้งค่าในสถานะ (x y hp ...) นอกช่วงเข้ารหัส = schema จดว่าช่องไหนเปลี่ยน
  const own = path.findIndex((f) => f.url !== "");
  if (own >= 0 && inPath(path[own]!.url, "@colyseus/schema")) return "จดค่าที่เปลี่ยน";
  if (fn("broadcast") || fn("sendBytes") || fn("enqueueRaw") || has((f) => inPath(f.url, "@colyseus/") && f.functionName === "send")) return "ข้อความออก";
  if (file("/rooms/monsters.ts") || file("/rooms/oakheart.ts") || file("/rooms/monster-pack.ts") || file("/rooms/pack-return.ts")) return "สมองมอน";
  if (has((f) => f.functionName === "step" && /Room\.ts$/.test(f.url))) return "ผู้เล่นและรอบห้อง";
  if (file("/ws/lib/receiver.js") || fn("_onMessage") || fn("onMessage")) return "ข้อความเข้า";
  return "อื่น ๆ";
}

export type Row = { name: string; where: string; ms: number };
export interface CpuTable {
  seconds: number;
  /** เวลาที่เธรดหลักไม่ว่าง เทียบกับเวลาจริง (100 = เต็มหนึ่งคอร์) */
  busyPct: number;
  /** % ของหนึ่งคอร์ ต่อหมวด (รวมกัน = busyPct) */
  kinds: Record<Kind, number>;
  top: Row[];
}

export function cpuTable(p: CpuProfile, top = 25): CpuTable {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const self = new Map<number, number>();
  let total = 0;
  p.samples.forEach((id, i) => {
    const us = Math.max(0, p.timeDeltas[i] ?? 0);
    total += us;
    self.set(id, (self.get(id) ?? 0) + us);
  });
  const kinds = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>;
  const fns = new Map<string, Row>();
  let busy = 0;
  for (const [id, us] of self) {
    const node = byId.get(id)!;
    if (node.callFrame.functionName === "(idle)") continue;
    busy += us;
    const path: ProfileNode["callFrame"][] = [];
    for (let at: number | undefined = id; at !== undefined; at = parent.get(at)) path.push(byId.get(at)!.callFrame);
    kinds[kindOf(path)] += us;
    const f = node.callFrame;
    const where = f.url ? `${f.url.replace(/^.*\/(node_modules|packages)\//, "")}:${f.lineNumber + 1}` : "";
    const key = `${f.functionName} ${where}`;
    const row = fns.get(key) ?? { name: f.functionName || "(ไม่มีชื่อ)", where, ms: 0 };
    row.ms += us / 1000;
    fns.set(key, row);
  }
  const pct = (us: number) => (total ? Math.round((us / total) * 1000) / 10 : 0);
  for (const k of KINDS) kinds[k] = pct(kinds[k]);
  return { seconds: Math.round(total / 1e5) / 10, busyPct: pct(busy), kinds, top: [...fns.values()].sort((a, b) => b.ms - a.ms).slice(0, top) };
}

if (process.argv[1] && /cpu-profile\.mts$/.test(process.argv[1])) {
  const file = process.argv[2];
  if (!file) {
    console.error("ใช้: node --import tsx tools/load/cpu-profile.mts <ไฟล์.cpuprofile> [--top 25]");
    process.exit(2);
  }
  const i = process.argv.indexOf("--top");
  const t = cpuTable(JSON.parse(readFileSync(file, "utf8")) as CpuProfile, i > 0 ? Number(process.argv[i + 1]) : 25);
  console.log(`${t.seconds} วินาที · เธรดหลักไม่ว่าง ${t.busyPct}% ของหนึ่งคอร์`);
  for (const k of KINDS) console.log(`${String(t.kinds[k]).padStart(6)}%  ${k}`);
  console.log("");
  for (const r of t.top) console.log(`${String(Math.round((r.ms / (t.seconds * 1000)) * 10000) / 100).padStart(6)}%  ${r.name}  ${r.where}`);
}
