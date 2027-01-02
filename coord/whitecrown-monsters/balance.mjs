import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {EMBERCLIFF_TYPES} from '../../packages/shared/src/data/embercliff-monsters.ts';
import {SHIELD_FLOW,higherMonsterDamagePct} from '../../packages/shared/src/data/group-combat.ts';
import {applyShieldHit,levelBreak,BREAK_CAP_PCT} from '../../packages/shared/src/rules/monster-shield.ts';
import {monsterArmorFactor} from '../../packages/shared/src/rules/novice.ts';
import {MAX_LEVEL,expAfterLevelGap} from '../../packages/shared/src/data/progression.ts';
import {jobExpFromBaseExp} from '../../packages/shared/src/rules/growth.ts';
import {ELEMENT_NAME,weakTo} from '../../packages/shared/src/rules/elements.ts';
import {isInArea} from '../../packages/shared/src/rules/geometry.ts';

const read = f => JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save = (f,content) => writeFileSync(new URL(f,import.meta.url),content);
const concept=read('concept.json');
const previous=read('../winterstorm-68/balance.json');
const actual=EMBERCLIFF_TYPES.filter(m=>m.level>=55&&m.level<=58);
assert.equal(MAX_LEVEL,50);
assert.equal(actual.length,5);
const models=[
 {key:'shard',element:'earth',role:'จู่โจมไว',hpFactor:.96,shieldFactor:.90,dpsFactor:.99,period:3150,windup:570,recovery:500,speed:125,shape:'rect',reach:146,width:54,
  move:'คมผลึกพุ่งแทง',passive:'ผลึกแฉกสามจังหวะ',trigger:'ทุกการเริ่มท่ารอบที่ 3 ต่อชีวิต นับทันทีเมื่อเริ่มง้าง',effect:'แตกแนวแทงเป็นเส้นสองข้าง ±25° ยาว 146 กว้าง 54 ง้าง 740 ms แทน 570 ms ดาเมจรวมเท่าฮิตปกติ ผู้เล่นคนเดิมโดนได้ครั้งเดียวแม้สองแนวซ้อนกัน',counter:'หลบออกด้านข้าง หรือยืนช่องกลางเมื่ออยู่ห่างพอ (ระวังสองแนวซ้อนใกล้ตัว) แล้วสวนช่องพัก',fork:{every:3,angle:25,windup:740}},
 {key:'crescent',element:'water',role:'คุมระยะประชิด',hpFactor:1.01,shieldFactor:1.02,dpsFactor:1.01,period:3900,windup:780,recovery:680,speed:100,shape:'cone',reach:148,spread:125,
  move:'วงจันทร์กวาดคม',passive:'ช่องว่างจันทร์เยือก',trigger:'ทุกการเริ่มท่ารอบคู่',effect:'เปลี่ยนกรวยกวาดหน้าปกติเป็นส่วนโค้งวงแหวน 160° รัศมีด้านใน 82 ด้านนอก 172 หน่วย ฮิตเดียวเท่าเดิม พื้นที่ใกล้ตัวในช่องเว้นปลอดภัย',counter:'ก้าวเข้าช่องว่างวงในในรอบคู่ หรือถอยออกนอกรัศมี 172 และออกด้านข้าง',annulus:{every:2,inner:82,outer:172,spread:160}},
 {key:'cascade',element:'water',role:'โจมตีระยะกลางสองจุด',hpFactor:.96,shieldFactor:.92,dpsFactor:.99,period:4020,windup:850,recovery:650,speed:112,shape:'rect',reach:205,width:60,
  move:'ธารผลึกทะลวง',passive:'จุดตกผลึก',trigger:'เริ่มง้างทุกครั้ง ล็อกแนวและตำแหน่งเป้าหมายขณะง้าง',effect:'กระแทกแนวตรง 65% ที่ 850 ms จากนั้นผลึกยุบลงวงรัศมี 72 ที่ตำแหน่งเดิมของเป้า 35% หลัง 540 ms แม้ฮิตแรกพลาดก็ยังเกิดวงที่ล็อกไว้ ห้ามเล็งซ้ำและห้ามโดนซ้ำในฮิตเดียว',counter:'หลบออกจากเส้นแทงและวงที่ล็อกไว้ก่อนฮิตหลัง หรือ BREAK ตัดท่า',echo:{gap:540,radius:72,split:[.65,.35]}},
 {key:'bastion',element:'earth',role:'แนวหน้าเกราะหนา',hpFactor:1.09,shieldFactor:1.14,dpsFactor:.97,period:4850,windup:1040,recovery:900,speed:77,shape:'cone',reach:154,spread:110,
  move:'ผาน้ำแข็งทับลง',passive:'ผนึกเกราะหลัง',trigger:'เริ่มง้างโดยที่ Shield ยังเหลือ',effect:'ช่วง 740 ms แรก บริเวณ 120° ด้านหลังตามทิศที่ล็อกไว้ลดดาเมจเข้า 20% ก่อนแบ่ง Shield/HP ส่วนหน้าและด้านข้างรับปกติ หมดเมื่อเวลาครบหรือ Shield แตก',counter:'ตีด้านข้างหรือด้านหน้าในช่วงปลอดภัย หรือทำ BREAK ตัดเกราะและสวนในช่วงพัก',rearGuard:{ms:740,spread:120,multiplier:.8}},
 {key:'reaper',element:'wind',role:'อสูรหอกคุมแนวยาว',hpFactor:1.03,shieldFactor:1.02,dpsFactor:1.03,period:4250,windup:830,recovery:700,speed:100,shape:'rect',reach:214,width:62,
  move:'แทงหอกมงกุฎ',passive:'คมหอกปลายเยือก',trigger:'ทุกครั้งที่สัมผัสพื้นที่โจมตี',effect:'ฮิตเดียว ระยะตามแนวแทงต่ำกว่า 149 หน่วยรับ 85% ของดาเมจฐาน ระยะตั้งแต่ 149 ถึง 214 หน่วยรับ 115% ห้ามซ้อนสองช่วง ห้ามผลักหรือตรึงเพิ่ม',counter:'ออกข้างจากเส้นแทง หรือเข้าใกล้ตัวเพื่อเลี่ยงปลายคมหอกเมื่อถอยไม่ทัน',tip:{from:149,innerMultiplier:.85,outerMultiplier:1.15}},
 {key:'crown',element:'water',role:'มอนปกติระดับสูงจังหวะหนัก',hpFactor:1.11,shieldFactor:1.12,dpsFactor:1.04,period:5100,windup:1060,recovery:950,speed:75,shape:'cone',reach:186,spread:125,
  move:'กำปั้นมงกุฎถล่ม',passive:'มงกุฎแตกสองซีก',trigger:'HP เหลือ 50% หรือต่ำกว่าครั้งแรกต่อชีวิต เริ่มเฟสใหม่ได้เมื่อเริ่มรอบถัดไปเท่านั้น',effect:'ก่อนเปลี่ยนเฟสหมัดหน้าฮิตเดียวเต็ม หลังเปลี่ยนเฟสกวาดซ้าย -38° กรวย 100° ดาเมจ 60% ที่ 1060 ms แล้วกวาดขวา +38° ดาเมจ 40% หลัง 610 ms ล็อกทั้งสองแนวตั้งแต่เริ่ม ไม่เพิ่มดาเมจและไม่เร่งรอบ',counter:'หลบออกจากกรวยรวม หรือสลับข้างในช่องระหว่างฮิตหลังหมัดแรกผ่าน BREAK ยกเลิกฮิตที่ค้าง',phase:{hpPct:50,angle:38,spread:100,gap:610,split:[.60,.40]}}
].map((m,i)=>({...m,name:concept.species[i].name,lo:concept.species[i].levels[0],hi:concept.species[i].levels[1],weak:weakTo(m.element)}));

const round5=n=>Math.round(n/5)*5;
const ref=level=>{
 const match=previous.rows.find(p=>p.level===level);
 if(match) return {...match.baseline,source:'E-01 approved baseline'};
 const top=previous.rows.find(p=>p.level===68).baseline;
 const d=level-68;
 assert.ok(d>0);
 return {hp:top.hp+115*d,shield:top.shield+30*d,dps:top.dps+.95*d,source:'extrapolated from E-01'};
};
const split=(hit,ratio)=>[Math.round(hit*ratio),hit-Math.round(hit*ratio)];
function trial(p,damage,interval,playerLevel=p.level,guarded=false){
 const def={max:p.shield,stunMs:p.stunMs,bonusPct:p.bonusPct};
 let state={hp:p.hp,shield:p.shield,stunUntil:0},refill=Infinity,firstBreak=0,breaks=0;
 const pct=higherMonsterDamagePct(playerLevel,p.level);
 const scaled=Math.max(1,Math.floor(damage*monsterArmorFactor(p.level,0,p.armor)*pct/100));
 for(let hits=1;hits<=2000;hits++){
  const now=(hits-1)*interval;
  if(now>=refill){state.shield=p.shield;refill=Infinity;}
  const active=guarded&&state.shield>0&&now%p.period<740;
  const h=applyShieldHit(state,def,Math.round(scaled*(active?.8:1)),now);
  if(h.broke&&!h.killed){assert.equal(h.bonusPct,0);firstBreak ||= hits;breaks++;refill=h.stunUntil+SHIELD_FLOW.refillAfterStunMs;}
  if(h.killed)return {hits,seconds:now/1000,firstBreak,breaks,damagePct:pct};
  state={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil};
 }
 throw Error('trial did not finish: '+p.level);
}
const rows=[];
for(const m of models){
 for(let level=m.lo;level<=m.hi;level++){
  const baseline=ref(level),hit=Math.round(baseline.dps*m.dpsFactor*m.period/1000);
  const exp=Math.round(210+5.5*(level-49)),job=jobExpFromBaseExp(exp);
  const p={key:m.key,name:m.name,level,element:m.element,hp:round5(baseline.hp*m.hpFactor),shield:round5(baseline.shield*m.shieldFactor),armor:level,
   hit,parts:m.echo?split(hit,m.echo.split[0]):[hit],phaseParts:m.phase?split(hit,m.phase.split[0]):undefined,innerHit:m.tip?Math.round(hit*m.tip.innerMultiplier):undefined,outerHit:m.tip?Math.round(hit*m.tip.outerMultiplier):undefined,
   period:m.period,dps:hit*1000/m.period,maxDps:(m.tip?Math.round(hit*m.tip.outerMultiplier):hit)*1000/m.period,
   exp,job,net:expAfterLevelGap(exp,level,level),netJob:expAfterLevelGap(job,level,level),capExp:expAfterLevelGap(exp,MAX_LEVEL,level),capJob:expAfterLevelGap(job,MAX_LEVEL,level),...levelBreak(level),baseline};
  p.trials=[[100,500],[160,550],[245,700]].map(([d,t])=>trial(p,d,t));
  p.atCap=trial(p,160,550,MAX_LEVEL);
  if(m.rearGuard)p.guardTrial=trial(p,160,550,level,true);
  assert(p.hp>0&&p.shield>0&&p.dps>0&&p.stunMs>=400&&p.bonusPct===14);
  assert.equal(p.parts.reduce((a,b)=>a+b,0),hit);
  if(p.phaseParts)assert.equal(p.phaseParts.reduce((a,b)=>a+b,0),hit);
  assert.equal(p.atCap.damagePct,25);
  assert(p.atCap.seconds>p.trials[1].seconds);
  assert.equal(applyShieldHit({hp:10000,shield:0,stunUntil:p.stunMs},{max:p.shield,stunMs:p.stunMs,bonusPct:99},100,p.stunMs-1).bonusPct,BREAK_CAP_PCT);
  assert.equal(applyShieldHit({hp:10000,shield:0,stunUntil:p.stunMs},{max:p.shield,stunMs:p.stunMs,bonusPct:99},100,p.stunMs).bonusPct,0);
  rows.push(p);
 }
}
assert.equal(rows.length,23);
assert.deepEqual([...new Set(rows.map(p=>p.level))],Array.from({length:16},(_,i)=>60+i));

// Proposal-only deterministic contact model: same authoritative area predicate as combat.
// Positions are centre points, origin and direction locked when attack starts, hit once per beat.
const rad=d=>d*Math.PI/180;
const mkArea=(shape,angle,reach,extent)=>shape==='rect'?{shape,x:0,y:0,angle:rad(angle),length:reach,width:extent}:{shape:'cone',x:0,y:0,angle:rad(angle),radius:reach,spread:rad(extent)};
const plan=(m,p,{cycle=1,hpPct=100,phaseLatched=false,target={x:125,y:0}}={})=>{
 const base=mkArea(m.shape,0,m.reach,m.width??m.spread);
 if(m.fork&&cycle%m.fork.every===0)return [{at:m.fork.windup,damage:p.hit,areas:[mkArea('rect',-m.fork.angle,m.reach,m.width),mkArea('rect',m.fork.angle,m.reach,m.width)]}];
 if(m.annulus&&cycle%m.annulus.every===0)return [{at:m.windup,damage:p.hit,areas:[mkArea('cone',0,m.annulus.outer,m.annulus.spread)],minRadius:m.annulus.inner}];
 if(m.echo)return [{at:m.windup,damage:p.parts[0],areas:[base]},{at:m.windup+m.echo.gap,damage:p.parts[1],areas:[{shape:'circle',...target,radius:m.echo.radius}]}];
 if(m.phase&&(phaseLatched||hpPct<=m.phase.hpPct))return [{at:m.windup,damage:p.phaseParts[0],areas:[mkArea('cone',-m.phase.angle,m.reach,m.phase.spread)]},{at:m.windup+m.phase.gap,damage:p.phaseParts[1],areas:[mkArea('cone',m.phase.angle,m.reach,m.phase.spread)]}];
 return [{at:m.windup,damage:p.hit,areas:[base],tip:m.tip}];
};
const contacts=(beats,positions,breakAt=Infinity)=>beats.flatMap((beat,i)=>{
 if(beat.at>=breakAt)return [];
 const {x,y}=positions[i]??positions.at(-1);
 if(Math.hypot(x,y)<(beat.minRadius??0)||!beat.areas.some(a=>isInArea(a,x,y,0)))return [];
 return [{hitIndex:i,damage:beat.tip?Math.round(beat.damage*(x>=beat.tip.from?beat.tip.outerMultiplier:beat.tip.innerMultiplier)):beat.damage}];
});
const guard=(m,source,shield,elapsed)=>m.rearGuard&&shield>0&&elapsed>=0&&elapsed<m.rearGuard.ms&&source.x/Math.hypot(source.x,source.y)<=-Math.cos(rad(m.rearGuard.spread/2))+1e-9?m.rearGuard.multiplier:1;
const checks=[];
function check(name,fn){fn();checks.push(name);}
for(const m of models){
 for(const p of rows.filter(p=>p.key===m.key)){
  for(const variant of [{cycle:1,hpPct:100},{cycle:2,hpPct:100},{cycle:3,hpPct:49}]){
   const beats=plan(m,p,variant);
   assert(beats[0].at>=500&&beats.at(-1).at+m.recovery<m.period);
   assert.equal(contacts(beats,[{x:-250,y:0}]).length,0);
   assert.equal(contacts(beats,[{x:120,y:0}],beats[0].at).length,0);
  }
 }
}
const model=k=>models.find(m=>m.key===k),row=k=>rows.find(p=>p.key===k);
check('ผลึกแฉก: รอบ 1–2 เส้นตรง รอบ 3 สองแนว โดนซ้อนได้แค่ฮิตเดียว',()=>{const m=model('shard'),p=row(m.key);assert.equal(plan(m,p,{cycle:1})[0].areas.length,1);assert.equal(plan(m,p,{cycle:2})[0].areas.length,1);const b=plan(m,p,{cycle:3});assert.equal(b[0].at,740);assert.equal(contacts(b,[{x:45,y:0}]).length,1);assert.equal(contacts(b,[{x:120,y:0}]).length,0);assert.equal(contacts(b,[{x:100,y:47}])[0].damage,p.hit);});
check('จันทร์เยือก: รอบคู่ช่องวงในปลอดภัย และจุดนอกวงไม่โดน',()=>{const m=model('crescent'),p=row(m.key);assert.equal(contacts(plan(m,p,{cycle:1}),[{x:65,y:0}]).length,1);const b=plan(m,p,{cycle:2});assert.equal(contacts(b,[{x:65,y:0}]).length,0);assert.equal(contacts(b,[{x:135,y:0}]).length,1);assert.equal(contacts(b,[{x:180,y:0}]).length,0);});
check('จุดตกผลึก: พื้นที่เดิม ฮิตแยกสองครั้ง หลบหรือ BREAK คั่นได้',()=>{const m=model('cascade'),p=row(m.key),b=plan(m,p,{target:{x:125,y:0}});assert.equal(contacts(b,[{x:125,y:0}]).reduce((a,h)=>a+h.damage,0),p.hit);assert.equal(contacts(b,[{x:125,y:0},{x:125,y:110}]).length,1);assert.equal(contacts(b,[{x:125,y:0}],1000).length,1);assert.equal(contacts(b,[{x:125,y:50},{x:125,y:0}])[0].hitIndex,1);});
check('ผนึกเกราะหลัง: ด้านหลังเท่านั้น ระหว่าง 740 ms และมีโล่',()=>{const m=model('bastion');assert.equal(guard(m,{x:-90,y:0},1,739),.8);assert.equal(guard(m,{x:90,y:0},1,739),1);assert.equal(guard(m,{x:0,y:90},1,739),1);assert.equal(guard(m,{x:-90,y:0},1,740),1);assert.equal(guard(m,{x:-90,y:0},0,100),1);});
check('คมหอก: รอยต่อ 149 หน่วยโดนครั้งเดียว ดาเมจตามปลายคม',()=>{const m=model('reaper'),p=row(m.key),b=plan(m,p);assert.equal(contacts(b,[{x:148,y:0}])[0].damage,p.innerHit);assert.equal(contacts(b,[{x:149,y:0}])[0].damage,p.outerHit);assert.equal(contacts(b,[{x:200,y:50}]).length,0);assert.equal(contacts(b,[{x:215,y:0}]).length,0);});
check('มงกุฎแตก: เฟสเริ่มรอบใหม่ ล็อกซ้าย/ขวา ยกเลิกฮิตหลังเมื่อ BREAK',()=>{const m=model('crown'),p=row(m.key);assert.equal(plan(m,p,{hpPct:51}).length,1);const b=plan(m,p,{hpPct:50});assert.equal(plan(m,p,{hpPct:60,phaseLatched:true}).length,2);assert.equal(contacts(b,[{x:120,y:0}]).reduce((a,h)=>a+h.damage,0),p.hit);assert.equal(contacts(b,[{x:90,y:-75}]).length,1);assert.equal(contacts(b,[{x:90,y:75}]).length,1);assert.equal(contacts(b,[{x:120,y:0}],1200).length,1);});
const columns=['name','level','hp','armor','shield','hit','parts','phaseParts','innerHit','outerHit','dps','maxDps','exp','job','net','netJob','capExp','capJob','stunMs','bonusPct','period'];
const csv=[columns.join(','),...rows.map(p=>columns.map(k=>Array.isArray(p[k])?'"'+p[k].join('+')+'"':p[k]??'').join(','))].join('\n');
save('balance.csv','\ufeff'+csv+'\n');
save('balance.json',JSON.stringify({status:'owner-approved',map:concept.mapId,referenceLive:'646580993',referenceApproved:'coord/winterstorm-68/balance.json',currentCap:MAX_LEVEL,models,rows,checks,simulationScenarios:rows.length*4},null,2)+'\n');
const table=(headers,body)=>[headers,headers.map(()=> '---'),...body].map(x=>'| '+x.join(' | ')+' |').join('\n');
const damage=p=>p.phaseParts?`${p.hit} / ${p.phaseParts.join('+')}`:p.innerHit?`${p.innerHit}–${p.outerHit}`:p.parts.join('+');
const body=rows.map(p=>[p.name,p.level,ELEMENT_NAME[p.element],p.hp,p.armor,p.shield,damage(p),p.exp,p.job,p.net,p.netJob,p.stunMs,p.bonusPct+'%',p.dps.toFixed(1),p.trials[1].firstBreak,p.trials[1].seconds.toFixed(1)]);
const md=`# G6.228 · ธารน้ำแข็งมงกุฎขาว · สเตตัสและพาสซีฟ V1

เจ้าของรับภาพมอนทั้ง 6 ตัวแล้ว · [ภาพที่รับ](concept-v1.png) · [หน้าตรวจค่าสู้](review.html) · [CSV](balance.csv) · [ข้อมูลคำนวณ](balance.json)

${rows.length} โปรไฟล์ ครบ Lv.60–75 · สเตตัสและพาสซีฟเจ้าของรับแล้ว 2 ม.ค. 2027 · รุ่นเกมอ้างอิง 646580993 ซึ่งเปิด S-01 แล้ว · [E-01 ที่เจ้าของรับค่าสู้](../winterstorm-68/README.md) เป็นฐาน Lv.60–68 (ยังไม่ออนไลน์) จากนั้นต่อแนวเดิม Lv.69–75 ด้วย HP +115, Shield +30, DPS +0.95 ต่อเลเวล ก่อนคูณบทบาท · อิง EXP ฐาน E-01 สูตร 210 + 5.5 × (Lv−49)

## คู่เทียบก่อนเข้าพื้นที่

${table(["สถานะ", "Lv.", "มอนสเตอร์", "HP", "Shield", "ดาเมจรวมต่อรอบ", "EXP ฐาน"], [ ...actual.map(m=>["ออนไลน์ S-01",m.level,m.name,m.maxHp,m.shield.max,m.attackCycle[0].move.beats.map(b=>b.damage).join("+"),m.exp]), ...previous.rows.filter(p=>[60,64,68].includes(p.level)).map(p=>["E-01 เจ้าของรับค่าที่เสนอ",p.level,p.name,p.hp,p.shield,p.parts.join("+"),p.exp]) ])}

## สเตตัสรายระดับ

DEF/MDEF เท่าเลเวลตามสูตรเกม · ดาเมจต่อรอบก่อน DEF ผู้เล่น · หอกแสดงดาเมจโคน/ปลาย · อสูรมงกุฎแสดงฮิตเต็ม/ฮิตแยกในเฟสครึ่ง HP · DPS ฐานของหอกคำนวณจากค่ากลาง โดนปลายเพิ่ม 15% · EXP สุทธิเป็นกรณีผู้เล่น Lv เท่ามอนเมื่อเปิดเพดานแล้ว · แตกและล้มจากการจำลองโจมตี 160 ทุก 0.55 วิ

${table(['มอน','Lv.','ธาตุ','HP','DEF/MDEF','Shield','ดาเมจ/รอบ','EXP','Job','สุทธิ EXP','สุทธิ Job','BREAK ms','โบนัส','DPS','ฮิตแรกแตก','ล้ม (วิ)'],body)}

## ท่าโจมตีและพาสซีฟ

${models.map(m=>`### ${m.name} · ${m.passive}\n\n${ELEMENT_NAME[m.element]} · แพ้ ${m.weak.map(e=>ELEMENT_NAME[e]).join('/')} · ${m.role} · ${m.move} · ระยะ ${m.reach} · ไล่ ${m.speed} หน่วย/วิ · ง้าง ${m.windup} ms พัก ${m.recovery} ms รอบ ${m.period} ms\n\n- เงื่อนไข ${m.trigger}\n- ผล ${m.effect}\n- รับมือ ${m.counter}`).join('\n\n')}

ทุกท่าล็อกตำแหน่งและทิศตอนเริ่มง้าง ตรวจเป้า พื้นที่ และแนวสายตาฝั่งเซิร์ฟเวอร์ก่อนรันฮิต ใช้ actionId/hitIndex/targetId กันฮิตซ้ำ เมื่อ BREAK หรือตายให้ตัดฮิตที่ยังไม่ออกทันที เฟสครึ่ง HP และตัวนับรอบรีเซ็ตเมื่อเกิดใหม่ ไม่มีสถานะตายทันที ดาเมจไร้ทางหลบ หรือเอฟเฟกต์/แอนิเมชันเพิ่มเติมในขั้นนี้

## ผลคำนวณและข้อจำกัด

- ${rows.length*4} กรณีจำลองโล่และ HP (สามระดับพลังของผู้เล่นสมมติเท่าเลเวล + Lv.50) · เพิ่ม ${rows.filter(p=>p.guardTrial).length} กรณีทดสอบเกราะหลัง · ใช้ applyShieldHit, levelBreak, higherMonsterDamagePct และสูตร EXP จากเกมจริง
- ${checks.length} กลุ่มทดสอบพาสซีฟแบบจำลองผ่าน พร้อมทดสอบเวลาง้าง/พัก ขอบพื้นที่และ BREAK ในทุกโปรไฟล์ · เจ้าของรับการออกแบบแล้ว รอเชื่อมเกมจริง
- Shield รับ 65% HP รับ 35% · โล่เต็ม 5 วิหลังหายสตัน · BREAK 400–478 ms โบนัส 14% ตามสูตรจริง (Lv.70 ขึ้นไปชนระยะสตันขั้นต่ำ 400 ms ตั้งแต่ Lv.70 ตามสูตร) เพดานโบนัสทั้งหมด 30%
- ผู้เล่นยังตัน Lv.${MAX_LEVEL} และทำดาเมจได้ 25% ต่อมอนทุกตัวที่นี่ · EXP ลดตามช่วงเลเวลห่าง · ต้องทดสอบคลาสสองและการล่า Lv.50–80 ตาม G4.58 ก่อนเปิดส่วนนี้ · ตัวเลขเวลาเป็นเป้านิ่ง ไม่รวมธาตุ บัฟ การหลบ / คอมโบ / เดิน / เกิดใหม่
`;
save('balance.md',md);
const review=readFileSync(new URL('review-template.html',import.meta.url),'utf8').replace('%%DATA%%',JSON.stringify({models,rows,checks,cap:MAX_LEVEL}).replaceAll('<','\\u003c'));
save('review.html',review);
console.log(`PASS ${rows.length} profiles, ${rows.length*4} shield trials, ${rows.filter(p=>p.guardTrial).length} guard trials, ${checks.length} passive checks, level 60–75.`);
