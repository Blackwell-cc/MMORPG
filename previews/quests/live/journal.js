const journal=$('#journal')
let pins,guide,practiceKills,explored,tab,selected,mapOpen,confirming
const bookmark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>'
const tabs={current:'รับแล้ว',ready:'พร้อมส่ง',done:'สำเร็จแล้ว'}
function resetJournal(){
 pins=new Set(['practice']);guide=null;practiceKills=0;explored=false
 journal.close()
}
function quests(){
 return [
 {id:'medicine',name:'เปิดทางให้รถส่งยา',kind:'ภารกิจเสริม',img:2,n:count,max:8,done:phase==='paid',ready:phase==='ready',offer:phase==='offer',goal:'กำจัดสไลม์ใบอ่อน',desc:'สไลม์ขวางสะพานจนรถส่งยาผ่านไม่ได้ ช่วยมีนาเปิดทางให้รถไปถึงหมู่บ้าน'},
 {id:'practice',name:'ฝึกฝีมือในทุ่งใบอ่อน',kind:'ฝึกฝน',img:5,n:Math.min(3,practiceKills),max:3,done:practiceKills>=3,goal:'กำจัดสไลม์ใบอ่อน',desc:'ฝึกโจมตีสไลม์ระหว่างทำภารกิจของมีนา การกำจัดแต่ละครั้งนับให้ทั้งสองภารกิจ'},
 {id:'bridge',name:'สำรวจสะพานตะวันออก',kind:'สำรวจ',img:3,n:+explored,max:1,done:explored,goal:'ตรวจจุดสำรวจบนสะพาน',desc:'ดูตำแหน่งสะพานแล้วกดป้ายสำรวจที่มุมขวาล่างของทุ่ง'}
 ]
}
function destination(q){
 if(q.id==='bridge')return {x:1455,y:802,name:'สะพานฝั่งตะวันออก'}
 if(q.id==='medicine'&&(q.ready||q.done||q.offer))return {x:518,y:442,name:'มีนา · จุดรับและส่งภารกิจ'}
 const m=nearest()
 return m?{x:m.x,y:m.y,name:'สไลม์ใบอ่อน'}:{x:518,y:442,name:'มีนา'}
}
function syncJournal(){
 const q=quests()
 $('#track').hidden=phase!=='offer'&&phase!=='paid'&&!pins.has('medicine')
 $('#extra').innerHTML=q.filter(v=>v.id!=='medicine'&&pins.has(v.id)).map(v=>'<button data-guide="'+v.id+'">'+v.name+'　'+v.n+' / '+v.max+'</button>').join('')
 $('#survey').hidden=explored
 const marker=$('#beacon')
 marker.hidden=!guide
 if(guide){
  const d=destination(q.find(v=>v.id===guide))
  marker.style.left=d.x+'px';marker.style.top=d.y+'px';marker.textContent=d.name+'　▼'
 }
}
$('#scene').insertAdjacentHTML('beforeend','<button id="survey">สำรวจสะพาน</button>')
function matches(q,t){return !q.offer&&(t==='done'?q.done:t==='ready'?q.ready:!q.done)}
function openBook(){
 tab=phase==='paid'?'done':phase==='ready'?'ready':'current'
 selected='medicine';mapOpen=confirming=false
 journal.innerHTML='<main><div class="ribbons"></div><button id="exitBook" aria-label="ปิดสมุด">×</button><section><aside><div class="bookhead">'+icon(13)+'สมุดภารกิจ</div><div class="filters"><input type="search" placeholder="ค้นหาชื่อภารกิจหรือพื้นที่" aria-label="ค้นหาภารกิจ"><select aria-label="ประเภทภารกิจ"><option value="">ทุกประเภท</option>'+quests().map(q=>'<option>'+q.kind+'</option>').join('')+'</select></div><div id="rows"></div><div class="folio"></div></aside><article></article><div class="spine"></div></section></main>'
 renderBook();resizeBook();journal.showModal();$('#exitBook').focus()
}
function resizeBook(){journal.style.zoom=Math.min(1,(innerWidth-30)/1350,(innerHeight-24)/862)}
window.addEventListener('resize',resizeBook)
function renderBook(){
 const all=quests(),search=$('#journal input').value.trim().toLowerCase(),type=$('#journal select').value
 const list=all.filter(q=>matches(q,tab)&&(!type||type===q.kind)&&(q.name+' ทุ่งใบอ่อน '+q.goal+(q.id==='medicine'?' มีนา สะพานฝั่งตะวันออก':'')).toLowerCase().includes(search))
 if(!list.some(q=>q.id===selected)){selected=list[0]?.id;confirming=mapOpen=false}
 $('.ribbons').innerHTML=Object.entries(tabs).map(([k,n])=>'<button data-tab="'+k+'" aria-pressed="'+(tab===k)+'">'+n+'　'+all.filter(q=>matches(q,k)).length+'</button>').join('')
 $('#rows').innerHTML=list.map(q=>'<button aria-current="'+(q.id===selected)+'" data-quest="'+q.id+'" class="row '+(q.id===selected?'r0':'')+'">'+icon(q.img)+'<div><b>'+q.name+'</b><small>'+q.kind+' · ทุ่งใบอ่อน</small></div><strong>'+(q.done?'สำเร็จแล้ว':q.ready?'พร้อมส่ง':q.n+' / '+q.max)+'</strong>'+(pins.has(q.id)?bookmark:'<u>›</u>')+'</button>').join('')||'<p>ไม่พบภารกิจในรายการนี้</p>'
 $('.folio').textContent='ติดตามอยู่ '+pins.size+' / 3'
 const q=list.find(v=>v.id===selected)
 $('#journal article').innerHTML=q?details(q):'<h1>'+tabs[tab]+'</h1><p>ลองเปลี่ยนหมวดหรือคำค้นหา</p>'+(phase==='offer'?'<button data-visit>ไปหามีนาเพื่อรับภารกิจ</button>':'')
}
function details(q){
 const real=q.id==='medicine',d=destination(q),tracked=pins.has(q.id)
 if(confirming)return '<h1>ยกเลิกภารกิจนี้?</h1><p>ความคืบหน้า '+q.n+' / 8 จะหายไป คุณกลับไปรับใหม่กับมีนาได้ ภารกิจอื่นยังคงเดิม</p><footer><button data-cancel>ยกเลิกภารกิจนี้</button><button class="gold" data-return>เก็บไว้</button></footer>'
 if(mapOpen){
  const dot=(x,y,cls,label)=>'<span class="dot '+cls+'" style="left:'+x/16.8+'%;top:'+y/9.45+'%">'+label+'</span>'
  return '<small>'+q.name+'</small><h1>ทุ่งใบอ่อน</h1><p>เป้าหมาย · '+d.name+'</p><div class="localmap">'+dot(hero.x,hero.y,'you','คุณ')+dot(d.x,d.y,'dest','เป้าหมาย')+'</div><p>จุดสีฟ้าคือตำแหน่งของคุณ จุดสีทองคือเป้าหมาย</p><footer><button data-return>กลับ</button><button class="gold" data-guide="'+q.id+'">ชี้ตำแหน่งในสนาม</button></footer>'
 }
 return '<div class="panorama"><div>ทุ่งใบอ่อน</div></div><div class="brief"><small>'+q.kind+'　·　'+(q.done?'สำเร็จแล้ว':q.ready?'พร้อมส่ง':real?'แนะนำ Lv. 10':'ภารกิจฝึกในเดโม')+'</small><h1>'+q.name+'</h1><p>'+q.desc+'</p></div><h3>เป้าหมาย</h3><div class="goal">'+(q.id==='bridge'?icon(3):'<img src="'+art.slime+'">')+'<div><b>'+q.goal+'</b><strong>'+q.n+' / '+q.max+'</strong><div class="meter" style="--pct:'+100*q.n/q.max+'%"></div><small>ทุ่งใบอ่อน · '+d.name+'</small></div></div>'+
 (real?'<div class="giver"><div class="face"></div><div><small>'+(q.done?'ส่งแล้วที่':'ส่งภารกิจที่')+'</small><b>มีนา</b> · ผู้ดูแลทุ่งใบอ่อน</div></div>'+reward.replace('รางวัลเมื่อส่งภารกิจ',q.done?'รางวัลที่ได้รับแล้ว':'รางวัลเมื่อส่งภารกิจ'):'<p>สำเร็จอัตโนมัติเมื่อทำครบ ไม่มีรางวัลเพิ่มเติมในเดโม</p>')+
 '<footer>'+(real&&!q.done?'<button class="cancel" data-ask>ยกเลิกภารกิจ</button>':'')+(q.done?'':'<button id="pin" aria-pressed="'+tracked+'">'+bookmark+(tracked?'กำลังติดตาม':'ติดตาม')+'</button>')+(q.done&&!real?'':'<button class="gold" id="locate">'+icon(3)+'ดูตำแหน่ง</button>')+'</footer>'
}
journal.oninput=()=>{mapOpen=confirming=false;renderBook()}
journal.addEventListener('cancel',e=>{if(mapOpen||confirming){e.preventDefault();mapOpen=confirming=false;renderBook()}})
document.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()!=='j'||e.repeat||dialog.open||e.target.matches('input,select'))return
 unlock();if(journal.open)journal.close();else openBook()
})
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const a=b.dataset
 if(b.id==='survey'){explored=true;pins.delete('bridge');if(guide==='bridge')guide=null;syncJournal();say('สำรวจสะพานสำเร็จ');chime('ready');return}
 if(a.guide){guide=a.guide;journal.close();syncJournal();say('มองหาป้ายสีทองในสนาม');return}
 if(!journal.contains(b))return
 if(b.id==='exitBook'){journal.close();return}
 if(a.visit!=null){journal.close();visit();return}
 mapOpen=confirming=false
 if(a.tab){tab=a.tab;$('#journal input').value=$('#journal select').value=''}
 if(a.quest)selected=a.quest
 if(b.id==='pin'){if(pins.has(selected)){pins.delete(selected);if(guide===selected)guide=null}else pins.add(selected);syncJournal();chime('talk')}
 if(b.id==='locate')mapOpen=true
 if(a.ask!=null)confirming=true
 if(a.cancel!=null){phase='offer';count=0;auto=false;attack=target=guide=null;pins.delete('medicine');mobs.forEach(m=>m.alive=true);fx=[];hud();journal.close();say('ยกเลิกแล้ว · รับใหม่ได้ที่มีนา');return}
 renderBook()
})
