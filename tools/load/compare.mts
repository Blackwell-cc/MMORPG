// (G18.23 G18.28 แชมป์ ทีม H 23 ธ.ค. 2026) วัดโหลดหลายแบบต่อกันในคำสั่งเดียว แล้วพิมพ์ตารางเทียบ
// แต่ละรอบ: เปิด load-server.mts ใหม่ (ไฟล์บันทึกทิ้งได้ใหม่ ในโฟลเดอร์ของไดรฟ์ที่เลือก · FULL เหมือนเกมจริง · --commit-timing)
// โดยเปิดหรือปิด checkpoint ในเธรดแยก (UPCLASS_CHECKPOINT_WORKER) → บอทจาก bots.mts → อ่าน /health → ปิดเซิร์ฟเวอร์ → ลบไฟล์บันทึก
//
// (G6.76 23 ธ.ค.) ตัวที่ 4 ของแผน (ไม่ใส่ = new): new = ชุดมอนทุ่งใบอ่อนปัจจุบัน · old = 32 จุดเดิม 8 วินาที (load-server --meadow-crowd off)
//   เช่น --plan 10:C:on:old,10:C:on:new --town 0 · ตารางมี tick p95 (เวลาคำนวณหนึ่งรอบของห้อง) และ KB/s ต่อบอท (ข้อมูลที่ผู้เล่นหนึ่งคนได้รับ)
//   node --import tsx tools/load/compare.mts --plan 12:C:on,30:C:on,30:C:off --dir-C <โฟลเดอร์บนไดรฟ์ C> [--dir-D <โฟลเดอร์บนไดรฟ์ D>]
//        [--minutes 1] [--warmup 15] [--tail 5] [--repeat 1] [--port 2913] [--town 0.3] [--out ผล.json] [--stop-if-online http://127.0.0.1:8097]
//
// (G18.69 แชมป์ E 23 ธ.ค.) ท้ายแต่ละขั้นใส่เพิ่มได้ (ไม่ใส่ = เหมือนเดิม): near=on|off (สวิตช์ส่งเฉพาะมอนใกล้ตัว)
//   spread=on|off (บอทในทุ่งกระจายทั่วแมพ ดู spread.mts) map=<mapId> (บอทเริ่มแมพนี้ · แมพที่ปิดอยู่เปิดสวิตช์ตาม MAP_SWITCHES)
//   เช่น --plan 30:C:on:new:near=off:spread=on:map=caravan-camp-01,30:C:on:new:near=on:spread=on:map=caravan-camp-01 --town 0
//   (G18.73 ทีม E) area=on|off = เหตุการณ์ต่อสู้ส่งเฉพาะคนใกล้ (load-server --area) · ชื่อรอบมี -area เมื่อเปิด
//   compact=on (UPCLASS_COMPACT_STATE=1 ตำแหน่ง float32) owner=on (UPCLASS_OWNER_FIELDS=1 ช่องส่วนตัวเฉพาะเจ้าของ) · ชื่อรอบ -compact -owner
// --stop-if-online: ก่อนแต่ละรอบอ่าน /health ของเกมจริง (อ่านอย่างเดียว) มีผู้เล่นออนไลน์ = หยุดก่อนรอบถัดไป (รอบที่วัดอยู่วัดจนจบ)
// --plan: จำนวนบอท:ไดรฟ์:worker คั่นด้วยจุลภาค (worker on = ค่าตั้งต้นของเกมจริง · off = UPCLASS_CHECKPOINT_WORKER=0)
// ตัวเลขในตาราง (เฉพาะขั้นวัด ช่วงละ 5 วินาที): loop p50 = มัธยฐานของ p50 รายช่วง · p99 = มัธยฐาน/แย่สุดของ p99 รายช่วง
//   · max = สูงสุดของทุกช่วง · สะดุด = ช่วงที่ max ถึง 100 ms · ckpt เกม = checkpoint ในเธรดเกมตลอดรอบ · ckpt worker = ของเธรดแยก
// Windows จับเวลา event loop ทีละราว 15 ms: เครื่องว่าง p50 ราว 15 ms (ไม่ใช่การสะดุด)
//
// (G18.70 23 ธ.ค. แชมป์ ทีม H) ผู้เล่นหลายสิบคน ต่อจากช่องของทีม E:
//   map=farm = บอทในทุ่งวน 7 แมพที่มีมอน (start-maps.mts FARM_MAPS) · town=<0..1> = สัดส่วนบอทเมืองของขั้นนี้ (ไม่ใส่ = --town)
//   ขั้นที่มี map: บอทเลเวลเหมาะกับแมพ (load-server --bot-level auto) · แมพที่ไม่มีใน MAP_SWITCHES และ farm เปิดสวิตช์ชุดเดียวกับเกมออนไลน์
//   spread=on: อุ่นเครื่องตั้งต้น 45 วินาที (บอทเดินถึงจุดของตัวเองก่อนวัด แมพกว้างสุดราว 20 วินาทีจากกลางแมพ)
//   near=on: โค้ดที่ยังไม่มีสวิตช์ UPCLASS_NEAR_MONSTERS = ไม่รัน (ไม่ให้ได้ผลซ้ำกับ off โดยไม่รู้ตัว)
//   old ตัวที่ 4 = ปิดจุดเพิ่มทั้งทุ่งใบอ่อนและแมพฟาร์ม (ก่อน G6.76 และ G6.78)
//   --matrix = ทุกแบบ × near ปิด/เปิด × จำนวนบอท ทุกขั้น spread=on: camp = ค่ายกระโจมทุกตัว town=0 · farm = map=farm town=0.125 · meadow = ทุ่งใบอ่อน town=0
//   node --import tsx tools/load/compare.mts --matrix 12,30,60 --setups camp,farm --near off,on --drive C --dir-C <โฟลเดอร์ทิ้งได้บน C>
//        [--dry] [--minutes 1] [--extend 3] [--warmup 20] [--min-free-gb 10] [--upload-mbps <อัปโหลดบ้าน>] [--stop-if-online http://127.0.0.1:8097] [--out ผล.json]
//   --breakdown off = บอทไม่นับไบต์แยกชนิด (G18.73 ทีม E ค่าตั้งต้น on) ใช้เมื่อบอทหนักเองจนตัวเลขเพี้ยน
//   --dry = พิมพ์รอบ สวิตช์ คำสั่ง และเวลาที่คาด ไม่เปิดเซิร์ฟเวอร์ · --extend = รอบที่ตัวเลขครึ่งแรกกับครึ่งหลังต่างกันเกิน 20% วัดซ้ำนานขึ้นเป็นนาทีนี้
//     (ค่าตั้งต้น 3 กับ --matrix · 0 = ไม่วัดซ้ำ) · ทุกรอบเทียบเกณฑ์ LIMITS แล้วพิมพ์ตารางที่สอง 🟢 ผ่าน 🟡 ต้องดู 🔴 เกิน
//   ไดรฟ์ที่ว่างน้อยกว่า --min-free-gb ไม่รัน
// (G18.70 แชมป์ ทีม H 25 ธ.ค.) auto=on = บอทในทุ่งล่าแบบ AUTO ของเกม (bots.mts --auto on · auto-bot.mts) ชื่อรอบ -auto
//   map=<แมพ>+<แมพ>+… = บอทในทุ่งวนหลายแมพตามลำดับ (เช่น map=meadow-01+hollowwood-01+crystal-cavern-01) สวิตช์แมพชุดเกมออนไลน์
//   build=old = เซิร์ฟเวอร์จากโค้ดรุ่นเก่าใน --old-root <โฟลเดอร์> (เตรียมด้วย tools/load/old-build.mts ไม่ติดตั้งอะไรใหม่) บอทเป็นรุ่นปัจจุบัน
//   ชื่อรอบ -oldbuild · near=on และ area=on ตั้ง UPCLASS_NEAR_MONSTERS=1 UPCLASS_AREA_EVENTS=1 ด้วยเหมือนเกมออนไลน์
//   --stop-if-online อ่านทุก 10 วินาทีระหว่างรอบด้วย: มีผู้เล่นเข้าเกมจริง = หยุดบอทและเซิร์ฟเวอร์ทันที ไม่ใช้ตัวเลขรอบนั้น (อ่านไม่ได้ 3 ครั้งติด = หยุด)
//   ตารางที่สองมี tick p50 (มัธยฐานของมัธยฐานรายช่วง) p95 (มัธยฐานรายช่วง) และ max (แย่สุด)
// ใช้กับเครื่องตัวเองเท่านั้น: ห้ามพอร์ตเกมจริงและพอร์ตของเจ้าของ ห้ามโฟลเดอร์ของเกมจริง ลบเฉพาะไฟล์ที่สคริปต์สร้าง
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STALL_MS, type BotWindow, type ServerWindowLike } from "./samples.mts";
import { LIVE_MAPS, switchesFor } from "../test-live-maps.mts";
import { FARM_MAPS } from "./start-maps.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const root = fileURLToPath(new URL("../../", import.meta.url));
const FORBIDDEN_PORTS = [2567, 5173, 8080, 8096, 8097, 20249];
const FORBIDDEN_DIRS = ["c:/upclass-beta", "d:/upclass-wt/beta"];
const INVITE = "UPC-LOAD-TEST";


export interface PlanStep {
  bots: number;
  drive: string;
  worker: boolean;
  /** (G6.76) ชุดมอนปัจจุบัน (new) หรือจุดเดิม 8 วินาที (old) · (G18.70) old ปิดจุดเพิ่มของแมพฟาร์มด้วย */
  crowd: boolean;
  /** (G18.69) สวิตช์ส่งเฉพาะมอนใกล้ตัว · ไม่ใส่ = ตามค่าตั้งต้นของเซิร์ฟเวอร์ (ปิด) */
  near?: boolean;
  /** (G18.73 ทีม E) เหตุการณ์ต่อสู้ส่งเฉพาะคนใกล้ · ไม่ใส่ = ตามค่าตั้งต้นของเซิร์ฟเวอร์ (ปิด) */
  area?: boolean;
  /** (G18.73 ทีม E) UPCLASS_COMPACT_STATE=1 และ UPCLASS_OWNER_FIELDS=1 (อ่านตอนโหลดโมดูล จึงตั้งทาง env) */
  compact?: boolean;
  owner?: boolean;
  /** (G18.69) บอทในทุ่งกระจายทั่วแมพ (bots.mts --spread on) · ไม่ใส่ = ล่ารอบจุดเกิดด้วยกัน */
  spread?: boolean;
  /** (G18.69) แมพเริ่มของบอทที่ไม่ได้เริ่มเมือง · ไม่ใส่ = ทุ่งหญ้า · (G18.70) farm = วน 7 แมพที่มีมอน */
  map?: string;
  /** (G18.70) สัดส่วนบอทเมืองของขั้นนี้ · ไม่ใส่ = --town */
  town?: number;
  /** (G18.70) บอทในทุ่งใช้ AUTO ของเกม (bots.mts --auto on) */
  auto?: boolean;
  /** (G18.70) old = เซิร์ฟเวอร์จาก --old-root (โค้ดรุ่นเก่า) · ไม่ใส่หรือ new = โค้ดนี้ */
  build?: "old" | "new";
}

/** (G18.69) สวิตช์ที่ต้องเปิดให้แมพนี้มีในเซิร์ฟเวอร์ (cleanEnv ลบ UPCLASS_* ทั้งหมด) · ตาม shared/data/west-access.ts
 *  (G18.70) แมพที่ไม่มีที่นี่แต่อยู่ในเกมออนไลน์ และ map=farm = เปิดชุดเดียวกับเกมออนไลน์ (tools/test-live-maps.mts) */
export const MAP_SWITCHES: Readonly<Record<string, readonly string[]>> = {
  "caravan-camp-01": ["UPCLASS_HOLLOWWOOD", "UPCLASS_WEST_FIELDS", "UPCLASS_CARAVAN_CAMP"],
};
/** (G18.70) map=farm */
export const FARM = "farm";

/** "12:C:on,30:C:off:old,30:C:on:near=on:spread=on:map=farm:town=0.125" → ขั้นตอน · ผิดรูปแบบ = โยนข้อผิดพลาด */
export function parsePlan(text: string): PlanStep[] {
  return text.split(",").filter(Boolean).map((part) => {
    const [n, drive, w, ...rest] = part.trim().split(":");
    // ช่องที่ 4 new|old ไม่ใส่ก็ได้ ถึงจะมี near= spread= map= town= ต่อท้าย
    const c = rest[0] !== undefined && !rest[0].includes("=") ? rest.shift() : undefined;
    const bots = Number(n);
    const bad = () => new Error(`--plan ผิดรูปแบบ: ${part} (ต้องเป็น จำนวน:ไดรฟ์:on|off[:new|old][:near=on|off][:area=on|off][:compact=on|off][:owner=on|off][:spread=on|off][:map=<mapId>[+<mapId>…]|farm][:town=<0..1>][:auto=on|off][:build=old|new])`);
    if (!Number.isInteger(bots) || bots < 1 || !drive || !/^[A-Za-z]$/.test(drive) || (w !== "on" && w !== "off") || (c !== undefined && c !== "new" && c !== "old"))
      throw bad();
    const step: PlanStep = { bots, drive: drive.toUpperCase(), worker: w === "on", crowd: c !== "old" };
    for (const kv of rest) {
      const [k, v, ...more] = kv.split("=");
      if (more.length || !v) throw bad();
      if ((k === "near" || k === "spread" || k === "area" || k === "compact" || k === "owner" || k === "auto") && (v === "on" || v === "off") && step[k] === undefined) step[k] = v === "on";
      else if (k === "map" && /^[a-z0-9-]+(\+[a-z0-9-]+)*$/.test(v) && step.map === undefined) step.map = v;
      else if (k === "build" && (v === "old" || v === "new") && step.build === undefined) step.build = v;
      else if (k === "town" && /^(0(\.\d+)?|1)$/.test(v) && step.town === undefined) step.town = Number(v);
      else throw bad();
    }
    return step;
  });
}

/** (G18.70) แบบของ --matrix: บอทในทุ่งเริ่มที่ไหน และสัดส่วนบอทเมือง */
export const SETUPS: Readonly<Record<string, Pick<PlanStep, "map" | "town">>> = {
  meadow: { town: 0 },
  camp: { map: "caravan-camp-01", town: 0 },
  farm: { map: FARM, town: 0.125 },
};

/** (G18.70) ทุกแบบ × ใกล้ปิด/เปิด × ทุกจำนวนบอท บนไดรฟ์เดียว worker เปิด ชุดมอนปัจจุบัน บอทกระจายทั่วแมพ · รอบเล็กก่อนในแต่ละชุด */
export function matrixPlan(bots: readonly number[], drive: string, setups: readonly string[], nears: readonly boolean[]): PlanStep[] {
  for (const s of setups) if (!SETUPS[s]) throw new Error(`--setups ไม่รู้จัก ${s} (${Object.keys(SETUPS).join(" ")})`);
  for (const n of bots) if (!Number.isInteger(n) || n < 1) throw new Error(`--matrix ผิด: ${n}`);
  if (!/^[A-Za-z]$/.test(drive)) throw new Error(`--drive ผิด: ${drive}`);
  return setups.flatMap((s) => nears.flatMap((near) => bots.map((n) => ({ bots: n, drive: drive.toUpperCase(), worker: true, crowd: true, near, spread: true, ...SETUPS[s] }))));
}

/** ชื่อรอบ: แบบเดิมไม่เปลี่ยน (C30-on, C10-on-old) · (G18.69) -<แมพ> -spread|-onespot -near|-all · (G18.70) -t<สัดส่วนเมือง> */
export function planTag(step: PlanStep, rep = 1, repeat = 1): string {
  return (
    `${step.drive}${step.bots}-${step.worker ? "on" : "off"}${step.crowd ? "" : "-old"}${step.map ? `-${step.map.split("+").map((m) => m.replace(/-0?1$/, "")).join("+")}` : ""}` +
    `${step.spread === undefined ? "" : step.spread ? "-spread" : "-onespot"}${step.near === undefined ? "" : step.near ? "-near" : "-all"}${step.area ? "-area" : ""}${step.compact ? "-compact" : ""}${step.owner ? "-owner" : ""}` +
    `${step.town === undefined ? "" : `-t${step.town}`}${step.auto ? "-auto" : ""}${step.build === "old" ? "-oldbuild" : ""}${repeat > 1 ? `-r${rep}` : ""}`
  );
}

/** (G18.70) แมพเริ่มของบอทในทุ่ง (load-server --field-map) */
export function fieldMapsOf(step: PlanStep): string[] {
  return !step.map ? [] : step.map === FARM ? [...FARM_MAPS] : step.map.split("+");
}

/** สวิตช์แมพของขั้นนี้: ไม่มี map = ปิดหมดแบบ G18.23 · แมพใน MAP_SWITCHES = ตามนั้น (G18.69) · ที่เหลือ = ชุดเกมออนไลน์ (G18.70) */
export function mapSwitches(step: PlanStep): Record<string, string> {
  if (!step.map) return {};
  const own = step.map !== FARM && !step.map.includes("+") ? MAP_SWITCHES[step.map] : undefined;
  if (own) return Object.fromEntries(own.map((k) => [k, "1"]));
  for (const m of fieldMapsOf(step)) if (!LIVE_MAPS.includes(m)) throw new Error(`map=${m}: ไม่มีในเกมออนไลน์และไม่มีใน MAP_SWITCHES`);
  return switchesFor(LIVE_MAPS);
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
function median(v: number[]): number {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
const worst = (v: number[]) => (v.length ? Math.max(...v) : 0);

export interface MeasureRow {
  windows: number;
  stallWindows: number;
  loopP50Ms: number;
  loopP99Ms: { median: number; worst: number };
  loopMaxMs: number;
  pingP95Ms: number;
  pingMaxMs: number;
  /** (G18.70) มัธยฐานของเวลารอบรายช่วง: มัธยฐานและแย่สุด · เซิร์ฟเวอร์ก่อน G18.70 = 0 */
  tickP50Ms: { median: number; worst: number };
  /** (G6.76) เวลาคำนวณหนึ่งรอบของห้อง p95 รายช่วง: มัธยฐานและแย่สุด */
  tickP95Ms: { median: number; worst: number };
  /** (G18.70) RSS และ heap ตอนปิดช่วง (MB) สูงสุดในขั้นวัด · CPU เซิร์ฟเวอร์ % ของหนึ่งคอร์: มัธยฐานและแย่สุดรายช่วง */
  rssMBMax: number;
  heapMBMax: number;
  cpuPct: { median: number; worst: number };
  /** (G6.76) ข้อมูลที่บอทหนึ่งตัวได้รับ KB/s (มัธยฐานของช่วงวัด) */
  recvKBpsPerBot: number;
  killRewards: number;
  killRewardAvgMs: number;
  gameCheckpointsMeasure: number;
  gameCheckpointMaxMs: number;
}

/** ตัวเลขของขั้นวัดจากช่วง 5 วินาทีของ bots.mts (ช่องที่ไม่มีใน ServerWindowLike: loopP50Ms) */
export function measureRow(server: readonly (ServerWindowLike & { loopP50Ms?: number })[], bots: readonly BotWindow[]): MeasureRow {
  const s = server.filter((w) => w.phase === "measure");
  const b = bots.filter((w) => w.phase === "measure" && w.pings > 0);
  const kills = s.map((w) => w.commits?.byOperation.applyKillReward).filter((k) => k !== undefined);
  const killCount = kills.reduce((a, k) => a + k!.count, 0);
  return {
    windows: s.length,
    stallWindows: s.filter((w) => w.loopMaxMs >= STALL_MS).length,
    loopP50Ms: r1(median(s.map((w) => w.loopP50Ms ?? 0))),
    loopP99Ms: { median: r1(median(s.map((w) => w.loopP99Ms))), worst: r1(worst(s.map((w) => w.loopP99Ms))) },
    loopMaxMs: r1(worst(s.map((w) => w.loopMaxMs))),
    pingP95Ms: r1(median(b.map((w) => w.pingP95Ms))),
    pingMaxMs: r1(worst(bots.filter((w) => w.phase === "measure").map((w) => w.pingMaxMs))),
    tickP50Ms: { median: r2(median(s.map((w) => w.tickP50Ms ?? 0))), worst: r2(worst(s.map((w) => w.tickP50Ms ?? 0))) },
    tickP95Ms: { median: r2(median(s.map((w) => w.tickP95Ms))), worst: r2(worst(s.map((w) => w.tickP95Ms))) },
    rssMBMax: worst(s.map((w) => w.rssMB ?? 0)),
    heapMBMax: worst(s.map((w) => w.heapMB ?? 0)),
    cpuPct: { median: r1(median(s.map((w) => w.cpuPct))), worst: r1(worst(s.map((w) => w.cpuPct))) },
    recvKBpsPerBot: r2(median(bots.filter((w) => w.phase === "measure" && w.online > 0).map((w) => w.recvKBps / w.online))),
    killRewards: killCount,
    killRewardAvgMs: killCount ? Math.round((kills.reduce((a, k) => a + k!.totalMs, 0) / killCount) * 100) / 100 : 0,
    gameCheckpointsMeasure: s.reduce((a, w) => a + (w.commits?.all.checkpoints ?? 0), 0),
    gameCheckpointMaxMs: r1(worst(s.map((w) => w.commits?.all.checkpointMaxMs ?? 0))),
  };
}

/** (G18.70) ตัวเลขของรอบหนึ่งรอบที่เทียบเกณฑ์ (ขั้นวัดเท่านั้น) */
export interface PointNumbers {
  bots: number;
  minutes: number;
  tickAvgMs: number;
  /** แย่สุดของ p95 รายช่วง 5 วินาที */
  tickP95Ms: number;
  tickMaxMs: number;
  /** เวลาคำนวณรอบของทุกห้องรวมกันต่อวินาที เป็น % ของเธรดเกม (ทุกห้องใช้เธรดเดียว) */
  threadSharePct: number;
  loopP99Ms: number;
  loopMaxMs: number;
  stallWindows: number;
  pingP95Ms: number;
  serverCpuPct: number;
  rssMB: number;
  /** heap ตอนจบขั้นวัดเทียบตอนเริ่ม (%) */
  heapGrowthPct: number;
  kbpsPerBot: number;
  kbpsTotal: number;
  botCpuPct: number;
  botLoopMaxMs: number;
  deathsPerMinPerBot: number;
  /** (G18.69 G18.70) spread=on: % บอทที่อยู่ห่างจุดของตัวเองไม่เกิน 500 px ตอนจบขั้นวัด · ไม่กระจาย = ไม่มี */
  atHomePct?: number;
}

/** (G18.70) spread=on แต่บอทอยู่จุดของตัวเองน้อยกว่านี้ = ผลไม่ใช่แบบกระจาย (บอทกองกันที่จุดเกิด) */
export const MIN_AT_HOME_PCT = 80;

/** (G18.70) เวลาของบอทที่มีจุดประจำ (bots.mts spread.places ทุก 5 วินาทีในขั้นวัด) · ไม่กระจาย = "-" */
export function placesText(places: { home: number; down: number; returning: number; lost: number } | undefined): string {
  return places ? `${places.home} / ${places.down} / ${places.returning} / ${places.lost}` : "-";
}

/** จากผลของ bots.mts และแถวขั้นวัด */
export function pointNumbers(result: any, m: MeasureRow, minutes: number): PointNumbers {
  const sw = (result.windows?.server ?? []).filter((w: ServerWindowLike) => w.phase === "measure") as ServerWindowLike[];
  const bw = (result.windows?.bots ?? []).filter((w: BotWindow) => w.phase === "measure") as BotWindow[];
  const heap = result.server?.heapMB ?? {};
  return {
    bots: result.bots,
    minutes,
    tickAvgMs: result.server.tickAvgMs,
    tickP95Ms: m.tickP95Ms.worst,
    tickMaxMs: r2(worst(sw.map((w) => w.tickMaxMs))),
    threadSharePct: r1((result.server.ticksPerSec * result.server.tickAvgMs) / 10),
    loopP99Ms: m.loopP99Ms.worst,
    loopMaxMs: m.loopMaxMs,
    stallWindows: m.stallWindows,
    pingP95Ms: m.pingP95Ms,
    serverCpuPct: result.server.cpuPct,
    rssMB: result.server.rssMB.max,
    heapGrowthPct: heap.measureStart ? r1(((heap.measureEnd - heap.measureStart) / heap.measureStart) * 100) : 0,
    kbpsPerBot: m.recvKBpsPerBot,
    kbpsTotal: result.bots_side.recvKBpsTotal,
    botCpuPct: result.bots_side.botProcessCpuPct,
    botLoopMaxMs: r1(worst(bw.map((w) => w.botLoopMaxMs))),
    deathsPerMinPerBot: result.bots_side.deathsPerMinPerBot ?? 0,
    ...(typeof result.spread?.atHomePct === "number" ? { atHomePct: result.spread.atHomePct } : {}),
  };
}

/**
 * (G18.70) เกณฑ์ต่อรอบ (เสนอ ยังไม่ล็อก) · เหตุผลเต็มอยู่ใน coord/load-test-plan-g1870.md
 * ทุกห้องใช้เธรด Node เดียวกัน รอบห้องทุก 50 ms (SERVER_TICK_MS) · Windows จับเวลา event loop หยาบราว 15 ms
 */
export const LIMITS: readonly { key: keyof PointNumbers; max: number; label: string }[] = [
  { key: "tickP95Ms", max: 16, label: "tick p95 ≤ 16 ms (หนึ่งเฟรมจอ)" },
  { key: "tickMaxMs", max: 50, label: "tick max ≤ 50 ms (หนึ่งรอบ)" },
  { key: "threadSharePct", max: 35, label: "ห้องใช้เธรด ≤ 35%" },
  { key: "loopP99Ms", max: 50, label: "loop p99 ≤ 50 ms" },
  { key: "pingP95Ms", max: 30, label: "ping p95 ≤ 30 ms" },
  { key: "serverCpuPct", max: 70, label: "CPU เซิร์ฟเวอร์ ≤ 70% ของหนึ่งคอร์" },
  { key: "rssMB", max: 400, label: "RSS ≤ 400 MB" },
  { key: "kbpsPerBot", max: 20, label: "≤ 20 KB/s ต่อผู้เล่น" },
];

/** ยังไม่รู้ความเร็วอัปโหลดบ้าน: รวมเกินค่านี้ = ต้องดู (ราว 5 Mbit/s) · รู้แล้ว (--upload-mbps) = เกินครึ่งของอัปโหลด = เกินเกณฑ์ */
export const TOTAL_KBPS_WATCH = 600;
export const uploadKBps = (mbps: number): number => r1((mbps * 1e6) / 8 / 1024);

/** ช่วงสะดุด (loop max ≥ 100 ms) ที่ยอมได้: 0 ที่ 30 คนลงไป · 60 คนขึ้นไป 1 ต่อนาทีที่วัด */
export function allowedStalls(bots: number, minutes: number): number {
  return bots >= 60 ? Math.max(1, Math.round(minutes)) : 0;
}

/** เกินเกณฑ์ = fails · ต้องดูแต่ไม่ตัดสิน (heap โตในนาทีเดียวมีผล GC ปน · บอทหนักเองทำ ping/KB/s เพี้ยน) = warns */
export function checkLimits(p: PointNumbers, uploadMbps = 0): { fails: string[]; warns: string[] } {
  const fails = LIMITS.filter((l) => (p[l.key] as number) > l.max).map((l) => `${l.label}: ${p[l.key]}`);
  const stalls = allowedStalls(p.bots, p.minutes);
  if (p.stallWindows > stalls) fails.push(`ช่วงสะดุด ≤ ${stalls}: ${p.stallWindows}`);
  const warns: string[] = [];
  if (uploadMbps > 0) {
    const cap = r1(uploadKBps(uploadMbps) / 2);
    if (p.kbpsTotal > cap) fails.push(`รวม ≤ ${cap} KB/s (ครึ่งของอัปโหลด ${uploadMbps} Mbit/s): ${p.kbpsTotal}`);
  } else if (p.kbpsTotal > TOTAL_KBPS_WATCH) warns.push(`รวม ${p.kbpsTotal} KB/s เกิน ${TOTAL_KBPS_WATCH}: เทียบกับความเร็วอัปโหลดบ้าน (--upload-mbps)`);
  if (p.heapGrowthPct > 10) warns.push(`heap โต ${p.heapGrowthPct}% ในขั้นวัด`);
  if (p.atHomePct !== undefined && p.atHomePct < MIN_AT_HOME_PCT)
    warns.push(`บอทอยู่จุดของตัวเอง ${p.atHomePct}% น้อยกว่า ${MIN_AT_HOME_PCT}%: ผลไม่ใช่แบบกระจาย`);
  if (p.botCpuPct > 50 || p.botLoopMaxMs > 100) warns.push(`บอทหนักเอง (CPU ${p.botCpuPct}% loop ${p.botLoopMaxMs} ms): ping และ KB/s อาจเพี้ยน`);
  return { fails, warns };
}

/** (G18.70) ครึ่งแรกกับครึ่งหลังของขั้นวัดต่างกันเกิน 20% (และเกินค่าขั้นต่ำ) = ยังไม่นิ่ง ควรวัดนานขึ้น */
export function stability(server: readonly ServerWindowLike[], bots: readonly BotWindow[]): { stable: boolean; notes: string[] } {
  const s = server.filter((w) => w.phase === "measure");
  const b = bots.filter((w) => w.phase === "measure" && w.online > 0);
  if (s.length < 6) return { stable: false, notes: [`ช่วงวัด ${s.length} ช่วง น้อยกว่า 30 วินาที`] };
  const halves = <T,>(v: readonly T[]): [T[], T[]] => [v.slice(0, Math.floor(v.length / 2)), v.slice(Math.ceil(v.length / 2))];
  const notes: string[] = [];
  const cmp = (name: string, v: readonly number[], floor: number) => {
    const [a, c] = halves(v);
    const x = median(a);
    const y = median(c);
    if (Math.abs(x - y) > floor && Math.abs(x - y) > 0.2 * Math.max(x, y)) notes.push(`${name} ${r2(x)} → ${r2(y)}`);
  };
  cmp("tick p95 ms", s.map((w) => w.tickP95Ms), 0.5);
  cmp("CPU %", s.map((w) => w.cpuPct), 3);
  cmp("loop p99 ms", s.map((w) => w.loopP99Ms), 10);
  cmp("KB/s ต่อบอท", b.map((w) => w.recvKBps / w.online), 1);
  return { stable: notes.length === 0, notes };
}

function cleanEnv(worker: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("UPCLASS_") || k === "PORT") delete env[k];
  env.UPCLASS_CHECKPOINT_WORKER = worker ? "1" : "0";
  return env;
}

/** env ของเซิร์ฟเวอร์และบอท: บอทต้องเห็นผังแมพเดียวกัน (spread.mts) · near ส่งด้วย --near ของ load-server */
function stepEnv(step: PlanStep): NodeJS.ProcessEnv {
  return {
    ...cleanEnv(step.worker),
    ...mapSwitches(step),
    ...(step.compact ? { UPCLASS_COMPACT_STATE: "1" } : {}),
    ...(step.owner ? { UPCLASS_OWNER_FIELDS: "1" } : {}),
    // (G18.70) สวิตช์เดียวกับเกมออนไลน์ (load-server --near/--area ตั้งค่าห้องชุดเดียวกันอยู่แล้ว)
    ...(step.near ? { UPCLASS_NEAR_MONSTERS: "1" } : {}),
    ...(step.area ? { UPCLASS_AREA_EVENTS: "1" } : {}),
  };
}

/** (G18.70) โฟลเดอร์โค้ดของเซิร์ฟเวอร์ขั้นนี้: build=old = --old-root (มี BUILD.json จาก old-build.mts) · ไม่งั้นโค้ดนี้ */
export function serverRoot(step: Pick<PlanStep, "build">, oldRoot = opt("old-root", "")): string {
  if (step.build !== "old") return root;
  if (!oldRoot) throw new Error("build=old ต้องบอก --old-root <โฟลเดอร์จาก tools/load/old-build.mts>");
  const dir = path.resolve(oldRoot);
  if (!existsSync(path.join(dir, "BUILD.json"))) throw new Error(`--old-root ไม่มี BUILD.json (เตรียมด้วย tools/load/old-build.mts): ${dir}`);
  return dir;
}

/** (G18.70) รหัส commit ของโค้ดเซิร์ฟเวอร์ขั้นนี้ */
function buildOf(step: PlanStep): string {
  if (step.build === "old") return String(JSON.parse(readFileSync(path.join(serverRoot(step), "BUILD.json"), "utf8")).commit ?? "old");
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
}

/** โค้ดนี้มีสวิตช์ส่งเฉพาะมอนใกล้หรือยัง (ทีม E G18.69) */
function nearSupported(dir = root): boolean {
  return serverCodeHas("UPCLASS_NEAR_MONSTERS", dir);
}

/** (G18.73 ทีม E) โค้ดนี้มีสวิตช์เหตุการณ์ต่อสู้ตามพื้นที่หรือยัง (claude/near-players 7a91c8f7) · ทีม H ชี้: ไม่มี = รอบ -area ไม่เปลี่ยนอะไร */
function areaSupported(dir = root): boolean {
  return serverCodeHas("UPCLASS_AREA_EVENTS", dir);
}

function serverCodeHas(marker: string, base = root): boolean {
  const dir = path.join(base, "packages/server/src");
  return readdirSync(dir, { recursive: true, encoding: "utf8" }).some((f) => f.endsWith(".ts") && readFileSync(path.join(dir, f), "utf8").includes(marker));
}

function freeGB(dir: string): number {
  const st = statfsSync(dir);
  return r1((st.bavail * st.bsize) / 2 ** 30);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function health(url: string): Promise<Record<string, any> | undefined> {
  try {
    const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3000) });
    return (await res.json()) as Record<string, any>;
  } catch {
    return undefined;
  }
}

/** เวลาที่ทุกคอร์ไม่ว่าง (%) ระหว่างสองครั้งที่อ่าน os.cpus() */
function cpuBusy(a: os.CpuInfo[], b: os.CpuInfo[]): number {
  let busy = 0;
  let all = 0;
  for (let i = 0; i < a.length; i++) {
    const t0 = a[i]!.times;
    const t1 = b[i]!.times;
    const total = t1.user + t1.nice + t1.sys + t1.irq + t1.idle - (t0.user + t0.nice + t0.sys + t0.irq + t0.idle);
    busy += total - (t1.idle - t0.idle);
    all += total;
  }
  return all ? r1((busy / all) * 100) : 0;
}

function waitExit(child: ChildProcess, ms: number): Promise<boolean> {
  if (child.exitCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), ms);
    child.once("exit", () => {
      clearTimeout(t);
      resolve(true);
    });
  });
}

function serverArgs(port: number, save: string, step: PlanStep): string[] {
  return [
    "--import", "tsx", "tools/load/load-server.mts", "--port", String(port), "--invite", INVITE, "--save", save, "--max", "0", "--commit-timing",
    "--meadow-crowd", step.crowd ? "on" : "off", "--farm-crowd", step.crowd ? "on" : "off",
    ...(step.near === undefined ? [] : ["--near", step.near ? "on" : "off"]),
    ...(step.area === undefined ? [] : ["--area", step.area ? "on" : "off"]),
    ...(step.map ? ["--field-map", fieldMapsOf(step).join(","), "--bot-level", "auto"] : []),
    // (G18.69 ทีม E) --heap-log <โฟลเดอร์> = เซิร์ฟเวอร์จด heap หลังเก็บขยะ ทุก --heap-every วินาที ลง <ชื่อไฟล์บันทึก>.heap.jsonl
    ...(opt("heap-log", "") ? ["--heap-log", path.join(opt("heap-log", ""), path.basename(save).replace(/\.sqlite$/, ".heap.jsonl")), "--heap-every", opt("heap-every", "30")] : []),
  ];
}

async function startServer(port: number, save: string, step: PlanStep): Promise<ChildProcess> {
  const child = spawn(process.execPath, serverArgs(port, save, step), {
    cwd: serverRoot(step),
    env: stepEnv(step),
    stdio: ["ignore", "pipe", "pipe"],
  });
  let err = "";
  child.stderr!.on("data", (d) => (err = (err + String(d)).slice(-2000)));
  const ready = await new Promise<boolean>((resolve) => {
    const t = setTimeout(() => resolve(false), 60_000);
    let out = "";
    child.stdout!.on("data", (d) => {
      out += String(d);
      if (out.includes('"ev":"load-server"')) {
        clearTimeout(t);
        resolve(true);
      }
    });
    child.once("exit", () => resolve(false));
  });
  if (!ready) {
    child.kill();
    throw new Error(`load-server ไม่ขึ้น: ${err.slice(-600)}`);
  }
  return child;
}

const warmupOf = (step: PlanStep): string => opt("warmup", step.spread ? "45" : "15");

function botArgs(url: string, step: PlanStep, label: string, out: string, minutes: number): string[] {
  const maps = fieldMapsOf(step).length;
  return [
    "--import", "tsx", "tools/load/bots.mts", "--url", url, "--invite", INVITE, "--bots", String(step.bots), "--town", String(step.town ?? opt("town", "0.3")),
    "--minutes", String(minutes), "--warmup", warmupOf(step), "--tail", opt("tail", "5"), "--label", label, "--out", out,
    ...(step.spread ? ["--spread", "on"] : []), ...(maps > 1 ? ["--maps", String(maps)] : []), ...(step.auto ? ["--auto", "on"] : []),
    // (G18.73) ไบต์แยกตามชนิดของทีม E · off ถ้าบอทหนักเอง (🟡 บอทหนักเอง ที่ 60 คน)
    ...(opt("breakdown", "") ? ["--breakdown", opt("breakdown", "")] : []),
    // (G18.69 ทีม E) --churn <n> = บอททุ่ง n ตัวต่อนาทีออกแล้วเข้าใหม่ (รอบวัด heap ยาว)
    ...(opt("churn", "") ? ["--churn", opt("churn", "")] : []),
  ];
}

/** (G18.70 แชมป์ ทีม H 25 ธ.ค.) ระหว่างรอบอ่าน /health ของเกมจริงทุกเท่านี้ (--stop-if-online) */
export const LIVE_WATCH_MS = 10_000;

function runBots(
  url: string, step: PlanStep, label: string, out: string, minutes: number,
  /** (G18.70) คืนเหตุผล = หยุดบอทรอบนี้ทันที (มีผู้เล่นเข้าเกมจริง) */
  watch?: () => Promise<string | undefined>,
): Promise<{ code: number | null; tail: string; stopped?: string }> {
  const child = spawn(process.execPath, botArgs(url, step, label, out, minutes), { cwd: root, env: stepEnv(step), stdio: ["ignore", "pipe", "pipe"] });
  let tail = "";
  const keep = (d: unknown) => (tail = (tail + String(d)).slice(-1500));
  child.stdout!.on("data", keep);
  child.stderr!.on("data", keep);
  let stopped: string | undefined;
  const timer = watch
    ? setInterval(() => {
        void watch().then((why) => {
          if (!why || stopped) return;
          stopped = why;
          child.kill();
        });
      }, LIVE_WATCH_MS)
    : undefined;
  return new Promise((resolve) =>
    child.once("exit", (code) => {
      if (timer) clearInterval(timer);
      resolve({ code, tail, ...(stopped ? { stopped } : {}) });
    }),
  );
}

function removeSave(file: string): string[] {
  const left: string[] = [];
  for (const f of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) {
    if (!existsSync(f)) continue;
    rmSync(f, { force: true, maxRetries: 20, retryDelay: 250 });
    if (existsSync(f)) left.push(f);
  }
  return left;
}

/** เวลาที่คาดต่อรอบ (วินาที): เปิดเซิร์ฟเวอร์ บอทเข้าทีละ 150 ms อุ่นเครื่อง วัด หลังออก พัก */
function estimateSec(step: PlanStep, minutes: number): number {
  return Math.round(8 + step.bots * 0.15 + Number(warmupOf(step)) + minutes * 60 + Number(opt("tail", "5")) + 2);
}

interface PointResult {
  row: Record<string, any>;
  series?: number[][];
  stable?: { stable: boolean; notes: string[] };
}

async function runPoint(port: number, dir: string, step: PlanStep, tag: string, minutes: number, watch?: () => Promise<string | undefined>): Promise<PointResult> {
  const url = `http://127.0.0.1:${port}`;
  if (await health(url)) throw new Error(`มีเซิร์ฟเวอร์อยู่ที่ ${url} แล้ว: ไม่ยิงเซิร์ฟเวอร์ที่ไม่ได้เปิดเอง`);
  const save = path.join(dir, `load-${tag}-${process.pid}.sqlite`);
  const out = path.join(dir, `load-${tag}-${process.pid}.json`);
  const cpu0 = os.cpus();
  const t0 = Date.now();
  const server = await startServer(port, save, step);
  let bots: { code: number | null; tail: string; stopped?: string } = { code: null, tail: "" };
  let end: Record<string, any> | undefined;
  try {
    bots = await runBots(url, step, tag, out, minutes, watch);
    end = await health(url);
  } finally {
    server.kill();
    await waitExit(server, 15_000);
  }
  const cpuPct = cpuBusy(cpu0, os.cpus());
  let result: any;
  try {
    result = JSON.parse(readFileSync(out, "utf8"));
  } catch {
    result = undefined;
  }
  const left = removeSave(save);
  rmSync(out, { force: true });
  // (G18.70) หยุดกลางรอบเพราะมีผู้เล่นเข้าเกมจริง: ไม่ใช้ตัวเลขของรอบนี้
  if (bots.stopped) return { row: { tag, stopped: bots.stopped, leftFiles: left } };
  if (!result) return { row: { tag, error: `bots.mts จบด้วย ${bots.code} ไม่มีผล: ${bots.tail.slice(-400)}` } };
  const m = measureRow(result.windows.server, result.windows.bots);
  const c = end?.commits as Record<string, any> | undefined;
  const w = c?.checkpointWorker as { runs: number; maxMs: number; fallbacks: number; busy: number; errors: number } | undefined;
  const numbers = pointNumbers(result, m, minutes);
  const stable = stability(result.windows.server, result.windows.bots);
  const row = {
    tag,
    bots: step.bots,
    drive: step.drive,
    worker: step.worker,
    meadow: step.crowd ? "new" : "old",
    ...(step.map ? { map: step.map } : {}),
    ...(step.near === undefined ? {} : { near: step.near }),
    ...(step.area === undefined ? {} : { area: step.area }),
    ...(step.compact === undefined ? {} : { compact: step.compact }),
    ...(step.owner === undefined ? {} : { owner: step.owner }),
    ...(step.town === undefined ? {} : { town: step.town }),
    ...(step.auto ? { auto: true, autoActs: result.bots_side.auto ?? null } : {}),
    build: buildOf(step),
    ...(step.build === "old" ? { buildRoot: "old" } : {}),
    ...(result.spread ? { spread: result.spread } : {}),
    ...(result.view ? { view: result.view } : {}),
    ...(result.breakdown ? { breakdown: result.breakdown } : {}),
    ...(result.coverage ? { coverage: result.coverage } : {}),
    minutes,
    seconds: Math.round((Date.now() - t0) / 1000),
    joined: result.bots_side.joined,
    joinFailed: result.bots_side.joinFailed,
    botErrors: result.bots_side.errors.length,
    msgErrors: result.server.msgErrors,
    serverCpuPct: result.server.cpuPct,
    systemCpuPct: cpuPct,
    rssMBMax: result.server.rssMB.max,
    rooms: result.rooms,
    measure: m,
    numbers,
    limits: checkLimits(numbers, Number(opt("upload-mbps", "0"))),
    stable,
    // ตลอดรอบ (เข้า อุ่นเครื่อง วัด ออก): checkpoint ในเธรดเกมจาก COMMIT ที่วัด · ของ worker จากตัวมันเอง
    gameCheckpoints: c?.all?.checkpoints ?? null,
    gameCheckpointMaxMs: c?.all ? r1(c.all.checkpointMaxMs) : null,
    workerCheckpointsDuringCommit: c?.workerCheckpointsDuringCommit ?? null,
    workerCheckpoints: w ? w.runs : null,
    workerCheckpointMaxMs: w ? r1(w.maxMs) : null,
    workerFallbacks: w ? w.fallbacks : null,
    workerBusy: w ? w.busy : null,
    workerErrors: w ? w.errors : null,
    leftFiles: left,
  };
  const series = (result.windows.server as Array<ServerWindowLike & { loopP50Ms?: number }>)
    .filter((x) => x.phase === "measure")
    .map((x) => [x.loopP50Ms ?? 0, x.loopP99Ms, x.loopMaxMs, x.commits?.all.checkpoints ?? 0, x.commits?.byOperation.applyKillReward?.count ?? 0]);
  console.log(
    `[compare ${tag}] เข้า ${row.joined}/${step.bots} · loop p50 ${m.loopP50Ms} p99 ${m.loopP99Ms.median}/${m.loopP99Ms.worst} max ${m.loopMaxMs} ms · สะดุด ${m.stallWindows}/${m.windows}` +
      ` · tick p95 ${m.tickP95Ms.median}/${m.tickP95Ms.worst} ms · ${m.recvKBpsPerBot} KB/s ต่อบอท${numbers.atHomePct === undefined ? "" : ` · ไม่หลง ${numbers.atHomePct}% (จุดตัวเอง/ล้ม/เดินกลับ/หลง ${placesText(result.spread?.places)})`} · ckpt เกม ${row.gameCheckpoints} worker ${row.workerCheckpoints ?? "-"} · CPU เครื่อง ${cpuPct}%` +
      (stable.stable ? "" : ` · ยังไม่นิ่ง: ${stable.notes.join(", ")}`),
  );
  return { row, series, stable };
}

async function main(): Promise<void> {
  const matrix = opt("matrix", "");
  const plan = matrix
    ? matrixPlan(matrix.split(",").map(Number), opt("drive", "C"), opt("setups", "camp,farm").split(","), opt("near", "off,on").split(",").map((v) => {
        if (v !== "on" && v !== "off") throw new Error(`--near ต้องเป็น off,on: ${v}`);
        return v === "on";
      }))
    : parsePlan(opt("plan", "12:C:on,30:C:on,30:C:off"));
  const dry = args.includes("--dry");
  const port = Number(opt("port", "2913"));
  if (FORBIDDEN_PORTS.includes(port)) throw new Error(`พอร์ต ${port} ห้ามใช้ (เกมจริง เครื่องเจ้าของ หรือ tunnel)`);
  const repeat = Math.max(1, Number(opt("repeat", "1")));
  const minutes = Number(opt("minutes", "1"));
  const extend = Number(opt("extend", matrix ? "3" : "0"));
  const minFree = Number(opt("min-free-gb", "10"));
  const near = plan.some((p) => p.near && !nearSupported(serverRoot(p)));
  if (near) {
    const msg = "โค้ดนี้ยังไม่มีสวิตช์ UPCLASS_NEAR_MONSTERS (สาขาของทีม E ยังไม่รวม): รอบ near ไม่รัน";
    if (!dry) throw new Error(msg);
    console.log(`[dry] ⚠ ${msg}`);
  }
  if (plan.some((p) => p.area && !areaSupported(serverRoot(p)))) {
    const msg = "โค้ดนี้ยังไม่มีสวิตช์ UPCLASS_AREA_EVENTS (claude/near-players ของทีม E ยังไม่รวม): รอบ area ไม่รัน";
    if (!dry) throw new Error(msg);
    console.log(`[dry] ⚠ ${msg}`);
  }
  const dirs = new Map<string, string>();
  for (const drive of new Set(plan.map((p) => p.drive))) {
    const dir = path.resolve(opt(`dir-${drive}`, ""));
    if (!opt(`dir-${drive}`, "")) throw new Error(`ต้องบอก --dir-${drive} (โฟลเดอร์ทิ้งได้บนไดรฟ์ ${drive})`);
    // (G17.60) Linux ไม่มีตัวอักษรไดรฟ์: --drive เป็นแค่ชื่อรอบ ที่ว่างนับจากดิสก์ของเครื่อง
    const win = process.platform === "win32";
    if (win && dir[0]!.toUpperCase() !== drive) throw new Error(`--dir-${drive} ต้องอยู่บนไดรฟ์ ${drive}: ${dir}`);
    const low = dir.replace(/\\/g, "/").toLowerCase();
    if (FORBIDDEN_DIRS.some((f) => low.startsWith(f))) throw new Error(`โฟลเดอร์ของเกมจริง ห้ามใช้: ${dir}`);
    const free = freeGB(win ? `${drive}:/` : path.parse(dir).root);
    if (free < minFree) throw new Error(`ไดรฟ์ ${drive}: ว่าง ${free} GB น้อยกว่า ${minFree} GB: ไม่รัน`);
    if (dry) console.log(`[dry] ไดรฟ์ ${drive}: ว่าง ${free} GB · ไฟล์บันทึกทิ้งได้ใน ${dir} (ลบหลังแต่ละรอบ)`);
    else mkdirSync(dir, { recursive: true });
    dirs.set(drive, dir);
  }
  if (dry) {
    const url = `http://127.0.0.1:${port}`;
    let total = 0;
    for (const step of plan) {
      const tag = planTag(step);
      const sec = estimateSec(step, minutes);
      total += sec;
      const file = path.join(dirs.get(step.drive)!, `load-${tag}.sqlite`);
      const sw = mapSwitches(step);
      const on = Object.entries(sw).filter(([, v]) => v === "1").map(([k]) => k.replace("UPCLASS_", ""));
      console.log(`[dry] ${tag} · ~${Math.round(sec / 6) / 10} นาที · near ${step.near ? "on" : "off"} · สวิตช์แมพ ${on.length ? on.join(" ") : "ปิดหมด"}`);
      console.log(`      server: (cwd ${serverRoot(step)} · ${buildOf(step)}) node ${serverArgs(port, file, step).join(" ")}`);
      console.log(`      bots:   node ${botArgs(url, step, tag, file.replace(/\.sqlite$/, ".json"), minutes).join(" ")}`);
    }
    console.log(`[dry] ${plan.length} รอบ · ราว ${Math.round(total / 60)} นาที (ไม่รวมรอบวัดซ้ำ ${extend > minutes ? `${extend} นาที เมื่อไม่นิ่ง` : "ปิด"})`);
    return;
  }
  let code = "unknown";
  try {
    code = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  } catch {}
  const rows: Array<Record<string, any>> = [];
  const series: Record<string, number[][]> = {};
  const watch = opt("stop-if-online", "").replace(/\/$/, "");
  let stopped = "";
  const liveCheck = async (): Promise<boolean> => {
    if (!watch) return true;
    const live = await health(watch);
    if (!live) stopped = `อ่าน ${watch}/health ไม่ได้: หยุดก่อนรอบนี้`;
    else if (Number(live.players) > 0) stopped = `เกมจริงมีผู้เล่น ${live.players} คน: หยุดก่อนรอบนี้`;
    return !stopped;
  };
  // (G18.70) ระหว่างรอบ: มีผู้เล่นเข้าเกมจริง = หยุดทันที · อ่านไม่ได้ 3 ครั้งติด (30 วินาที) = หยุดด้วย (ยืนยันไม่ได้ว่าไม่มีคน)
  let misses = 0;
  const liveWatch = watch
    ? async (): Promise<string | undefined> => {
        const live = await health(watch);
        if (!live) return ++misses >= 3 ? `อ่าน ${watch}/health ไม่ได้ 3 ครั้งติดระหว่างรอบ: หยุดรอบนี้` : undefined;
        misses = 0;
        return Number(live.players) > 0 ? `เกมจริงมีผู้เล่น ${live.players} คนระหว่างรอบ: หยุดรอบนี้` : undefined;
      }
    : undefined;
  plan: for (let rep = 1; rep <= repeat; rep++) {
    for (const step of plan) {
      if (!(await liveCheck())) break plan;
      const tag = planTag(step, rep, repeat);
      let point = await runPoint(port, dirs.get(step.drive)!, step, tag, minutes, liveWatch);
      if (point.row.stopped) {
        stopped = String(point.row.stopped);
        rows.push(point.row);
        break plan;
      }
      if (point.stable && !point.stable.stable && extend > minutes) {
        await sleep(2000);
        if (!(await liveCheck())) {
          rows.push(point.row);
          break plan;
        }
        console.log(`[compare ${tag}] ไม่นิ่งใน ${minutes} นาที: วัดซ้ำ ${extend} นาที`);
        const first = point.row;
        point = await runPoint(port, dirs.get(step.drive)!, step, `${tag}-long`, extend, liveWatch);
        point.row.shortRun = { tag: first.tag, stable: first.stable, numbers: first.numbers };
        if (point.row.stopped) {
          stopped = String(point.row.stopped);
          rows.push(point.row);
          break plan;
        }
      }
      rows.push(point.row);
      if (point.series) series[point.row.tag] = point.series;
      if (point.row.error) console.log(`[compare ${tag}] ไม่มีผล`);
      await sleep(2000);
    }
  }
  if (stopped) console.log(`[compare] ${stopped} (วัดแล้ว ${rows.length} รอบ)`);
  console.log("\n| รอบ | บอท | ไดรฟ์ | worker | เข้า | loop p50 | p99 (มัธยฐาน/แย่สุด) | max | ช่วงสะดุด | ping p95 | tick p95 (มัธยฐาน/แย่สุด) | KB/s ต่อบอท | ckpt เกม (max ms) | ckpt worker (max ms) | CPU เครื่อง |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    if (r.error || r.stopped) {
      console.log(`| ${r.tag} | ${r.stopped ? `หยุด: ${String(r.stopped)}` : `ผิดพลาด: ${String(r.error).slice(0, 80)}`} |`);
      continue;
    }
    const m = r.measure as MeasureRow;
    console.log(
      `| ${r.tag} | ${r.bots} | ${r.drive}: | ${r.worker ? "เปิด" : "ปิด"} | ${r.joined}/${r.bots} | ${m.loopP50Ms} | ${m.loopP99Ms.median} / ${m.loopP99Ms.worst} | ${m.loopMaxMs} | ${m.stallWindows}/${m.windows} | ${m.pingP95Ms} | ${m.tickP95Ms.median} / ${m.tickP95Ms.worst} | ${m.recvKBpsPerBot} |` +
        ` ${r.gameCheckpoints} (${r.gameCheckpointMaxMs}) | ${r.workerCheckpoints ?? "-"} (${r.workerCheckpointMaxMs ?? "-"}) | ${r.systemCpuPct}% |`,
    );
  }
  // (G18.70) ตารางที่สอง: ตัวเลขตามเกณฑ์ LIMITS
  const up = Number(opt("upload-mbps", "0"));
  console.log(`\nเกณฑ์ (เสนอ): ${LIMITS.map((l) => l.label).join(" · ")} · ช่วงสะดุด 0 ที่ 30 คนลงไป 1 ต่อนาทีที่ 60 คน · ${up ? `รวม ≤ ${r1(uploadKBps(up) / 2)} KB/s` : `รวมเกิน ${TOTAL_KBPS_WATCH} KB/s = ต้องดู`}`);
  console.log("| รอบ | แมพ | ใกล้ | นาที | tick p50 / p95 / max ms | ห้องใช้เธรด | loop p99 / max ms | สะดุด | ping p95 | CPU เซิร์ฟเวอร์ | RSS MB | heap | KB/s ต่อบอท / รวม | มอนในสถานะต่อบอท | ล้มต่อนาทีต่อบอท | เวลา จุดตัวเอง / ล้ม / เดินกลับ / หลง % | นิ่ง | ผล |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    if (r.error || r.stopped) continue;
    const p = r.numbers as PointNumbers;
    const l = r.limits as { fails: string[]; warns: string[] };
    const verdict = l.fails.length ? `🔴 ${l.fails.join("; ")}` : l.warns.length ? `🟡 ${l.warns.join("; ")}` : "🟢";
    console.log(
      `| ${r.tag} | ${r.map ?? "meadow-01"} | ${r.near ? "on" : "off"} | ${r.minutes} | ${r.measure.tickP50Ms?.median ?? "-"} / ${r.measure.tickP95Ms.median} (${p.tickP95Ms}) / ${p.tickMaxMs} | ${p.threadSharePct}% | ${p.loopP99Ms} / ${p.loopMaxMs} | ${p.stallWindows} | ${p.pingP95Ms} |` +
        ` ${p.serverCpuPct}% | ${p.rssMB} | ${p.heapGrowthPct > 0 ? "+" : ""}${p.heapGrowthPct}% | ${p.kbpsPerBot} / ${p.kbpsTotal} | ${r.view ? `${r.view.monstersMin}–${r.view.monstersMax} (${r.view.monstersMedian})` : "-"} | ${p.deathsPerMinPerBot} | ${placesText(r.spread?.places)} | ${r.stable?.stable ? "นิ่ง" : `ไม่: ${(r.stable?.notes ?? []).join(", ")}`} | ${verdict} |`,
    );
  }
  const file = opt("out", "");
  if (file) {
    writeFileSync(
      file,
      `${JSON.stringify(
        {
          code,
          date: new Date().toISOString(),
          machine: { cpu: os.cpus()[0]?.model, cores: os.cpus().length, ramGB: r1(os.totalmem() / 2 ** 30), node: process.version },
          method:
            `per run: fresh load-server.mts (FULL, --commit-timing, --max 0, UPCLASS_CHECKPOINT_WORKER as listed) with a throwaway save in --dir-<drive>, deleted after; ` +
            `bots.mts warmup ${opt("warmup", "15 (45 with spread=on)")} s, measure ${minutes} min (rerun ${extend} min when the halves differ > 20%), tail ${opt("tail", "5")} s; ` +
            `town share per step (town=) or ${opt("town", "0.3")}; no map: map switches off; map=<id>: MAP_SWITCHES or the live set, bot level by map (G18.70); ` +
            `map=farm: field bots round-robin over ${FARM_MAPS.join(" ")}; map=a+b+c: field bots round-robin over those maps; spread=on: bots walk to their own grid spot first (G18.69); near = load-server --near (+ UPCLASS_NEAR_MONSTERS=1); ` +
            `auto=on: field bots hunt with the game's AUTO choice (tools/load/auto-bot.mts, G18.70); build=old: server code from --old-root (tools/load/old-build.mts), bots from this code`,
          ...(plan.some((p) => p.build === "old") ? { oldBuild: JSON.parse(readFileSync(path.join(serverRoot({ build: "old" }), "BUILD.json"), "utf8")) } : {}),
          limits: LIMITS,
          columns: { series: "[loopP50Ms, loopP99Ms, loopMaxMs, gameThreadCheckpoints, killRewardCommits] per 5 s measure window" },
          stopped: stopped || null,
          rows,
          series,
        },
        null,
        1,
      )}\n`,
    );
    console.log(`\n[compare] ผลเต็ม → ${file}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(String((e as Error)?.stack ?? e));
    process.exit(1);
  });
}
