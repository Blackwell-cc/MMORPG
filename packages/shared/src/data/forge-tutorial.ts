import {equipmentOf,allowsEquipment} from "./equipment.ts";
import {FIRST_CLASSES,type FirstClass} from "./novice.ts";
import {classTrainingBlade} from "./forge-materials.ts";
export const FORGE_TUTORIAL_ID="smith-first-forge";
export const FORGE_TUTORIAL_CREDIT=FORGE_TUTORIAL_ID+".forge-first";
/** Existing solo spawn hollow.thorn-chestnut.10-l122; avoid the four-member pack used by the main hunt. */
export const FORGE_TUTORIAL_ORE_TARGET={id:"forge-ore-solo",mapId:"crystal-cavern-01",x:1080,y:980,label:"ด้วงมอสแร่ Lv10 · ด้านในถ้ำ"} as const;
export const FORGE_TUTORIAL_COMMON_TARGET={id:"forge-common-solo",mapId:"hollowwood-01",x:7180,y:3780,label:"เกาลัดหนาม Lv10 · ตัวเดี่ยวด้านใต้"} as const;
export const FORGE_TUTORIAL_TITLE="ตีบวกครั้งแรกกับบรอน";
export const FORGE_TUTORIAL_ABOUT="เตรียมแร่ 1 ชิ้น วัสดุเสริม 8 ชิ้น และ 50 เหรียญ ให้บรอนตีของ Lv.10–14 หรืออาวุธฝึกอาชีพ จาก +0 เป็น +1 สำเร็จแน่นอน";
export const forgeTutorialEligible=(level:number,job:string)=>level>=10&&(FIRST_CLASSES as readonly string[]).includes(job);
export function forgeTutorialGear(id:string,job:string):boolean{
 const gear=equipmentOf(id);return !!gear&&(gear.minLevel>=10&&gear.minLevel<15||classTrainingBlade(id))
  &&(FIRST_CLASSES as readonly string[]).includes(job)&&allowsEquipment(gear,job as FirstClass);
}
export const FORGE_TUTORIAL_CUES=[
 {id:"FT-08",speaker:"บรอน",text:"ถ้าล่าเดี่ยว เริ่มจากตัวที่อยู่นอกฝูงนะ ถ้าใช้ AUTO ลองตั้งระยะ 5 เมตร แล้วเตรียมยาให้พร้อมก่อนออกไป"},
 {id:"FT-01",speaker:"บรอน",text:"เปลี่ยนอาชีพแล้วสินะ ลองเพิ่มพลังให้อุปกรณ์กันไหม ครั้งแรกเราจะขึ้นแค่ +1 สำเร็จแน่นอน"},
 {id:"FT-02",speaker:"บรอน",text:"เตรียมแร่จากด้วงมอสแร่หรือปูจีโอด 1 ชิ้น กับวัสดุเสริม 8 ชิ้น ใช้ของหลายชนิดปนกันได้ แล้วเผื่อค่าตีไว้ 50 เหรียญ"},
 {id:"FT-03",speaker:"บรอน",text:"ใช้ของ Lv.10–14 ที่อาชีพเธอใส่ได้ หรืออาวุธฝึกของอาชีพนั้นก็ได้ ไม่ต้องรอของหายาก ถ้าเคยตีไว้แล้ว เอามาทบทวนกับฉันได้เลย"},
 {id:"FT-04",speaker:"บรอน",text:"พร้อมแล้วเปิดร้านฉัน เลือกแท็บตีบวก เลือกชิ้นที่ยัง +0 ตรวจวัตถุดิบกับโอกาสสำเร็จก่อนกดยืนยัน"},
 {id:"FT-05",speaker:"บรอน",text:"เห็นเลข +1 บนของแล้วใช่ไหม ค่านี้ติดกับอุปกรณ์ ถอดหรือเข้าเกมใหม่ก็ยังอยู่ ปิดร้านแล้วคุยกับฉันเพื่อส่งเควสได้เลย"},
 {id:"FT-06",speaker:"บรอน",text:"เก่งมาก ครั้งต่อไปดูโอกาสสำเร็จกับผลเมื่อพลาดทุกครั้งนะ ของไม่แตก แต่บางขั้นอาจลดระดับได้ ไม่ต้องรีบตีต่อถ้ายังไม่พร้อม"},
 {id:"FT-07",speaker:"ผู้เล่น",text:"เข้าใจแล้วครับ ผมจะเช็กของที่ใช้กับค่าตีก่อนทุกครั้ง"},
] as const;
export const FORGE_TUTORIAL_QUEST={id:FORGE_TUTORIAL_ID,episode:93,lane:"smith-forge",category:"tutorial",title:FORGE_TUTORIAL_TITLE,
 mapName:"ร้านบรอน",about:FORGE_TUTORIAL_ABOUT,recommendedLevel:[10,14],minPlayerLevel:10,prerequisites:[],acceptor:"smith",submitTo:"smith",
 objectives:[{key:"forge-first",kind:"forge-confirm",goal:1,after:[],target:"smith"}],
 acceptCues:["FT-01","FT-02","FT-08","FT-03"],readyCues:["FT-05"],completedCues:["FT-06","FT-07"],
 scenes:[{objective:"forge-first",cues:["FT-04"]}],
 reward:{experience:300,jobExperience:150,coins:60,items:[{itemTypeId:"potion.hp-s",qty:2},{itemTypeId:"potion.mp-s",qty:1}]},
} as const;
