// Actual drops and original approved forge odds; time rows are scenarios, not player telemetry.
import fs from "node:fs";
import assert from "node:assert/strict";
for(const m of fs.readFileSync(new URL("../packages/shared/src/data/west-access.ts",import.meta.url),"utf8").matchAll(/process\.env\.(UPCLASS_\w+)/g))process.env[m[1]!]="1";
const [{ITEM_TYPES},{equipmentOf},{forgeStep,forgeStat},{FORGE_L10_ORES,FORGE_L10_COMMON,forgeMaterialIds,classTrainingBlade},{MONSTER_TYPES},{MAP_LAYOUTS},{farmCrowdPlans},{wildCrowdPlans},{dropOdds},{sellPriceAt}]=await Promise.all([
 import("../packages/shared/src/data/items.ts"),import("../packages/shared/src/data/equipment.ts"),import("../packages/shared/src/data/forge.ts"),import("../packages/shared/src/data/forge-materials.ts"),
 import("../packages/shared/src/data/slime.ts"),import("../packages/shared/src/data/maps.ts"),import("../packages/shared/src/data/farm-crowd.ts"),import("../packages/shared/src/data/wild-crowd.ts"),
 import("../packages/shared/src/rules/combat.ts"),import("../packages/shared/src/data/shop.ts")]);
const round=(n:number)=>Math.round(n*100)/100;
const {levelGap}=await import("../packages/shared/src/data/progression.ts");
assert.equal(levelGap(10,10).drop,100,"starting lesson uses the live level-gap drop rule");
const sources:any[]=[];const seen=new Set<string>();
for(const map of Object.values(MAP_LAYOUTS))for(const plan of [...farmCrowdPlans(map.id),...wildCrowdPlans(map.id)]){
 const m=plan.def,key=map.id+":"+m.typeId+":"+m.level;if(seen.has(key))continue;seen.add(key);
 for(const [id,p]of dropOdds(m.drops,m.level))if([...FORGE_L10_ORES,...FORGE_L10_COMMON].includes(id as any))
  sources.push({id,name:ITEM_TYPES[id]!.name,monster:m.name,typeId:m.typeId,level:m.level,mapId:map.id,chance:p*levelGap(10,m.level??1).drop/100,playerLevel:10,levelGapDropPct:levelGap(10,m.level??1).drop,tableChance:m.drops.find(d=>d.itemTypeId===id)?.chance,sell:sellPriceAt("town-buyer",id)??0});
}
for(const id of [...FORGE_L10_ORES,...FORGE_L10_COMMON])assert.ok(sources.some(s=>s.id===id&&s.level>=8&&s.level<=14),"live source "+id);
const gear=Object.values(ITEM_TYPES).filter(i=>{const e=equipmentOf(i.itemTypeId);return e&&(e.minLevel>=10&&e.minLevel<15||classTrainingBlade(i.itemTypeId))&&forgeStat(i.itemTypeId);}).map(i=>{
 const e=equipmentOf(i.itemTypeId)!;
 const drops=Object.values(MONSTER_TYPES).flatMap(m=>{const p=dropOdds(m.drops,m.level).get(i.itemTypeId);return p?[{monster:m.name,typeId:m.typeId,level:m.level,chance:p}]:[];});
 const recipe=forgeStep(0,i.itemTypeId)!;assert.equal(recipe.chance,100);assert.equal(recipe.coins,50);assert.equal(recipe.materials.length,2);
 return {id:i.itemTypeId,name:i.name,minLevel:e.minLevel,hand:e.hand,slot:e.slot,forgeStat:forgeStat(i.itemTypeId)!.stat,drops};
});
const ore=sources.find(s=>s.id===FORGE_L10_ORES[0]&&s.level===10&&s.mapId==="crystal-cavern-01")!;
const common=sources.find(s=>s.id===FORGE_L10_COMMON[0]&&s.level===10&&s.mapId==="hollowwood-01")!;assert.ok(ore&&common);
const steps=Array.from({length:10},(_,n)=>forgeStep(n,"weapon.training-sword")!);
function cumulative(price:(step:typeof steps[number])=>number){const costs:number[]=[];let total=0;return steps.map((step,i)=>{const p=step.chance/100,recovery=costs.slice(step.failure).reduce((a,b)=>a+b,0),cost=(price(step)+(1-p)*recovery)/p;costs.push(cost);total+=cost;return round(total);});}
const tries=cumulative(()=>1),coins=cumulative(s=>s.coins),ores=cumulative(s=>s.materials[0]!.qty),commons=cumulative(s=>s.materials[1]!.qty);
const costs=steps.map((s,i)=>({target:s.target,chance:s.chance,failure:s.failure,coins:s.coins,materials:s.materials.map(m=>({label:m.label,qty:m.qty,ids:forgeMaterialIds(m)})),expectedAttemptsFromZero:tries[i],expectedCoinsFromZero:coins[i],expectedOreFromZero:ores[i],expectedCommonFromZero:commons[i]}));
// Fixed RNG and inverse-CDF geometric trials; separate real Lv10 sources with no drop buff or pity.
let seed=0x6a10844;const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return ((seed>>>0)+.5)/4294967296;};
const rolls=(qty:number,p:number)=>{let n=0;for(let i=0;i<qty;i++)n+=Math.floor(Math.log(1-random())/Math.log(1-p))+1;return n;};
const kills=Array.from({length:20000},()=>rolls(steps[0]!.materials[0]!.qty,ore.chance)+rolls(steps[0]!.materials[1]!.qty,common.chance)).sort((a,b)=>a-b);
const quantiles={p50:kills[Math.floor(kills.length*.5)]!,p90:kills[Math.floor(kills.length*.9)]!,p99:kills[Math.floor(kills.length*.99)]!};
const scenarios=[6,8,10].map(secondsPerKill=>({secondsPerKill,travelReadPickupMinutes:2,p50Minutes:round(quantiles.p50*secondsPerKill/60+2),p90Minutes:round(quantiles.p90*secondsPerKill/60+2),p99Minutes:round(quantiles.p99*secondsPerKill/60+2)}));
const report={kind:"deterministic data audit; simulated independent solo drops at playerLevel10, without buffs; not measured player time",scope:"equipment minLevel10–14 plus Assassin class-training pair (original equip Lv5 unchanged); other equipment retains legacy material recipe",targetGatherMinutes:[5,10],oreSource:ore,commonSource:common,quantiles,scenarios,steps:costs,eligibleGear:gear,sources};
const md=["# G8.44 / G10.80 · สูตรและเควสตีบวกLv10","","เจ้าของเลือกเวลาหาวัตถุดิบครั้งแรกประมาณ5–10นาที ตัวเลขข้างล่างเป็นแบบจำลองจากdropOddsจริงรวมตัวลด43% ไม่ใช่เวลาจับจากผู้เล่น ไม่เปลี่ยนเรทดรอปหรือราคา","",
 "สูตรใหม่ใช้เฉพาะอุปกรณ์ที่กำหนดLv10–14ทุกคลาส และมีดฝึกอาชีพAssassinสองมือ (เกณฑ์สวมเดิมLv5คงเดิม แต่เปลี่ยนคลาสที่Lv10) เลเวลอื่นคงสูตรเดิม ช่วงที่สูงกว่านี้รอเก็บข้อมูลแยก ไม่บังคับผู้เล่นใหม่หาของระดับสูง","",
 "ขึ้น+1ใช้แร่ถ้ำผลึก1ชิ้น + วัสดุเสริม8ชิ้น +50เหรียญ สำเร็จ100% ของในแต่ละกลุ่มใช้ปนกันได้ ไม่นับกองล็อก ตรวจทั้งหมดก่อนหัก และบันทึกพร้อมระดับ/ใบเสร็จ/เครดิตเควสในธุรกรรมเดียว","",
 "แร่: "+FORGE_L10_ORES.map(id=>ITEM_TYPES[id]!.name).join(" หรือ "),"วัสดุเสริม: "+FORGE_L10_COMMON.map(id=>ITEM_TYPES[id]!.name).join(", "),"",
 `เป้าเริ่มต้นคือ${ore.monster}Lv10ที่ถ้ำผลึก (โอกาสจริง${round(ore.chance*100)}%) และ${common.monster}Lv10ที่ป่าโพรงไม้ (${round(common.chance*100)}%) ถ้ำมีทางตรงจากทุ่งใบอ่อน ไม่ต้องผ่านแมพเลเวลสูง`,"",
 "| ขึ้นเป็น | สำเร็จ | ค่าตี | แร่ | วัสดุเสริม | พลาดเหลือ |","|---|---:|---:|---:|---:|---:|",...costs.map(s=>`| +${s.target} | ${s.chance}% | ${s.coins} | ${s.materials[0]!.qty} | ${s.materials[1]!.qty} | +${s.failure} |`),"",
 "โอกาส ค่าตี ผลพลาดและโบนัสเดิมไม่เปลี่ยน บทเรียนไม่บังคับตีเกิน+1 ไม่บังคับซื้ออุปกรณ์ใหม่ถ้ามีชิ้นที่ใช้ได้ และไม่บังคับรอดรอปอาวุธที่หายาก ของฝึกหัดLv10ใช้ได้ ผู้มีของตีแล้วทบทวนกับบรอนแทนจ่ายซ้ำ","",
 "| เวลาต่อมอน (รวมตี/เดินระหว่างตัว) | +เดินทาง/อ่าน/เก็บ | P50 นาที | P90 นาที |","|---|---:|---:|---:|",...scenarios.map(s=>`| ${s.secondsPerKill} วินาที | ${s.travelReadPickupMinutes} นาที | ${s.p50Minutes} | ${s.p90Minutes} |`),"",
 `แบบจำลองต้องล่ารวม P50 ${quantiles.p50} / P90 ${quantiles.p90} ตัว RNGทำให้บางคนใช้เกิน10นาทีได้ ไม่มีการรับประกันดรอปใหม่ กองเดิมที่เก็บไว้ใช้ได้ เวลาจริงขึ้นกับคลาส อุปกรณ์ ยา เส้นเดินและผู้เล่นร่วมแมพ ต้องวัดต่อG18.7`,"",
 "เควส: เปลี่ยนคลาสและLv10→เลือกติดตาม/รับกับบรอน→เตรียมของ→เปิดร้านแท็บตีบวก+0เป็น+1→ปิดร้านส่งบรอน รางวัลครั้งเดียว Base300/Job150/60เหรียญ/HPเล็ก2/MPเล็ก1; กดดูรายละเอียดหรือเลือกติดตามไม่รับงาน/แจกของ","",
 `ตรวจอุปกรณ์ได้${gear.length}ชนิด รายชื่อ ช่วงมอน โอกาสดรอป ต้นทุนเฉลี่ยถึง+10และแหล่งวัตถุดิบอยู่ใน [balance.json](balance.json) บทพูด [dialogue.md](dialogue.md)`,"",
 "สร้างใหม่: node --import tsx tools/forge-material-balance.mts; ตรวจไม่เขียน: เติม --check; ส่งต่อ [coord/forge-tutorial-lv10.md](../../../coord/forge-tutorial-lv10.md)",""];
const {FORGE_TUTORIAL_QUEST,FORGE_TUTORIAL_CUES}=await import("../packages/shared/src/data/forge-tutorial.ts");
const outputs={"data/Quest/forge-tutorial/balance.json":JSON.stringify(report,null,2)+"\n","data/Quest/forge-tutorial/README.md":md.join("\n"),
 "data/Quest/forge-tutorial/quest.json":JSON.stringify({status:"implemented-pending-head-review",authority:"server",quest:FORGE_TUTORIAL_QUEST,cues:FORGE_TUTORIAL_CUES},null,2)+"\n",
 "data/Quest/forge-tutorial/dialogue.md":["# บทพูดตีบวกครั้งแรกกับบรอน","","| คิว | ผู้พูด | บทพูด |","|---|---|---|",...FORGE_TUTORIAL_CUES.map(c=>`| ${c.id} | ${c.speaker} | ${c.text} |`),""].join("\n")};
for(const [path,bytes]of Object.entries(outputs)){const url=new URL("../"+path,import.meta.url);if(process.argv.includes("--check"))assert.equal(fs.readFileSync(url,"utf8").replaceAll("\r\n","\n"),bytes,path);else{fs.mkdirSync(new URL(".",url),{recursive:true});fs.writeFileSync(url,bytes);}}
console.log(JSON.stringify({gear:gear.length,sources:sources.length,oreChance:ore.chance,commonChance:common.chance,quantiles,scenarios}));
