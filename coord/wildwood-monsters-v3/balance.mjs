import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {EMBERCLIFF_TYPES} from '../../packages/shared/src/data/embercliff-monsters.ts';
import {SHIELD_FLOW,higherMonsterDamagePct} from '../../packages/shared/src/data/group-combat.ts';
import {applyShieldHit,levelBreak,BREAK_CAP_PCT} from '../../packages/shared/src/rules/monster-shield.ts';
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts';
import {MAX_LEVEL,expAfterLevelGap} from '../../packages/shared/src/data/progression.ts';
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts';
import {ELEMENT_NAME,weakTo} from '../../packages/shared/src/rules/elements.ts';
import {isInArea} from '../../packages/shared/src/rules/geometry.ts';

const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,s)=>writeFileSync(new URL(f,import.meta.url),s);
const ember=read('../embercliff-monsters/profiles.json');
const winter=read('../winterstorm-68/balance.json');
const sun=read('../sun-ruins-52/balance.json');
const white=read('../whitecrown-monsters/balance.json');
assert.equal(MAX_LEVEL,50);

const models=[
 {key:'thornseed',name:'เขี้ยวเมล็ดหนาม',lo:50,hi:52,element:'plant',role:'จู่โจมไว',hpFactor:.94,shieldFactor:.88,dpsFactor:.99,period:3100,windup:560,recovery:520,speed:126,shape:'rect',reach:135,width:54,
  move:'พุ่งเขี้ยวหนาม',passive:'หนามยืดทะลวง',trigger:'ทุกการเริ่มง้างรอบที่ 3 ต่อชีวิต นับแม้ถูก BREAK หรือโจมตีพลาด',effect:'เปลี่ยนแนวแทงระยะ 135 กว้าง 54 เป็นระยะ 185 กว้าง 48 หน่วย ง้างเพิ่มเป็น 740 ms ดาเมจเท่าเดิม ล็อกแนวเดิมตั้งแต่เริ่มง้าง',counter:'หลบด้านข้างของแนวแทง โดยเฉพาะรอบหนามยืดที่ถอยตรงอาจยังโดน',extension:{every:3,reach:185,width:48,windup:740}},
 {key:'sporemaw',name:'อสูรเห็ดกลืนราก',lo:52,hi:54,element:'plant',role:'คุมพื้นที่ประชิด',hpFactor:1.02,shieldFactor:1.02,dpsFactor:1.00,period:3800,windup:770,recovery:650,speed:94,shape:'cone',reach:135,spread:115,
  move:'งับก้ามเห็ด',passive:'ก้ามรากซ้ำจุด',trigger:'ทุกการเริ่มง้าง ล็อกแนวงับและจุดรากใต้ปากห่างจากตัวมอน 95 หน่วย',effect:'งับพัดด้านหน้า 65% ที่ 770 ms ต่อด้วยรากกระแทกวงกลมรัศมี 72 หน่วย ณ จุดเดิม 35% อีก 500 ms ไม่เล็งใหม่ แม้ฮิตแรกพลาดยังเกิดวงเดิม',counter:'ขยับออกจากพัดและวงราก หรือหลังเห็นงับแรกให้ถอยออกจากจุดเดิมก่อนรากกระแทก',echo:{gap:500,offset:95,radius:72,ratio:.65}},
 {key:'runeeye',name:'เนตรศิลาจารึก',lo:54,hi:56,element:'earth',role:'เกราะหน้าและหมัดหนัก',hpFactor:1.06,shieldFactor:1.10,dpsFactor:.99,period:4200,windup:950,recovery:800,speed:82,shape:'cone',reach:158,spread:110,
  move:'หมัดผนึกศิลา',passive:'สลักตั้งรับ',trigger:'เริ่มง้างขณะยังมี Shield',effect:'680 ms แรกด้านหน้าในพัด 100° ลดดาเมจที่เข้ามา 20% ก่อนแบ่งลง Shield/HP ส่วนด้านข้างและด้านหลังรับเต็ม หมดเมื่อครบเวลาหรือ Shield แตก ไม่กันตลอดเวลา',counter:'โจมตีด้านข้าง/ด้านหลัง หรือรอช่วงเปิดผนึกแล้วสวน การ BREAK ตัดการตั้งรับ',guard:{ms:680,spread:100,multiplier:.8}},
 {key:'springroot',name:'ภูตวารีพันราก',lo:56,hi:58,element:'water',role:'คุมระยะกลาง',hpFactor:.96,shieldFactor:.93,dpsFactor:1.00,period:3870,windup:820,recovery:670,speed:112,shape:'cone',reach:188,spread:90,
  move:'กระแสวารีตัดราก',passive:'วังวนลอดราก',trigger:'ทุกการเริ่มง้างรอบคู่ ล็อกจุดวงน้ำห่างจากมอนไปด้านหน้า 125 หน่วย',effect:'เปลี่ยนพัดปกติเป็นวงแหวนรัศมี 45–100 หน่วยรอบจุดที่ล็อก ฮิตเดียวเต็มงบ รอบคี่ใช้พัดเดิม ไม่ติดตามผู้เล่นและไม่มีดาเมจค้าง',counter:'รอบคู่ก้าวเข้าช่องว่างกลางวง หรือออกนอกรัศมี 100 หน่วยก่อนน้ำกระแทก',ring:{every:2,offset:125,inner:45,outer:100}},
 {key:'thornblade',name:'เพชฌฆาตเคียวพฤกษา',lo:58,hi:60,element:'plant',role:'คมคู่ผสมระยะ',hpFactor:1.02,shieldFactor:1.00,dpsFactor:1.04,period:4130,windup:810,recovery:750,speed:106,shape:'cone',reach:160,spread:110,
  move:'เคียวสลับแทง',passive:'คมแรกเปิดทาง',trigger:'ทุกครั้งที่เริ่มง้าง คมแรกสลับด้านซ้าย/ขวาตามรอบ ล็อกแนวทั้งสองไว้ทันที',effect:'กวาดคมแรกพัดเอียง ±30° ระยะ 160 กว้าง 110° ทำดาเมจ 45% จากนั้น 460 ms แทงแนวกลางระยะ 195 กว้าง 54 ทำดาเมจ 55% ไม่ไล่หมุนตามเป้า',counter:'เลือกด้านตรงข้ามคมแรก แล้วขยับออกจากแนวแทงตรงกลาง หรือ BREAK ตัดคมหลัง',combo:{angle:30,gap:460,reach:195,width:54,ratio:.45}},
 {key:'rootcolossus',name:'อสูรรากพฤกษาบรรพกาล',lo:60,hi:62,element:'earth',role:'มอนปกติร่างหนักระดับสูง',hpFactor:1.11,shieldFactor:1.13,dpsFactor:1.04,period:5100,windup:1060,recovery:930,speed:76,shape:'cone',reach:188,spread:125,
  move:'หมัดรากถล่ม',passive:'แก่นแตกสะบัดราก',trigger:'HP ≤50% ครั้งแรกต่อชีวิต เริ่มรูปแบบใหม่ตั้งแต่รอบถัดไปและคงไว้จนตาย/เกิดใหม่',effect:'ก่อนเข้าเฟสทุบด้านหน้าฮิตเดียวเต็ม หลังเข้าเฟสทุบหน้า 65% ที่ 1060 ms ตามด้วยสะบัดรากด้านหลัง 35% อีก 620 ms พัดหลังระยะ 170 กว้าง 110° ทิศหน้า/หลังล็อกตั้งแต่เริ่มง้าง ไม่เพิ่มดาเมจรวม',counter:'ยืนด้านข้างนอกพัดทั้งสอง หรือหลบหน้าแล้วอย่ารีบอ้อมไปยืนในพัดหลังจนฮิตที่สองผ่าน',phase:{hpPct:50,gap:620,rearReach:170,rearSpread:110,ratio:.65}}
].map(m=>({...m,weak:weakTo(m.element)}));

// Same baseline used in approved S-01 and E-01 proposals, preserving the regional progression.
const baselineFor=level=>{
 const ref=ember.reference.find(p=>p.level===level);
 if(ref)return {hp:ref.hp,shield:ref.shield,dps:ref.dps,source:level===58?'S-01 extrapolated baseline':'S-01 reference from live maps'};
 const w=winter.rows.find(p=>p.level===level)?.baseline;
 assert(w,`Missing E-01 reference level ${level}`);
 return {hp:w.hp,shield:w.shield,dps:w.dps,source:'Approved E-01 proposal baseline'};
};
const round5=n=>Math.round(n/5)*5;
const split=(n,ratio)=>[Math.round(n*ratio),n-Math.round(n*ratio)];
function trial(p,damage,interval,playerLevel=p.level,guarded=false){
 const def={max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct};
 let state={hp:p.hp,shield:p.shield,stunUntil:0},refill=Infinity,firstBreak=0,breaks=0;
 const damagePct=higherMonsterDamagePct(playerLevel,p.level);
 const scaled=Math.max(1,Math.floor(damage*monsterArmorFactor(p.level,0,p.armor)*damagePct/100));
 for(let hits=1;hits<=2000;hits++){
  const now=(hits-1)*interval;
  if(now>=refill){state.shield=p.shield;refill=Infinity;}
  const active=guarded&&state.shield>0&&now%p.period<680;
  const h=applyShieldHit(state,def,Math.round(scaled*(active?.8:1)),now);
  if(h.broke&&!h.killed){assert.equal(h.bonusPct,0);firstBreak ||= hits;breaks++;refill=h.stunUntil+SHIELD_FLOW.refillAfterStunMs;}
  if(h.killed)return {hits,seconds:now/1000,firstBreak,breaks,damagePct};
  state={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil};
 }
 throw Error(`Trial did not finish: ${p.key}.${p.level}`);
}
const rows=[];
for(const m of models){
 for(let level=m.lo;level<=m.hi;level++){
  const baseline=baselineFor(level),hit=Math.round(baseline.dps*m.dpsFactor*m.period/1000);
  const exp=Math.round(210+5.5*(level-49)),job=jobExpFromBaseExp(exp);
  const ratio=m.echo?.ratio??m.combo?.ratio;
  const p={key:m.key,name:m.name,level,element:m.element,hp:round5(baseline.hp*m.hpFactor),shield:round5(baseline.shield*m.shieldFactor),armor:level,hit,parts:ratio?split(hit,ratio):[hit],phaseParts:m.phase?split(hit,m.phase.ratio):undefined,
   period:m.period,dps:hit*1000/m.period,exp,job,net:expAfterLevelGap(exp,level,level),netJob:expAfterLevelGap(job,level,level),capExp:expAfterLevelGap(exp,MAX_LEVEL,level),capJob:expAfterLevelGap(job,MAX_LEVEL,level),...levelBreak(level),baseline};
  p.trials=[[100,500],[160,550],[245,700]].map(([d,t])=>trial(p,d,t));p.atCap=trial(p,160,550,MAX_LEVEL);
  if(m.guard)p.guardTrial=trial(p,160,550,level,true);
  assert(p.hp>0&&p.shield>0&&p.stunMs>=400&&p.bonusPct===14);
  assert(p.dps>=baseline.dps*.96&&p.dps<=baseline.dps*1.06);
  assert.equal(p.parts.reduce((a,b)=>a+b,0),hit);
  if(p.phaseParts)assert.equal(p.phaseParts.reduce((a,b)=>a+b,0),hit);
  assert.equal(p.atCap.damagePct,higherMonsterDamagePct(MAX_LEVEL,level));
  if(p.atCap.damagePct===100)assert.equal(p.atCap.seconds,p.trials[1].seconds);else assert(p.atCap.seconds>p.trials[1].seconds);
  assert.equal(applyShieldHit({hp:10000,shield:0,stunUntil:p.stunMs},{max:p.shield,stunMs:p.stunMs,bonusPct:99},100,p.stunMs-1).bonusPct,BREAK_CAP_PCT);
  assert.equal(applyShieldHit({hp:10000,shield:0,stunUntil:p.stunMs},{max:p.shield,stunMs:p.stunMs,bonusPct:99},100,p.stunMs).bonusPct,0);
  rows.push(p);
 }
}
assert.equal(rows.length,18);
assert.deepEqual([...new Set(rows.map(p=>p.level))],Array.from({length:13},(_,i)=>50+i));
for(const m of models){const a=rows.filter(p=>p.key===m.key);for(let i=1;i<a.length;i++){assert(a[i].hp>a[i-1].hp&&a[i].shield>a[i-1].shield&&a[i].exp>a[i-1].exp);}}

// Deterministic proposal model using game geometry. Direction is fixed at +x in each scenario.
const rad=d=>d*Math.PI/180;
const area=(shape,angle,reach,extent)=>shape==='rect'?{shape,x:0,y:0,angle:rad(angle),length:reach,width:extent}:{shape:'cone',x:0,y:0,angle:rad(angle),radius:reach,spread:rad(extent)};
const circle=(x,radius)=>({shape:'circle',x,y:0,radius});
function plan(m,p,{cycle=1,hpPct=100,phaseLatched=false}={}){
 const base=area(m.shape,0,m.reach,m.width??m.spread);
 if(m.extension&&cycle%m.extension.every===0)return [{at:m.extension.windup,damage:p.hit,area:area('rect',0,m.extension.reach,m.extension.width)}];
 if(m.echo)return [{at:m.windup,damage:p.parts[0],area:base},{at:m.windup+m.echo.gap,damage:p.parts[1],area:circle(m.echo.offset,m.echo.radius)}];
 if(m.ring&&cycle%m.ring.every===0)return [{at:m.windup,damage:p.hit,area:circle(m.ring.offset,m.ring.outer),inner:m.ring.inner}];
 if(m.combo)return [{at:m.windup,damage:p.parts[0],area:area('cone',cycle%2?-m.combo.angle:m.combo.angle,m.reach,m.spread)},{at:m.windup+m.combo.gap,damage:p.parts[1],area:area('rect',0,m.combo.reach,m.combo.width)}];
 if(m.phase&&(phaseLatched||hpPct<=m.phase.hpPct))return [{at:m.windup,damage:p.phaseParts[0],area:base},{at:m.windup+m.phase.gap,damage:p.phaseParts[1],area:area('cone',180,m.phase.rearReach,m.phase.rearSpread)}];
 return [{at:m.windup,damage:p.hit,area:base}];
}
function contacts(beats,positions,breakAt=Infinity){
 return beats.flatMap((b,i)=>{
  const {x,y}=positions[i]??positions.at(-1);
  if(b.at>=breakAt||!isInArea(b.area,x,y,0))return [];
  if(b.inner&&Math.hypot(x-b.area.x,y-b.area.y)<b.inner)return [];
  return [{hitIndex:i,damage:b.damage}];
 });
}
function guard(m,p,shield,elapsed){
 return m.guard&&shield>0&&elapsed>=0&&elapsed<m.guard.ms&&p.x/Math.hypot(p.x,p.y)>=Math.cos(rad(m.guard.spread/2))-1e-9?m.guard.multiplier:1;
}
const checks=[];
function check(name,fn){fn();checks.push(name);}
let contactScenarios=0;
for(const m of models){for(const p of rows.filter(p=>p.key===m.key)){
 for(const v of [{cycle:1,hpPct:100},{cycle:2,hpPct:100},{cycle:3,hpPct:49}]){
  const b=plan(m,p,v);assert(b[0].at>=500&&b.at(-1).at+m.recovery<m.period);
  assert.equal(b.reduce((n,h)=>n+h.damage,0),p.hit);
  assert.equal(contacts(b,[{x:0,y:280}]).length,0);
  assert.equal(contacts(b,[{x:95,y:0}],b[0].at).length,0);
  contactScenarios++;
 }
}}
const m=k=>models.find(p=>p.key===k),p=k=>rows.find(p=>p.key===k);
check('หนามยืด: รอบ 1–2 ระยะเดิม รอบ 3 ระยะยาว ง้างเพิ่ม ดาเมจเท่าเดิม หลบข้างได้',()=>{let a=plan(m('thornseed'),p('thornseed'),{cycle:2}),b=plan(m('thornseed'),p('thornseed'),{cycle:3});assert.equal(contacts(a,[{x:170,y:0}]).length,0);assert.equal(contacts(b,[{x:170,y:0}])[0].damage,p('thornseed').hit);assert.equal(contacts(b,[{x:170,y:30}]).length,0);assert.equal(b[0].at,740);});
check('ก้ามราก: ล็อกจุดสองฮิต หลบหลังฮิตแรกหรือ BREAK คั่นได้',()=>{let b=plan(m('sporemaw'),p('sporemaw'));assert.equal(contacts(b,[{x:95,y:0}]).reduce((n,h)=>n+h.damage,0),p('sporemaw').hit);assert.equal(contacts(b,[{x:95,y:0},{x:95,y:100}]).length,1);assert.equal(contacts(b,[{x:95,y:0}],900).length,1);assert.equal(contacts(b,[{x:95,y:110},{x:95,y:0}])[0].hitIndex,1);});
check('สลักตั้งรับ: ด้านหน้าเท่านั้น มีโล่และยังอยู่ใน 680 ms',()=>{const a=m('runeeye');assert.equal(guard(a,{x:90,y:0},1,679),.8);assert.equal(guard(a,{x:0,y:90},1,679),1);assert.equal(guard(a,{x:-90,y:0},1,679),1);assert.equal(guard(a,{x:90,y:0},0,100),1);assert.equal(guard(a,{x:90,y:0},1,680),1);});
check('วังวนลอดราก: รอบคู่ช่องกลางและนอกวงปลอดภัย ขอบในเริ่มโดน',()=>{const a=m('springroot'),q=p('springroot');assert.equal(contacts(plan(a,q,{cycle:1}),[{x:125,y:0}]).length,1);const b=plan(a,q,{cycle:2});assert.equal(contacts(b,[{x:125,y:0}]).length,0);assert.equal(contacts(b,[{x:80,y:0}]).length,1);assert.equal(contacts(b,[{x:125,y:101}]).length,0);assert.equal(contacts(b,[{x:125,y:70}])[0].damage,q.hit);});
check('คมแรกเปิดทาง: สลับข้างตามรอบ คมแทงตรงคงแนว หลบและ BREAK ได้',()=>{const a=m('thornblade'),q=p('thornblade'),b=plan(a,q,{cycle:1}),c=plan(a,q,{cycle:2});assert.equal(contacts(b,[{x:90,y:-85}]).length,1);assert.equal(contacts(c,[{x:90,y:-85}]).length,0);assert.equal(contacts(c,[{x:90,y:85}]).length,1);assert.equal(contacts(b,[{x:110,y:0}]).reduce((n,h)=>n+h.damage,0),q.hit);assert.equal(contacts(b,[{x:110,y:0}],850).length,1);assert.equal(contacts(b,[{x:110,y:0},{x:110,y:40}]).length,1);});
check('แก่นแตก: เริ่มเฟสที่ครึ่ง HP ในรอบใหม่ คงเฟสแม้ HP เพิ่ม หน้า/หลังแยกและ BREAK ตัดฮิตหลัง',()=>{const a=m('rootcolossus'),q=p('rootcolossus');assert.equal(plan(a,q,{hpPct:51}).length,1);const b=plan(a,q,{hpPct:50});assert.equal(plan(a,q,{hpPct:65,phaseLatched:true}).length,2);assert.equal(contacts(b,[{x:135,y:0}])[0].damage,q.phaseParts[0]);assert.equal(contacts(b,[{x:-135,y:0}])[0].damage,q.phaseParts[1]);assert.equal(contacts(b,[{x:0,y:120}]).length,0);assert.equal(contacts(b,[{x:135,y:0},{x:-135,y:0}]).reduce((n,h)=>n+h.damage,0),q.hit);assert.equal(contacts(b,[{x:135,y:0},{x:-135,y:0}],1200).length,1);});

const fields=['name','level','element','hp','armor','shield','hit','parts','phaseParts','dps','exp','job','net','netJob','capExp','capJob','stunMs','bonusPct','period'];
const csv=[fields.join(','),...rows.map(p=>fields.map(k=>Array.isArray(p[k])?'"'+p[k].join('+')+'"':p[k]??'').join(','))].join('\n');
save('balance.csv','\ufeff'+csv+'\n');
const data={status:'owner-approved',map:'wildwood-01',source:{live:'85fe841a5',main:'f83bb9966',baselines:['coord/embercliff-monsters/profiles.json','coord/winterstorm-68/balance.json']},currentCap:MAX_LEVEL,models,rows,checks,simulationScenarios:rows.length*4,guardScenarios:rows.filter(p=>p.guardTrial).length,contactScenarios};
save('balance.json',JSON.stringify(data,null,2)+'\n');
const table=(headers,body)=>[headers,headers.map(()=> '---'),...body].map(a=>'| '+a.join(' | ')+' |').join('\n');
const damage=p=>p.phaseParts?`${p.hit} / ${p.phaseParts.join('+')}`:p.parts.join('+');
const compareActual=EMBERCLIFF_TYPES.filter(t=>[50,52,54,56,58].includes(t.level));
const md=`# G6.104 · ป่าพฤกษาบรรพกาล W-01 · สเตตัสและพาสซีฟ V1

เจ้าของรับภาพมอนทั้ง 6 ตัวแล้ว · [ภาพ V3](concept-v3.png) · [หน้าตรวจรายตัว/เลเวล](review.html) · [CSV](balance.csv) · [ข้อมูลคำนวณ](balance.json)

เจ้าของรับค่าสู้อย่างเป็นทางการ 2 ม.ค. 2027 · 18 โปรไฟล์ ครบ Lv.50–62 · อิงฐาน S-01 ที่ผ่านแล้ว (Lv.50–58) และ E-01 ที่ผ่านแบบแล้ว Lv.59–62 · เทียบ W-02, S-01 และ N-03 · EXP ใช้สูตรกลุ่มเดียวกับ E-01/N-03 คือ 210 + 5.5 × (Lv−49) ปัดเป็นจำนวนเต็ม

## คู่เทียบก่อนเข้าพื้นที่

${table(['สถานะ','Lv.','มอน','HP','Shield','EXP'],[...sun.rows.filter(p=>p.level===52).map(p=>['W-02 ผ่านแบบ',p.level,p.name,p.hp,p.shield,p.exp]),...compareActual.map(p=>['S-01 ออนไลน์',p.level,p.name,p.maxHp,p.shield.max,p.exp]),...winter.rows.filter(p=>[59,60,62].includes(p.level)).map(p=>['E-01 ผ่านแบบ',p.level,p.name,p.hp,p.shield,p.exp]),...white.rows.filter(p=>[60,62].includes(p.level)).map(p=>['N-03 รวม runtime รอเปิด',p.level,p.name,p.hp,p.shield,p.exp])])}

## สเตตัสรายระดับ

DEF/MDEF เท่าเลเวลตามสูตรเกม · ดาเมจรวมต่อรอบก่อน DEF ผู้เล่น · อสูรรากแสดงฮิตเต็ม / สองฮิตในเฟสครึ่ง HP · EXP สุทธิกรณีผู้เล่นเลเวลเท่ามอนเมื่อเปิดเพดานแล้ว · เวลาแตกโล่และล้มจำลองโจมตี 160 ทุก 0.55 วิ

${table(['มอน','Lv.','ธาตุ','HP','DEF/MDEF','Shield','ดาเมจ/รอบ','EXP','Job','สุทธิ EXP','สุทธิ Job','BREAK ms','โบนัส','DPS','ฮิตแรกแตก','ล้ม (วิ)'],rows.map(p=>[p.name,p.level,ELEMENT_NAME[p.element],p.hp,p.armor,p.shield,damage(p),p.exp,p.job,p.net,p.netJob,p.stunMs,p.bonusPct+'%',p.dps.toFixed(1),p.trials[1].firstBreak,p.trials[1].seconds.toFixed(1)]))}

## พาสซีฟและท่าโจมตี

${models.map(m=>`### ${m.name} · ${m.passive}\n\n${ELEMENT_NAME[m.element]} · แพ้ ${m.weak.map(e=>ELEMENT_NAME[e]).join('/')} ×1.5 · ${m.role} · ${m.move} · ระยะ ${m.reach} · ความเร็วไล่ ${m.speed} หน่วย/วิ · ง้าง ${m.windup} ms พัก ${m.recovery} ms รอบ ${m.period} ms\n\n- เงื่อนไข ${m.trigger}\n- ผล ${m.effect}\n- รับมือ ${m.counter}`).join('\n\n')}

ทุกท่าล็อกจุดและทิศตอนเริ่มง้าง ตรวจตำแหน่ง ขอบพื้นที่และแนวสายตาฝั่งเซิร์ฟเวอร์ก่อนฮิต ใช้ actionId/hitIndex/targetId กันฮิตซ้ำ · BREAK หรือตายยกเลิกฮิตค้าง · ไม่มีสถานะตรึงตาย ดาเมจที่หลบไม่ได้ หรือการโจมตีจากภาพเอฟเฟกต์ · ใช้แค่จังหวะท่าพื้นฐานและวงเตือนที่มีอยู่เมื่อเชื่อมเกมจริง

## ผลจำลองและข้อจำกัด

- ${rows.length*4} กรณีจำลอง HP/Shield (ผู้เล่นพลังสมมติสามระดับเท่ามอน และ Lv.50) · ${data.guardScenarios} กรณีเกราะหน้าของเนตรศิลาจารึก · ${contactScenarios} กรณีรูปทรงระดับ/รอบ · ${checks.length} กลุ่มทดสอบพาสซีฟผ่าน
- Shield รับ 65% HP รับ 35% · โล่เติมหลังสตันจบ 5 วิ · BREAK ${Math.min(...rows.map(p=>p.stunMs))}–${Math.max(...rows.map(p=>p.stunMs))} ms โบนัส 14% ตามสูตรจริง · ดาเมจที่ Lv.50 ทำใส่ Lv.50–52 = 100%, Lv.53 = 78%, Lv.54 = 56%, Lv.55 = 34%, Lv.56–62 = 25% · EXP ลดตามระยะเลเวล (ยังตัน 50 ตาม G4.58)\n- ตัวเลขเวลาเทียบเป็นเป้านิ่งและพลังสมมติ ไม่รวมธาตุ บัฟ การหลบ คอมโบ เดิน และเวลาเกิดใหม่ · เจ้าของรับค่าแล้ว อยู่ในขั้นออกแบบไอเทม/เรท และจะทดสอบคลาสสองเมื่อเปิดจริง
`;
save('balance.md',md);
const template=readFileSync(new URL('review-template.html',import.meta.url),'utf8');
save('review.html',template.replace('%%DATA%%',JSON.stringify({models,rows,checks,cap:MAX_LEVEL}).replaceAll('<','\\u003c')));
console.log(`PASS ${rows.length} profiles, ${rows.length*4} shield trials, ${data.guardScenarios} guard trials, ${contactScenarios} contact scenarios and ${checks.length} specific passive checks.`);
