import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { warriorGuardBuff, warriorSkillDamage, TRAITS, traitValue, type Trait } from "@upclass/shared/data/warrior.ts";

// V53 previews/skills/progression.mjs · เฉพาะคำอธิบาย ไม่ให้ค่าข้อเสนอมีผลต่อการเล่น
const proposals: Readonly<Record<string, readonly [string, string]>> = {
  storm: ["เพิ่มรัศมี 15%", "กวาดเพิ่มเป็น 4 ครั้ง"],
  quake: ["เพิ่มเวลาลดเกราะเป็น 6 วินาที", "ทำให้มอนทั่วไปชะงัก 1 วินาที"],
  edge: ["สายฟ้าชิ่งเพิ่ม 1 เป้าหมาย", "ใช้การโจมตีเพียง 2 ครั้ง"],
  heart: ["เมื่อ HP ต่ำกว่า 30% ได้เกราะ 10%", "เกราะทำงานเมื่อ HP ต่ำกว่า 45%"],
  valor: ["เพิ่มรัศมีบัฟ 25%", "เพิ่มระยะเวลาบัฟเป็น 15 วินาที"],
  thrust: ["เพิ่มระยะพุ่ง 20%", "โดนศัตรู 3 ตัวขึ้นไป คืน 4 MP"],
  sweep: ["เพิ่มมุมกวาด", "ทุก 3 ครั้ง ปล่อยคลื่นเสริม 80%"],
  cleave: ["ดาเมจเป้ารองเพิ่มเป็น 70%", "เป้าหมาย HP ต่ำกว่า 30% รับเพิ่ม 25%"],
  bash: ["ลดเกจเกราะเพิ่ม 25%", "ขัดท่าสำเร็จ คืน 5 MP"],
  guard: ["เพิ่มเวลาตั้งโล่", "ระหว่างตั้งโล่ วิ่งเร็วขึ้น 15%"],
  rally: ["มอนที่ถูกล่อเข้าหาเร็วขึ้น 20%", "ได้โล่ 5% ของ HP นาน 3 วิ"],
  steadfast: ["หลังหายเซ รับดาเมจลดลง 5% นาน 2 วิ", "เพิ่มอัตราลดดาเมจเป็น 10%"],
  riposte: ["เก็บโบนัสสวนกลับได้นานขึ้น 2 วิ", "ใช้โบนัสได้ 2 ครั้งถัดไป"],
  breather: ["เริ่มฟื้นตัวเร็วขึ้น 2 วิ", "ฟื้น MP 1% พร้อม HP"],
  pace: ["หลังลดโล่ วิ่งเร็วขึ้น 10% นาน 2 วิ", "วิ่งเร็วขึ้นนาน 4 วิ"],
  hunt: ["กำจัด 3 ตัวพร้อมกัน คืนเพิ่ม 2 MP", "ฟื้น HP 1% เมื่อได้โบนัสคืน MP"],
};

export interface Milestone {
  level: number;
  text: string;
  state: "active" | "planned" | "next" | "locked" | "preview";
}

function milestones(key: string, actual: number, planned: number): Milestone[] {
  const rows = proposals[key];
  if (!rows) return [];
  return rows.map((text, index) => {
    const level = index === 0 ? 5 : 10;
    // V108 แทนระยะเวลาโล่แบบเก่าใน V53 ส่วนโบนัสอื่นยังไม่มีผลในเซิร์ฟเวอร์
    if (key !== "guard" || level !== 5) return { level, text, state: "preview" };
    const guard = warriorGuardBuff(level);
    return {
      level, text: `DEF +${guard.defPct}% นาน ${guard.durationMs / 1000} วินาที`,
      state: actual >= level ? "active" : planned >= level ? "planned" : planned + 1 === level ? "next" : "locked",
    };
  });
}

export function skillDetails(id: string, actual: number, planned: number) {
  const def = SKILL_BY_ID.get(id);
  if (!def) return undefined;
  const move = def.inGame ? getMove(id) : undefined;
  const key = def.codexId as Trait;
  const trait = TRAITS[key];
  const guard = !!move?.guard;
  const taunt = move?.taunt;
  const label = trait ? trait[0] : def.codexId === "storm" ? "ดาเมจกายภาพต่อครั้ง" : guard ? "พลังป้องกันและระยะเวลา" :
    taunt ? "ระยะเวลาล่อศัตรู" : "ดาเมจกายภาพพื้นฐาน";
  const damage = (level: number) => warriorSkillDamage(id, level, move?.beats[0]?.damage ?? 0);
  const value = (level: number) => {
    if (level === 0) return "ยังไม่เรียน";
    if (trait) return `${traitValue(key, level)}${trait[3]}`;
    if (!move) return "—";
    if (guard) {
      const buff = warriorGuardBuff(level);
      return `+${buff.defPct}% · ${buff.durationMs / 1000} วิ`;
    }
    if (taunt) return `${taunt.durationMs / 1000} วินาที`;
    return String(damage(level));
  };
  const next = planned < def.maxRank ? planned + 1 : undefined;
  const columns = [{ kind: "actual", title: "ปัจจุบัน", rank: actual, value: value(actual) }];
  if (planned > actual) columns.push({ kind: "plan", title: "ในแผน", rank: planned, value: value(planned) });
  if (next !== undefined) columns.push({ kind: "next", title: "ถัดไป", rank: next, value: value(next) });
  let delta = "ระดับสูงสุด";
  if (next !== undefined) {
    if (!planned) delta = "เมื่อเรียนครั้งแรก";
    else if (value(planned) === value(next)) delta = "ค่าเดิม";
    else if (trait) delta = `+${trait[2]}${trait[3]}`;
    else if (guard) {
      const before = warriorGuardBuff(planned), after = warriorGuardBuff(next);
      const time = (after.durationMs - before.durationMs) / 1000;
      delta = `DEF +${after.defPct - before.defPct}%${time ? " · +" + time + " วิ" : ""}`;
    } else delta = `+${damage(next) - damage(planned)} หน่วย`;
  }
  return {
    label, columns, delta, bonuses: milestones(def.codexId, actual, planned),
  };
}
