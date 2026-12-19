const fmt=(n,d=2)=>Number(n.toFixed(d)).toLocaleString('en-US',{maximumFractionDigits:d});
const pct=(p,d=2)=>fmt(100*p,d)+'%';
const labels={warrior:'Warrior',mage:'Mage',archer:'Archer',all:'ทุกอาชีพ'};
const pool={material:'วัตถุดิบ',herb:'สมุนไพร',trade:'ของขาย',collectible:'ของสะสม',treasure:'สมบัติ',equipment:'อุปกรณ์',mapRare:'แรร์ประจำป่า'};
const info=o=>Object.entries(o||{}).filter(([,n])=>n).map(([k,n])=>k.toUpperCase()+' +'+n).join('　');
const num=i=>('0'+(i+1)).slice(-2);
const icon=i=>`<span class="icon ${i.slot?'gear':'plain'} ${i.pool==='mapRare'?'relic':''}"><img alt="" src="${i.icon}">${i.slot?`<b>Lv.${i.minLevel}</b><em>III</em>`:''}</span>`;
const button=(i,content,cl='')=>`<button class="${cl}" data-item="${i.catalogKey}" title="${i.name}">${content}</button>`;
const title=(idx,heading,caption)=>`<header><div><div class="eyebrow">UPCLASS ONLINE　 /　 HOLLOWWOOD　 •　 ${idx}</div><h1>${heading}</h1></div><span>${caption}</span></header>`;
export function render({monsters,items,report:r}){
 const list=Object.values(items);
 const rare=list.filter(i=>i.pool==='mapRare');
 const source=(i,m)=>i.sources.find(s=>s.monster===m.key);
 const loot=m=>list.filter(i=>i.pool!=='mapRare'&&source(i,m));
 const range=(m,k)=>m.profiles[0][k]+'–'+m.profiles.at(-1)[k];
 const monster=(m,j)=>`<article class="beast">
   <div class="portrait" style="background-position:${[0,48.4,96.7][j%3]}% ${j<3?0:97}%"></div>
   <div class="text"><div class="kicker">${num(j)}　Lv.${range(m,'level')} <span class="el e${j}">● ${m.element}</span></div>
   <h2>${m.name}</h2><div>${m.habitat}</div><strong>${m.move}</strong></div>
   <div class="hp">HP <b>${range(m,'maxHp')}</b>　 โล่ <b>${range(m,'maxShield')}</b>　 EXP <b>${range(m,'exp')}</b></div>
   <div class="mini">${loot(m).map(i=>button(i,icon(i))).join('')}</div>
   <a href="#${m.key}">${loot(m).filter(i=>i.slot).map(i=>i.name).join(' • ')}　↗</a>
 </article>`;
 const gear=i=>button(i,icon(i)+`<span class="details"><strong>${i.name}${i.added?'<small>ใหม่</small>':''}</strong>
 <span>${i.pool==='mapRare'?'มอนสเตอร์ทุกตัว':monsters.find(m=>source(i,m)).name}　<b>${pct(i.sources[0].winnerChance,4)}</b></span>
 <span class="stat">${info(i.stats)}</span><span class="combat">${info(i.bonus)} <i>ขาย ${i.sellPrice}</i></span></span>`,'row');
 const cls=(c,tag)=>`<article class="job ${c}"><div class="cap"><h2>${labels[c]}</h2>${tag}</div>
 ${[10,15].map(l=>`<div class="tier">LV. ${l}　 /　 ${l===10?'ชายป่า':'ป่าชั้นใน'}</div>${list.filter(i=>i.classes?.[0]===c&&i.minLevel===l&&i.pool==='equipment').sort((a,b)=>a.role.localeCompare(b.role)).map(gear).join('')}`).join('')}
 <div class="foot">อาวุธหลัก <b>${pct(r.after.roles[c].primary)}</b>　${c==='archer'?'ใช้ธนูชิ้นเดียว':'มือรอง <b>'+pct(r.after.roles[c].secondary)+'</b>'}</div></article>`;
 const detail=(m,j)=>`<article class="loot" id="${m.key}"><div class="cap"><h2>${num(j)}　${m.name}</h2>Lv.${range(m,'level')} · ${m.element}</div>
 <p>${m.lore}</p><p class="note">${m.move}　·　${m.ability||m.habitat}</p>
 <table><thead><tr><th>สิ่งที่ดรอป</th><th>ประเภท</th><th>โอกาส / ตัว</th><th>ขาย</th></tr></thead><tbody>
 ${loot(m).map(i=>`<tr><td>${button(i,icon(i)+i.name)}</td><td>${i.slot?labels[i.classes==='all'?'all':i.classes[0]]:pool[i.pool]}</td><td>${pct(source(i,m).winnerChance,4)}</td><td>${i.sellPrice}</td></tr>`).join('')}</tbody></table>
 <div class="foot">รวมของแรร์อีก 2 ชิ้น　•　ขายเฉลี่ย ${fmt(r.zones[j].after)} เหรียญ / ตัว</div></article>`;
 return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
 <title>ป่าโพรงไม้ · สมุดมอนสเตอร์และของดรอป | UPCLASS Online</title><link rel="stylesheet" href="style.css"></head>
 <body><nav><a href="grades.html">เทียบ 3 สี ↗</a><a href="#forest">มอนสเตอร์</a><a href="#weapons">อุปกรณ์</a><a href="#drops">ตารางดรอป</a><a href="../../../hollowwood-shapes/field-review/compare.jpg">ดูในแผนที่ ↗</a>
 <label>ตัวอย่างเกรด <select id="grade"><option value="3">III หายาก</option><option value="2">II ดี</option><option value="1">I ธรรมดา</option></select></label></nav>
 <main><section id="forest">${title('01','ป่าโพรงไม้　<span>Lv.10–17</span>','6 ชนิด　 /　 42 ไอเทม　 /　 16 อุปกรณ์<br>เลือกไอคอนเพื่อดูรายละเอียดและแหล่งดรอป')}
 <div class="grid">${monsters.map(monster).join('')}</div>
 <aside><div><h3>แรร์ประจำป่า</h3>ล่าได้จากทั้ง 6 ชนิด</div>${rare.map(i=>button(i,icon(i)+`<span>${i.name}<br><b>${pct(i.sources[0].winnerChance)}</b> · ${i.classes==='all'?'ทุกอาชีพ':'Mage'}</span>`)).join('')}<span>G6.51　 /　 สมุดทดลอง<br>ทุกชิ้นมีสีขาว เขียว และฟ้า</span></aside></section>
 <section id="weapons">${title('02','อุปกรณ์ประจำอาชีพ','โอกาสในแถวคิดต่อมอนสเตอร์ 1 ตัว ทุกเกรดรวมกัน<br>ค่าสเตตัสพื้นฐานก่อนสุ่มออปชัน　•　ราคาเป็นเหรียญ')}
 <div class="grid">${cls('warrior','ดาบ + โล่')+cls('mage','คทา + ตำรา')+cls('archer','ธนู')}</div>
 <aside>${gear(rare[1])}<div><h3>โอกาสได้อาวุธหลักอย่างน้อยหนึ่งชิ้น　${pct(r.after.roles.warrior.primary)} ต่ออาชีพ</h3>
 เส้นทางจำลอง ${r.route.total} ตัว ใน ${r.route.minutes} นาที รวมคทาแรร์แล้ว　•　แต้มสเตตัสรวมจากอุปกรณ์ถือมือ Lv.10 เท่ากับ 6 และ Lv.15 เท่ากับ 9<br>
 อุปกรณ์ทุกชิ้น รวมแรร์ประจำป่า　I 60%　 II 25%　 III 15%　 /　 เกรด III มี 2 ออปชัน</div></aside></section>
 <section id="drops">${title('03','สมุดดรอปแยกตามถิ่น','หนึ่งตัวให้ได้ไม่เกิน 1 ชิ้น รวมแรร์ประจำป่า<br>เปอร์เซ็นต์แสดงโอกาสได้รับหลังเลือกของดรอปหนึ่งชิ้น')}
 <div class="grid pair">${monsters.map(detail).join('')}</div><aside>${rare.map(gear).join('')}<div>ขายเฉลี่ยทั้งเส้นทาง ${fmt(r.after.coins)} เหรียญ<br>เทียบฐานเดิม ${fmt(r.before.coins)} เหรียญ</div></aside></section>
 </main><dialog><button id="close" aria-label="ปิด">×</button><div id="card"></div></dialog>
 ${list.map(i=>`<template id="${i.catalogKey}">${icon(i)}<h2>${i.name}</h2>${pool[i.pool]}　${i.slot?labels[i.classes==='all'?'all':i.classes[0]]+' · Lv.'+i.minLevel:''}
 <p>${i.description}</p><strong>${info(i.stats)}</strong> <b>${info(i.bonus)}</b>
 <p>${i.pool==='mapRare'?'มอนสเตอร์ทั้ง 6 ชนิด　'+pct(i.sources[0].winnerChance):i.sources.map(s=>monsters.find(m=>m.key===s.monster).name+'　'+pct(s.winnerChance,4)).join('<br>')}</p>
 ขาย ${i.sellPrice} เหรียญ${i.grades?`<p><a href="grades.html#${i.catalogKey.slice(3)}">เทียบออปชัน 3 สี ↗</a></p><p>โอกาสแต่ละเกรดเมื่อได้ชิ้นนี้<br>I　${pct(i.grades.common)}　　 II　${pct(i.grades.uncommon)}　　 III　${pct(i.grades.rare)}</p>`:''}</template>`).join('')}
 <script>
 const dlg=document.querySelector('dialog'),sel=document.querySelector('select');
 function grade(){document.querySelectorAll('.gear').forEach(el=>{
 const g=+sel.value;
 el.dataset.grade=g;el.querySelector('em').textContent='I'.repeat(g);
 });}
 document.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>{
 document.querySelector('#card').replaceChildren(document.getElementById(b.dataset.item).content.cloneNode(true));grade();dlg.showModal()});
 document.querySelector('#close').onclick=()=>dlg.close();
 dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
 sel.onchange=grade;grade();
 </script></body></html>`;
}
