// Rates are final probabilities. One draw per eligible kill, no extra roll for a relic.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,v)=>writeFileSync(new URL(f,import.meta.url),JSON.stringify(v,null,2)+'\n');
const {species,proposedExpToNext}=read('../../windmill-bluff-v1/levels.json');
const prior=read('../caravan-camp-01/catalog.json');
const route=species.map(()=>0), stages=[];
let carry=0;
for(const [level,need] of Object.entries(proposedExpToNext)){
 const pool=species.map(s=>s.levels.find(l=>l.level===+level)?.exp??0);
 const ids=pool.flatMap((n,i)=>n?[i]:[]);
 assert.ok(ids.length);
 let n=0;
 while(carry<need){
  const i=ids[n++%ids.length];carry+=pool[i];route[i]++;
 }
 carry-=need;stages.push({from:+level,need,kills:n,carry});
}
const grades=prior.grades,caps=prior.caps;
const sets={windmill:{name:'ผู้พิทักษ์ช่องผา',legacy:[],tiers:[
 {count:2,bonus:{hp:20,break:200}},{count:3,bonus:{damage:175,guard:75}}]}};
const items={},recipes=[];
const add=i=>{assert.ok(!items[i.id]);items[i.id]=i};
const resources=[
 ['ผ้ากระสอบปะชาด','ปมเชือกรุ่ย','ถุงแป้งโรงโม่','ไข่มุกรวงข้าว',15,12,39,220],
 ['แผ่นหินชั้นผา','ปุ่มเท้าสีอำพัน','ปลายหางลายชั้น','โมราผาแดง',16,13,41,235],
 ['คมก้ามเมเปิล','กระดองบิ่น','เมล็ดเมเปิลคู่','ทับทิมใบชาด',16,13,43,245],
 ['ผ้าใบลายลม','ซี่ว่าวงอ','ริบบิ้นลมแดง','ผลึกวายุ',17,14,46,255],
 ['หยดหมอกกลั่น','ปุยขนสีน้ำเงิน','หนวดหยาดน้ำ','ไพลินตาแมว',18,15,48,270],
 ['แกนไม้หุ้มทองเหลือง','หมุดทองแดงคด','กำปั้นไม้แกะ','ใบพัดทองฝังพลอย',19,16,51,290]
];
const pools=['material','trade','collectible','treasure'];
const rid=(i,j)=>'wb-'+species[i].key+'-'+pools[j];
for(const [i,v] of resources.entries())for(const [j,pool] of pools.entries()){
 add({id:rid(i,j),name:v[j],pool,sellPrice:v[4+j],maxStack:99,icon:j*6+i,sheet:'mat'});
}
for(const id of ['hw-starbloom','hw-falls-orchid'])add({...prior.items[id],sheet:'herb'});
const gear=[
 ['crest','หมวกพรานรวงทอง','head','all',{agi:4,vit:2,luk:1,def:6},660,[[0,8],[3,5]],545,'ช่างโรงสีอัดเส้นใยกระสอบเป็นหมวกทรงสูง เสริมปีกด้วยผ้าใบกันลม ติดรวงข้าวคู่ขนนกเหนือขอบปีก'],
 ['coat','เกราะลาดตระเวน','body','all',{vit:6,agi:2,luk:1,def:11},840,[[5,17],[3,10],[0,4]],675,'เกราะหนังคาดสายเฉียง เสริมบ่าด้วยแผ่นไม้หุ้มโลหะ ฝั่งตรงข้ามคลุมผ้ากันลมปักตราสันผา'],
 ['legs','กางเกงนักไต่ผา','legs','all',{agi:5,vit:2,dex:2,def:6},700,[[1,11],[2,4]],560,'กางเกงทรงตรงมีกระเป๋าข้าง แผ่นหินสามชั้นรัดต้นขาด้วยตะขอจากก้ามเมเปิล ปลายขามีปลอกหนังแยกจากรองเท้า'],
 ['saber','ดาบใหญ่ผ่าเมเปิล','sword','warrior',{str:8,dex:4,vit:1,atk:29},1020,[[2,10],[5,14]],840,'ใบดาบหน้ากว้างปลายตัดเฉียง มีร่องชาดตามแนวสัน โกร่งก้ามเมเปิลกันคมที่ไถลลงหามือ'],
 ['staff','คทากิ่งหมอก','staff','mage',{int:11,dex:2,matk:40},1020,[[4,15],[5,14]],840,'แกนไม้โรงสีแกะเป็นกิ่งแยกสองง่าม โอบผลึกจากหยดหมอกที่เกาะหางแมวป่า'],
 ['bow','ธนูไม้โค้งคู่','bow','archer',{dex:12,agi:6,vit:3,atk:29},1020,[[3,2,1],[5,14]],840,'นำซี่ว่าวไม้ไผ่มาดัดขึ้นรูป ประกบกับไม้จากแกนโม่เป็นปีกธนูคืนตัวเร็ว ปลายทั้งสองขึงสายเส้นเดียว'],
 ['wall','โล่สันผารวงทอง','shield','warrior',{vit:6,dex:1,str:1,def:21},840,[[5,11],[3,7]],680,'ไม้แกนโม่เรียงเป็นแผงทรงว่าวปลายแหลม หุ้มขอบเหล็กและบุด้านจับด้วยผ้าใบ ตรารวงข้าวใต้ยอดผาเป็นเครื่องหมายของหน่วยยาม'],
 ['book','ตำราเนตรผลึก','spellbook','mage',{vit:4,dex:3,luk:1,mp:42,def:5,matk:10},840,[[4,15],[0,5]],680,'เล่มหนังเขียวเข้มเข้ามุมทองเหลือง ปกฝังผลึกทรงตาแมวที่กลั่นจากหมอก เส้นใยกระสอบใช้เย็บสันตำรา'],
 ['diadem','หน้ากากฮูกตะวัน','head','all',{vit:2,agi:3,luk:2,hp:24,mp:18},1250,null,0,'หน้ากากของยามกลางคืนประจำโรงสี ขอบทองเป็นรูปขนปีกนกฮูก สวมช่องศีรษะแทนหมวกพรานได้ แลก DEF กับ HP และ MP']
];
for(const [icon,[key,name,kind,cls,stats,sellPrice,parts,fee,description]] of gear.entries()){
 const id='wb-'+key,role=cls==='all'?'armor':['shield','spellbook'].includes(kind)?'secondary':'primary';
 const slot=cls==='all'?kind:kind==='sword'||kind==='staff'?'right-hand':'left-hand';
 add({id,name,family:'windmill',slot,kind,classes:cls==='all'?'all':[cls],minLevel:35,stats,sellPrice,maxStack:1,pool:parts?'equipment':'mapRare',icon,sheet:'gear-v2',role,description});
 if(parts)recipes.push({output:id,quantity:1,grade:'common',options:[],ingredients:parts.map(([i,qty,poolIndex=0])=>({id:rid(i,poolIndex),qty})),fee});
}
add({id:'wb-mill',name:'กังหันจิ๋วยอดผา',pool:'mapRare',sellPrice:2400,maxStack:99,icon:9,sheet:'gear',description:'แบบจำลองโรงสีหลังแรกบนหน้าผา ใบพัดทั้งสี่ทำจากผ้าใบผืนเดียวกับโรงสีจริง ของสะสมสำหรับขาย ไม่มีค่าสู้'});
// unit = 0.001 percentage point. Common paths and gear are one mutually exclusive table.
const equipment=[
 {crest:680},
 {legs:460},
 {saber:290},
 {bow:283,coat:215},
 {staff:211,book:198},
 {saber:231,staff:231,bow:231,wall:265,coat:245}
];
const tables=species.map((s,i)=>{
 const rows=[];
 function put(itemTypeId,units){
  const {pool}=items[itemTypeId];rows.push({itemTypeId,pool,units,winnerChance:units/100000,min:1,max:1});
 }
 put('wb-mill',10);put('wb-diadem',50);
 for(const [k,n] of Object.entries(equipment[i]))put('wb-'+k,n);
 for(const [j,n] of [38000,14000,3000,300].entries())put(rid(i,j),n);
 put([1,3,4].includes(i)?'hw-falls-orchid':'hw-starbloom',30000);
 const remaining=100000-rows.reduce((a,b)=>a+b.units,0);
 return {key:s.key,name:s.name,kills:route[i],levels:s.levels.map(l=>l.level),rows,none:remaining/100000};
});
const affixes={
 weights:{primary:{damage:35,crit:30,break:25,mp:10},secondary:{hp:35,guard:35,break:20,mp:10},head:{mp:30,hp:30,crit:25,damage:15},body:{hp:40,guard:30,mp:20,damage:10},legs:{hp:30,crit:30,guard:20,mp:20}},
 tiers:[65,30,5],values:{hp:[4,6,8],mp:[3,4,5],damage:[35,55,75],crit:[25,40,55],break:[60,90,120],guard:[20,30,40]},
 levelMultiplier:1.5,unique:true
};
save('catalog.json',{affixes,mapId:'windmill-bluff-01',status:'proposed',betaEnabled:false,policy:prior.policy,unitDenominator:100000,grades,caps,items,legacy:{},sets,tables,recipes,stages});
