import { basicCycle, basicPower, dodgePct, openingFactor, type OpeningClass } from "@upclass/shared/rules/class-opening.ts";
import { progressionCombat } from "@upclass/shared/rules/derived-stats.ts";
import { WARRIOR_COMBAT } from "@upclass/shared/data/warrior.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import type { StatPlan } from "../logic/stat-plan.ts";
import { combatAfter, type PreviewSource } from "../logic/stat-preview.ts";
import { noviceLive } from "../logic/novice-live.ts";

const label = {warrior:"Warrior", mage:"Mage", archer:"Archer"};
/** [ชื่อ, ค่า, ค่าหลังจัดแต้ม?, คำอธิบายบรรทัดเดียว?] · ค่า "" = หัวข้อ */
export type DetailRow = [string, string, string?, string?];
// (G4.29 · แชมป์ ทีม G 23 ธ.ค.) ค่าใหม่ของทาง Novice: บอกว่าแต้มไหนเพิ่ม และค่าไหนยังไม่มีผลในเกม (logic/novice-live.ts)
const NOT_YET = "ยังไม่มีผลในเกม";
const by = (stat: string, per: number, cap: string, live: boolean) => `${stat} +1 → +${per}% (สูงสุด ${cap})${live ? "" : ` · ${NOT_YET}`}`;

/** แถวของกล่องรายละเอียด (แยกจากการวาด เพื่อทดสอบได้) */
export function detailRows(source: PreviewSource, add: StatPlan, role: OpeningClass, maxMp: number): { rows: DetailRow[]; footer: string } {
  const c = source.combat;
  const stats = {...source.stats};
  for (const id of STAT_IDS) stats[id] += add[id];
  const novice = c.profile === "novice";
  const next = c.progression ? progressionCombat({...source, stats},c.progression) : novice ? combatAfter(source, add) : c;
  const cycle = basicCycle(role);
  const mage = role === "mage";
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
  else rows.push(["การหลบ","พุ่งหลบด้วย Shift"]);
  return { rows, footer: "¹ ค่าต้านเวทยังไม่ใช้กับการโจมตีในทุ่งนี้\nความเร็ววัดจากรอบท่าต่อเนื่อง ดาเมจก่อนคริติคอลและโบนัสโล่แตก" };

  /** (G4.29) ทาง Novice: ค่าจาก S2C.growth.combat · ค่าหลังจัดแต้มจากสูตรเดียวกับเซิร์ฟเวอร์ (combatAfter) */
  function noviceRows(): { rows: DetailRow[]; footer: string } {
    const crit = WARRIOR_COMBAT.criticalMultiplier * 100;
    rows.push(["การโจมตีปกติ", ""]);
    line(mage ? "พลังโจมตีเวท" : "พลังโจมตี", mage ? c.matk : c.atk, mage ? next.matk : next.atk, "",
      mage ? "INT +1 → +1" : role === "archer" ? "DEX +1 → +1 (ธนู)" : "STR +1 → +1");
    rows.push(["ความเร็วโจมตี", cycle.perSecond.toFixed(2)+" ครั้ง/วิ", undefined, noviceLive("attackSpeedPct") ? undefined : "รอบท่าตีธรรมดาตอนนี้"]);
    pct("ตีไว", c.attackSpeedPct, next.attackSpeedPct, by("AGI", NOVICE.attackSpeedPerAgi, `${100 + NOVICE.attackSpeedCap}%`, noviceLive("attackSpeedPct")));
    if (mage) pct("ร่ายเวทไว", c.castSpeedPct, next.castSpeedPct, by("DEX", NOVICE.castSpeedPerDex, `${100 + NOVICE.castSpeedCap}%`, noviceLive("castSpeedPct")));
    rows.push([mage ? "เวลาร่ายก่อนปล่อย" : role==="archer" ? "เวลาง้างธนู" : "เวลาถึงจังหวะฟัน", Math.round(first.atMs)+" มิลลิวินาที"]);
    line("ระยะโจมตีแรก", first.reach, first.reach, " px");
    pct("โอกาสคริติคอล", c.critPct, next.critPct, by("LUK", NOVICE.critPerLuk, `${NOVICE.critCap}%`, noviceLive("critPct")));
    // ความแรงคริติคอล: เซิร์ฟเวอร์ยังใช้ ×1.5 คงที่ จึงแสดงค่าที่เกมใช้จริง ไม่ใช่ค่าตามสูตร LUK
    if (noviceLive("critDamagePct")) pct("ความแรงคริติคอล", c.critDamagePct, next.critDamagePct, `LUK +1 → +${NOVICE.critDamagePerLuk}%`);
    else line("ความแรงคริติคอล", crit, crit, "%", `ตอนนี้คงที่ ${crit}% · LUK เพิ่มความแรง ${NOT_YET}`);
    pct("เจาะเกราะ", c.penetrationPct, next.penetrationPct, `ไม่นับเกราะมอนตามเปอร์เซ็นต์นี้ · ${by("DEX", NOVICE.penetrationPerDex, `${NOVICE.penetrationCap}%`, noviceLive("penetrationPct"))}`);
    rows.push(["การป้องกันและการฟื้นตัว",""]);
    line("HP สูงสุด", c.maxHp, next.maxHp, "", `VIT +1 → +${NOVICE.hpPerVit}`);
    // MP สูงสุดจากแถบตัวละคร (รวมอุปกรณ์) · ส่วนที่จะเพิ่มจากแต้ม INT คิดจากสูตร
    const mpGain = (next.maxMp ?? 0) - (c.maxMp ?? 0);
    line("MP สูงสุด", maxMp, maxMp + mpGain, "", `INT +1 → +${NOVICE.mpPerInt}`);
    line("พลังป้องกัน", c.def, next.def, "", "ลดดาเมจที่โดน · VIT +1 → +1");
    line("พลังป้องกันเวท", c.mdef, next.mdef, "", `INT +1 → +1${noviceLive("mdef") ? "" : " · ยังไม่มีมอนที่โจมตีด้วยเวท จึงยังไม่มีผล"}`);
    pct("โอกาสหลบ", c.dodgePct, next.dodgePct, `AGI +1 → +${NOVICE.dodgePerAgi}% (สูงสุด ${NOVICE.dodgeCap}%)${noviceLive("dodgePct") ? "" : ` · ${NOT_YET}`}`);
    rows.push(["พุ่งหลบ", "Shift"]);
    return { rows, footer: "ค่าที่เขียนว่า \"ยังไม่มีผลในเกม\" คิดตามสูตรแล้ว แต่เซิร์ฟเวอร์ยังไม่ใช้\nความเร็ววัดจากรอบท่าต่อเนื่อง ดาเมจก่อนคริติคอลและโบนัสโล่แตก" };
  }
}

export function renderDetails(host: HTMLElement, source: PreviewSource, add: StatPlan, role: OpeningClass, maxMp: number) {
  const { rows, footer } = detailRows(source, add, role, maxMp);
  const key = JSON.stringify([role,rows]);
  if (host.dataset.values === key) return;
  host.dataset.values = key;
  host.replaceChildren();
  const put=(p: HTMLElement, tag: string, s: string)=>{
    const node=document.createElement(tag);
    node.textContent=s;
    p.append(node);
    return node;
  };
  const hero=put(host,"header",label[role]+"  ·  Lv."+source.level);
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
