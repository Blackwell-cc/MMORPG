// Exact discrete distribution, including empty kills and multiple independent drops.
import {summary,tables,atLeastOne} from './loot.mjs';
import {writeFileSync} from 'node:fs';
function convolution(a,b){
  const out=new Map();
  for(const [x,p] of a)for(const [y,q] of b)out.set(x+y,(out.get(x+y)??0)+p*q);
  return out;
}
function distribution(rows){
  let pmf=new Map([[0,1]]);
  for(const d of rows){
    const one=new Map([[0,1-d.chance]]);
    for(let n=d.min;n<=d.max;n++)one.set(n*d.sellPrice,d.chance/(d.max-d.min+1));
    pmf=convolution(pmf,one);
  }
  return pmf;
}
function percentiles(pmf){
  let totals=new Map([[0,1]]);
  for(let i=0;i<100;i++)totals=convolution(totals,pmf);
  const quantiles=[.1,.5,.9],values=[];
  let cumulative=0;
  for(const [coins,p] of [...totals].sort(([x],[y])=>x-y)){
    cumulative+=p;
    while(quantiles.length&&cumulative>=quantiles[0]){values.push(coins);quantiles.shift()}
  }
  if(Math.abs(1-cumulative)>1e-9||quantiles.length)throw Error('Probability mass');
  return values;
}
const mix=new Map(),distributions=tables.map(distribution);
for(const pmf of distributions)for(const [x,p] of pmf)mix.set(x,(mix.get(x)??0)+p/tables.length);
const fmt=n=>Number(n.toFixed(2));
const output=['| เป้าหมาย | ไม่มีของต่อครั้ง | ขายเฉพาะวัตถุดิบเฉลี่ย | ขายครบเฉลี่ย | P10 | ค่ากลาง | P90 |',
  '|---|---:|---:|---:|---:|---:|---:|'];
for(const [i,pmf] of [...distributions,mix].entries()){
  const s=summary[i],mean=[...pmf].reduce((n,[v,p])=>n+v*p*100,0);
  if(s&&Math.abs(s.per100-mean)>1e-7)throw Error('Revenue mismatch');
  const materials=s?.material100??summary.reduce((n,m)=>n+m.material100,0)/summary.length;
  output.push('| '+[s?.monster??'สุ่มชนิดเท่ากัน',fmt(pmf.get(0)*100)+'%',fmt(materials),fmt(mean),...percentiles(pmf)].join(' | ')+' |');
}
const catalog=['| มอน | วัตถุดิบ | ยา | อุปกรณ์ | ของหายากประจำแมพ |','|---|---|---|---|---|'];
for(const [i,rows] of tables.entries()){
  catalog.push('| '+[summary[i].monster,...rows.map(d=>d.name+(d.max>1?' ×1–'+d.max:'')+' · '+fmt(d.chance*100)+'% · '+d.sellPrice)].join(' | ')+' |');
}
const odds=[100,500,1000,1386,2000,5990].map(n=>'| '+n+' | '+fmt(100*atLeastOne(n))+'% |');
const body=['# ทุ่งใบอ่อน · ตารางดรอปทดลอง 1','',
  '15 ธ.ค. 2026 · เจ้าของกำหนดเป้าหมายของหายากที่สุดประจำแมพประมาณ 0.05% ค่ารายตัวและการเลือกแหวนอำพันเป็นข้อเสนอของ Codex ทดลองใน [สนามเดินล่า](../../previews/youngleaf-hunt/) เท่านั้น',
  '','## ราคาและโอกาสต่อมอนหนึ่งตัว','',
  'ในแต่ละช่องเรียงชื่อ · โอกาส · เหรียญที่ร้านรับซื้อต่อชิ้น ตกครั้งละหนึ่งชิ้นยกเว้นที่ระบุ ×1–2 ซึ่งสุ่มจำนวนเท่ากัน สุ่มแยกสี่ครั้งต่อมอนที่ล้ม มีโอกาสทั้งไม่ได้ของเลยและได้หลายรายการพร้อมกัน ไม่ดรอปเงินตรง ไม่เพิ่มโอกาสจาก LUK หรือ BREAK',
  '',...catalog,'',
  'แหวนอำพันอยู่ในแถว mapRare ของทุกตัว สุ่มเพียงครั้งเดียวเมื่อมอนตาย อัตรา 0.0005 ใน JSON เท่ากับ 0.05% ห้ามสุ่มรอบแมพเพิ่ม ห้ามบวกอัตราหกชนิดเป็น 0.30% ต่อหนึ่งตัว อัตราเฉลี่ยหนึ่งวงต่อ 2,000 ตัว ไม่มีการรับประกัน แหวนนี้ขายได้ในสนามทดลอง การสวมและค่าสเตตัสยังรอ G7.14 ชั้นความหายากของอุปกรณ์และออปชันสุ่มเป็นอีกระบบหนึ่ง',
  '','## รายได้จากการล่า 100 ตัว','',
  'สมมติว่าเก็บทันและขายทุกชิ้น ราคาไม่เปลี่ยนตามยอดขาย ไม่หักค่ายาหรือเวลาที่ใช้เดิน แถวสุดท้ายสุ่มเลือกหนึ่งในหกชนิดด้วยโอกาสเท่ากันใหม่ทุกครั้ง P10 ค่ากลางและ P90 เป็นยอดที่ครอบคลุมผลสะสมอย่างน้อย 10%, 50% และ 90% ตามลำดับ',
  '',...output,'',
  'มูลค่าคาดหมายต่อรายการ = โอกาส × (จำนวนต่ำสุด + จำนวนสูงสุด) ÷ 2 × ราคาขายต่อชิ้น ค่ากลางคำนวณจากการแจกแจงผลรวมของ 100 ครั้งโดยตรง รวมกรณีไม่ได้ของและดรอปพร้อมกัน',
  '',
  'สไลม์ยังให้เยลลี่เฉลี่ย 1.2 ชิ้น หรือ 2.4 เหรียญต่อตัว ล่า 5 ตัวได้มูลค่าวัตถุดิบเฉลี่ยเท่ากับราคาซื้อยา HP เล็ก 12 เหรียญ ล่า 25 ตัวเท่ากับดาบนักเดินทาง 60 เหรียญ ส่วนมอนท้ายทางให้ค่าตอบแทนสูงขึ้นตามจำนวนฮิตและความเสี่ยง ล่ารวม 100 ตัว แหวนมีส่วนในรายได้เฉลี่ยเพียง 7.5 เหรียญ จึงไม่ต้องพึ่งแหวนเพื่อซื้อของพื้นฐาน',
  '','## โอกาสได้แหวนอย่างน้อยหนึ่งวง','',
  'คำนวณจาก 1 − (1 − 0.0005) ยกกำลังจำนวนมอนที่ล้ม','',
  '| จำนวนที่ล่า | ความน่าจะเป็น |','|---:|---:|',...odds,'',
  '## ข้อมูลสำหรับทีมเกม','',
  'ใช้ design.drops ใน JSON ของ [มอนแต่ละตัว](../) ตรวจแหล่งราคาใน [shop.ts](../../packages/shared/src/data/shop.ts) และ [items.ts](../../packages/shared/src/data/items.ts) เทียบกับ [ระบบเศรษฐกิจ](../../docs/design/03-4-items-economy.md) รหัส null หมายถึงวัสดุหรือแหวนที่ยังไม่มีรหัสกลาง สนามทดสอบใช้ชื่อแทนเฉพาะรอบนี้ ห้ามนำชื่อนี้ไปบันทึกลงฐานข้อมูลจริง',
  '',
  'ราคาวัตถุดิบใหม่และแหวนเป็นราคาทดลอง ยาและอุปกรณ์ใช้ราคารับซื้อของร้านในเกม อุปกรณ์ยังใช้ชื่อและช่องสวมเดิม ภาพเศษกระดองหิน เปลือกลูกโอ๊ก และเศษผ้าเก่าเป็นภาพชั่วคราว การนำเข้าร้านจริงและการใช้รหัสไอเทมกลางยังรอทีมเกม',
  '',
  'สร้างรายงานซ้ำด้วย node previews/youngleaf-hunt/economy.mjs หลังปรับ JSON แล้วรันทดสอบตาม README ของสนาม',''].join('\n');
writeFileSync(new URL('../../Monster/loot/meadow-01.md',import.meta.url),body);
console.log(output.join('\n'));
