import type { SkillDef } from "./growth.ts";
import { trialMageAttack } from "./mage-541.ts";

export interface MageSkill extends SkillDef {
  detail: string;
  cell: number;
}

export const MAGE_ELEMENTS = ["fire","ice","lightning","earth"] as const;
export const MAGE_GATE = 20;
const rows = [
  ["Fire Ball","ลูกไฟระเบิดรอบเป้าหมาย · Lv. 5 ขึ้นไป เผาไหม้ 3 ครั้ง",
   "Flame Pillar","เสาเพลิงปะทุ 3 ครั้ง · เป้าหมายที่ติดไฟรับดาเมจเพิ่ม 15%",
   "Crimson Heart","เพิ่มความเสียหายของเวทไฟ","Meteor Fall","อุกกาบาตตกใส่กลุ่มศัตรู 3 ระลอก"],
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
    const need={skillId:prefix+"1",rank:5};
    return [
      entry(prefix+"1",one,a,10,4*i),
      entry(prefix+"2",two,b,5,4*i+1,"active",need),
      entry(prefix+"passive",passive,c,5,4*i+2,"passive",need),
      {...entry(prefix+"advanced",final,d,1,4*i+3),
        pointGate:{ids:["1","2","passive"].map(s=>prefix+s),points:MAGE_GATE}},
    ];
  }),
  entry("mage541.cooldown","Time Shift","ลดคูลดาวน์เวทโจมตี · อยู่ได้นาน 30 วินาที",10,16,"buff"),
  entry("mage541.haste","Swift Cast","ลดเวลาร่ายเวทโจมตี · อยู่ได้นาน 30 วินาที",10,17,"buff"),
  entry("mage541.mana","Mana Flow","ฟื้นฟูมานาเพิ่มทุกวินาที · อยู่ได้นาน 30 วินาที",10,18,"buff"),
];
export const MAGE_SKILL_BOOK:ReadonlyMap<string,MageSkill>=new Map(MAGE_SKILLS.map(s=>[s.id,s]));
