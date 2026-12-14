// Exact discrete distribution, including empty kills and multiple independent drops.
import {summary,tables,atLeastOne,recipes,expected} from './loot.mjs';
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
  // Nonnegative prices: lump the far tail into one bin, expand if P90 reaches it.
  for(let cap=2048;cap<=65536;cap*=2){
    let totals=new Float64Array(cap+1);totals[0]=1;
    for(let i=0;i<100;i++){
      const next=new Float64Array(cap+1);
      for(const [v,p] of pmf){
        for(let j=0;j<=cap;j++)next[Math.min(j+v,cap)]+=p*totals[j];
      }
      totals=next;
    }
    const quantiles=[.1,.5,.9],values=[];
    let cumulative=0;
    for(let n=0;n<=cap;n++){
      cumulative+=totals[n];
      while(quantiles.length&&cumulative>=quantiles[0]){values.push(n);quantiles.shift()}
    }
    if(Math.abs(1-cumulative)>1e-9||quantiles.length)throw Error('Probability mass');
    if(values[2]<cap)return values;
  }
  throw Error('Increase distribution cap');
}
const mix=new Map(),distributions=tables.map(distribution);
for(const pmf of distributions)for(const [x,p] of pmf)mix.set(x,(mix.get(x)??0)+p/tables.length);
const fmt=n=>Number(n.toFixed(2));
const output=['| เป้าหมาย | ไม่มีของต่อครั้ง | ขายเฉพาะวัตถุดิบหลักเฉลี่ย | ขายครบเฉลี่ย | P10 | ค่ากลาง | P90 |',
  '|---|---:|---:|---:|---:|---:|---:|'];
for(const [i,pmf] of [...distributions,mix].entries()){
  const s=summary[i],mean=[...pmf].reduce((n,[v,p])=>n+v*p*100,0);
  if(s&&Math.abs(s.per100-mean)>1e-7)throw Error('Revenue mismatch');
  const materials=s?.material100??summary.reduce((n,m)=>n+m.material100,0)/summary.length;
  output.push('| '+[s?.monster??'สุ่มชนิดเท่ากัน',fmt(pmf.get(0)*100)+'%',fmt(materials),fmt(mean),...percentiles(pmf)].join(' | ')+' |');
}
const format=d=>d.name+(d.max>1?' ×1–'+d.max:'')+' · '+fmt(d.chance*100)+'% · '+d.sellPrice;
const catalog=['| มอน | วัตถุดิบหลัก | สมุนไพร | อุปกรณ์ | แรร์ประจำแมพ |','|---|---|---|---|---|'];
const vendor=['| มอน | ทั่วไป 15% | ราคาดี 3% | ของสะสม 0.3% | เฉลี่ยจากสามช่อง / 100 ตัว |','|---|---|---|---|---:|'];
for(const [i,rows] of tables.entries()){
  catalog.push('| '+[summary[i].monster,...[0,1,5,6].map(n=>format(rows[n]))].join(' | ')+' |');
  const goods=rows.slice(2,5);
  vendor.push('| '+[summary[i].monster,...goods.map(d=>d.name+' · '+d.sellPrice),fmt(goods.reduce((n,d)=>n+100*expected(d),0))].join(' | ')+' |');
}
const brew=['| ได้ครั้งละหนึ่งขวด | ฟื้นฟู | วัตถุดิบ | มูลค่าของที่ใช้ | ราคาซื้อยา | ราคาขายคืน |','|---|---|---|---:|---:|---:|',
  ...recipes.map(r=>'| '+[r.name,r.effect,r.ingredients.map(x=>x.name+' ×'+x.qty).join(' + '),r.cost,r.buy,r.sell].join(' | ')+' |')];
const odds=[100,500,1000,1386,2000,5990].map(n=>'| '+n+' | '+fmt(100*atLeastOne(n))+'% |');
const body=['# ทุ่งใบอ่อน · ตารางดรอปทดลอง 2','',
  '15 ธ.ค. 2026 · เจ้าของกำหนดเป้าหมายของหายากที่สุดประจำแมพประมาณ 0.05% ค่ารายตัวและการเลือกแหวนอำพันเป็นข้อเสนอของ Codex ทดลองใน [สนามเดินล่า](../../../previews/youngleaf-hunt/) เท่านั้น',
  '','## ราคาและโอกาสต่อมอนหนึ่งตัว','',
  'ในแต่ละช่องเรียงชื่อ · โอกาส · เหรียญที่ร้านรับซื้อต่อชิ้น ตกครั้งละหนึ่งชิ้นยกเว้นที่ระบุ ×1–2 ซึ่งสุ่มจำนวนเท่ากัน สุ่มแยกเจ็ดครั้งต่อมอนที่ล้ม มีโอกาสทั้งไม่ได้ของเลยและได้หลายรายการพร้อมกัน ไม่ดรอปเงินตรง ไม่เพิ่มโอกาสจาก LUK หรือ BREAK',
  '',...catalog,'',
  'เจ้าของเลือกให้เปลี่ยนยาสำเร็จรูปเป็นวัตถุดิบปรุงยาและเพิ่มของขายหลายระดับ โอกาส ราคา รายการของ และสูตรยังเป็นข้อเสนอของ Codex',
  '','## ของขายเฉพาะมอน 18 ชิ้น','',
  'ตกครั้งละ 1 ชิ้น ตัวเลขหลังชื่อคือราคาต่อชิ้น แยกจากของสำหรับปรุงยา ขายได้โดยไม่เสียส่วนผสมของสามสูตรนี้',
  '',...vendor,'','## ปรุงยาในสนามทดลอง','',
  ...brew,'',
  'กด F เก็บทีละกอง กด L เลือกปรุงยา ใช้วัตถุดิบในกระเป๋าโดยตรง ไม่มีค่าธรรมเนียมและปรุงสำเร็จทุกครั้ง มูลค่าในตารางคือเหรียญที่เสียโอกาสขายวัตถุดิบ การปรุงใช้เองช่วยประหยัด 6 หรือ 14 เหรียญ การขายยาที่ปรุงไม่ได้กำไรมากกว่าขายส่วนผสม',
  '',
  'เริ่มเก็บคู่แรกจากสไลม์ได้ทั้งกลีบชบาแดงและเยลลี่ ส่วนเห็ดให้ทั้งดอกระฆังฟ้าและเห็ดม่วง วัตถุดิบจากกระต่าย ปู ด้วง และกอบลินใช้ร่วมกันได้ตามชนิด',
  '',
  'แหวนอำพันอยู่ในแถว mapRare ของทุกตัว สุ่มเพียงครั้งเดียวเมื่อมอนตาย อัตรา 0.0005 ใน JSON เท่ากับ 0.05% ห้ามสุ่มรอบแมพเพิ่ม ห้ามบวกอัตราหกชนิดเป็น 0.30% ต่อหนึ่งตัว อัตราเฉลี่ยหนึ่งวงต่อ 2,000 ตัว ไม่มีการรับประกัน แหวนนี้ขายได้ในสนามทดลอง การสวมและค่าสเตตัสยังรอ G7.14 ชั้นความหายากของอุปกรณ์และออปชันสุ่มเป็นอีกระบบหนึ่ง',
  '','## รายได้จากการล่า 100 ตัว','',
  'สมมติว่าเก็บทันและขายทุกชิ้น ราคาไม่เปลี่ยนตามยอดขาย ไม่หักค่ายาหรือเวลาที่ใช้เดิน แถวสุดท้ายสุ่มเลือกหนึ่งในหกชนิดด้วยโอกาสเท่ากันใหม่ทุกครั้ง P10 ค่ากลางและ P90 เป็นยอดที่ครอบคลุมผลสะสมอย่างน้อย 10%, 50% และ 90% ตามลำดับ',
  '',...output,'',
  'เทียบกับ [รอบแรก](https://github.com/Blackwell-cc/MMORPG/blob/925a42d/Monster/loot/meadow-01.md) ค่าเฉลี่ยขายครบจาก 425.70 เป็น 504.95 เหรียญ เพิ่ม 18.62% หากเก็บเยลลี่ เห็ดม่วง และสมุนไพรไว้ปรุงยา ให้หักมูลค่าส่วนนี้ออกจากเงินขาย อย่านับทั้งรายได้จากส่วนผสมและมูลค่ายาปรุงพร้อมกัน',
  '',
  'มูลค่าคาดหมายต่อรายการ = โอกาส × (จำนวนต่ำสุด + จำนวนสูงสุด) ÷ 2 × ราคาขายต่อชิ้น ค่ากลางคำนวณจากการแจกแจงผลรวมของ 100 ครั้งโดยตรง รวมกรณีไม่ได้ของและดรอปพร้อมกัน',
  '',
  'สไลม์ยังให้เยลลี่เฉลี่ย 1.2 ชิ้น หรือ 2.4 เหรียญต่อตัว ล่า 5 ตัวได้มูลค่าวัตถุดิบเฉลี่ยเท่ากับราคาซื้อยา HP เล็ก 12 เหรียญ ล่า 25 ตัวเท่ากับดาบนักเดินทาง 60 เหรียญ ส่วนมอนท้ายทางให้ค่าตอบแทนสูงขึ้นตามจำนวนฮิตและความเสี่ยง ล่ารวม 100 ตัว แหวนมีส่วนในรายได้เฉลี่ยเพียง 7.5 เหรียญ จึงไม่ต้องพึ่งแหวนเพื่อซื้อของพื้นฐาน',
  '','## โอกาสได้แหวนอย่างน้อยหนึ่งวง','',
  'คำนวณจาก 1 − (1 − 0.0005) ยกกำลังจำนวนมอนที่ล้ม','',
  '| จำนวนที่ล่า | ความน่าจะเป็น |','|---:|---:|',...odds,'',
  '## ข้อมูลสำหรับทีมเกม','',
  'ใช้ design.drops ใน JSON ของ [มอนแต่ละตัว](../) ตรวจแหล่งราคาใน [shop.ts](../../../packages/shared/src/data/shop.ts) และ [items.ts](../../../packages/shared/src/data/items.ts) เทียบกับ [ระบบเศรษฐกิจ](../../../docs/design/03-4-items-economy.md) รหัส null หมายถึงวัสดุหรือแหวนที่ยังไม่มีรหัสกลาง สนามทดสอบใช้ชื่อแทนเฉพาะรอบนี้ ห้ามนำชื่อนี้ไปบันทึกลงฐานข้อมูลจริง',
  '',
  'ราคาวัตถุดิบใหม่และแหวนเป็นราคาทดลอง ยาและอุปกรณ์ใช้ราคารับซื้อของร้านในเกม อุปกรณ์ยังใช้ชื่อและช่องสวมเดิม สมุนไพรและของขาย 20 ชิ้นใช้ภาพอนุมัติแล้ว เหลือภาพชั่วคราวของเศษกระดองหิน เปลือกลูกโอ๊ก และเศษผ้าเก่า การนำเข้าร้านจริงและการใช้รหัสไอเทมกลางยังรอทีมเกม',
  '',
  'สร้างรายงานซ้ำด้วย node previews/youngleaf-hunt/economy.mjs หลังปรับ JSON แล้วรันทดสอบตาม README ของสนาม',''].join('\n');
writeFileSync(new URL('../../data/Monster/loot/meadow-01.md',import.meta.url),body);
console.log(output.join('\n'));
