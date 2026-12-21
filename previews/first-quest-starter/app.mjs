const state=new URLSearchParams(location.search).get("state")==="submit"?"submit":"accept";
const ready=state==="submit";
window.previewState={state,confirmed:0,networkGrant:false};
document.querySelector("#caption").textContent=ready?"ภาพตัวอย่าง · หน้าส่งเควสแรก":"ภาพตัวอย่าง · หน้ารับเควสแรก";
const host=document.querySelector("#host");
const img=(name,cls="")=>'<img class="'+cls+'" src="assets/'+name+'" alt="">';
const tile=(badge,value,label)=>'<div class="qo-tile">'+badge+'<div class="qo-copy"><strong>'+value+'</strong><span>'+label+'</span></div></div>';
const modal=document.createElement("dialog");modal.className="quest-offer";modal.setAttribute("aria-label",ready?"ส่งเควส ชื่อแรกในสมุด":"รับเควส ชื่อแรกในสมุด");
modal.innerHTML='<header class="qo-head">'+img("ledger.png")+'<div class="qo-heading"><div class="qo-kicker">เควสหลัก · ตอนที่ 1   ·   แนะนำ Lv. 1</div><h2>ชื่อแรกในสมุด</h2></div><button class="qo-close" aria-label="ปิดรายละเอียดเควส">'+img("close.png")+'</button></header><div class="qo-body">'+
(ready?'<div class="qo-current"><b>พร้อมส่งเควส</b><span>ทำเป้าหมายครบแล้ว · กลับมาหามีนา</span></div>':'')+
'<p class="qo-intro"><b>มีนา</b> — '+(ready?'กลับมาแล้ว เป็นไงบ้าง? นี่ ยาเลือดสิบขวด ยามานาสิบขวด แล้วก็เงินอีกหน่อย เก็บไว้ใช้ตอนออกล่านะ':'ลองเริ่มจากสไลม์ใกล้เมืองสามตัวก่อนนะ เก็บเยลลี่ไปขายให้โทบี้หนึ่งชิ้น แล้วกลับมาหาฉัน มีของเตรียมไว้ให้')+'</p>'+
'<h3 class="qo-section">เป้าหมาย'+(ready?'ที่ทำสำเร็จ':'')+'</h3><ol class="qo-list"><li class="qo-goal '+(ready?'is-complete':'')+'"><div class="qo-icon"><span class="qo-monster"></span></div><div class="qo-copy"><strong>กำจัดสไลม์ใบไม้</strong><span>ทุ่งใบอ่อน · มอนสเตอร์ Lv. 1</span></div><b class="qo-count">'+(ready?'✓ 3 / 3 ตัว':'3 ตัว')+'</b></li><li class="qo-goal '+(ready?'is-complete':'')+'"><div class="qo-icon">'+img("jelly.png")+'</div><div class="qo-copy"><strong>เก็บเยลลี่สไลม์ไปขายให้โทบี้</strong><span>เก็บจากสไลม์ใบไม้ · ขายที่ตลาดกลาง</span></div><b class="qo-count">'+(ready?'✓ 1 / 1 ชิ้น':'1 ชิ้น')+'</b></li></ol>'+
'<h3 class="qo-section">'+(ready?'รางวัลที่จะได้รับเมื่อยืนยันส่ง':'รางวัลเมื่อส่งเควส')+'</h3><div class="qo-rewards">'+
tile('<span class="qo-badge qo-exp">EXP</span>',"+30","EXP ตัวละคร")+
tile('<span class="qo-badge qo-job">JOB</span>',"+15","EXP อาชีพ")+
tile('<span class="qo-badge coin"></span>',"60","เหรียญ")+
tile('<span class="qo-badge">'+img("hp-s.png")+'</span>',"10 ขวด","ยาฟื้นพลังขวดเล็ก")+
tile('<span class="qo-badge">'+img("mp-s.png")+'</span>',"10 ขวด","ยาฟื้นมานาขวดเล็ก")+
'</div><p class="qo-note">รับรางวัลครั้งเดียวเมื่อส่งเควส · ไม่มีขั้นบังคับซื้อยา</p></div><footer class="qo-foot"><span class="qo-return">'+img("guild-crest.png")+'<span>ส่งเควสกับมีนา</span></span><button class="qo-later">'+(ready?'ไว้ก่อน':'ไว้ก่อน')+'</button><button class="qo-accept" autofocus><kbd>E</kbd><span>'+(ready?'ส่งเควสและรับรางวัล':'รับเควส')+'</span></button></footer>';
host.append(modal);const close=()=>modal.close();
modal.querySelector(".qo-close").onclick=close;modal.querySelector(".qo-later").onclick=close;
const confirm=()=>{if(window.previewState.confirmed)return;window.previewState.confirmed++;modal.querySelector(".qo-accept").disabled=true;modal.querySelector(".qo-accept span").textContent=ready?"ตัวอย่าง: รับรางวัลแล้ว":"ตัวอย่าง: รับเควสแล้ว";};
modal.querySelector(".qo-accept").onclick=confirm;modal.onkeydown=e=>{if(e.code==="KeyE"){e.preventDefault();if(!e.repeat)confirm();}};
modal.showModal();
window.previewReady=Promise.all([document.fonts.ready,...[...document.images].map(i=>i.complete?Promise.resolve():new Promise((resolve,reject)=>{i.onload=resolve;i.onerror=()=>reject(Error(i.src));}))]);
