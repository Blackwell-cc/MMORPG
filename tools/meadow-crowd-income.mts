// (G6.76 แชมป์ ทีม H 23 ธ.ค. 2026) ประมาณ EXP และของต่อชั่วโมงในทุ่งใบอ่อน ก่อน (32 จุด เกิดใหม่ 8 วิ) เทียบหลัง (จุดเพิ่ม เกิดใหม่ 4 วิ)
// การคำนวณ ไม่ใช่การวัดจากผู้เล่นจริง · ค่ามอน (HP โล่ EXP ตารางของ) ตัวเดียวกับเซิร์ฟเวอร์ · ไม่สุ่ม ผลเดิมทุกครั้ง
//
//   node --import tsx tools/meadow-crowd-income.mts [--players 1] [--minutes 60] [--loose]
//   --loose (G6.100) = เทียบฝูงอย่างเดียวกับฝูง + ตัวเดี่ยวและคู่ (ค่าเริ่ม = 32 จุดเดิมกับฝูง)
//   --group (G6.100) = คิดตีหมู่ (G3.9): ตัวหลักโดนเต็ม ตัวข้างในระยะ GROUP_REACH โดน 70% รวมไม่เกิน 5 ตัว ฆ่าหมดกลุ่มแล้วค่อยเดินต่อ
//     และความเร็วตีของ Novice ปัจจุบัน 2.42 ครั้ง/วิ (G6.88) · เลเวลห่างหัก EXP ตาม levelGapPct · ใช้ตัวเลขนี้เทียบเป้า Lv 10 ใน 15–20 นาที
//     (ค่าเดิมคิดทีละตัว 3.23 ครั้ง/วิ ใช้เทียบก่อน-หลังเท่านั้น)
//
// แบบผู้เล่น (สมมติ บอกไว้ในผลทุกครั้ง):
//   ตีปกติแบบ Warrior ไม่ใช้สกิล ไม่ลงแต้ม: ดาเมจต่อครั้ง 27 + 1.5 × (Lv − 1) · 3.5 ครั้งต่อวินาที (จาก tools/warrior-stats-table.mts)
//   โล่นับรวมกับ HP · ต่อตัวเสียเวลาเพิ่ม 1 วินาที (เข้าระยะ เก็บของ) · เดิน 220 px/วิ × 1.25 (อ้อมต้นไม้ หิน น้ำ)
//   ล่ามอนเลเวล Lv−1 ถึง Lv+1 · เลือกตัวถัดไปที่ได้ EXP ต่อวินาทีมากสุด (เดิน รอเกิดใหม่ ตี) · หลายคน = แย่งกัน คนที่ตัดสินใจก่อนได้ตัวนั้น
//   เริ่มที่จุดโผล่ประตูหมู่บ้าน · อัปเลเวลตาม EXP_TO_NEXT
import { MAIN_QUEST_SITES } from "../packages/shared/src/data/main-quests.ts";
import { MEADOW_CROWD_RESPAWN_MS, MEADOW_LOOSE_SITES, MEADOW_PACK_SITES, meadowSiteDef, meadowStart, type MeadowSite } from "../packages/shared/src/data/meadow-crowd.ts";
import { GROUP_HITS } from "../packages/shared/src/data/group-combat.ts";
import { dropOdds } from "../packages/shared/src/rules/combat.ts";
import { EXP_TO_NEXT, levelGapPct } from "../packages/shared/src/data/progression.ts";
import { PLAYER } from "../packages/shared/src/data/player.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const PLAYERS = Number(opt("players", "1"));
const MINUTES = Number(opt("minutes", "60"));

// (G4.27) คอมโบ 3 ดาบของ Novice เฉลี่ย 26 × พลังโจมตี ÷ 10 × คริติคอลเฉลี่ย 1.025 · ลงแต้ม 2 ใน 3 ที่ STR
const HIT = (lv: number) => 26 * 1.025 * (10 + (lv - 1) + 2 * (lv - 1)) / 10;
const GROUP = args.includes("--group");
const HITS_PER_S = GROUP ? 2.42 : 3.23;
/** (G6.100) ตัวข้างที่โดนตีหมู่: บ้านห่างตัวหลักไม่เกินนี้ (ตัวที่โดนตีวิ่งเข้าหาผู้เล่นและอยู่ในวงดาบ) */
const GROUP_REACH = 150;
const OVERHEAD_S = 1;
const SPEED = PLAYER.walkSpeed / 1.25;

interface Mon {
  site: MeadowSite;
  hp: number;
  exp: number;
  items: number;
  respawnS: number;
  readyAt: number;
}

function monsters(sites: readonly MeadowSite[], respawnMs?: number): Mon[] {
  return sites.map((site) => {
    const def = meadowSiteDef(site, respawnMs);
    // ได้ของ 1 ชิ้นต่อตัวเมื่อติดอย่างน้อยหนึ่งแถว (rollDrops G6.46)
    const items = [...dropOdds(def.drops, def.level).values()].reduce((n, p) => n + p, 0);
    return { site, hp: def.maxHp + (def.shield?.max ?? 0), exp: def.exp, items, respawnS: def.respawnMs / 1000, readyAt: 0 };
  });
}

interface Hunter {
  lv: number;
  exp: number;
  x: number;
  y: number;
  freeAt: number;
  kills: number;
  gained: number;
  items: number;
  reached: Record<number, number>;
}

const groupExp = (m: Mon, lv: number) => (m.exp * levelGapPct(lv, m.site.level)) / 100;

/** (G6.100 --group) ฆ่าตัวหลัก m และตัวข้างที่เกิดแล้วในวงดาบจนหมด: วินาทีที่ตี (ไม่รวมเดิน) และตัวที่ตาย */
function groupKill(m: Mon, near: readonly Mon[], at: number, lv: number): { s: number; mons: Mon[] } {
  const mons = [m, ...near.filter((o) => o.readyAt <= at)].slice(0, GROUP_HITS.melee.maxTargets);
  const left = mons.map((o) => o.hp);
  let hits = 0;
  for (let i = 0; i < mons.length; i++) {
    const n = Math.max(0, Math.ceil(left[i]! / HIT(lv)));
    hits += n;
    for (let j = i + 1; j < mons.length; j++) left[j]! -= n * HIT(lv) * (GROUP_HITS.melee.sidePct / 100);
  }
  return { s: hits / HITS_PER_S + OVERHEAD_S * mons.length, mons };
}

/** ผู้เล่นหลายคนเริ่มพร้อมกัน เลเวลเริ่ม startLv · fixedLv = ไม่อัปเลเวล (วัดรายเลเวล) */
function run(mons: Mon[], startLv: number, seconds: number, fixedLv: boolean) {
  for (const m of mons) m.readyAt = 0;
  const gap = (a: Mon, b: Mon) => Math.hypot(a.site.x - b.site.x, a.site.y - b.site.y);
  const near = new Map(GROUP ? mons.map((m) => [m, mons.filter((o) => o !== m && gap(o, m) <= GROUP_REACH).sort((a, b) => gap(a, m) - gap(b, m))]) : []);
  const start = meadowStart();
  const hunters: Hunter[] = Array.from({ length: PLAYERS }, () => ({ lv: startLv, exp: 0, x: start.x, y: start.y, freeAt: 0, kills: 0, gained: 0, items: 0, reached: { [startLv]: 0 } }));
  for (;;) {
    const h = hunters.reduce((a, b) => (b.freeAt < a.freeAt ? b : a));
    if (h.freeAt >= seconds) break;
    // ตัวถัดไปที่ได้ EXP ต่อวินาทีมากที่สุด (นับเวลาเดิน รอเกิด และตี)
    let best: Mon | undefined;
    let bestDone = Infinity;
    let bestRate = -1;
    let bestMons: Mon[] = [];
    for (const m of mons) {
      if (Math.abs(m.site.level - h.lv) > 1) continue;
      const arrive = h.freeAt + Math.hypot(m.site.x - h.x, m.site.y - h.y) / SPEED;
      if (GROUP) {
        const at = Math.max(arrive, m.readyAt);
        const g = groupKill(m, near.get(m)!, at, h.lv);
        const rate = g.mons.reduce((t, o) => t + groupExp(o, h.lv), 0) / (at + g.s - h.freeAt);
        if (rate > bestRate) [best, bestDone, bestRate, bestMons] = [m, at + g.s, rate, g.mons];
        continue;
      }
      const end = Math.max(arrive, m.readyAt) + Math.ceil(m.hp / HIT(h.lv)) / HITS_PER_S + OVERHEAD_S;
      const rate = m.exp / (end - h.freeAt);
      if (rate > bestRate) [best, bestDone, bestRate] = [m, end, rate];
    }
    if (!best) {
      h.freeAt = seconds;
      continue;
    }
    const done = bestDone;
    // คนอื่นเลือกตัวนี้ได้อีกเมื่อเกิดใหม่หลังตัวนี้ตาย (คนที่ตัดสินใจก่อนได้ก่อน)
    const killed = GROUP ? bestMons : [best];
    for (const m of killed) m.readyAt = done + m.respawnS;
    h.freeAt = done;
    [h.x, h.y] = [best.site.x, best.site.y];
    if (done > seconds) break;
    const lv = h.lv;
    for (const m of killed) {
      const exp = GROUP ? groupExp(m, lv) : m.exp;
      h.kills++;
      h.gained += exp;
      h.items += m.items;
      h.exp += exp;
    }
    while (!fixedLv && h.lv <= EXP_TO_NEXT.length && h.exp >= EXP_TO_NEXT[h.lv - 1]!) {
      h.exp -= EXP_TO_NEXT[h.lv - 1]!;
      h.lv++;
      h.reached[h.lv] = done;
    }
  }
  return hunters;
}

// (G6.100) --loose: ก่อน = ฝูง (G6.92) · หลัง = ฝูง + ตัวเดี่ยวและคู่ระหว่างฝูง (field-loose-data.ts)
const LOOSE = args.includes("--loose");
const before = LOOSE ? monsters(MEADOW_PACK_SITES, MEADOW_CROWD_RESPAWN_MS) : monsters(MAIN_QUEST_SITES);
// (G6.92) ตำแหน่งจริงในกลุ่ม (32 จุดเควสย้ายเข้ากลุ่ม)
const after = monsters(LOOSE ? [...MEADOW_PACK_SITES, ...MEADOW_LOOSE_SITES] : MEADOW_PACK_SITES, MEADOW_CROWD_RESPAWN_MS);
const per = (v: number) => Math.round((v / MINUTES) * 60);
console.log(`ผู้เล่น ${PLAYERS} คน · ช่วงละ ${MINUTES} นาที · ก่อน ${before.length} ตัว เกิดใหม่ ${LOOSE ? MEADOW_CROWD_RESPAWN_MS / 1000 : 8} วิ · หลัง ${after.length} ตัว เกิดใหม่ ${MEADOW_CROWD_RESPAWN_MS / 1000} วิ`);
console.log("| Lv | ตัวที่ล่าได้ (Lv±1) ก่อน → หลัง | ตัว/ชม. ก่อน → หลัง | EXP/ชม. ก่อน → หลัง | ของ/ชม. ก่อน → หลัง | เพิ่ม |");
console.log("|---|---|---|---|---|---|");
for (let lv = 1; lv <= 10; lv++) {
  const b = run(before, lv, MINUTES * 60, true);
  const a = run(after, lv, MINUTES * 60, true);
  const avg = (hs: Hunter[], k: "kills" | "gained" | "items") => hs.reduce((s, h) => s + h[k], 0) / hs.length;
  const nb = before.filter((m) => Math.abs(m.site.level - lv) <= 1).length;
  const na = after.filter((m) => Math.abs(m.site.level - lv) <= 1).length;
  const eb = avg(b, "gained");
  const ea = avg(a, "gained");
  console.log(`| ${lv} | ${nb} → ${na} | ${per(avg(b, "kills"))} → ${per(avg(a, "kills"))} | ${per(eb)} → ${per(ea)} | ${per(avg(b, "items"))} → ${per(avg(a, "items"))} | ${eb ? `×${(ea / eb).toFixed(2)}` : "-"} |`);
}
const climbB = run(before, 1, 6 * 3600, false);
const climbA = run(after, 1, 6 * 3600, false);
const mins = (hs: Hunter[], lv: number) => {
  const t = hs.map((h) => h.reached[lv]).filter((v): v is number => v !== undefined);
  return t.length === hs.length ? Math.round(t.reduce((s, v) => s + v, 0) / t.length / 60) : NaN;
};
console.log(`\nเวลาจาก Lv 1 (นาที เฉลี่ยต่อคน): ${[2, 3, 4, 5, 6, 7, 8, 9, 10].map((lv) => `Lv${lv} ${mins(climbB, lv)} → ${mins(climbA, lv)}`).join(" · ")}`);
