import {readFileSync,writeFileSync} from 'node:fs';
const file=f=>new URL(f,import.meta.url);
const read=f=>JSON.parse(readFileSync(file(f),'utf8'));
const {species}=read('levels.json'),sites=read('field-review/sizes.json');
const {cases,results,farm,summary}=read('checks.json');
const total=farm.reduce((n,r)=>n+r.secondsWith5s,0);
const minutes=t=>Math.floor(Math.round(t)/60)+' นาที '+Math.round(t)%60+' วิ';
const timing=c=>'ง้าง '+c.windupMs/1000+' วิ · รอบโจมตี '+c.attackPeriodMs/1000+' วิ';
const stun=c=>'สตัน '+c.shield.stunMs/1000+' วิ · รับดาเมจเพิ่ม '+c.shield.bonusPct+'%';
const values=r=>[r.level,r.maxHp,r.maxShield,r.basicDamage+(r.followupDamage?' + '+r.followupDamage:''),r.exp,r.jobExp];
const note='เกราะคือหลอดโล่ BREAK เมื่อแตกจะยกเลิกท่าที่ค้าง ส่วนเกินจากการโจมตีปกติเข้า HP และโบนัสสตันมีผลกับฮิตถัดไปเท่านั้น ดาเมจในตารางเป็นค่าก่อนหักพลังป้องกัน เครื่องหมาย + คือจังหวะซ้ำที่หลบได้ Job EXP คิดจากครึ่งหนึ่งของ Base EXP ปัดลงก่อนแบ่งและก่อนเพดาน';
const model='จำลองตีปกติต่อเนื่องจากระยะถึงตัวด้วยสูตรเบต้า 60d9b85c ไม่ใช้สกิล ไม่ลงแต้มเพิ่ม ไม่มีคริติคอล การหลบ การฟื้นเลือด หรือโบนัสธาตุ มอนตีโดนทุกครั้งที่ไม่ถูก BREAK ขัดจังหวะ ไม่คิดเวลาไล่ตามหลังถอยหรือผลเดินช้า ชุดเกรดธรรมดานับโบนัสเซ็ตตามช่องจริง สองชุดใช้ไอเทมมือรองเดียวกันของแต่ละคลาส';
const pace='เสนอเพดาน Lv.27 จากปัจจุบัน Lv.22 เริ่มที่ Lv.22 EXP 0 ล่าสลับชนิดเลเวลเดียวกับผู้เล่น ยกยอด EXP ส่วนเกิน ใช้เวลาเฉลี่ยสามคลาสชุดเกล็ดศิลา บวกเวลาเปลี่ยนเป้า 5 วินาทีต่อตัว ไม่รวมเควสต์ การตาย การพักหรือปาร์ตี้';
let md=['# หอคอย · สมุดมอนสเตอร์ G6.54','', 'ภาพและขนาดผ่านแล้ว ตัวเลขและท่าเป็นข้อเสนอ ยังไม่ลงเซิร์ฟเวอร์ · [ข้อมูล](levels.json) · [ผลจำลอง](checks.json) · [ภาพเทียบ](field-review/compare.jpg)','',note,'','ทุกตัวเริ่มสงบ เกิดใหม่หลัง 8 วินาที ค่าคุณลักษณะ STR–LUK แสดงความถนัด ไม่นำไปคูณซ้ำกับค่าต่อสู้','', 'จุดต่อจากบันไดป่า · แกะเขาสุริยัน Lv.22 มี HP 943 เกราะ 308 ดาเมจ 51 EXP 85 และ Job EXP 42',''];
let cards='';
for(const [i,s] of species.entries()){
 const t=sites[i],c=s.combat,img='field-review/site-0'+(i+1)+'.jpg';
 md.push('## '+s.name+' · '+t.element+' · '+s.move.name,'',s.lore,'',s.ability.description,'',timing(c)+' · '+stun(c),'','| Lv. | HP | เกราะ | ดาเมจ | EXP | Job EXP | STR | AGI | VIT | INT | DEX | LUK |','|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
 let rows='';
 for(const [j,r] of s.levels.entries()){
  const v=values(r);
  md.push('| '+[...v,...Object.values(r.stats)].join(' | ')+' |');
  rows+='<tr data-row="'+j+'"><th><button aria-label="'+s.name+' เลเวล '+r.level+'">'+v[0]+'</button></th>'+v.slice(1).map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 }
 md.push('');
 cards+='<article style="--accent:'+t.color+'"><div class="scene"><img alt="'+s.name+' กับ Warrior" src="data:image/jpeg;base64,'+readFileSync(file(img)).toString('base64')+'"><span>0'+(i+1)+'　/　'+t.element+'</span></div><div class="info"><div class="title"><h2>'+s.name+'</h2><b>Lv.'+t.level+'</b></div><small>'+t.zone+'　·　สูง '+t.size+'% ของ Warrior</small>'+
 '<table><thead><tr><th>Lv.</th><th>HP</th><th>เกราะ</th><th>ดาเมจ</th><th>EXP</th><th>Job</th></tr></thead><tbody>'+rows+'</tbody></table>'+
 '<div class="move"><b>'+s.move.name+'</b>　<small>'+timing(c)+'</small><p>'+s.ability.description+'</p><div class="break">BREAK　'+stun(c)+'</div></div><div class="details" aria-live="polite"></div></div></article>';
}
const farmRows=farm.map(f=>[f.from+' → '+(f.from+1),f.need,f.kills,minutes(f.secondsWith5s)]);
const overview='ล่า '+farm.reduce((s,f)=>s+f.kills,0)+' ตัว · '+minutes(total);
md.push('## ประมาณการเก็บเลเวล','',pace,'','| ระดับ | EXP ที่ใช้ | จำนวนตัว | เวลา |','|---|---:|---:|---|',...farmRows.map(v=>'| '+v.join(' | ')+' |'),'',overview,'','## ตรวจสมดุล '+cases+' กรณี','',model,'','เวลาเฉลี่ยต่อเป้าหมาย เฉพาะ 19 ระดับของหอคอย หน่วยวินาที วัดจากเริ่มโจมตีถึงฮิตสังหาร','', '| ชุดที่ใช้ | Warrior | Mage | Archer |','|---|---:|---:|---:|',...Object.entries(summary).map(([k,v],i)=>'| '+['ไม่สวมของ เลเวลเท่ากัน','เมเปิลชาด เลเวลเท่ากัน','เกล็ดศิลา เลเวลเท่ากัน','ผู้เล่น Lv.22 คงที่ ไม่สวมของ'][i]+' | '+v.means.map(x=>x.toFixed(2)).join(' | ')+' |'),'','ตั้ง UPCLASS_GAME_ROOT เป็นโฟลเดอร์เกมเบต้า 60d9b85c ที่ติดตั้ง dependencies แล้ว ใช้ Node 24 รัน node data/Monster/watchtower-v1/check.mjs จากรากสาขานี้ แล้วรัน node data/Monster/watchtower-v1/build-book.mjs','');
writeFileSync(file('levels.md'),md.join('\n'));
const html=readFileSync(file('book.html.in'),'utf8').replace('<!--CARDS-->',()=>cards).replace('<!--FARM-->',farmRows.map(row=>'<tr><td>'+row.join('</td><td>')+'</td></tr>').join('')).replace('<!--TOTAL-->',overview).replace('<!--NOTE-->',note).replace('<!--MODEL-->',model).replace('<!--PACE-->',pace).replace('/*DATA*/',JSON.stringify({species,results}));
writeFileSync(file('index.html'),html);
