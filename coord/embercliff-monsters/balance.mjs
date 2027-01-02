import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { PLUM_TYPES } from '../../packages/shared/src/data/plum-ridge-monsters.ts';
import { RING_TYPES } from '../../packages/shared/src/data/moon-storm.ts';
import { SHIELD_FLOW, higherMonsterDamagePct } from '../../packages/shared/src/data/group-combat.ts';
import { applyShieldHit, levelBreak, BREAK_CAP_PCT } from '../../packages/shared/src/rules/monster-shield.ts';
import { monsterArmorFactor } from '../../packages/shared/src/rules/novice.ts';
import { MAX_LEVEL, expAfterLevelGap } from '../../packages/shared/src/data/progression.ts';
import { PART2_EXP_TO_NEXT } from '../../packages/shared/src/data/progression-part2.ts';
import { jobExpFromBaseExp } from '../../packages/shared/src/rules/growth.ts';
import { ELEMENT_NAME, weakTo } from '../../packages/shared/src/rules/elements.ts';

const source = 'd43feb3bf';
const save = (name, value) => writeFileSync(new URL(name, import.meta.url), value);
const mean = (rows, f) => rows.reduce((sum, x) => sum + f(x), 0) / rows.length;
const round5 = n => Math.round(n / 5) * 5;
const levels = Array.from({length: 12}, (_, i) => 47 + i);
const expFor = lv => lv === 47 ? 202 : lv === 48 ? 207 : Math.round(210 + 5.5 * (lv - 49));
const peers = [...PLUM_TYPES, ...RING_TYPES].filter(m => m.level >= 47 && m.level <= 57);
assert.equal(new Set(peers.map(m => m.typeId)).size, peers.length);
// Shadowveil hall has two separate pillar areas but a server-side per-player hit set.
// Use maximum one contact for its effective per-target damage, unlike actual multi-hit attacks.
const effectiveHit = m => {
  const beats = m.attackCycle[0].move.beats.map(b => b.damage);
  return m.codexKey === 'sv-hall' ? Math.max(...beats) : beats.reduce((sum, d) => sum + d, 0);
};
const refs = levels.slice(0, -1).map(level => {
  const rows = peers.filter(m => m.level === level);
  assert.ok(rows.length);
  return {level, count: rows.length, hp: mean(rows, m=>m.maxHp), shield: mean(rows, m=>m.shield.max),
    hit: mean(rows, effectiveHit), dps: mean(rows, m=>effectiveHit(m)*1000/m.attackCycle[0].move.cooldownMs), exp: mean(rows, m=>m.exp)};
});
const last = refs.at(-1), prev = refs.at(-2);
refs.push({level: 58, count: 0, ...Object.fromEntries(['hp','shield','hit','dps'].map(k => [k, 2*last[k]-prev[k]])), exp: expFor(58)});
const species = [
  {key:'ember-seed',name:'เมล็ดถ่านอัคนี',lo:47,hi:48,element:'fire',role:'จู่โจมเร็ว',hpFactor:.94,shieldFactor:.84,dpsFactor:.96,period:3000,windup:540,reach:132,width:56,shape:'rect',speed:122,recovery:500,
    move:'หน่อถ่านพุ่งกัด',passive:'เชื้อไฟคุกรุ่น',trigger:'รอบที่ 3 ของชีวิตมอน แล้ววนทุก 3 รอบ นับเมื่อเริ่มง้าง ไม่รีเซ็ตเมื่อพลาดหรือ BREAK',effect:'ฮิตเดียวดาเมจ 120% ของฮิตปกติ ง้าง 700 ms (ปกติ 540 ms) รักษารอบ 3 วิ; เฉลี่ยรวมจากทั้งสามรอบแล้วในตาราง',counter:'ดูท่าหน่อไฟเอนตัวช่วงง้างแล้วหลบออกข้าง ระวังรอบที่ง้างนานขึ้น',charge:{every:3,multiplier:1.2,windup:700}},
  {key:'ash-bloom',name:'บุปผาเถ้าร้อน',lo:48,hi:50,element:'plant',role:'คุมพื้นที่',hpFactor:.99,shieldFactor:.96,dpsFactor:.99,period:3500,windup:720,reach:145,spread:125,shape:'cone',speed:94,recovery:650,
    move:'กลีบหนามกวาดพื้น',passive:'เกสรเถ้าหน่วงเท้า',trigger:'ฮิตเข้า HP จริง ตรวจหลังการหลบ/การป้องกัน',effect:'ชะลอเดิน 20% นาน 0.8 วิ ใช้คูลดาวน์ต่อผู้เล่นร่วมกันทุกตัวของชนิดนี้ 5 วิ ไม่ซ้อนกับ slow เดิม ใช้ตัวที่แรงกว่า ไม่มีดาเมจเพิ่มหรือพิษ',counter:'ถอยจากกรวยก่อนกลีบกวาด หรืออ้อมหลังเมื่อรากปักพื้น',slow:{factor:.8,duration:800,targetCooldown:5000}},
  {key:'geyser-spirit',name:'ภูตไอน้ำเดือด',lo:50,hi:52,element:'water',role:'โจมตีระยะกลางสองฮิต',hpFactor:.96,shieldFactor:.94,dpsFactor:1.04,period:3450,windup:680,reach:205,width:68,shape:'rect',speed:108,recovery:650,offset:500,split:[.55,.45],
    move:'กรงเล็บไอเดือดย้อน',passive:'แรงดันแฝด',trigger:'ทุกการเริ่มโจมตีล็อกเส้นตรงจากตำแหน่งและทิศเริ่มง้าง',effect:'ฮิตที่หนึ่ง 55% ที่ 680 ms ฮิตสอง 45% ที่ 1180 ms ตามเส้นเดิม ตรวจการโดนแยกครั้งเดียวต่อฮิต; BREAK ตัดฮิตที่ยังไม่เกิด',counter:'หลบพ้นเส้นและรอกรงเล็บย้อนผ่านก่อนกลับเข้าแนว'},
  {key:'lava-carapace',name:'อสูรเกราะลาวา',lo:51,hi:54,element:'earth',role:'เกราะหนัก',hpFactor:1.06,shieldFactor:1.12,dpsFactor:.98,period:4100,windup:930,reach:145,spread:100,shape:'cone',speed:79,recovery:800,
    move:'เกราะผาฉีกพื้น',passive:'สันเกราะรับแรง',trigger:'ขณะเริ่มง้างและยังมี Shield; หันตามแนวล็อกของท่า',effect:'ลดดาเมจเข้าจากด้านหน้า 100° ลง 20% ใน 600 ms แรกของช่วงง้าง ไม่ลดเมื่อด้านข้าง/หลัง ไม่มีโล่ หมดเวลา หรือ BREAK; ไม่เติม Shield',counter:'อ้อมด้านหลังในช่วงยกหัวเกราะ หรือทำ Shield แตกแล้วสวน',guard:{multiplier:.8,duration:600,spread:100}},
  {key:'fire-imp',name:'อิมป์ขวานผลึกไฟ',lo:53,hi:56,element:'fire',role:'นักล่าประชิด',hpFactor:1.01,shieldFactor:.99,dpsFactor:1.06,period:3800,windup:760,reach:158,spread:100,shape:'cone',speed:113,recovery:700,
    move:'ขวานผลึกกวาดผา',passive:'แรงเหวี่ยงขวาน',trigger:'ฮิตเข้า HP จริง และคูลดาวน์ต่อผู้เล่นพร้อม',effect:'ผลักถอยตามทิศจากตัวมอนไม่เกิน 28 หน่วย ตรวจชนและทางเดินที่เซิร์ฟเวอร์ ไม่มีสตันหรือดาเมจเพิ่ม; เป้าหมายป้องกันผลักซ้ำ 5 วิร่วมทุกตัวชนิดนี้',counter:'หลบพ้นวงกวาด ดึงระยะออกจากแนวขวาน แล้วสวนช่วงพัก',push:{distance:28,targetCooldown:5000}},
  {key:'molten-troll',name:'โทรลล์หินหลอม',lo:56,hi:58,element:'fire',role:'มอนระดับสูง · กำปั้นสองจังหวะ',hpFactor:1.06,shieldFactor:1.10,dpsFactor:1.02,period:4600,windup:960,reach:180,spread:140,shape:'cone',speed:84,recovery:900,offset:530,split:[.45,.55],
    move:'กำปั้นภูอัคคี',passive:'แกนลาวาเดือด',trigger:'HP เหลือ 50% หรือต่ำกว่าเป็นครั้งแรกต่อชีวิต; มีผลเมื่อเริ่มรอบโจมตีถัดไปเท่านั้น',effect:'รอบ 4.6 → 4.3 วิ (ง้างและช่วงพักเดิม) ฮิตแรก 45% ที่ 960 ms ฮิตหลัง 55% ที่ 1490 ms ล็อกกรวยเดิม; ไม่มีดาเมจโบนัสหรือเกราะเพิ่ม ไม่ตัด BREAK และไม่ย่อช่วงพัก; หลังเกิดใหม่รีเซ็ต',counter:'ถอยออกจากกรวยกว้างจนผ่านสองฮิต แล้วสวนช่วงพัก 0.9 วิ ระวังจังหวะรอบถี่ขึ้นเมื่อเลือดครึ่ง',enrage:{hpPct:50,period:4300}}
];
const trials = [[100,500],[160,550],[245,700]];
const simulate = (m, damage, interval, guard, playerLevel=m.level) => {
  const def = {max:m.shield, ...levelBreak(m.level)};
  let state = {hp:m.hp, shield:m.shield, stunUntil:0}, refill=Infinity, firstBreak=0, breaks=0;
  const scaled = Math.max(1, Math.floor(damage*monsterArmorFactor(m.level,0,m.armor)*higherMonsterDamagePct(playerLevel,m.level)/100));
  for (let hits=1; hits<=2000; hits++) {
    const now = (hits-1)*interval;
    if(now>=refill){state.shield=m.shield;refill=Infinity;}
    // A worst-facing toy model: stationary attacker faces a guard at the opening of each cycle.
    const guarded = guard && state.shield>0 && now%m.period<guard.duration;
    const hit = applyShieldHit(state,def,Math.round(scaled*(guarded?guard.multiplier:1)),now);
    if(hit.broke && !hit.killed){assert.equal(hit.bonusPct,0);firstBreak ||= hits; breaks++;refill=hit.stunUntil+SHIELD_FLOW.refillAfterStunMs;}
    if(hit.killed)return {hits,ms:now,firstBreak,breaks,damagePct:higherMonsterDamagePct(playerLevel,m.level)};
    state={hp:hit.hpAfter,shield:hit.shieldAfter,stunUntil:hit.stunUntil};
  }
  throw Error(`No kill: ${m.level}/${m.hp}`);
};
const dpsBaseline = new Map();
for(const r of refs) dpsBaseline.set(r.level,Math.max(r.dps,(dpsBaseline.get(r.level-1)??0)+.4));
const models = species.map(s=>{
  assert.ok(s.windup>=500 && s.recovery>=400 && s.reach>0);
  assert.ok((s.charge?.windup??s.windup)+(s.offset??0)+s.recovery<(s.enrage?.period??s.period));
  assert.ok(s.split===undefined || Math.abs(s.split.reduce((a,b)=>a+b,0)-1)<1e-9);
  const profiles = Array.from({length:s.hi-s.lo+1},(_,i)=>{
    const level = s.lo+i, r=refs.find(x=>x.level===level);
    const hp=round5(r.hp*s.hpFactor),shield=round5(r.shield*s.shieldFactor),armor=level;
    const hit=Math.round(dpsBaseline.get(level)*s.dpsFactor*s.period/1000/(s.charge?1+(s.charge.multiplier-1)/s.charge.every:1));
    const chargeHit=s.charge?Math.round(hit*s.charge.multiplier):hit;
    const avgHit=s.charge?(hit*(s.charge.every-1)+chargeHit)/s.charge.every:hit;
    const split=s.split?[Math.round(hit*s.split[0]),hit-Math.round(hit*s.split[0])]:[hit];
    const exp=expFor(level),job=jobExpFromBaseExp(exp);
    const row={level,hp,shield,armor,hit,chargeHit,avgHit,split,exp,job,netExp:expAfterLevelGap(exp,level,level),netJob:expAfterLevelGap(job,level,level),period:s.period,...levelBreak(level)};
    row.dps=avgHit*1000/s.period;
    row.peakDps=chargeHit*1000/(s.enrage?.period??s.period);
    assert.equal(split.reduce((a,b)=>a+b,0),hit);
    assert.ok(Math.abs(hp/r.hp-1)<=.13 && Math.abs(shield/r.shield-1)<=.17 && Math.abs(row.dps/r.dps-1)<=.10 && row.peakDps/r.dps<=1.25);
    assert.equal(monsterArmorFactor(level,0,armor),1);
    assert.ok(row.bonusPct+6<=BREAK_CAP_PCT);
    row.trials=trials.map(([damage,ms])=>simulate(row,damage,ms));
    row.guardTrial=s.guard?simulate(row,160,550,s.guard):null;
    row.level50Trial=simulate(row,160,550,null,MAX_LEVEL);
    assert.ok(row.trials.every(x=>x.firstBreak>0 && x.hits>x.firstBreak));
    assert.ok(!row.guardTrial || row.guardTrial.hits>=row.trials[1].hits);
    return row;
  });
  for(let i=1;i<profiles.length;i++)for(const k of ['hp','shield','hit','exp'])assert.ok(profiles[i][k]>profiles[i-1][k],`${s.key} ${k} not increasing`);
  return {...s,profiles};
});
const rows=models.flatMap(s=>s.profiles.map(p=>({name:s.name, key:s.key, element:s.element,...p})));
assert.equal(rows.length,19);
assert.deepEqual([...new Set(rows.map(p=>p.level))],levels);
const table=(headers,body)=>[headers,headers.map(()=> '---'),...body].map(r=>'| '+r.join(' | ')+' |').join('\n');
const f=n=>Math.round(n);
const referenceTable=table(['Lv.','คู่เทียบ','HP เฉลี่ย','Shield เฉลี่ย','ดาเมจต่อรอบ','DPS ต่อเป้า','EXP ฐาน'],refs.map(r=>[r.level,r.count||'คาดการณ์',f(r.hp),f(r.shield),f(r.hit),r.dps.toFixed(1),f(r.exp)]));
const head=['มอน','Lv.','ธาตุ','HP','DEF/MDEF','Shield','ดาเมจต่อรอบ','EXP ฐาน','Job ฐาน','EXP สุทธิ','Job สุทธิ','BREAK ms','โบนัส','ตีแตกฮิตที่','ล้มฮิตที่'];
const body=rows.map(p=>[p.name,p.level,ELEMENT_NAME[p.element],p.hp,p.armor,p.shield,p.chargeHit!==p.hit?`${p.hit}/${p.chargeHit}`:p.split.join('+'),p.exp,p.job,p.netExp,p.netJob,p.stunMs,`${p.bonusPct}%`,p.trials[1].firstBreak,p.trials[1].hits]);
const moveTable=table(['มอน/บทบาท','ธาตุ/แพ้ทาง ×1.5','ท่าโจมตี','รูปทรงและระยะ','ความเร็วไล่','ง้าง→ฮิต (ms)','พัก/รอบ (ms)','พาสซีฟ','เงื่อนไข','ผลที่เสนอ','วิธีรับมือ'],models.map(s=>[`${s.name} · ${s.role}`,`${ELEMENT_NAME[s.element]} / ${weakTo(s.element).map(e=>ELEMENT_NAME[e]).join(', ')||'–'}`,s.move,`${s.shape==='rect'?'เส้นกว้าง '+s.width:'กรวย '+s.spread+'°'} ระยะ ${s.reach}`,s.speed,`${s.windup}${s.offset?' + '+(s.windup+s.offset):''}${s.charge?' / '+s.charge.windup+' ชาร์จ':''}`,`${s.recovery}/${s.period}${s.enrage?'→'+s.enrage.period:''}`,s.passive,s.trigger,s.effect,s.counter]));
const trialTable=table(['มอน','Lv.','100/0.5 วิ','160/0.55 วิ','245/0.7 วิ','160/0.55 วิ (ผู้เล่น Lv.50)'],rows.map(p=>[p.name,p.level,...p.trials.map(x=>`${x.hits} ฮิต ${(x.ms/1000).toFixed(1)} วิ`),`${p.level50Trial.damagePct}% · ${(p.level50Trial.ms/1000).toFixed(1)} วิ`]));
const xpTable=table(['Lv.','EXP ฐาน','สุทธิต่อตัว','EXP ขึ้นขั้น Part 2','นาทีสมมติ 22 ตัว/นาที'],levels.filter(l=>l>=50).map(l=>{const exp=expFor(l),net=expAfterLevelGap(exp,l,l),req=PART2_EXP_TO_NEXT[l-50];return [l,exp,net,req,(req/(22*net)).toFixed(1)];}));
save('profiles.json',JSON.stringify({status:'owner-accepted-stats-and-passives',source,reference:refs,models},null,2)+'\n');
save('balance.csv','\ufeff'+[head,...body].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
save('balance.md',`# ลานผาอัคนี S-01 · ค่าสเตตัสและพาสซีฟ Lv.47–58\n\nเจ้าของรับภาพ V3 ทั้ง 6 ตัวแล้ว · **เจ้าของรับค่าสู้และพาสซีฟทั้ง 6 ตัวแล้ว** · 19 โปรไฟล์ครอบคลุมทุกเลเวล 47–58 · อ้างอิงข้อมูลเกมออนไลน์ ${source} (ตารางเดียวกับ main ณ วันที่ตรวจ) · คู่เทียบ ${peers.length} โปรไฟล์จากเนินเหมยและมอนวงสอง รวมศาลาม่านเงาและหุบเขาศิลาหยก Lv.47–57 ข้อมูล Lv.58 คาดการณ์เพิ่มจากแนวโน้ม 56–57 เนื่องจากยังไม่มีตัวอย่างจริง\n\n## คู่เทียบรุ่นจริง\n\n${referenceTable}\n\nศาลาพันเขี้ยวมีสองตำแหน่งโจมตี แต่กติกาเซิร์ฟเวอร์กันผู้เล่นคนเดิมโดนได้สูงสุดหนึ่งครั้งต่อรอบ จึงใช้ดาเมจต่อเป้าสูงสุดหนึ่งฮิตในการเทียบ DPS โดยยังรวมฮิตทั้งสองของมอนที่อนุญาตให้โดนสองครั้งจริง · ใช้ DPS ต่อเป้าก่อน DEF เพื่อให้มอนเร็วและช้ามีงบความยากใกล้กัน\n\n## สเตตัสรายระดับ\n\n${table(head,body)}\n\nHP, เกราะ (DEF/MDEF ตามเลเวล), Shield, ดาเมจรวมก่อน DEF ของผู้เล่น, EXP, Job EXP, BREAK และโบนัสใช้สูตรปัจจุบัน · ตัวเมล็ดแสดงฮิตปกติ/ฮิตชาร์จ (ทุก 3 รอบ) · ดาเมจแบบ 55/45 และ 45/55 เป็นสัดส่วนสองฮิต ไม่คูณดาเมจทั้งรอบสองครั้ง · โล่รับ 65% ของดาเมจระหว่างมีโล่ กลับมาเต็มหลังสตันจบ 5 วิ · โบนัสเฉพาะระหว่างสตัน ฮิตที่ทำ BREAK ยังไม่รับโบนัส · อัตรา EXP สุทธิที่เลเวลเท่ากันคิด 75%\n\n## พาสซีฟกับท่าหลัก\n\n${moveTable}\n\nความเร็วคือหน่วยโลก/วินาที ช่วงง้างล็อกทิศและจุดตั้งต้น ช่วงพักหลังฮิตสุดท้าย ห้ามเล็งซ้ำกลางท่า ทุกฮิตต้องผ่านการตรวจตำแหน่ง เป้า และคีย์ฮิตบนเซิร์ฟเวอร์ · BREAK ตัดท่าที่ง้างหรือยังไม่โดนทันที การ์ดหมด เฟสโทรลล์ไม่ทำให้ต้านสตัน · สตัน/การชะลอที่มีอยู่ใช้กฎเดิม ไม่มีสถานะผสมใหม่หรือบังคับให้ผู้เล่นต้องรับดาเมจ · นับรอบจากการเริ่มง้าง คูลดาวน์จากเวลาเริ่มรอบเดิม · ใช้ท่าและกรอบเตือนที่มีอยู่ ข้ามงาน FX/แอนิเมชันเพิ่มเติม\n\n## ผลตรวจสมดุล\n\n${trialTable}\n\nจำลองด้วย applyShieldHit, levelBreak, monsterArmorFactor และ higherMonsterDamagePct จากเกมจริง · ${rows.length*trials.length} กรณีเลเวลเท่ากันในสามระดับดาเมจ + ${rows.length} กรณีผู้เล่นเลเวลตัน ${MAX_LEVEL} + ${models.find(s=>s.guard).profiles.length} กรณีโจมตีด้านหน้าโล่ตั้งรับ · เป็นตัวแทนฮิตคงที่หลังคำนวณดาเมจพื้นฐาน ไม่รวมการเดิน สกิล บัฟ คริติคอล หรือการโจมตีสวนของมอน จึงยังไม่ใช่เวลาเล่นจริง · เพดานตัวละคร ${MAX_LEVEL} คลาส 2 ยังล็อก ผู้เล่น 50 โจมตีมอนสูงเกิน 52 ถูกลดดาเมจตามสูตรเกม (Lv.58 เหลือ ${higherMonsterDamagePct(MAX_LEVEL,58)}%) ต้องจำลองการล่าทุกสายหลังเปิดคลาส 2 ตาม G4.58 ก่อนเปิดเพดานใหม่\n\n## EXP พาร์ท 2 ที่เจ้าของเลือก\n\n${xpTable}\n\nสมมติฐาน 22 ตัว/นาทีจากแผน 60 ชม. G4.56 มิใช่ผลเล่นของแมพนี้ · ไม่มีการแก้ตาราง EXP หรือเพดานเลเวลในงานนี้ · ยังไม่มีการเชื่อมพาสซีฟ เซิร์ฟเวอร์ ดรอปหรือเซฟจริง\n\n[ภาพที่รับ V3](concept-v3.png) · [CSV](balance.csv) · [ข้อมูลโปรไฟล์](profiles.json) · ตรวจซ้ำด้วย \`node --import tsx coord/embercliff-monsters/balance.mjs\`\n`);
console.log(`Verified ${rows.length} profiles, ${peers.length} live peers, ${rows.length*4+models.find(s=>s.guard).profiles.length} shield trials.`);
console.table(models.map(s=>({name:s.name,lv:`${s.lo}-${s.hi}`,hp:`${s.profiles[0].hp}–${s.profiles.at(-1).hp}`,shield:`${s.profiles[0].shield}–${s.profiles.at(-1).shield}`,hit:`${s.profiles[0].hit}–${s.profiles.at(-1).hit}`,exp:`${s.profiles[0].exp}–${s.profiles.at(-1).exp}`,DPS:`${s.profiles[0].dps.toFixed(1)}–${s.profiles.at(-1).dps.toFixed(1)}`})));
