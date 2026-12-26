import type { SkillDef } from "./growth.ts";
import { ICE_LANCE, FROST_NOVA, CHAIN_LIGHTNING, THUNDER_SPEAR, FLAME_PILLAR, trialMageAttack } from "./mage-541.ts";

export interface MageSkill extends SkillDef {
  page: 1 | 2;
  detail: string;
}

const elements = [
  ["fire","Fire Ball","Meteor Shower","ระเบิดรอบเป้า · ขั้น I Lv. 5 ลุกไหม้ · ขั้น III ขยายวง","อุกกาบาตลงเป็นระลอก · Lv. 5 ขยายพื้นที่ · Lv. 10 รวมเป็นลูกใหญ่"],
  ["ice","Ice Lance","Ice Storm","โจมตีเป็นแนว · ขั้น I Lv. 5 ทำให้ช้าลง · ขั้น III มีโอกาสแช่แข็ง","พายุน้ำแข็งทำให้ศัตรูช้าลง · Lv. 5 มีโอกาสแช่แข็ง · Lv. 10 แรงและกว้างขึ้น"],
  ["lightning","Chain Lightning","Lightning Storm","สายฟ้าชิ่ง · ขั้น I Lv. 5 มีโอกาสช็อค · ขั้น III เพิ่มความแรง","สายฟ้าลงซ้ำ · Lv. 5 แรงขึ้น · Lv. 10 แรงและกว้างขึ้น"],
  ["earth","Earth Spike","Earthquake","หนามหินวงกว้าง · ขั้น I Lv. 5 ขัดจังหวะ · ขั้น III สตัน บอสชะงักแทน","พื้นสั่นเป็นระลอก · Lv. 5 ขัดจังหวะ · Lv. 10 แรงและกว้างขึ้น"],
  ["spirit","Spirit Burst","","ระเบิดเป้าเดียว คูลดาวน์สั้น · ขั้น III กลายเป็นระเบิดหมู่",""],
] as const;

function entry(id:string,name:string,page:1|2,maxRank:number,detail:string,
  kind:MageSkill["kind"]="active",needs:MageSkill["needs"]=null,startRank=0):MageSkill {
  return {id,codexId:id,name,page,maxRank,detail,kind,needs,startRank,
    mpCost:trialMageAttack(id)?.mp ?? 0,inGame:true};
}

export const MAGE_SKILLS: readonly MageSkill[] = [
  entry("mage541.fire.1","Fire Ball",1,5,"ยิงลูกไฟระเบิดรอบเป้าหมาย · Lv. 5 เผาไหม้ 3 ครั้ง"),
  entry(FLAME_PILLAR,"Flame Pillar",1,3,"เสาเพลิงพิพากษา ปะทุจากพื้น 3 ครั้ง · เป้าหมายติดไฟเมื่อโดน รับความเสียหายเพิ่ม 15%","active",{skillId:"mage541.fire.1",rank:5}),
  entry("mage541.fire.3","Fire Ball III",1,1,elements[0][3],"active",{skillId:FLAME_PILLAR,rank:3}),
  entry(ICE_LANCE,"Ice Lance",1,5,"หอกน้ำแข็งทะลุศัตรูในแนวตรง · Lv. 5 ลดความเร็ว 30% นาน 3 วินาที"),
  entry(FROST_NOVA,"Frost Nova",1,3,"คลื่นน้ำแข็งรอบตัว แช่แข็ง 1.5 วินาที · บอสเคลื่อนที่ช้าลงแทน","active",{skillId:ICE_LANCE,rank:5}),
  entry("mage541.ice.3","Ice Lance III",1,1,"หอกน้ำแข็งมีโอกาสแช่แข็ง","active",{skillId:FROST_NOVA,rank:3}),
  entry(CHAIN_LIGHTNING,"Chain Lightning",1,5,"สายฟ้าชิ่งสูงสุด 5 ตัว · แต่ละช่วงแรง 90% ของช่วงก่อนหน้า"),
  entry(THUNDER_SPEAR,"Thunder Spear",1,3,"หอกสายฟ้าทะลุแนว · กระแสไฟโจมตีซ้ำบนแนวเดิม","active",{skillId:CHAIN_LIGHTNING,rank:5}),
  entry("mage541.lightning.3","Chain Lightning III",1,1,"สายฟ้าชิ่งเพิ่มความแรง","active",{skillId:THUNDER_SPEAR,rank:3}),
  ...elements.slice(3).flatMap(([element,name,,detail])=>["I","II","III"].map((stage,index)=>entry(
    `mage541.${element}.${index+1}`,`${name} ${stage}`,1,[5,4,1][index]!,detail,"active",
    index>0 ? {skillId:`mage541.${element}.${index}`,rank:index===1?5:4} : null,
    // (G5.92) Fire Ball I เคยได้ระดับ 1 ฟรี · ตอนนี้ทุกท่าเริ่ม 0 แล้วลงแต้มเอง
    0,
  ))),
  entry("mage541.mana","Mana Regen",1,10,"เพิ่มมานาสูงสุดและอัตราฟื้นฟูต่อระดับ","passive"),
  entry("mage541.mastery","MATK Mastery",1,10,"เพิ่มความแรงเวทต่อระดับ","passive"),
  ...elements.flatMap(([element,,name,,detail])=>name ? [entry(`mage541.${element}.advanced`,name,2,10,detail,"active",
    {skillId:`mage541.${element}.1`,rank:5})] : []),
  entry("mage541.shield","Mana Shield",2,10,"รับความเสียหายบางส่วนด้วยมานา","buff"),
  entry("mage541.haste","Haste",2,10,"เร่งร่ายและลดคูลดาวน์","buff"),
  entry("mage541.power","MATK Buff",2,10,"เพิ่มความแรงเวทชั่วคราว","buff"),
  entry("mage541.slow","Slow Field",2,5,"ทำให้ศัตรูในพื้นที่เคลื่อนที่ช้าลง"),
  entry("mage541.reveal","Reveal",2,1,"เปิดเผยมอนที่ซ่อนอยู่ใกล้ตัว"),
];

export const MAGE_SKILL_BOOK: ReadonlyMap<string,MageSkill> = new Map(MAGE_SKILLS.map(s=>[s.id,s]));
