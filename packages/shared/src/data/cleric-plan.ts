import { dawnEnabled, dawnFull, WINGS, dawnPower, dawnCell, type DawnKey, apostateFull, apostateCell, apostatePower, type ApostateKey } from "./cleric-ii.ts";
import { mageBonus } from "./mage-541.ts";
import type { SkillDef } from "./growth.ts";
// Shared Cleric I ranks, descriptions, gates and local playtest loadout.
import { SOLAR, SOLAR_MOVE, solarPercent, VERDICT, VERDICT_PATH, verdictPercent } from "./cleric.ts";
import { GROWTH, SKILL_STEP_RANK as gate } from "./growth.ts";

type Kind = "active" | "buff" | "passive" | "ultimate" | "heal";
export const paths = [
  { label: "พิพากษา", tone: "#ae5a0b", ids: ["lance", "verdict", "seal", "sun"] },
  { label: "พรชีวิต", tone: "#126baf", ids: ["stream", "blessing", "spring", "tide"] },
  { label: "อารักษ์", tone: "#8c4424", ids: ["rupture", "shield", "heart", "temple"] },
] as const;
export const shared = ["faith", "mercy", "bell", "haste"] as const;
export type Id = ApostateKey | DawnKey | (typeof paths)[number]["ids"][number] | (typeof shared)[number];
export type Plan = Record<Id, number>;
const ids = [...paths.flatMap((p) => p.ids), ...shared];
const elements = ["light", "water", "earth", "shared"] as const;
export type Element = (typeof elements)[number] | "dark";
function skill(
  id: Id,
  name: string,
  kind: Kind,
  cd: number,
  mp: number,
  target: string,
  effect: string,
  value: (r: number) => string,
) {
  const index = Math.max(0, ids.findIndex(k=>k===id));
  return {
    id,
    name,
    kind,
    element: elements[Math.floor(index / 4)]! as Element,
    index,
    max: (index < 12 && index % 4 < 2) || id === "bell" || id === "haste" ? 10 : 5,
    cd,
    mp,
    target,
    effect,
    value,
  };
}
export const between = (r: number, min: number, max: number, cap = 10) =>
  Math.round(min + ((max - min) * (r - 1)) / (cap - 1));
export const skills = [
  skill(
    "lance",
    SOLAR.name,
    "active",
    SOLAR_MOVE.cooldownMs / 1000,
    SOLAR.mpCost,
    "แนวตรง",
    "ยิงหอกแสงทะลุศัตรูได้ 3 ตัว ประทับตราแสง 4 วินาที เดินยิงได้",
    (r) => "โจมตี " + solarPercent(r) + "% MATK",
  ),
  skill(
    "verdict",
    VERDICT.name,
    "active",
    VERDICT_PATH.cooldownMs / 1000,
    VERDICT.mpCost,
    "5 เป้าหมาย",
    "เรียกเสาแสงใส่ศัตรูสูงสุด 5 ตัว ระเบิดตราแสงบนแต่ละตัวเพื่อทำดาเมจเพิ่ม 40% MATK",
    (r) => "โจมตี " + verdictPercent(r) + "% MATK",
  ),
  skill(
    "seal",
    "ตราลงทัณฑ์",
    "passive",
    0,
    0,
    "ตนเอง",
    "โจมตีศัตรูที่ติดตราด้วยแสงแรงขึ้น ระเบิดตราแล้วฟื้น HP ตามเลือดสูงสุด 1 ครั้งต่อการร่าย",
    (r) => "แสง +" + r * 3 + "% · ฟื้น " + (r + 1) / 2 + "%",
  ),
  skill(
    "sun",
    "สุริยาวินาศ",
    "ultimate",
    12,
    28,
    "8 เป้าหมาย",
    "เรียกดวงอาทิตย์ถล่มศัตรูสูงสุด 8 ตัว 3 ระลอก ระลอกสุดท้ายระเบิดตราแสงทั้งหมดในพื้นที่",
    (r) => 85 + 15 * r + "% MATK × 3",
  ),
  skill(
    "stream",
    "ธาราชำระ",
    "active",
    1.2,
    8,
    "3 เป้าหมาย",
    "น้ำกระจายโดนศัตรู 3 ตัว แล้วย้อนฮีลตนเองหรือเพื่อนใกล้ตัวที่มีสัดส่วน HP ต่ำสุด 1 คน",
    (r) => "โจมตี " + between(r, 100, 175) + "% · ฮีล " + between(r, 20, 45) + "%",
  ),
  skill(
    "blessing",
    "พรแห่งวารี",
    "heal",
    3,
    16,
    "1 คน",
    "ฮีลคนที่ HP เหลือน้อยที่สุดในปาร์ตี้ใกล้ตัว (รวมตนเอง) หรือเพื่อนที่เลือกไว้ Lv.5 ล้างพิษ และ Lv.10 ล้างเผาไหม้ด้วย",
    (r) => "ฮีล " + between(r, 120, 250) + "% MATK",
  ),
  skill(
    "spring",
    "น้ำพุแห่งชีวิต",
    "passive",
    0,
    0,
    "ผู้รับฮีล",
    "เพิ่มพลังฮีลทุกครั้ง และฮีลแรงขึ้นอีกเมื่อผู้รับเหลือ HP ต่ำกว่า 35%",
    (r) => "ฮีล +" + 4 * r + "% · เพิ่มอีก " + 5 * r + "%",
  ),
  skill(
    "tide",
    "มหาธาราศักดิ์สิทธิ์",
    "heal",
    15,
    32,
    "รอบตัว",
    "ฮีลตนเองและเพื่อนร่วมปาร์ตี้ในพื้นที่และโจมตีศัตรูสูงสุด 6 ตัว ทุกวินาที นาน 5 วินาที",
    (r) => "ฮีล " + between(r, 35, 65, 5) + "% · โจมตี " + (25 + 5 * r) + "%",
  ),
  skill(
    "rupture",
    "ศิลาสะเทือน",
    "active",
    1.5,
    8,
    "4 เป้าหมาย",
    "กระแทกคทาให้ศิลาพุ่งขึ้นใต้ศัตรู 4 ตัว ลดความเร็วเดิน 20% นาน 1.5 วินาที",
    (r) => "โจมตี " + between(r, 115, 195) + "% MATK",
  ),
  skill(
    "shield",
    "เกราะปฐพี",
    "buff",
    10,
    16,
    "ทั้งปาร์ตี้",
    "สร้างโล่ให้ตนเองและเพื่อนในปาร์ตี้ใกล้ตัวทุกคน 8 วินาที รับได้ไม่เกิน 20% ของ HP สูงสุด VIT ของผู้ร่ายเพิ่มเพดานแต้มละ 1% (สูงสุด 40%) แทนโล่เดิมเมื่อแข็งแกร่งกว่า",
    (r) => "โล่ " + between(r, 100, 220) + "% MATK",
  ),
  skill(
    "heart",
    "ศิลาค้ำจุน",
    "passive",
    0,
    0,
    "ผู้มีโล่",
    "เพิ่มความทนทานโล่ภายใต้เพดานเดิม เมื่อแตกจะกระแทกศัตรู 4 ตัวรอบผู้สวมตาม MATK",
    (r) => "โล่ +" + 5 * r + "% · แตก " + (40 + 20 * r) + "%",
  ),
  skill(
    "temple",
    "วิหารอารักษ์",
    "buff",
    18,
    30,
    "ในพื้นที่",
    "ลดดาเมจที่ทีมได้รับ 6 วินาที ศัตรูเดินช้าลง 30% โจมตี 6 ตัวตอนเปิดวิหาร ผลลดดาเมจไม่ซ้อนกัน",
    (r) => "ลด " + between(r, 10, 20, 5) + "% · โจมตี " + (125 + 25 * r) + "%",
  ),
  skill(
    "faith",
    "ปณิธานแห่งศรัทธา",
    "passive",
    0,
    0,
    "ตนเอง",
    "เพิ่มพลังโจมตีเวท ส่งผลต่อดาเมจ การฟื้น HP และความทนทานของโล่ที่สร้าง",
    (r) => "MATK +" + 2 * r + "%",
  ),
  skill(
    "mercy",
    "ปีกแห่งเมตตา",
    "passive",
    0,
    0,
    "ตนเอง",
    "เมื่อฮีลหรือสร้างโล่ให้เพื่อนสำเร็จ ฟื้น HP ให้ตนเองตามปริมาณฮีลหรือโล่ที่เกิดขึ้นจริง",
    (r) => "ฟื้น HP " + 4 * r + "% ของผลจริง",
  ),
  skill(
    "bell",
    "เสียงกังวานสวรรค์",
    "passive",
    0,
    0,
    "ทุกสกิล",
    "ลดคูลดาวน์สกิลกดใช้ทั้งสามสายทันทีที่เรียน",
    (r) => "คูลดาวน์ −" + cooldownPct(r) + "%",
  ),
  skill(
    "haste",
    "บทสวดฉับพลัน",
    "passive",
    0,
    0,
    "เวทร่าย",
    "ลดเวลาเตรียมและร่ายของทั้ง 9 สกิล รวมฮีลและเกราะ โดยไม่เปลี่ยนระยะเวลาของผลสกิล",
    (r) => "เวลาร่าย −" + hastePct(r) + "%",
  ),
];
export const byId = Object.fromEntries(skills.map((s) => [s.id, s])) as Record<Id, (typeof skills)[number]>;
export const empty = (): Plan => Object.fromEntries(ids.map((id) => [id, 0])) as Plan;
export const budgetAt = (lv: number) =>
  GROWTH.skillPoints.classStart + GROWTH.skillPoints.start + (lv - 1) * GROWTH.skillPoints.perJobLevel;
export const example: Plan = {
  wail:0, grave:0, harvest:0, pact:0, guilt:0, devour:0, delirium:0, bloodmoon:0,
  wings: 0, river:0, chime:0, sunrise:0, reflection:0, nectar:0, refuge:0, cathedral:0,
  lance: 6,
  verdict: 5,
  seal: 5,
  sun: 1,
  stream: 5,
  blessing: 5,
  spring: 5,
  tide: 1,
  rupture: 5,
  shield: 5,
  heart: 5,
  temple: 1,
  faith: 5,
  mercy: 1,
  bell: 1,
  haste: 1,
};
export function gates(id: Id, p: Plan) {
  const one = (ids: Id[], label: string, text: string) => ({
    ids,
    label: label + "Lv." + gate,
    text: text + " Lv." + gate,
    met: ids.some((k) => p[k] >= gate),
  });
  const need = (k: Id) => one([k], "", byId[k].name);
  for (const {
    ids: [base, a, b, end],
  } of paths) {
    if (id === a || id === b) return [need(base)];
    if (id === end) return [need(a), need(b)];
  }
  if (id === "wings") return [need("lance")];
  if (id === "faith")
    return [
      one(
        paths.map((b) => b.ids[0]),
        "ท่าแรก ",
        "ท่าแรกของสายใดก็ได้",
      ),
    ];
  if (id === "mercy")
    return [
      one(["faith"], "ศรัทธา ", "ปณิธานแห่งศรัทธา"),
      one(["blessing", "shield"], "ฮีล/โล่ ", "พรแห่งวารี หรือ เกราะปฐพี"),
    ];
  if (id === "haste") return [one(["faith"], "ศรัทธา ", "ปณิธานแห่งศรัทธา")];
  if (id === "bell")
    return [
      one(
        paths.map((b) => b.ids[1]),
        "ช่อง 2 ",
        "สกิลที่ 2 สายใดก็ได้",
      ),
      one(
        paths.map((b) => b.ids[2]),
        "ช่อง 3 ",
        "สกิลที่ 3 สายใดก็ได้",
      ),
    ];
  return [];
}
export const sum = (p: Plan) => ids.reduce((n, id) => n + p[id], 0);
export const inherited = (id: Id) => !apostateFull || !ids.includes(id as typeof ids[number]) || byId[id].element==="earth";
export const allowed = (id: Id, p: Plan) => inherited(id) && gates(id, p).every((g) => g.met);
export const valid = (p: Plan, budget: number) =>
  sum(p) <= budget &&
  ids.every((id) => Number.isInteger(p[id]) && p[id] >= 0 && p[id] <= byId[id].max && (!p[id] || !inherited(id) || allowed(id, p)));

export const spellId = (key: Id) => "cleric." + key;
export const ranksOfPlan = (plan: Plan) => Object.fromEntries(skills.map((s) => [spellId(s.id), plan[s.id]]));
export const planOfRanks = (ranks: Record<string, number>): Plan =>
  Object.fromEntries(skills.map((s) => [s.id, ranks[spellId(s.id)] ?? 0])) as Plan;
export const limit = skills.reduce((a, b) => a + b.max, 0);
export const readyPlan: Plan = { ...example, lance: 5 };
export const book = new Map<string, SkillDef>();
for (const s of skills) {
  const [first, second] = gates(s.id, empty());
  const need = (key: Id) => ({ skillId: spellId(key), rank: gate });
  const group = (ids: Id[]) => ({ skillIds: ids.map(spellId), rank: gate });
  const def: SkillDef = {
    id: spellId(s.id),
    codexId: s.id,
    name: s.name,
    startRank: 0,
    maxRank: s.max,
    mpCost: s.mp,
    inGame: inherited(s.id),
    kind: s.kind === "passive" ? "passive" : s.kind === "buff" ? "buff" : "active",
    needs: first?.ids.length === 1 ? need(first.ids[0]!) : null,
  };
  if (first && first.ids.length > 1) def.needsAny = group(first.ids);
  if (second) {
    if (second.ids.length === 1) def.alsoNeeds = need(second.ids[0]!);
    else if (!def.needsAny) def.needsAny = group(second.ids);
    else def.mastery = { skillIds: second.ids.map(spellId), paths: [{ count: 1, rank: gate }] };
  }
  book.set(def.id, def);
}
export const supports: Id[] = ["blessing", "shield", "tide", "temple"];
export const firstSlot: Id[] = [
  "lance",
  "verdict",
  "stream",
  "blessing",
  "rupture",
  "shield",
  "sun",
  "tide",
  "temple",
];
if (dawnEnabled) {
  byId.wings = skill("wings", WINGS.name, "active", WINGS.cooldown/1000, WINGS.mp, "7 เป้าหมาย",
    "เดินยิงปีกแสงทะลุ 7 ตัว ติดตราแสง 4 วิ ศรัทธาครบ 5 แต้มยิงซ้ำ 50%", r=> WINGS.damage(r)+"% MATK");
  book.set(WINGS.id, {id:WINGS.id, codexId:"wings",name:WINGS.name,kind:"active",startRank:0,maxRank:WINGS.max,
    needs:{skillId:SOLAR.id,rank:5},mpCost:WINGS.mp,inGame:true});
  firstSlot.unshift("wings");
}
if (dawnFull || apostateFull) {
  type Advanced=DawnKey|ApostateKey;
  const add = (id:Advanced,name:string,kind:Kind,element:Element,mp:number,cd:number,target:string,
    effect:string,value:(p:ReturnType<typeof dawnPower> & ReturnType<typeof apostatePower>)=>string,base:Id[],needs:[Advanced,number][])=>{
    const index=apostateFull?8+apostateCell(spellId(id)):dawnCell(spellId(id)), max=["river","grave","wail"].includes(id)?10:5;
    byId[id]={...skill(id,name,kind,cd,mp,target,effect,r=>value(apostateFull?{...dawnPower(r),...apostatePower(r)}:{...apostatePower(r),...dawnPower(r)})),index,element,max};
    const req=(key:Id,rank:number)=>({skillId:spellId(key),rank});
    const rank=kind==="ultimate"?1:5;
    const def:SkillDef={id:spellId(id),codexId:id,name,kind:kind==="ultimate"?"active":kind==="passive"?"passive":kind==="buff"?"buff":"active",
      startRank:0,maxRank:max,mpCost:mp,inGame:true,needs:base.length===1?req(base[0]!,rank):null};
    if(base.length>1 || (kind==="ultimate" && needs.length===2)){
      def.needs=null;
      def.needsAny={skillIds:base.map(spellId),rank};
    }
    for(const pair of needs) {
      if(!def.needs)def.needs=req(...pair);
      else def.alsoNeeds=req(...pair);
    }
    book.set(def.id,def);
  };
  if(apostateFull){
    add("wail","วิญญาณคร่ำครวญ","active","dark",17,1.2,"6 เป้าหมาย","เดินยิงวิญญาณ เพิ่มตราบาป 1 ขั้น โดนตัวที่มีตราแล้วฟื้น HP หนึ่งครั้งต่อการร่าย",
      p=>p.wail+"% MATK · ฟื้น "+p.mend+"% HP สูงสุด",["rupture"],[]);
    add("grave","สุสานพันธนาการ","active","earth",23,3,"7 เป้าหมาย","โซ่ดึงศัตรู มือผีตรึงเท้า เพิ่มตราบาป 1 ขั้น บอสรับดาเมจและตราแต่ไม่ถูกดึง",
      p=>p.grave+"% MATK · ตรึง "+p.root/1000+" วิ",["rupture"],[]);
    add("harvest","กระชากวิญญาณ","active","dark",32,5,"8 เป้าหมาย","ดึงวิญญาณเข้าตะเกียง ระเบิดตราของผู้ร่าย ฟื้นสูงสุด 8% HP ต่อการร่าย",
      p=>p.harvest+"% + "+p.per+"% ต่อตรา · ครบ 3 ขั้น "+(p.harvest+3*p.per)+"%",["heart"],[["wail",3],["grave",3]]);
    add("pact","พันธสัญญาโลหิต","buff","dark",30,25,"ตนเอง","จ่าย 5% HP สูงสุดโดยไม่ถึงตาย เพิ่มพลังเวทและดูดชีวิต ตีปกติโดนทุก 2 ครั้งเพิ่มตรา",
      p=>"MATK +"+p.pact+"% · ดูดชีวิต +"+p.drain+"% · "+p.seconds+" วิ",["shield"],[["wail",3]]);
    add("guilt","บาปฝังลึก","passive","dark",0,0,"ตราเต็ม","ศัตรูที่มีตราบาป 3 ขั้นรับดาเมจเวทเพิ่ม ผลจากหลายคนไม่ซ้อนกัน",
      p=>"รับดาเมจเวท +"+p.guilt+"%",["rupture"],[["wail",3]]);
    add("devour","ตะเกียงกลืนชีพ","passive","dark",0,2,"ตนเอง","มอนสเตอร์ที่มีตราตาย ฟื้น HP และ MP ตามค่าสูงสุด ทุก 2 วินาที",
      p=>"ฟื้น HP "+p.hp+"% · MP "+p.mp+"%",["heart"],[["harvest",3]]);
    add("delirium","ศรัทธาวิปลาส","passive","dark",0,35,"ตนเอง","เมื่อ HP ต่ำกว่า 35% ได้โล่และเพิ่มประสิทธิภาพดูดชีวิต 50% นาน 5 วิ",
      p=>"โล่ "+p.shield+"% HP สูงสุด",["heart"],[["pact",3]]);
    add("bloodmoon","พิธีกรรมจันทร์โลหิต","ultimate","dark",65,30,"12 เป้าหมาย","โจมตี 4 ระลอกใน 4 วิ เพิ่มตราทุกรอบ ระเบิด +50% ต่อตรา ฟื้นสูงสุด 10% HP",
      p=>p.wave+"% × 4 + "+p.finale+"% · ครบ 3 ขั้น "+(4*p.wave+p.finale+150)+"%",["temple"],[["harvest",5],["pact",3]]);
    firstSlot.splice(0,firstSlot.length,"wail","grave","harvest","pact","bloodmoon","rupture","shield","temple");
    supports.splice(0,supports.length,"shield","temple","pact");
  }else{
  add("river","ธาราสวรรค์","active","water",20,2,"5 เป้าหมาย","สายน้ำโจมตี 5 ตัว ฮีล 3 คนที่ HP ต่ำสุดรวมตน ศรัทธาเต็มฮีลเพิ่ม 50% ล้าง 1 สถานะ",
    p=>p.river+"% MATK · ฮีล "+p.riverHeal+"%",["stream"],[]);
  add("chime","ระฆังพิพากษา","active","light",32,5,"8 เป้าหมาย","ตี 3 ครั้ง ฮีลทีมทุกครั้ง ครั้งสุดท้ายระเบิดตรา +100% MATK ศรัทธาเต็มตี 4 ครั้ง",
    p=>p.chime+"% MATK × 3–4",["verdict","blessing"],[["wings",3],["river",3]]);
  add("sunrise","พรแห่งรุ่งอรุณ","buff","light",35,25,"ปาร์ตี้","เพิ่มพลังโจมตีและฮีลให้ทีม ได้ 2 ศรัทธา บัฟเดียวกันไม่ซ้อน",
    p=>"ATK/MATK +"+p.attack+"% · ฮีล +"+p.healing+"% · "+p.seconds+" วิ",["blessing"],[["river",3]]);
  add("reflection","แสงสะท้อน","passive","light",0,0,"รอบตรา","ระเบิดตราแสงแล้วส่งคลื่นรอบเป้าหมายหนึ่งครั้งต่อการร่าย",
    p=>p.reflection+"% MATK",["seal"],[["wings",3]]);
  add("nectar","น้ำทิพย์นิรันดร์","passive","water",0,0,"โล่ 6 วิ","เปลี่ยนฮีลส่วนเกินเป็นโล่สูงสุด 15% ของ HP สูงสุด",
    p=>p.nectar+"% ของฮีลส่วนเกิน",["spring"],[["river",3]]);
  add("refuge","อารักขาสุดท้าย","passive","light",0,40,"เพื่อนใกล้ตัว","เมื่อ HP ต่ำกว่า 30% ได้โล่ 5 วิ คูลดาวน์แยกต่อคน",
    p=>"โล่ "+p.refuge+"% HP สูงสุด",["shield"],[["sunrise",3]]);
  add("cathedral","มหาวิหารแสงแรก","ultimate","light",65,30,"12 เป้าหมาย","โจมตี 5 ระลอกแล้วระเบิด ฮีลทีมและลดดาเมจในเขต 6 วิ ไม่ซ้อนวิหารอารักษ์",
    p=>p.wave+"% × 5 + "+p.finale+"% · ลด "+p.reduction+"%",["sun","tide"],[["chime",5],["sunrise",3]]);
  firstSlot.splice(1,0,"river","chime","sunrise","cathedral");
  supports.push("sunrise","cathedral");
  }
}
export const keyOf = (id: string) => id.slice("cleric.".length) as Id;
export const radius = { sun: 240, tide: 230, temple: 245, heart: 175, stream: 190, rupture: 200 };
// Keep cleric.bell as the save key for existing characters. Both passives
// follow the same rank curves as Mage and never speed up ticks or basic attacks.
export function cooldownPct(rank: number) {
  return apostateFull ? 0 : mageBonus("mage541.cooldown", rank);
}
export function hastePct(rank: number) {
  return apostateFull ? 0 : mageBonus("mage541.haste", rank);
}
export function castFactor(rank: number) {
  return 1 - hastePct(rank) / 100;
}
export function cooldownMs(key: Id, rank: number) {
  return Math.round(byId[key].cd * 1000 * (1 - cooldownPct(rank) / 100));
}
// Milliseconds to release, then follow-through. Haste affects preparation only.
const cadence: Partial<Record<Id, readonly [number, number]>> = {
  wail:[330,360],grave:[460,380],harvest:[580,440],pact:[930,330],bloodmoon:[1080,460],
  wings: [350, 410], river:[410,360], chime:[620,390], sunrise:[950,320], cathedral:[1100,480],
  lance: [320, 430],
  verdict: [620, 370],
  sun: [950, 440],
  stream: [380, 410],
  blessing: [300, 350],
  tide: [850, 420],
  rupture: [470, 420],
  shield: [220, 340],
  temple: [900, 440],
};
export const castMs = (id: Id, rank: number) =>
  Math.round((cadence[id]?.[0] ?? 0) * castFactor(rank));
export const recoveryMs = (id: Id) => cadence[id]?.[1] ?? 0;
