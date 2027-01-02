import { basicCycle, basicPower, dodgePct, openingFactor, type OpeningClass } from "@upclass/shared/rules/class-opening.ts";
import { progressionCombat } from "@upclass/shared/rules/derived-stats.ts";
import { WARRIOR_COMBAT } from "@upclass/shared/data/warrior.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { CLASS_PROFILES, NOVICE } from "@upclass/shared/data/novice.ts";
import { CLERIC_STATS, wardCapPct } from "@upclass/shared/rules/cleric-stats.ts";
import { ASSASSIN_BASIC } from "@upclass/shared/data/moves.ts";
import { noviceClassOf, novicePenetration } from "@upclass/shared/rules/novice.ts";
import type { StatBlock } from "@upclass/shared";
import { currentCapacity as bagCapacity } from "../logic/bag-room.ts";
import type { StatPlan } from "../logic/stat-plan.ts";
import { combatAfter, type PreviewSource } from "../logic/stat-preview.ts";
import { noviceLive } from "../logic/novice-live.ts";
import { atkHint, hpRegenText, MAGIC_PENETRATION_BY } from "../logic/combat-stats-view.ts";
import { tapWords } from "../logic/touch-text.ts";

const label = {warrior:"Warrior", mage:"Mage", archer:"Archer"};
/** ชื่ออาชีพบนหัวกล่อง · Novice ใช้ท่าดาบของ Warrior (role) แต่ยังไม่ใช่ Warrior */
export function detailTitle(source: Pick<PreviewSource, "jobId" | "level" | "combat">, role: OpeningClass): string {
  const job = source.combat.profile === "novice" ? noviceClassOf(source.jobId) : role;
  return (job === "novice" ? "Novice" : job === "soul-binder" ? "Soul Binder" : job === "assassin" ? "Assassin" : job === "cleric" ? "Cleric" : label[role]) + "  ·  Lv." + source.level;
}
/** [ชื่อ, ค่า, ค่าหลังจัดแต้ม?, คำอธิบายบรรทัดเดียว?] · ค่า "" = หัวข้อ */
export type DetailRow = [string, string, string?, string?];
// (G4.29 · แชมป์ ทีม G 23 ธ.ค.) ค่าใหม่ของทาง Novice: บอกว่าแต้มไหนเพิ่ม และค่าไหนยังไม่มีผลในเกม (logic/novice-live.ts)
const NOT_YET = "ยังไม่มีผลในเกม";
const by = (stat: string, per: number, cap: string) => `${stat} +1 → +${per}% (สูงสุด ${cap})`;

/** แถวของกล่องรายละเอียด (แยกจากการวาด เพื่อทดสอบได้) */
export function detailRows(source: PreviewSource, add: StatPlan, role: OpeningClass, maxMp: number, gearStats?: StatBlock): { rows: DetailRow[]; footer: string } {
  const c = source.combat;
  const stats = {...source.stats};
  for (const id of STAT_IDS) stats[id] += add[id];
  const novice = c.profile === "novice";
  const next = c.progression ? progressionCombat({...source, stats},c.progression) : novice ? combatAfter(source, add) : c;
  // (G4.40) Assassin เดิมแสดงรอบดาบของ Warrior · มีดคู่ฟัน 3 ครั้งต่อหนึ่งท่า
  const knife = novice && noviceClassOf(source.jobId) === "assassin";
  const cycle = knife ? { moves: [ASSASSIN_BASIC], period: ASSASSIN_BASIC.durationMs, perSecond: ASSASSIN_BASIC.beats.length * 1000 / ASSASSIN_BASIC.durationMs } : basicCycle(role);
  const mage = role === "mage";
  // (G5.129) Cleric ใช้ไม้เท้าท่าเดียวกับ Mage แต่ INT เพิ่มฮีลด้วย VIT เพิ่มโล่ และ DEX เร่งสกิลของ Cleric
  const cleric = novice && noviceClassOf(source.jobId) === "cleric";
  const first = cycle.moves[0]!.beats[0]!;
  const rows: DetailRow[] = [];
  const line = (key: string, a: number, b = a, unit = "", note?: string) => {
    rows.push([key, a + unit, b !== a ? b + unit : undefined, note]);
  };
  // ค่าร้อยละของทาง Novice: ทศนิยม 1 ตำแหน่งเหมือนเซิร์ฟเวอร์
  const pct = (key: string, a: number | undefined, b: number | undefined, note: string) => {
    if (a !== undefined) line(key, a, b ?? a, "%", note);
  };
  if (novice) return noviceRows();
  rows.push(["การโจมตีปกติ", ""]);
  line(mage ? "พลังโจมตีเวท" : "พลังโจมตี",mage ? c.matk : c.atk,mage ? next.matk : next.atk);
  if (c.openingClass) {
    const hits = (v: typeof c) => cycle.moves.map(move=>Math.round(basicPower(role,move.moveId,move.beats[0]!.damage)*openingFactor(role,source.level,v))).join(" / ");
    rows.push([role==="warrior" ? "ดาเมจ 3 จังหวะ" : "ดาเมจต่อครั้ง",hits(c),hits(c)!==hits(next)?hits(next):undefined]);
  }
  rows.push(["ความเร็วโจมตี",cycle.perSecond.toFixed(2)+" ครั้ง/วิ"]);
  rows.push([mage ? "เวลาร่ายก่อนปล่อย" : role==="archer" ? "เวลาง้างธนู" : "เวลาถึงจังหวะฟัน", Math.round(first.atMs)+" มิลลิวินาที"]);
  line("ระยะโจมตีแรก",first.reach,first.reach," px");
  line("โอกาสคริติคอล",c.critPct,next.critPct,"%");
  line("ความแรงคริติคอล", WARRIOR_COMBAT.criticalMultiplier * 100, undefined,"%");
  rows.push(["การป้องกันและการฟื้นตัว",""]);
  line("HP สูงสุด",c.maxHp,next.maxHp);
  line("MP สูงสุด", maxMp);
  line("พลังป้องกัน",c.def,next.def);
  line("พลังป้องกันเวท¹",c.mdef,next.mdef);
  if(c.openingClass) line("โอกาสหลบ",dodgePct(source.stats.agi),dodgePct(stats.agi),"%");
  else rows.push(["การหลบ",tapWords("พุ่งหลบด้วย Shift")]);
  return { rows, footer: "¹ ค่าต้านเวทยังไม่ใช้กับการโจมตีในทุ่งนี้\nความเร็ววัดจากรอบท่าต่อเนื่อง ดาเมจก่อนคริติคอลและโบนัสโล่แตก" };

  /** (G4.29) ทาง Novice: ค่าจาก S2C.growth.combat · ค่าหลังจัดแต้มจากสูตรเดียวกับเซิร์ฟเวอร์ (combatAfter) */
  function noviceRows(): { rows: DetailRow[]; footer: string } {
    // คำอธิบาย: แต้มไหนเพิ่มเท่าไร · ค่านี้ทำอะไรในเกม (สวิตช์ปิด = บอกว่ายังไม่มีผล)
    const note = (how: string, key: string, what: string) => `${how} · ${noviceLive(key) ? what : NOT_YET}`;
    rows.push(["การโจมตีปกติ", ""]);
    // (G4.59) Mage และ Cleric: โจมตีปกติใช้พลังโจมตี · สกิลใช้พลังโจมตีเวท จึงแสดงทั้งสองค่า
    line("พลังโจมตี", c.atk, next.atk, "", mage ? "STR +1 → +1 · ใช้กับโจมตีปกติเท่านั้น" : atkHint(source.jobId));
    if (mage) line("พลังโจมตีเวท", c.matk, next.matk, "", cleric ? "INT +1 → +1 · ใช้กับสกิลทั้งหมดและฮีล" : "INT +1 → +1 · ใช้กับสกิลทั้งหมด");
    // ความเร็วโจมตีเป็นครั้งต่อวินาที: รอบท่าตีธรรมดา × ตีไว (สวิตช์ปิด = รอบท่าเดิม)
    const rate = (v: typeof c) => noviceLive("attackSpeedPct") ? (v.attackSpeedPct ?? 100) / 100 : 1;
    const perSecond = (v: typeof c) => (cycle.perSecond * rate(v)).toFixed(2);
    rows.push(["ความเร็วโจมตี", perSecond(c) + " ครั้ง/วิ", perSecond(next) !== perSecond(c) ? perSecond(next) + " ครั้ง/วิ" : undefined]);
    pct("ตีไว", c.attackSpeedPct, next.attackSpeedPct, note(by("AGI", NOVICE.attackSpeedPerAgi, `+${NOVICE.attackSpeedCap}%`), "attackSpeedPct", "ตีธรรมดาและสกิลที่ไม่มีคูลดาวน์เร็วขึ้น"));
    // ร่ายเวทไวมีผลกับสกิลของ Mage และ Cleric จึงแสดงเฉพาะสองอาชีพนี้
    if (mage) pct("ร่ายเวทไว", c.castSpeedPct, next.castSpeedPct, note(by("DEX", NOVICE.castSpeedPerDex, `${100 + NOVICE.castSpeedCap}%`), "castSpeedPct", cleric ? "ร่ายสกิลและฮีลเร็วขึ้น คูลดาวน์สั้นลง" : "ร่ายสกิลเมจเร็วขึ้น คูลดาวน์สั้นลง"));
    rows.push([mage ? "เวลาร่ายก่อนปล่อย" : role==="archer" ? "เวลาง้างธนู" : "เวลาถึงจังหวะฟัน", Math.round(first.atMs)+" มิลลิวินาที"]);
    line("ระยะโจมตีแรก", first.reach, first.reach, " px");
    pct("โอกาสคริติคอล", c.critPct, next.critPct, note(by("LUK", NOVICE.critPerLuk, `${NOVICE.critCap}%`), "critPct", "ทุกการโจมตีที่คริติคอลได้"));
    // ความแรงคริติคอล: สวิตช์ปิด = เกมยังใช้ ×1.5 คงที่ จึงแสดงค่าที่เกมใช้จริง ไม่ใช่ค่าตามสูตร LUK
    const crit = WARRIOR_COMBAT.criticalMultiplier * 100;
    if (noviceLive("critDamagePct")) pct("ความแรงคริติคอล", c.critDamagePct, next.critDamagePct, `LUK +1 → +${NOVICE.critDamagePerLuk}% · ดาเมจตอนติดคริติคอล`);
    else line("ความแรงคริติคอล", crit, crit, "%", `ตอนนี้คงที่ ${crit}% · LUK เพิ่มความแรง ${NOT_YET}`);
    // เจาะเกราะ: เกราะมอนเท่าเลเวลมอน ผลจึงต่างตามมอน ไม่บอกเป็นดาเมจกี่เปอร์เซ็นต์
    // (G4.53) แยกเจาะเกราะ (ตีด้วยพลังโจมตี) กับเจาะเกราะเวท (Mage และ Cleric) · บอกส่วนที่ได้จากสเตตัสของไอเทมที่สวม
    const worn = gearStats && { dex: source.stats.dex - gearStats.dex, int: source.stats.int - gearStats.int };
    const fromGear = (kind: "physical" | "magic") => {
      const part = worn ? Math.round((novicePenetration(source.stats)[kind] - novicePenetration(worn)[kind]) * 10) / 10 : 0;
      return part > 0 ? ` · จากไอเทม +${part}%` : "";
    };
    pct("เจาะเกราะ", c.penetrationPct, next.penetrationPct, note(by("DEX", NOVICE.penetrationPerDex, `${NOVICE.penetrationCap}%`), "penetrationPct",
      mage ? "ใช้กับโจมตีปกติเท่านั้น · สกิลใช้เจาะเกราะเวท" : "ไม่นับเกราะมอนส่วนนี้ · มอนเลเวลต่ำเกราะน้อย จึงได้ผลน้อย") + fromGear("physical"));
    pct("เจาะเกราะเวท", c.magicPenetrationPct, next.magicPenetrationPct, note(MAGIC_PENETRATION_BY, "magicPenetrationPct",
      mage ? "ไม่นับเกราะเวทมอนส่วนนี้ · มอนเลเวลสูงและบอสเกราะหนา ยิ่งได้ผลมาก" : "ใช้กับการโจมตีเวทของ Mage และ Cleric") + fromGear("magic"));
    rows.push(["การป้องกันและการฟื้นตัว",""]);
    line("HP สูงสุด", c.maxHp, next.maxHp, "", `VIT +1 → +${NOVICE.hpPerVit}`);
    // (G4.36) เลือดฟื้นเองตลอด รวมตอนสู้ · พัก = ไม่ตีและไม่โดนตี 5 วินาที (เซิร์ฟเวอร์ใช้กติกาเดียวกับมานา)
    if (c.hpRegen !== undefined) rows.push(["ฟื้นเลือด", hpRegenText(c.hpRegen), next.hpRegen !== undefined && next.hpRegen !== c.hpRegen ? `${next.hpRegen.toFixed(2)}/วิ` : undefined,
      `ฟื้นระหว่างสู้ด้วย · VIT +1 → +${NOVICE.hpRegenPerVit} · เลเวล +1 → +${NOVICE.hpRegenPerLevel} · พัก = ไม่ตีและไม่โดนตี 5 วินาที`]);
    // MP สูงสุดจากแถบตัวละคร (รวมอุปกรณ์) · ส่วนที่จะเพิ่มจากแต้ม INT คิดจากสูตร
    const mpGain = (next.maxMp ?? 0) - (c.maxMp ?? 0);
    line("MP สูงสุด", maxMp, maxMp + mpGain, "", `INT +1 → +${NOVICE.mpPerInt}`);
    line("พลังป้องกัน", c.def, next.def, "", "ลดดาเมจที่โดน · VIT +1 → +1");
    if (cleric) line("เพดานโล่ที่สร้าง", wardCapPct(source.stats.vit), wardCapPct(stats.vit), "%", `% ของ HP สูงสุดผู้รับ · VIT +1 → +${CLERIC_STATS.wardCapPerVit}% (สูงสุด ${CLERIC_STATS.wardCapMax}%)`);
    line("พลังป้องกันเวท", c.mdef, next.mdef, "", note("INT +1 → +1", "mdef", "ลดดาเมจเวทที่โดน").replace(NOT_YET, "ยังไม่มีมอนที่โจมตีด้วยเวท จึงยังไม่มีผล"));
    pct("โอกาสหลบ", c.dodgePct, next.dodgePct, note(by("AGI", NOVICE.dodgePerAgi, `${CLASS_PROFILES[noviceClassOf(source.jobId)].dodgeCap ?? NOVICE.dodgeCap}%`), "dodgePct", "โอกาสที่มอนตีพลาด"));
    rows.push(["พุ่งหลบ", tapWords("Shift")]);
    // (G4.32) STR ช่วยทุกอาชีพ: แบกของได้มากขึ้น (ค่าเดียวกับหน้าต่างกระเป๋า rules/bag-weight.ts)
    rows.push(["กระเป๋า", ""]);
    line("น้ำหนักที่แบกได้", bagCapacity(source.stats.str), bagCapacity(stats.str), " WT", `STR +1 → +${bagCapacity(1) - bagCapacity(0)} WT`);
    // บอกในท้ายกล่องเฉพาะเมื่อมีค่าที่ปิดสวิตช์อยู่ (พลังป้องกันเวทบอกในบรรทัดของตัวเองแล้ว)
    const off = (["attackSpeedPct", "castSpeedPct", "critPct", "critDamagePct", "penetrationPct", "magicPenetrationPct", "dodgePct"] as const).some((k) => !noviceLive(k));
    return { rows, footer: (off ? `ค่าที่เขียนว่า "${NOT_YET}" คิดตามสูตรแล้ว แต่เซิร์ฟเวอร์ยังไม่ใช้\n` : "") + "ความเร็ววัดจากรอบท่าต่อเนื่อง ดาเมจก่อนคริติคอลและโบนัสโล่แตก" };
  }
}

export function renderDetails(host: HTMLElement, source: PreviewSource, add: StatPlan, role: OpeningClass, maxMp: number, gearStats?: StatBlock) {
  const { rows, footer } = detailRows(source, add, role, maxMp, gearStats);
  const title = detailTitle(source, role);
  const key = JSON.stringify([title,rows]);
  if (host.dataset.values === key) return;
  host.dataset.values = key;
  host.replaceChildren();
  const put=(p: HTMLElement, tag: string, s: string)=>{
    const node=document.createElement(tag);
    node.textContent=s;
    p.append(node);
    return node;
  };
  const hero=put(host,"header",title);
  put(hero,"small",rows.some(r=>r[2]) ? "สีเขียวแสดงค่าหลังจัดแต้ม" : "รวมอุปกรณ์ที่สวมอยู่");
  for(const [name,value,planned,note] of rows){
    if(!value){put(host,"h4",name); continue;}
    const row=put(host,"div",name);
    put(row,"b",value);
    if(planned) put(row,"strong","→ "+planned);
    // (G4.29) คำอธิบายบรรทัดเดียวใต้ค่า: แต้มไหนเพิ่มค่านี้ และมีผลในเกมแล้วหรือยัง
    if(note) put(host,"p",note);
  }
  put(host,"footer",footer);
}
