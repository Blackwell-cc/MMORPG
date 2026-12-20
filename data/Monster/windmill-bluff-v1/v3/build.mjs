import {readFileSync as read, writeFileSync as write} from "node:fs";
import assert from "node:assert/strict";
const file=f=>new URL(f,import.meta.url),json=f=>JSON.parse(read(file(f),"utf8"));
const {species,previousMap,mapId}=json('roster.json'),camp=json('../../caravan-camp-v1/roster.json'),matrix=json('../../standard/elements-v1.json');
const map=json('../../../../art/final/six-fields/windmill-bluff-01/layout.json');
const png=read(file('concept.png'));
assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1536,1024]);
assert.equal(camp.mapId,previousMap);
assert.equal(Math.max(...camp.species.map(m=>m.max)),32);
assert.equal(map.id,mapId);
assert.equal(new Set(species.map(m=>m.key)).size,6);
assert.equal(species.length,6);
const previous=json('../v2/roster.json').species;
const counts={};
for(const [i,m] of species.entries()){
 assert.ok(matrix.defenderColumns.includes(m.element));
 assert.equal(m.number,i+1);
 for (const k of ["min","max","element","habitat"])assert.equal(m[k],previous[i][k]);
 const [x,y,w,h]=m.concept.rect;
 assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=1536&&y+h<=1024);
 assert.ok(m.min<=m.max&&m.min>=31&&m.max<=37);
 if(i>0)assert.ok(m.min<=species[i-1].max && m.min>=species[i-1].min);
 for(let lv=m.min;lv<=m.max;lv++)counts[lv]=(counts[lv]??0)+1;
}
assert.deepEqual(Object.keys(counts).map(Number),[31,32,33,34,35,36,37]);
const averages=Object.fromEntries(matrix.attackerRows.map((name,i)=>[name,Number((species.reduce((sum,m)=>sum+matrix.multipliers[i][matrix.defenderColumns.indexOf(m.element)],0)/species.length).toFixed(3))]));
console.log({counts,averages});
const title='กังหันกลางผา',hues=['#ffe0b3','#ffb071','#b3ea8c','#90ead5','#96d9ff','#90ead5'];
function frame([x,y,w,h],src) {
  return 'aspect-ratio:'+w+'/'+h+';background-image:url('+src+');background-size:'+153600/w+'% '+102400/h+'%;background-position:'+100*x/(1536-w)+'% '+100*y/(1024-h)+'%';
}
const html=`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>UPCLASS Online · ${title}</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#fff2d2;background:#0a211f;font:17px/1.5 "Leelawadee UI",Tahoma,sans-serif}main{max-width:1200px;padding:25px 33px 24px;margin:auto}
header,section,footer,.profile,.stats{display:flex;align-items:center}header,footer,.profile{justify-content:space-between}header{padding-bottom:18px}small{letter-spacing:2px;color:#edc780;font:bold 13px Tahoma}h1,h2{margin:0;line-height:1.35}h1{font-size:34px;margin-top:5px}header aside{text-align:right;color:#b5d5c7;font-size:15px}aside strong{display:block;color:#ffe2a4;font: bold 26px Tahoma;margin-bottom:6px}
section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}article{background:#163935;border-radius:15px;overflow:hidden;box-shadow:0 1px 0 #386052;align-self:stretch}
figure{margin:0;height:clamp(245px,23vw,290px);background:#fff8ef;display:flex;justify-content:center;align-items:center;position:relative}
figure div{height:100%;aspect-ratio:1;background-repeat:no-repeat}figure b{position:absolute;top:12px;left:13px;font:700 15px Tahoma;color:#8a5731}
.info{padding:12px 16px 14px}.stats{gap:10px;color:#c5e1d5;font-size:15px;margin-top:6px}.stats b{color:var(--color)}.stats i{width:6px;height:6px;background:currentColor;display:inline-block;vertical-align:middle;border-radius:50%;margin-right:6px}h2{font-size:21px}.profile span{color:#f6d38f;font:bold 17px Tahoma;white-space:nowrap}footer{padding-top:20px;font-size:14px;color:#b8d3c7}footer strong{color:#e5bf7d}
@media(max-width:1030px){section{grid-template-columns:repeat(2,1fr)}}@media(max-width:690px){main{padding:14px}header,footer{display:block}header aside{text-align:left}aside strong{font-size:20px}section{grid-template-columns:1fr}figure{height:min(73vw,300px)}h2{font-size:19px}}
figure{cursor:pointer}figure button{position:absolute;bottom:9px;right:9px;border:1px solid #98795080;color:#634126;background:#fffaf0e8;font:600 13px Tahoma;border-radius:10px;padding:6px 8px;cursor:pointer}figure button:hover,figure button:focus-visible{background:#ffdc8f;color:#112e26}figure div{max-width:100%}.old figure{background:#fff3df}.old .info{background:#34443c}.old button{background:#ffe1a0}.info p{margin:6px 0 0;color:#b3d3c5;font-size:14px;line-height:1.5}.info p strong{color:#f6d38f}h2{font-size:20px}.info{padding:11px 15px 13px}figure{height:clamp(235px,22vw,270px)}@media(max-width:380px){figure{height:215px}.profile{flex-wrap:wrap}.stats{flex-wrap:wrap}}
article:nth-child(2):not(.old) figure div{clip-path:polygon(0 0,100% 0,100% 54%,96% 58%,96% 100%,0 100%)}article:nth-child(3):not(.old) figure div{clip-path:polygon(6% 0,100% 0,100% 100%,0 100%,0 59%,6% 54%)}figure{background:#fcf5ed}.old figure{background:#fff8ef}.info p{font-size:15px;color:#c2dad3}@media(max-width:430px){figure{height:min(70vw,255px)}}
</style>
<main><header><div><small>UPCLASS ONLINE　 /　 FIELD 06　 /　 V3</small><h1>${title}</h1></div><aside><strong>Lv. 31–37</strong>ต่อจากค่ายกระโจม　·　มอนสเตอร์ทั่วไป 6 ชนิด</aside></header>
<section>${species.map((m,i)=>`<article style="--color:${hues[i]}"><figure><div role="img" aria-label="${m.name}" style="${frame(m.concept.rect,'concept.png')}"></div><b>0${i+1}</b><button type="button" aria-label="สลับแบบตัวที่ ${i+1}" aria-pressed="false">ดู V2</button></figure><div class="info"><div class="profile"><h2>${m.name}</h2><span>Lv. ${m.min}–${m.max}</span></div><div class="stats"><b><i></i>${m.element}</b>·<span>${m.habitat}</span></div><p><strong>${m.move}</strong>　${m.tell}</p></div></article>`).join("")}</section>
<footer><strong>แบบเสนอ V3　·　คลิกภาพเพื่อเทียบ V2 ทีละตัว</strong><span>ภาพแสดงรูปร่างเท่านั้น　·　ยังไม่ได้กำหนดขนาดในสนาม</span></footer></main>
<script>
const cards=${JSON.stringify(species.map((m,i)=>[[m,frame(m.concept.rect,"concept.png")],[previous[i],frame(previous[i].concept.rect,"../v2/concept.png")]]))};
document.querySelectorAll("article").forEach((card,i)=>{
 const find=s=>card.querySelector(s);
 find("figure").onclick=()=>{
   const before=card.classList.toggle("old"),[m,style]=cards[i][+before];
   find("figure div").style.cssText=style;
   find("figure div").setAttribute("aria-label",m.name);
   find("button").textContent=before?"ดู V3":"ดู V2";
   find("button").setAttribute("aria-pressed",String(before));
   find("h2").textContent=m.name;
   find(".info p strong").textContent=m.move;
   find(".info p").lastChild.textContent="　"+m.tell;
 };
});
</script></html>`;
write(file('index.html'),html);
