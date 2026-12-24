import { warriorGuardBuff } from "./warrior.ts";
import type { MoveDef } from "./moves.ts";

// G4.14 · V47 B. Each cast gets its own move, never change the shared definitions.
export const BONUS_LEVELS = [5, 10] as const;
export function bonusTier(rank: number) {
  return rank >= BONUS_LEVELS[1] ? 2 : rank >= BONUS_LEVELS[0] ? 1 : 0;
}
export const WARRIOR_BONUS_RULES = {
  thrust: { distancePct: 20, contacts: 3, mp: 4 },
  sweep: { degrees: 190, interval: 3, wavePct: 80 },
  // (G3.9) ท่าดาบทุกท่าโดนตัวข้าง 70% แล้ว (data/group-combat.ts) · โบนัสระดับ 5 จึงขึ้นจาก 70 เป็น 90 ให้ยังมีผล
  cleave: { sidePct: 90, executeBelow: 30, executePct: 25 },
  storm: { radiusPct: 15, hits: 4 },
  edge: { extra: 1, interval: 2 },
  bash: { breakPct: 25, mp: 5 },
  guard: { speedPct: 15 },
  rally: { speedPct: 20, shieldPct: 5, seconds: 3 },
  quake: { seconds: 6, stunSec: 1 },
  riposte: { seconds: 7, attacks: 2 },
  pace: { speedPct: 10, seconds: 2, maxSeconds: 4 },
  steadfast: { reduction: 5, seconds: 2, maxReduction: 10 },
  heart: { below: 30, defPct: 10, maxBelow: 45 },
  breather: { delaySec: 3, mpPct: 1 },
  hunt: { kills: 3, mp: 2, hpPct: 1 },
  valor: { radiusPct: 25, seconds: 15 },
} as const;
const B = WARRIOR_BONUS_RULES;
const guard = warriorGuardBuff(BONUS_LEVELS[0]);
export const WARRIOR_BONUSES: Readonly<Record<string, readonly [string, string]>> = {
  thrust: [`ระยะพุ่ง +${B.thrust.distancePct}%`, `โดน ${B.thrust.contacts} ตัวขึ้นไป คืน ${B.thrust.mp} MP`],
  sweep: [`กวาดกว้างขึ้นเป็น ${B.sweep.degrees}°`, `ทุก ${B.sweep.interval} ครั้ง ส่งคลื่นซ้ำ ${B.sweep.wavePct}%`],
  cleave: [`ดาเมจเป้ารองเพิ่มเป็น ${B.cleave.sidePct}%`, `ศัตรู HP ต่ำกว่า ${B.cleave.executeBelow}% โดนแรงขึ้น ${B.cleave.executePct}%`],
  storm: [`เพิ่มรัศมี ${B.storm.radiusPct}%`, `กวาดเพิ่มเป็น ${B.storm.hits} ครั้ง`],
  edge: [`สายฟ้าชิ่งได้อีก ${B.edge.extra} เป้าหมาย`, `ชิ่งทุก ${B.edge.interval} ครั้งที่ตีโดน`],
  bash: [`ทำลายเกจเกราะเพิ่ม ${B.bash.breakPct}%`, `ขัดท่าสำเร็จ คืน ${B.bash.mp} MP ต่อการใช้`],
  guard: [`DEF +${guard.defPct}% นาน ${guard.durationMs / 1000} วินาที`, `วิ่งเร็วขึ้น ${B.guard.speedPct}% ขณะตั้งโล่`],
  rally: [`ศัตรูที่ถูกล่อเข้าหาเร็วขึ้น ${B.rally.speedPct}%`, `รับโล่ ${B.rally.shieldPct}% ของ HP สูงสุด นาน ${B.rally.seconds} วิ`],
  quake: [`เพิ่มเวลาลดเกราะเป็น ${B.quake.seconds} วิ`, `มอนทั่วไปชะงัก ${B.quake.stunSec} วิ`],
  riposte: [`เก็บจังหวะสวนได้นาน ${B.riposte.seconds} วิ`, `สวนกลับได้ ${B.riposte.attacks} ครั้งต่อการขัดท่า`],
  pace: [`หมดบัฟตั้งโล่ วิ่งเร็วขึ้น ${B.pace.speedPct}% นาน ${B.pace.seconds} วิ`, `เพิ่มเวลาวิ่งเร็วเป็น ${B.pace.maxSeconds} วิ`],
  steadfast: [`หมดบัฟตั้งโล่ ลดดาเมจ ${B.steadfast.reduction}% นาน ${B.steadfast.seconds} วิ`, `เพิ่มการลดดาเมจหลังตั้งโล่เป็น ${B.steadfast.maxReduction}%`],
  heart: [`HP ต่ำกว่า ${B.heart.below}% ได้ DEF +${B.heart.defPct}%`, `เริ่มได้ DEF เมื่อ HP ต่ำกว่า ${B.heart.maxBelow}%`],
  breather: [`เริ่มฟื้นหลังพัก ${B.breather.delaySec} วิ`, `ฟื้น MP ${B.breather.mpPct}% พร้อม HP`],
  hunt: [`ล้ม ${B.hunt.kills} ตัวในท่าเดียว คืนเพิ่ม ${B.hunt.mp} MP`, `เมื่อได้โบนัสนี้ ฟื้น HP ${B.hunt.hpPct}%`],
  valor: [`เพิ่มรัศมีบัฟ ${B.valor.radiusPct}%`, `เพิ่มระยะเวลาบัฟเป็น ${B.valor.seconds} วิ`],
};

export function bonusMove(move: MoveDef, rank: number, wave = false): MoveDef {
  const tier = bonusTier(rank);
  if (!tier) return move;
  const first = move.beats[0]!;
  switch (move.moveId) {
    case "warrior.thrust":
      return { ...move, beats: [{ ...first, reach: first.reach * (1 + B.thrust.distancePct / 100) }] };
    case "warrior.skill1": {
      const beats = tier === 2 && wave
        ? [first, { ...first, atMs: first.atMs + 155, push: 0, reach: first.reach + 80, lunge: 0 }]
        : move.beats;
      return { ...move, spread: B.sweep.degrees * Math.PI / 180, beats };
    }
    case "warrior.cleave":
      return { ...move, beats: [{ ...first, sideFactor: B.cleave.sidePct / 100 }] };
    case "warrior.storm": {
      const radius = move.radius! * (1 + B.storm.radiusPct / 100);
      const beats = move.beats.map(b => ({ ...b, reach: radius }));
      if (tier === 2 && beats.length < B.storm.hits) beats.push({ ...beats[0]!, swingAtMs: 1141, atMs: 1274 });
      return { ...move, radius, beats };
    }
    case "warrior.valor": {
      const radius = move.radius! * (1 + B.valor.radiusPct / 100);
      return { ...move, radius, beats: [{ ...first, reach: radius }] };
    }
    default: return move;
  }
}

export function guardSpeed(now: number, guardUntil: number, paceUntil: number, guardRank: number) {
  if (guardUntil > now) return bonusTier(guardRank) === 2 ? 1 + B.guard.speedPct / 100 : 1;
  return paceUntil > now ? 1 + B.pace.speedPct / 100 : 1;
}
