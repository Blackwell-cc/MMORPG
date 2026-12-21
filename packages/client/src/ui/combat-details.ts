import { basicCycle, basicPower, dodgePct, openingFactor, type OpeningClass } from "@upclass/shared/rules/class-opening.ts";
import { progressionCombat } from "@upclass/shared/rules/derived-stats.ts";
import { WARRIOR_COMBAT } from "@upclass/shared/data/warrior.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import type { StatPlan } from "../logic/stat-plan.ts";
import type { PreviewSource } from "../logic/stat-preview.ts";

const label = {warrior:"Warrior", mage:"Mage", archer:"Archer"};
export function renderDetails(host: HTMLElement, source: PreviewSource, add: StatPlan, role: OpeningClass, maxMp: number) {
  const c = source.combat;
  const stats = {...source.stats};
  for (const id of STAT_IDS) stats[id] += add[id];
  const next = c.progression ? progressionCombat({...source, stats},c.progression) : c;
  const cycle = basicCycle(role);
  const mage = role === "mage";
  const first = cycle.moves[0]!.beats[0]!;
  const rows: Array<[string, string, string?]> = [];
  const line = (key: string, a: number, b = a, unit = "") => {
    rows.push([key, a + unit, b !== a ? b + unit : undefined]);
  };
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
  for(const [name,value,planned] of rows){
    if(!value){put(host,"h4",name); continue;}
    const row=put(host,"div",name);
    put(row,"b",value);
    if(planned) put(row,"strong","→ "+planned);
  }
  put(host,"footer","¹ ค่าต้านเวทยังไม่ใช้กับการโจมตีในทุ่งนี้\nความเร็ววัดจากรอบท่าต่อเนื่อง ดาเมจก่อนคริติคอลและโบนัสโล่แตก");
}
