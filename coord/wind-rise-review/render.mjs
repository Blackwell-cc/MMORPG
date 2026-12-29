import fs from 'node:fs'
import {wildCrowdPlans} from '../../packages/shared/src/data/wild-crowd.ts'
const read=p=>fs.readFileSync(new URL(p,import.meta.url))
const c=JSON.parse(read('catalog.json')),ms=c.monsters
const base64=(p)=>'data:image/'+(p.endsWith('jpg')?'jpeg':'png')+';base64,'+read(p).toString('base64')
const pct=n=>(n*100).toFixed(4).replace(/0+$/,'').replace(/\.$/,'')+'%'
const stat=g=>Object.entries({...g.stats,...g.bonus}).map(([k,v])=>k.toUpperCase()+' +'+v).join(' · ')
const num=n=>'<span class="n">'+n+'</span>'
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const link=n=>'<a href="#m'+n+'">'+num(n)+ms[n-1].name+'</a>'
const img=(p,a)=>'<img alt="'+a+'" src="'+base64(p+'.png')+'">'
const sites=wildCrowdPlans(c.map)
const dots=sites.map(({home,def})=>{
const m=ms.find(m=>m.keys.includes(def.typeId+':'+def.level))
return '<i class="s s'+m.n+'" style="left:'+home.x/65.28+'%;top:'+home.y/36.72+'%" title="'+m.name+' Lv.'+def.level+'"></i>'
}).join('')
const html=`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>เนินรวงลม · สมุดมอนสเตอร์</title>
<style>
*{box-sizing:border-box}body{background:#0c2523;color:#f6eed7;font:16px/1.65 Tahoma,sans-serif;margin:auto;padding:2vw;max-width:1190px}header,nav,.key{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}nav a,button{color:#fff2c9;background:#204841;border:1px solid #4a7163;padding:7px 15px;border-radius:20px;cursor:pointer;font:inherit}a{text-decoration:none;color:#ffdb91}b,h2,h3,summary,small{color:#ffce78}small{letter-spacing:2px}h1{font-size:clamp(30px,4vw,50px);line-height:1.1;margin:10px 0}h2{margin:32px 0 6px}h3{margin:0;font-size:20px}p{margin:10px 0}img{width:100%;display:block;border-radius:14px}section,article{background:#143531;border:1px solid #31534a;border-radius:14px;padding:16px;margin:14px 0}.scroll{overflow-x:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;text-align:left;white-space:nowrap}th,td{padding:8px 11px;border-bottom:1px solid #36564b}th{color:#b1d8cc;font-size:14px}tr:hover{background:#21433c}.n,.pin{background:#ffcd77;color:#162f29;font-weight:bold;display:inline-grid;place-items:center;width:26px;height:26px;border-radius:100%;margin-right:7px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px 0}.grid a{background:#1a413a;padding:8px;border-radius:9px}summary{cursor:pointer;padding:10px 0}.map{position:relative}.pin,.s{position:absolute;transform:translate(-50%,-50%);box-shadow:0 1px 4px #071312}.s{background:#ffdb6a;border:1px solid #251708;width:8px;height:8px;border-radius:100%}.s2{background:salmon}.s3{background:#74d8fa}.s4{background:#1ff8c0}.s5{background:#ddff83}.s6{background:white}.pin{width:32px;height:32px;border:2px solid #fff3cc}.map.hide i{display:none}button:hover,a:hover{color:#fff;background:#36665d}.gear{display:grid;grid-template-columns:35% 1fr;align-items:start;gap:18px}.muted,footer{color:#accac3;font-size:14px}footer{padding:18px 0}article:target{border-color:#ffcd77} @media(max-width:740px){body{font-size:14px;padding:12px}.gear{display:block}.grid{grid-template-columns:repeat(2,1fr)}.pin{width:24px;height:24px}.gear img{max-height:460px;object-fit:contain}section,article{padding:10px}td,th{padding:7px}}</style>
<header id="top"><div><small>UPCLASS ONLINE　 /　 W–03</small><h1>เนินรวงลม</h1></div><nav><a href="#map">ถิ่นอาศัย</a><a href="#stats">สเตตัส</a><a href="#drops">ของดรอป</a><a href="#gear">ชุดอุปกรณ์</a></nav></header>
<p>แบบเสนอรอตรวจรับ　·　Lv.10–14　·　6 ชนิด　·　9 ระดับย่อย　·　180 ตัวตามผังปัจจุบัน</p>
${img('monsters','มอนสเตอร์เนินรวงลม 6 ชนิด')}
<div class="grid">${ms.map(m=>link(m.n)).join('')}</div>
<h2 id="map">จากธงชายทุ่งสู่สันเขา</h2>
<p>ตัวเลขเป็นถิ่นหลักที่เสนอ กดเลขเพื่อดูท่าและของดรอป จุดเล็กอิงตำแหน่งมอนที่ใช้อยู่ในเกมตามชนิดที่จะแทนที่</p>
<div class="map"><img alt="ผังเนินรวงลม" src="${base64('../../previews/wind-rise/overview.jpg')}">${dots}${ms.map(m=>'<a class="pin" href="#m'+m.n+'" style="left:'+m.anchor[0]/65.28+'%;top:'+m.anchor[1]/36.72+'%">'+m.n+'</a>').join('')}</div>
<div class="key"><p>ใต้ · ทุ่งกระดิ่งเกสร　 ตะวันออก · ป่าโพรงไม้　 เหนือ · ซากนครสุริยศิลา</p><button onclick="document.querySelector('.map').classList.toggle('hide')">ซ่อน / แสดงจุดเดิม</button></div>
<h2 id="stats">ค่าต่อสู้ก่อนตัวคูณ</h2>
${table('มอนสเตอร์|ธาตุ|Lv.|ตัว|HP|โล่|ดาเมจ|Base / Job EXP|โล่แตก · วินาที / ดาเมจเพิ่ม',ms.flatMap(m=>m.profiles.map(p=>[link(m.n),m.element,p.level,p.count,p.hp,p.shield.max,p.damage,p.exp+' / '+p.job,p.shield.stunMs/1000+' วิ · +'+p.shield.bonusPct+'%'])))}
<p class="muted">ใช้ค่าเดิมของแต่ละจุด รวม 81 ตัวในฝูงและ 99 ตัวแบบเดี่ยวหรือคู่ · EXP ก่อนแบ่งเครดิต · ดินตีลม ×1.5 แต่ตีพืช ×0.75 · ไฟตีพืช ×1.5 · น้ำตีดิน ×1.5</p>
<h2 id="drops">ไอเทมประจำตัว 24 ชิ้น</h2><div class="gear"><div>${img('loot','ของดรอป 6 แถว 4 คอลัมน์')}</div><div>
<p>แถว 1–6 ตรงกับภาพมอนสเตอร์ เรียงจากซ้ายเป็นวัตถุดิบ ของขาย ของสะสม และสมบัติ</p>
${table('มอนสเตอร์|วัตถุดิบ|ของขาย|ของสะสม|สมบัติ',ms.map(m=>[num(m.n)+m.name,...m.profiles[0].local.map(d=>pct(d.probability))]))}
<p>แทนที่ของเฉพาะถิ่น 4 ช่องด้วยชื่อและภาพใหม่ คงราคาและเรทเดิม สมุนไพรกับอุปกรณ์เดิมยังอยู่ ใช้ส่วนที่เดิมไม่ดรอปเพิ่มอุปกรณ์และของแรร์ สูตรคราฟต์รอแยกออกแบบ</p>
<p><b>วงแหวนดาวนำลม</b> · สมบัติประจำแมพ 0.01% จากทุกตัว ขาย 250 เหรียญ ไม่มีช่องสวม</p>
<p>คำนวณแบบได้ของไม่เกิน 1 ชิ้นต่อครั้งตามตาราง โอกาสได้อุปกรณ์ใหม่เฉลี่ย <b>1.82%</b> เมื่อถ่วงตามจำนวนตัว มูลค่าขายเฉลี่ยของดรอปทั้งหมด 14.80 → 15.93 เหรียญต่อตัว</p></div></div>
${ms.map(m=>{const p=m.profiles[0];return `<article id="m${m.n}"><div class="key"><h3>${num(m.n)}${m.name} · ${m.area}</h3><a href="#top">กลับด้านบน ↑</a></div>
<p>${m.tell}</p><p class="muted">เตรียมท่า ${p.windup/1000} วิ · ระยะ ${p.range} หน่วย · รอบท่า ${p.cycle/1000} วิ · ขนาดเสนอ ${m.size}% ของความสูง Warrior</p>
${table('ชนิด|ชื่อ|โอกาสต่อตัว|ขาย (เหรียญ)',p.local.map((d,i)=>[['วัตถุดิบ','ของขาย','ของสะสม','สมบัติ'][i],d.name,pct(d.probability),d.sell]))}
<p><b>ผู้ชี้ทางวายุ</b>　${c.gear.filter(g=>g.sources.includes(m.n)).map(g=>g.name+' '+pct(g.probability)).join(' · ')}</p>
${m.profiles.map(p=>'<details><summary>Lv.'+p.level+' · ดูตารางเต็ม '+p.drops.length+' รายการ รวมของเดิม · ไม่ดรอป '+pct(p.noDrop)+'</summary>'+table('ไอเทม|กลุ่ม|โอกาส|ราคาขาย',p.drops.map(d=>[d.name,d.id.startsWith('wr-')?'ของใหม่':'ของเดิม',pct(d.probability),d.sell]))+'</details>').join('')}</article>`}).join('')}
<h2 id="gear">ผู้ชี้ทางวายุ · Lv.10</h2>${img('equipment','อุปกรณ์ 11 ชิ้น กับสมบัติประจำแมพมุมขวาล่าง')}
<section><p>แต่ละอาชีพมี 5 ชิ้น รวมสเตตัสหลัก 11 แต้มก่อนสุ่ม · 2 กลุ่ม HP +8 · 3 กลุ่ม เพิ่มโอกาสคริติคอล 0.35 จุดเปอร์เซ็นต์ และลดดาเมจที่รับ 0.30% นับหัว เสื้อ กางเกง และมือทั้งคู่เป็น 4 กลุ่ม</p>
<p>อัตราดรอปรวมทุกเกรด เมื่อได้อุปกรณ์ใหม่จึงสุ่ม ขาว 60% / เขียว 25% / ฟ้า 15% และมีออปชันสุ่ม 0 / 1 / 2 ตามลำดับ</p>
${table('อาชีพ|ไอเทม|ค่าพื้นฐาน|มอนหมายเลข|โอกาสต่อตัว|ขาย',c.gear.map(g=>[g.role,g.name,stat(g),g.sources.map(n=>'<a href="#m'+n+'">'+num(n)+'</a>').join(''),pct(g.probability),g.sell]))}</section>
<footer>G6.48 · อ้างอิง GitHub Blackwell-cc/MMORPG รุ่น 7611e63d · แสดงอัตราปัดเศษ · ข้อเสนอภาพและข้อมูล ยังไม่เปลี่ยนเกมออนไลน์</footer></html>`
fs.writeFileSync(new URL('review.html',import.meta.url),html)
