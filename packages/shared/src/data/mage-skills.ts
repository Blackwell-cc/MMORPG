import { SKILL_STEP_RANK, type SkillDef } from "./growth.ts";
import { ULTIMATE_RANKS, trialMageAttack } from "./mage-541.ts";

export interface MageSkill extends SkillDef {
  detail: string;
  cell: number;
}

export const MAGE_ELEMENTS = ["fire","ice","lightning","earth"] as const;
export const MAGE_GATE = 20;
const rows = [
  ["Fire Ball","ลูกไฟระเบิดรอบเป้าหมาย · Lv. 5 ขึ้นไป เผาไหม้ 3 ครั้ง",
   "Flame Pillar","เสาเพลิงปะทุ 3 ครั้ง · เป้าหมายที่ติดไฟรับดาเมจเพิ่ม 15%",
   "Crimson Heart","เพิ่มความเสียหายของเวทไฟ","Meteor Fall","อุกกาบาต 3 ลูกตกเฉียงถล่มกลุ่มศัตรู"],
  ["Ice Lance","หอกน้ำแข็งทะลุศัตรูในแนวตรง · Lv. 5 ขึ้นไป ลดความเร็ว 30% นาน 3 วินาที",
   "Frost Nova","แช่แข็งรอบตัว 1.5 วินาที · บอสเคลื่อนที่ช้าลงแทน",
   "Frozen Soul","เพิ่มความเสียหายของเวทน้ำแข็ง","Blizzard","พายุหิมะ 3 ระลอก · ลดความเร็วศัตรูในพื้นที่"],
  ["Chain Lightning","สายฟ้าชิ่งสูงสุด 5 ตัว · แต่ละช่วงแรง 90% ของช่วงก่อนหน้า",
   "Thunder Spear","หอกสายฟ้าทะลุแนว · กระแสไฟโจมตีซ้ำบนแนวเดิม",
   "Overcharge","เพิ่มความเสียหายของเวทสายฟ้า","Thunderstorm","ฟ้าผ่า 3 ระลอก · มีโอกาสช็อกศัตรูในพื้นที่"],
  ["Earth Spike","หนามหินแทงขึ้นรอบเป้าหมาย · Lv. 5 ขึ้นไป ขัดจังหวะมอนทั่วไป",
   "Rune Crush","ศิลารูนทุบลงกลางกลุ่มศัตรู · ขัดจังหวะมอนทั่วไป",
   "Stone Heart","เพิ่มความเสียหายของเวทดิน","Earthquake","พื้นแตก 3 ระลอก · ขัดจังหวะมอนทั่วไป"],
] as const;

function entry(id:string,name:string,detail:string,maxRank:number,cell:number,
  kind:MageSkill["kind"]="active", needs:MageSkill["needs"]=null):MageSkill {
  return {id,codexId:id,name,maxRank,cell,detail,kind,needs,startRank:0,
    mpCost:trialMageAttack(id)?.mp ?? 0,inGame:true};
}

export const MAGE_SKILLS:readonly MageSkill[]=[
  ...MAGE_ELEMENTS.flatMap((element,i)=>{
    const prefix="mage541."+element+".";
    const [one,a,two,b,passive,c,final,d]=rows[i]!;
    const need={skillId:prefix+"1",rank:SKILL_STEP_RANK};
    return [
      entry(prefix+"1",one,a,10,4*i),
      entry(prefix+"2",two,b,5,4*i+1,"active",need),
      entry(prefix+"passive",passive,c,5,4*i+2,"passive",need),
      // (G5.111 28 ธ.ค. 2026) ท่าใหญ่ลงได้ 5 ระดับ (เดิม 1)
      {...entry(prefix+"advanced",final,d,ULTIMATE_RANKS,4*i+3),
        pointGate:{ids:["1","2","passive"].map(s=>prefix+s),points:MAGE_GATE}},
    ];
  }),
  entry("mage541.cooldown","Time Shift","ลดคูลดาวน์เวทโจมตีทุกธาตุทันทีที่เรียน",10,16,"passive"),
  entry("mage541.haste","Swift Cast","ลดเวลาร่ายเวทโจมตีทุกธาตุทันทีที่เรียน",10,17,"passive"),
  entry("mage541.mana","Mana Flow","ฟื้นฟู MP เพิ่มทุกวินาที แม้ขณะต่อสู้",10,18,"passive"),
];
export const MAGE_SKILL_BOOK:ReadonlyMap<string,MageSkill>=new Map(MAGE_SKILLS.map(s=>[s.id,s]));
