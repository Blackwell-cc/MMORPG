// (G12.18) ตัวเลขก่อน/หลัง: ข้อความเดินต่อวินาที ทางเดิน เวลาถึง และส่วนแก้ตำแหน่ง ทุกทิศ 0–45° (ทิศอื่นสมมาตร)
// node --import tsx tools/steady-walk/report.mts [--json out.json]
import { writeFileSync } from "node:fs";
import { GAME_RULES } from "../../packages/client/src/config/tuning.ts";
import { simulateWalk, type WalkSimResult } from "../../packages/client/test/walk-sim.ts";

const args = process.argv.slice(2);
const jsonAt = args.indexOf("--json");
const LEGACY = args.includes("--legacy");
const step = Number(args[args.indexOf("--step") + 1] ?? 0.5) || 0.5;
const rows: Array<Record<string, unknown>> = [];
const r1 = (v: number) => Math.round(v * 10) / 10;
const pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))]!;

for (const fps of [60, 144, 240]) {
  for (const pingMs of [0, 100, 300]) {
    for (const distance of [300, 1200]) {
      const res: WalkSimResult[] = [];
      for (let deg = 0; deg <= 45 + 1e-9; deg += step) res.push(simulateWalk({ fps, bearingDeg: deg, distance, pingMs, tickPhaseMs: 17 + (deg * 7) % 33, legacy: LEGACY }));
      const ideal = (distance / GAME_RULES.walkSpeed) * 1000;
      const row = {
        fps, pingMs, distance,
        perSecMean: r1(res.reduce((s, r) => s + r.perSec, 0) / res.length),
        perSecMax: r1(Math.max(...res.map((r) => r.perSec))),
        over20: `${r1((res.filter((r) => r.perSec > 20).length / res.length) * 100)}%`,
        maxInOneSec: Math.max(...res.map((r) => r.maxInOneSec)),
        pathRatioMean: Math.round((res.reduce((s, r) => s + r.pathPx, 0) / res.length / distance) * 1000) / 1000,
        pathRatioMax: Math.round((Math.max(...res.map((r) => r.pathPx)) / distance) * 1000) / 1000,
        arriveVsIdealMean: Math.round((res.reduce((s, r) => s + r.arriveMs, 0) / res.length / ideal) * 1000) / 1000,
        arriveVsIdealMax: Math.round((Math.max(...res.map((r) => r.arriveMs)) / ideal) * 1000) / 1000,
        endPxMax: r1(Math.max(...res.map((r) => r.endPx))),
        serverEndPxMax: r1(Math.max(...res.map((r) => r.serverEndPx))),
        maxErrPx: r1(Math.max(...res.map((r) => r.maxErrPx))),
        p95ErrPx: r1(pct(res.map((r) => r.maxErrPx), 0.95)),
        maxNudgePx: r1(Math.max(...res.map((r) => r.maxNudgePx))),
        notArrived: res.filter((r) => r.stop !== "arrived").length,
        mismatchFrames: Math.max(...res.map((r) => r.mismatchFrames)),
      };
      rows.push(row);
    }
  }
}
console.table(rows);
const stalls: Array<Record<string, unknown>> = [];
for (const fps of [60, 144, 240]) {
  const res: WalkSimResult[] = [];
  for (let deg = 0; deg <= 45 + 1e-9; deg += 1) res.push(simulateWalk({ fps, bearingDeg: deg, distance: 1500, pingMs: 100, stallAtMs: 1500, stallMs: 1200, legacy: LEGACY }));
  stalls.push({ fps, stallMs: 1200, burstMax: Math.max(...res.map((r) => r.maxPerTick)), burstMean: r1(res.reduce((s, r) => s + r.maxPerTick, 0) / res.length), maxErrPx: r1(Math.max(...res.map((r) => r.maxErrPx))), notArrived: res.filter((r) => r.stop !== "arrived").length });
}
console.table(stalls);
if (jsonAt >= 0) writeFileSync(args[jsonAt + 1]!, JSON.stringify({ rows, stalls }, null, 1));
// กรณีแย่สุด (H): เลี้ยวด้วย eightWay ดิบทุกเฟรม ทิศสลับทุกเฟรมได้ · ดูว่าการจำกัดจังหวะละข้อความกันได้จริง
const raw: Array<Record<string, unknown>> = [];
for (const fps of [60, 144, 240]) {
  for (const pingMs of [0, 100, 300]) {
    const res: WalkSimResult[] = [];
    for (let deg = 0; deg <= 45 + 1e-9; deg += step) res.push(simulateWalk({ fps, bearingDeg: deg, distance: 1200, pingMs, tickPhaseMs: 17 + (deg * 7) % 33, legacy: LEGACY, rawSteer: true }));
    raw.push({ fps, pingMs, perSecMean: r1(res.reduce((s, r) => s + r.perSec, 0) / res.length), perSecMax: r1(Math.max(...res.map((r) => r.perSec))), over20: `${r1((res.filter((r) => r.perSec > 20).length / res.length) * 100)}%`, maxInOneSec: Math.max(...res.map((r) => r.maxInOneSec)),
      pathRatioMean: Math.round((res.reduce((s, r) => s + r.pathPx, 0) / res.length / 1200) * 1000) / 1000, arriveVsIdealMax: Math.round((Math.max(...res.map((r) => r.arriveMs)) / ((1200 / GAME_RULES.walkSpeed) * 1000)) * 1000) / 1000,
      maxErrPx: r1(Math.max(...res.map((r) => r.maxErrPx))), p95ErrPx: r1(pct(res.map((r) => r.maxErrPx), 0.95)), maxNudgePx: r1(Math.max(...res.map((r) => r.maxNudgePx))), notArrived: res.filter((r) => r.stop !== "arrived").length });
  }
}
console.log("raw eightWay every frame (worst case):");
console.table(raw);
const rawStall: Array<Record<string, unknown>> = [];
for (const fps of [60, 144, 240]) {
  const res: WalkSimResult[] = [];
  for (let deg = 0; deg <= 45 + 1e-9; deg += 1) res.push(simulateWalk({ fps, bearingDeg: deg, distance: 1500, pingMs: 100, stallAtMs: 1500, stallMs: 1200, legacy: LEGACY, rawSteer: true }));
  rawStall.push({ fps, stallMs: 1200, burstMax: Math.max(...res.map((r) => r.maxPerTick)), burstMean: r1(res.reduce((s, r) => s + r.maxPerTick, 0) / res.length) });
}
console.table(rawStall);
if (jsonAt >= 0) writeFileSync(args[jsonAt + 1]!.replace(/\.json$/, "-raw.json"), JSON.stringify({ raw, rawStall }, null, 1));
