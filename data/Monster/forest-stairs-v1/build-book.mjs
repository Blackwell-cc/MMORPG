// Build the review pages without changing the game. Run check.mjs first.
import {readFileSync,writeFileSync} from 'node:fs';
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const save=(f,data)=>writeFileSync(new URL(f,import.meta.url),data);
const {species}=JSON.parse(read('levels.json'));
const {result,meanSeconds,gearedMeans}=JSON.parse(read('checks.json'));
const sites=JSON.parse(read('field-review/sizes.json'));
const md=['# บันไดป่า · ค่าสู้รายเลเวล G6.52','',
'20 ธ.ค. 2026 · ขนาดผ่านแล้วทั้ง 6 ตัว · ค่าสู้ผ่านแล้ว ยังไม่เปิดในเกม · [เปิดสมุด](index.html) · [ข้อมูล](levels.json) · [ผลจำลอง](checks.json)','',
'เกราะคือโล่ BREAK แยกจาก HP ไม่มี DEF ลดดาเมจซ้ำ เมื่อเกราะหมด ดาเมจส่วนที่เหลือเข้า HP ท่าที่กำลังง้างและจังหวะซ้ำถูกยกเลิก โบนัสสตันใช้กับฮิตถัดไประหว่างสตันเท่านั้น',
'ดาเมจเป็นค่าก่อนลดทอน เครื่องหมาย + คือจังหวะตามเงื่อนไข EXP ทั้งสองชนิดเป็นก้อนก่อนแบ่งและก่อนเพดาน Job EXP ใช้ครึ่งหนึ่งของ Base EXP ปัดลงตามป่าโพรงไม้','',
'| มอนสเตอร์ | Lv. | HP | เกราะ | ดาเมจ | EXP | Job EXP |','|---|---:|---:|---:|---:|---:|---:|',
'| ตัวนิ่มเกล็ดหิน (ป่าโพรงไม้) | 16 | 628 | 251 | 33 | 62 | 31 |','| เขี้ยวเมเปิล (ป่าโพรงไม้) | 17 | 697 | 196 | 26 + 14 | 64 | 32 |'];
const damage=r=>r.basicDamage+(r.followupDamage?' + '+r.followupDamage:'');
let cards='';
for(const [i,s] of species.entries()){
  const t=sites[i], c=s.combat;
  const pic='field-review/site-0'+(i+1)+'.jpg';
  let rows='';
  for(const r of s.levels){
    const vals=[r.level,r.maxHp,r.maxShield,damage(r),r.exp,r.jobExp];
    md.push('| '+s.name+' | '+vals.join(' | ')+' |');
    rows+='<tr>'+vals.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  }
  const timing='ง้าง '+c.windupMs+' ms · รอบ '+c.attackPeriodMs+' ms';
  const stun='สตัน '+c.shield.stunMs/1000+' วิ · ดาเมจ +'+c.shield.bonusPct+'%';
  cards+='<article><a href="'+pic+'"><img src="'+pic+'" alt="'+s.name+' เทียบ Warrior"></a><header><div><small>0'+(i+1)+'　/　'+t.element+'　·　'+t.zone+'</small><h2>'+s.name+'</h2></div><b>Lv. '+t.level+'<small>'+t.size+'% ของ Warrior</small></b></header>'+
   '<table><thead><tr><th>Lv.</th><th>HP</th><th>เกราะ</th><th>ดาเมจ</th><th>EXP</th><th>Job</th></tr></thead><tbody>'+rows+'</tbody></table>'+
   '<section><strong>'+s.move.name+'</strong>　<small>'+timing+'</small><p>'+s.lore+'</p><p>'+s.ability.description+'</p><footer>BREAK　'+stun+'</footer></section></article>';
}
md.push('','## ท่าและจังหวะสวน','ทุกตัวเริ่มสงบ เกิดใหม่ใน 8 วินาที ตัวเลข STR–LUK เป็นรายละเอียดประจำชนิด ยังไม่คูณซ้ำกับดาเมจหรือค่าเกราะในตาราง','');
for(const [i,s] of species.entries()){
  const c=s.combat;
  md.push('### '+s.name+' · '+sites[i].element+' · '+s.move.name,'',s.lore,'',s.ability.description,'',
  'ง้าง '+c.windupMs+' ms · รอบ '+c.attackPeriodMs+' ms · สตัน '+c.shield.stunMs+' ms · โบนัส +'+c.shield.bonusPct+'%','',
  '| Lv. | STR | AGI | VIT | INT | DEX | LUK |','|---|---:|---:|---:|---:|---:|---:|',
  ...s.levels.map(r=>'| '+[r.level,...Object.values(r.stats)].join(' | ')+' |'),'');
}
const note='จำลองตัวต่อตัว โจมตีปกติที่ระยะถึงทุกฮิต รับทุกท่า ไม่ลงแต้ม ไม่ใช้สกิล ไม่คริติคอล ไม่ฟื้นเลือด ไม่คิดแพ้ชนะธาตุหรือเวลาเดิน ใช้โหมด level ของเบต้า อาชีพทดลองทั้งสามบนฐาน hunter-trainee เลเวลเกิน 17 เป็นการคาดการณ์';
const kit='ชุดทดสอบใช้มงกุฎมอส Lv.10 เสื้อกับกางเกง Lv.15 และอาวุธป่าโพรงไม้ Lv.15 เกรดธรรมดา ไม่มีออปชัน Warrior ดาบกับโล่ Mage คทากับตำรา Archer ธนู';
md.push('## ผลจำลองหน่วยวินาที','',note,'',kit,'','เรียง Warrior / Mage / Archer ในแต่ละช่อง คอลัมน์ Lv.17 ใช้ตัวละครเดิมทุกแถวเพื่อแยกผลจากเลเวลผู้เล่น','',
'| ชนิด | Lv. | เลเวลเท่ากัน ไม่สวมของ | เลเวลเท่ากัน สวมของ | ผู้เล่น Lv.17 ไม่สวมของ |','|---|---:|---|---|---|');
const line=xs=>xs.map(x=>x.seconds.toFixed(2)).join(' / ');
for(const [i,r] of result.entries()){
  const name=i===0?'ตัวนิ่มเกล็ดหิน':i===1?'เขี้ยวเมเปิล':species.find(s=>s.key===r.key).name;
  md.push('| '+name+' | '+r.level+' | '+line(r.same)+' | '+line(r.geared)+' | '+line(r.fixed)+' |');
}
md.push('','ค่าเฉลี่ยเฉพาะบันไดป่า ไม่สวมของ '+meanSeconds.join(' / ')+' วิ และสวมของ '+gearedMeans.join(' / ')+' วิ คิดน้ำหนักเท่ากันทั้ง 18 แถว','');
save('levels.md',md.join('\n'));
const template=read('book.html.in');
save('index.html',template.replace('<!--cards-->',cards).replace('<!--note-->',note).replace('<!--kit-->',kit)
.replace('<!--means-->', ['Warrior','Mage','Archer'].map((role,i)=>'<tr><td>'+role+'</td><td>'+meanSeconds[i].toFixed(2)+'</td><td>'+gearedMeans[i].toFixed(2)+'</td></tr>').join('')));
