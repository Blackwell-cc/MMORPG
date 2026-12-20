// Rates are final probabilities. One draw per eligible kill, no extra roll for a relic.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,v)=>writeFileSync(new URL(f,import.meta.url),JSON.stringify(v,null,2)+'\n');
const {species,proposedExpToNext}=read('../../amber-grove-v1/levels.json');
const prior=read('../windmill-bluff-01/catalog.json');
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
const sets={amber:{name:'ผู้เฝ้ารากแก้ว',legacy:[],tiers:[
 {count:2,bonus:{hp:26,mp:15}},{count:3,bonus:{damage:200,break:150}}]}};
const items={},recipes=[];
const add=i=>{assert.ok(!items[i.id]);items[i.id]=i};
const resources=[
 ['วุ้นหยดแก้ว','เกล็ดปลาทอง','ครีบโคมพลิ้ว','มุกมัจฉาคราม',17,14,44,245],
 ['แร่อำพันดิบ','เศษหินกราม','เขี้ยวอำพัน','นัยน์ตาศิลา',18,15,46,260],
 ['แก่นไม้ตอเก่า','ฟันเลื่อยบิ่น','เลื่อยมือโจร','เหรียญวงปี',18,15,48,275],
 ['เปลือกเบิร์ชม้วน','ท่อขลุ่ยร้าว','ขลุ่ยสามเสียง','เข็มกลัดใบเบิร์ชเงิน',19,16,51,290],
 ['เขากวางเพลิง','กีบเถ้าถ่าน','จี้เขากวางชาด','ทับทิมเปลวเพลิง',20,17,54,305],
 ['รากแก้วมีชีวิต','ปมรากแห้ง','กำไลรากถัก','หัวใจเถาอำพัน',21,18,57,325]
];
const pools=['material','trade','collectible','treasure'];
const rid=(i,j)=>'ag-'+species[i].key+'-'+pools[j];
for(const [i,v] of resources.entries())for(const [j,pool] of pools.entries()){
 add({id:rid(i,j),name:v[j],pool,sellPrice:v[4+j],maxStack:99,icon:j*6+i,sheet:'mat'});
}
for(const id of ['hw-starbloom','hw-falls-orchid'])add({...prior.items[id],sheet:'herb'});
const gear=[
 ['crest','ฮู้ดเบิร์ชขาว','head','all',{agi:4,vit:3,luk:1,def:7},740,[[3,11],[0,5]],600,'ช่างป่าซ้อนเปลือกเบิร์ชไว้ข้างขมับ เคลือบวุ้นใสกันละอองน้ำจากบ่อน้ำตก'],
 ['coat','เสื้อเกราะผู้เฝ้ารากแก้ว','body','all',{vit:7,agi:2,luk:1,def:13},940,[[5,19],[3,9],[4,8]],750,'แผ่นเบิร์ชบนบ่าเย็บด้วยรากที่ยังมีชีวิต ผงเขากวางอบสายหนังให้อยู่ทรง เข็มขัดติดกับเสื้อ'],
 ['legs','กางเกงลุยพงอำพัน','legs','all',{agi:5,vit:3,dex:2,def:7},780,[[1,11],[2,6]],625,'กางเกงหนังทรงหลวม เสริมสนับเข่าอำพันบนฐานไม้จากเพิงคนตัดไม้'],
 ['saber','ดาบคลื่นเขาเพลิง','sword','warrior',{str:9,dex:4,vit:2,atk:37},1140,[[2,13],[5,15]],940,'ใบดาบคดเป็นคลื่นตามแนวฟันเลื่อยของโจรหน้าตอ ด้ามไม้หุ้มรากบิดเป็นโกร่งทรงเขากวาง'],
 ['staff','คทาโคมมัจฉา','staff','mage',{int:12,dex:3,matk:46},1140,[[0,9],[5,15]],940,'รากแก้วโอบลูกแก้วจากวุ้นใส เงาปลาทองว่ายวนอยู่ในยอดคทาเหมือนในโดมแมงกะพรุน'],
 ['bow','ธนูเบิร์ชสายราก','bow','archer',{dex:14,agi:6,vit:4,atk:33},1140,[[3,13],[5,15],[4,2]],940,'ปีกไม้เบิร์ชอัดโค้งคู่ ขึงสายจากเส้นรากแก้วที่ยืดหยุ่น ปลายปีกหุ้มเขากวางเคลือบอำพัน'],
 ['wall','โล่เนตรผา','shield','warrior',{vit:7,dex:1,str:1,def:24},940,[[1,13],[2,9]],765,'โล่ไม้ทรงรีขอบสมมาตร อำพันกลางโล่เจียระไนจากผางับ ใช้รับแรงตรงกลาง'],
 ['book','ตำราเสียงพฤกษ์','spellbook','mage',{vit:4,dex:4,luk:1,mp:48,def:6,matk:11},940,[[3,13],[0,6]],765,'ชาวป่าจดเสียงขลุ่ยลงบนแผ่นเบิร์ช ผนึกตัวโน้ตด้วยวุ้นจากบ่อน้ำตก'],
 ['diadem','หน้ากากกวางอำพัน','head','all',{vit:2,agi:4,luk:2,hp:28,mp:20},1400,null,0,'หน้ากากพิธีแกะจากเบิร์ชขาว เขาอำพันคู่เลียนแบบกวางศิลา ใช้แทนฮู้ดและนับเข้าเซ็ต แลก DEF กับ HP และ MP']
];
for(const [icon,[key,name,kind,cls,stats,sellPrice,parts,fee,description]] of gear.entries()){
 const id='ag-'+key,role=cls==='all'?'armor':['shield','spellbook'].includes(kind)?'secondary':'primary';
 const slot=cls==='all'?kind:kind==='sword'||kind==='staff'?'right-hand':'left-hand';
 add({id,name,family:'amber',slot,kind,classes:cls==='all'?'all':kind==='sword'?['warrior','novice','hunter-trainee']:kind==='shield'?['warrior','novice']:[cls],minLevel:40,stats,sellPrice,maxStack:1,pool:parts?'equipment':'mapRare',icon,sheet:'gear',role,description});
 if(parts)recipes.push({output:id,quantity:1,grade:'common',options:[],ingredients:parts.map(([i,qty,poolIndex=0])=>({id:rid(i,poolIndex),qty})),fee});
}
add({id:'ag-leaf',name:'ใบชาดในอำพัน',pool:'mapRare',sellPrice:2700,maxStack:99,icon:9,sheet:'gear',description:'ใบเมเปิลจากกังหันกลางผาที่ลอยมาถูกยางไม้ในป่าผนึกไว้ ของสะสมสำหรับขาย ไม่มีช่องสวมใส่'});
// Units of 0.001 percentage point, single exclusive draw per eligible kill.
const equipment=[
 {staff:388,book:140},
 {wall:242,legs:208},
 {saber:322,legs:235},
 {bow:117,book:146,crest:435},
 {coat:295,bow:150},
 {saber:150,staff:188,bow:154,coat:72}
];
const tables=species.map((s,i)=>{
 const rows=[];
 function put(itemTypeId,units){
  const {pool}=items[itemTypeId];rows.push({itemTypeId,pool,units,winnerChance:units/100000,min:1,max:1});
 }
 put('ag-leaf',10);put('ag-diadem',50);
 for(const [k,n] of Object.entries(equipment[i]))put('ag-'+k,n);
 for(const [j,n] of [38000,14000,3000,300].entries())put(rid(i,j),n);
 put([0,1,3].includes(i)?'hw-falls-orchid':'hw-starbloom',30000);
 const remaining=100000-rows.reduce((a,b)=>a+b.units,0);
 return {key:s.key,name:s.name,kills:route[i],levels:s.levels.map(l=>l.level),rows,none:remaining/100000};
});
const affixes=prior.affixes;
save('catalog.json',{affixes,mapId:'amber-root-01',status:'approved',betaEnabled:false,policy:prior.policy,unitDenominator:100000,grades,caps,items,legacy:{},sets,tables,recipes,stages});
