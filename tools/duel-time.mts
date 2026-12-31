// (G11.98 G11.49 แชมป์ 31 ธ.ค. 2026) วัดเวลาจบประลองทุกคู่อาชีพ Lv 10 20 30 40 50
//   node --import tsx tools/duel-time.mts [--old] [--build spread|focus|both] [--seeds 5] [--detail] [--mult 0.12] [--cap 0.2] [--heal 0.12] [--round 60]
// โค้ดต่อสู้จริงของเซิร์ฟเวอร์ (packages/server/test/social/duel-bench.ts) ไม่เปิดพอร์ต ไม่มีเซฟ
// สมมติ: ชุดดรอปตามเลเวล ไม่ตีบวก ไม่มีออปชัน · แต้มค่าหลัก 2 ส่วน VIT 1 ส่วน · ทั้งคู่ใช้สกิลทันทีที่พร้อม ไม่หลบ ไม่ถอย
//   (คนเล่นจริงกดช้ากว่าและหลบได้ เวลาจริงจึงยาวกว่านี้) · --old = กติกาก่อนแก้: ×0.4 เพดาน 35% ต่อครั้งที่โดน การรักษาไม่ลด
import { SPAR } from "../packages/shared/src/sparring.ts";
import { DuelSeat, finishSpar } from "../packages/server/src/social/sparring.ts";
import { duel, heroAt, LEVELS, JOBS, median, type Build } from "../packages/server/test/social/duel-sim.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1]!; };
const old = args.includes("--old");
const rules = SPAR as { pvpMultiplier: number; actionCap: number; round: number };
rules.pvpMultiplier = Number(opt("mult", old ? "0.4" : String(SPAR.pvpMultiplier)));
rules.actionCap = Number(opt("cap", String(SPAR.actionCap)));
rules.round = Number(opt("round", String(SPAR.round / 1000))) * 1000;
if (old) {
  DuelSeat.prototype.hit = function (damage, now) {
    if (!this.ready(now) || damage <= 0) return 0;
    const f = this.self, dealt = Math.min(f.hp - 1, Math.max(1, Math.round(damage * 0.4)), Math.max(1, Math.floor(f.maxHp * 0.35)));
    f.hp -= dealt;
    if (f.hp <= 1) finishSpar(this.state, this.side === 0 ? 1 : 0, "ko", now);
    return dealt;
  };
}
const healRate = Number(opt("heal", old ? "1" : "0"));
if (healRate) DuelSeat.prototype.heal = function (amount, now) {
  if (!this.ready(now) || amount <= 0) return 0;
  const f = this.self, gained = Math.min(f.maxHp - f.hp, Math.max(1, Math.round(amount * healRate)));
  f.hp += gained;
  return gained;
};

const seeds = Number(opt("seeds", "5"));
const builds = (opt("build", "both") === "both" ? ["spread", "focus"] : [opt("build", "both")]) as Build[];
const all: number[] = [];
let shortest = { s: Infinity, label: "" }, timeouts = 0, fights = 0;
for (const level of LEVELS) {
  const jobs = JOBS.filter((j) => j !== "novice" || level === 10);
  const rows: string[] = [], medians: number[] = [], wins = new Map<string, [number, number]>();
  let capped = 0, n = 0;
  jobs.forEach((a, i) => jobs.slice(i).forEach((b) => {
    const times: number[] = [];
    let won = 0;
    for (const build of builds) for (let seed = 1; seed <= seeds; seed++) {
      const r = duel(heroAt(a, level, build), heroAt(b, level, build), seed);
      times.push(r.seconds); n++; fights++;
      if (r.by === "time") { capped++; timeouts++; }
      if (r.winner === 0) won++;
      if (r.seconds < shortest.s) shortest = { s: r.seconds, label: `${a}-${b} Lv ${level} ${build} seed ${seed}` };
    }
    const m = median(times);
    medians.push(m); all.push(m);
    if (a !== b) { const total = builds.length * seeds; for (const [job, w] of [[a, won], [b, total - won]] as const) { const x = wins.get(job) ?? [0, 0]; wins.set(job, [x[0] + w, x[1] + total]); } }
    rows.push(`  ${a}-${b}: ${m.toFixed(1)} s (${Math.min(...times).toFixed(1)}–${Math.max(...times).toFixed(1)}) ${a} ชนะ ${won}/${times.length}`);
  }));
  console.log(`Lv ${level}: กลาง ${median(medians).toFixed(1)} s · เร็วสุด ${Math.min(...medians).toFixed(1)} · ช้าสุด ${Math.max(...medians).toFixed(1)} · หมดเวลา ${capped}/${n} · ชนะ ${[...wins].map(([j, [w, t]]) => `${j} ${Math.round(w / t * 100)}%`).join(" ")}`);
  if (args.includes("--detail")) console.log(rows.join("\n"));
}
console.log(`รวม: กลาง ${median(all).toFixed(1)} s · ครั้งที่สั้นสุด ${shortest.s.toFixed(1)} s (${shortest.label}) · หมดเวลา ${timeouts}/${fights}`);
