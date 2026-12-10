let state=fresh(),pick='sweep',timer
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),keys='Q1234567'
const name=id=>skills[id]?.name||({dash:'พุ่งหลบ',basic:'โจมตีปกติ',hp:'ยา HP',mp:'ยา MP'})[id]||'ว่าง'
let saved=fresh(),source=null
function tell(msg){clearTimeout(timer);$('output').textContent=msg;timer=setTimeout(()=>$('output').textContent='',2700)}
function details(){
 const id=pick,s=skills[id],n=state.ranks[id],max=n===s.max,need=required(state,id),pass=s.kind==='passive'
 const damage=['sweep','thrust','bash','cleave','storm','quake','edge'].includes(id)
 const value=l=>s.base+s.step*(l-1)
 const val=l=>l?'<b>'+value(l)+s.unit+'</b>'+(damage?' ของ ATK':''):'ยังไม่ได้เรียน'
 const effects={edge:'เมื่อโจมตีครบ '+(n>=10?2:3)+' ครั้ง สายฟ้ากระโดดไปยังมอนใกล้เป้าหมาย '+(n>=5?2:1)+' ตัว',storm:s.effect.replace('3 ครั้ง',n>=10?'4 ครั้ง':'3 ครั้ง'),quake:s.effect.replace('4 วินาที',n>=5?'6 วินาที':'4 วินาที'),valor:s.effect.replace('10 วินาที',n>=10?'15 วินาที':'10 วินาที')}
 const desc=id==='sweep'?'กวาดดาบเป็นมุม '+(n>=5?160:120)+'° ด้านหน้า สร้าง<b>ความเสียหายกายภาพ</b><br>โดนศัตรูทุกตัวในระยะ ตัวละ 1 ครั้ง':effects[id]||s.effect
 const time={sweep:.2,thrust:.15,bash:.15,cleave:.35,guard:.1,rally:.2,quake:.3,storm:.25,valor:.2}
 const children=Object.values(skills).filter(k=>k.need?.[0]===id)
 const routes=[...(s.need?[s.need[0]]:[]),id,...children.map(k=>k.id)]
 const hint=need|| (max?'ถึงระดับสูงสุดแล้ว':!state.points?(pending().length?'จัดครบแล้ว · ตรวจและยืนยันด้านบน':'ใช้แต้มครบแล้ว'):'')
 const lv=n||1
 return '<div class="identity">'+icon(id,68)+'<div><small>'+group[across.findIndex(row=>row.some(([k])=>k===id))][0]+'　<span class="pill '+s.kind+'">'+category(id)+'</span></small><h1>'+s.name+'</h1></div><div class="level">Lv. '+n+' <small>/ 10</small><div class="ticks">'+Array.from({length:10},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</div></div></div>'+
 '<p class="desc">'+desc+'</p>'+(pass?'<div class="auto">สกิลติดตัว · ทำงานอัตโนมัติ ไม่ต้องใส่แถบลัด</div>':'<div class="cost">'+pill('drop','มานา',s.mp+' MP')+pill('clock','คูลดาวน์',s.cd+' วินาที')+pill('bolt','ออกท่า',time[id]+' วินาที')+'</div>')+
 '<h3>'+(damage?(id==='storm'?'ความเสียหายต่อครั้ง':'ความเสียหายต่อเป้าหมาย'):s.label)+'</h3><div class="compare"><div><small>ปัจจุบัน · Lv. '+n+'</small>'+val(n)+'</div>'+(max?'<strong>เต็มแล้ว</strong>':g('arrow',26)+'<div><small>ถัดไป · Lv. '+(n+1)+'</small>'+val(n+1)+'</div>')+'</div>'+
 '<p class="example">'+(damage?'ดาเมจกายภาพก่อนหักพลังป้องกัน · ATK × '+(value(lv)/100).toFixed(2)+(n?'':' ที่ Lv. 1')+'<br>เมื่อ ATK 100 ทำดาเมจ '+value(lv)+(n&&!max?' → '+value(n+1)+' <strong>(+'+s.step+')</strong>':''):s.label+(n&&!max?' เพิ่มอีก '+s.step+(s.unit==='%'?' จุดเปอร์เซ็นต์':s.unit)+' ที่ระดับถัดไป':'')+(id==='guard'?' · นาน '+(n>=5?6:4)+' วินาที':''))+'</p>'+
 '<h3>โบนัสตามระดับ</h3>'+[5,10].map((v,i)=>'<div class="bonus '+(n>=v?'done':'')+'"><i>'+(n>=v?g('check',18):'')+'</i><b>Lv. '+v+'</b><span>'+bonuses[id][i]+'</span>'+(n>=v?'<strong>'+(saved.ranks[id]>=v?'ได้รับแล้ว':'รอยืนยัน')+'</strong>':g('lock',15))+'</div>').join('')+
 '<div class="routes">'+routes.map(k=>'<button data-go="'+k+'">'+icon(k,32)+'<span><small>'+(k===id?'กำลังดู':k===s.need?.[0]?(need?'ต้องถึง ':'✓ ผ่าน ')+'Lv. '+s.need[1]:state.ranks[k]?'เรียนแล้ว':required(state,k)?'เปิดที่ Lv. '+skills[k].need[1]:'เรียนได้แล้ว')+'</small>'+name(k)+'</span></button>').join('')+'</div>'+
 '<div class="purchase"><button id="minus" title="คืน 1 แต้ม" '+(state.ranks[id]>saved.ranks[id]?"":"disabled")+'>−</button><button id="up" class="upgrade" '+(hint?'disabled':'')+'>'+(hint||g('up',26)+'<div>'+(n?'วางแผน Lv. '+(n+1):'ลองเรียน Lv. 1')+'<small>ใช้ 1 แต้ม　·　เหลือ '+(state.points-1)+' แต้ม</small></div>')+'</button></div>'
}
function draw(focus){
 main.innerHTML='<header>'+g('crest',43)+'<b>ผังสกิลนักรบ</b><span>Warrior　·　คลาส 1</span><div class="wallet">'+g('star',21)+'แต้มที่จัดได้ <b>'+state.points+'</b></div><button id="review" '+(pending().length?"":"disabled")+'>ตรวจและยืนยัน · '+(saved.points-state.points)+' แต้ม</button><button id="career">เส้นทางอาชีพ　›</button><button id="close" aria-label="ปิดผัง">'+g('close',28)+'</button></header><section><article>'+board()+'</article><summary>'+details()+'</summary></section><footer><div><b>แถบลัด</b><small>ลากลงช่อง · ลากออกไปที่ว่างเพื่อลบ</small></div><div class="slots">'+state.slots.map(slot).join('')+'</div><button id="reset">เริ่มใหม่</button></footer>'
 document.querySelectorAll('.slot').forEach((el,i)=>{
  const id=state.slots[i];el.dataset.slot=i;el.draggable=!!id;el.tabIndex=0;el.role='button'
  el.title='ช่อง '+keys[i]+' · '+name(id)+' · คลิกขวาเพื่อนำสกิลออก';el.setAttribute('aria-label',el.title)
  el.classList.toggle('chosen',id===pick)
 })
 for(const id of pending()){
  const el=$('[data-id="'+id+'"]')
  el.classList.add('planned')
  el.querySelector('.medal').insertAdjacentHTML('beforeend','<em>รอ +'+(state.ranks[id]-saved.ranks[id])+'</em>')
 }
 if(focus)$(focus)?.focus({preventScroll:true})
}
function select(id){pick=id;draw('[data-id="'+id+'"]');if(innerWidth<900)document.querySelector("summary").scrollIntoView({block:'start'})}
function assign(id,i){
 if(skills[id]&&!saved.ranks[id]&&state.ranks[id])return tell('ยืนยันแต้มก่อนนำสกิลใหม่ลงแถบลัด')
 if(!bind(state,id,i))return tell(skills[id]?.kind==='passive'?'สกิลติดตัวทำงานเอง':!state.ranks[id]?'เรียนสกิลก่อนใส่แถบลัด':'ช่องเต็ม · เลือกแทนสกิลอื่น หรือคลิกขวาเพื่อนำสกิลออก')
 if(skills[id])pick=id
 draw('[data-slot="'+i+'"]');tell(name(id)+' อยู่ช่อง '+keys[i])
}
function upgrade(){
 const locked=Object.keys(skills).filter(k=>required(state,k))
 if(!learn(state,pick))return
 const n=state.ranks[pick],opened=locked.filter(k=>!required(state,k))
 draw('#up:not(:disabled)')
 if($('#up').disabled)$('[data-id="'+pick+'"]').focus()
 tell('รอยืนยัน · '+name(pick)+' Lv. '+n+([5,10].includes(n)?' · ถึงขั้นโบนัสในแผน':'')+(opened.length?' · เรียนได้แล้ว '+opened.map(name).join(' และ '):''))
 for(const id of [pick,...opened])$('[data-id="'+id+'"] .medal').classList.add('pulse')
}
function toggle(){main.hidden=!main.hidden;$('#open').hidden=!main.hidden;if(main.hidden)$('#open').focus();else select(pick)}
document.onclick=e=>{
 const t=e.target.closest('button,[data-id],[data-slot]');if(!t)return
 if(t.dataset.id||t.dataset.go)return select(t.dataset.id||t.dataset.go)
 if(t.dataset.slot!=null)return assign(pick,+t.dataset.slot)
 if(t.id==='up')upgrade()
 if(t.id==='minus'||t.dataset.refund)return refund(t.dataset.refund||pick)
 if(t.id==='review')return review()
 if(t.id==='discard'){state.ranks={...saved.ranks};state.points=saved.points;dialog.close();draw();tell('คืนแต้มที่ยังไม่ยืนยันแล้ว')}
 if(t.id==='commit'){
  const ids=pending(),spent=saved.points-state.points
  saved=structuredClone(state);dialog.close();draw()
  for(const id of ids)$('[data-id="'+id+'"] .medal').classList.add('pulse')
  tell('ยืนยันแล้ว · '+ids.length+' สกิล · ใช้ '+spent+' แต้ม')
 }
 if(['close','open'].includes(t.id))toggle()
 if(t.id==='career'||t.id==='reset'){
  dialog.innerHTML=(t.id==='career'?career():'<p>คืนแต้มและแถบลัดเป็นค่าเริ่มต้นของเดโม?</p><button id="yes">เริ่มใหม่</button> ')+'<button autofocus id="back">กลับ</button>';dialog.showModal();dialog.scrollTop=0
 }
 if(t.id==='yes'){saved=fresh();state=fresh();pick='sweep';draw();tell('เริ่มใหม่ · มี 12 แต้ม')}
 if(['yes','back'].includes(t.id))dialog.close()
}
document.onkeydown=e=>{
 if(dialog.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
 const k=e.key.toUpperCase()
 if(k==='K'||(k==='ESCAPE'&&!main.hidden))return toggle()
 if(main.hidden)return
 if(keys.includes(k)&&k.length===1)assign(pick,keys.indexOf(k))
 if(['Enter',' '].includes(e.key)&&e.target.matches('[role=button]')){e.preventDefault();e.target.click()}
}
main.oncontextmenu=e=>{
 const el=e.target.closest('[data-slot]');if(!el)return
 e.preventDefault();const i=+el.dataset.slot
 if(skills[state.slots[i]]){state.slots[i]=null;draw();tell('นำออกจากแถบลัดแล้ว')}
}
let dragging
main.ondragstart=e=>{
 const t=e.target.closest('[draggable=true]');if(!t)return e.preventDefault()
 source=t.dataset.slot;dragging=t.dataset.id||state.slots[t.dataset.slot];e.dataTransfer.setData('text/plain',dragging)
 main.classList.add('dragging')
}
function clearDrag(){source=null;dragging=null;main.classList.remove('dragging');$('.over')?.classList.remove('over')}
main.ondragend=clearDrag
function blank(e){return source!=null&&skills[dragging]&&!e.target.closest('button,.node,.slot,.slots,.identity,.routes,input,dialog,a')}
document.ondragover=e=>{
 const t=e.target.closest('.slot')
 $('.over')?.classList.remove('over')
 if(dragging&&(t||blank(e))){e.preventDefault();t?.classList.add('over')}
}
document.ondrop=e=>{
 const t=e.target.closest('.slot'),id=dragging,i=source,remove=blank(e)
 e.preventDefault();clearDrag()
 if(t&&id)assign(id,+t.dataset.slot)
 else if(remove){state.slots[i]=null;draw();tell('นำ'+name(id)+'ออกจากแถบลัดแล้ว')}
}
function fit(){main.style.zoom=innerWidth<900?Math.min(1,(innerWidth-16)/980):Math.min(1,(innerWidth-20)/1580,(innerHeight-20)/980)}
window.onresize=fit;fit();draw()

function pending(){return Object.keys(skills).filter(id=>state.ranks[id]>saved.ranks[id])}
function refund(id){
 if(state.ranks[id]<=saved.ranks[id])return
 const child=Object.values(skills).find(s=>state.ranks[s.id]&&s.need?.[0]===id&&s.need[1]>=state.ranks[id])
 if(child){
  const msg='คืนแต้ม'+child.name+'ก่อน เพราะต้องใช้'+name(id)+' Lv. '+child.need[1]
  if(dialog.open)$('#warning').textContent=msg
  else tell(msg)
  return
 }
 state.ranks[id]--;state.points++;draw()
 if(dialog.open){if(pending().length)review();else dialog.close()}
}
function review(){
 dialog.innerHTML='<div class="review"><h2>ตรวจแผนก่อนใช้แต้ม</h2>ใช้ '+(saved.points-state.points)+' จาก '+saved.points+' แต้ม · หลังยืนยันเหลือ '+state.points+' แต้ม'+pending().map(id=>
 '<div class="change">'+icon(id,42)+'<b>'+name(id)+'</b><span>Lv. '+saved.ranks[id]+' → '+state.ranks[id]+'</span><strong>+'+(state.ranks[id]-saved.ranks[id])+'</strong><button data-refund="'+id+'">คืน 1</button></div>').join('')+
 '<p id="warning" role="status">หลังยืนยันจะคืนแต้มชุดนี้ไม่ได้จนกว่าจะเริ่มเดโมใหม่</p><button id="discard">ล้างแผน</button> <button id="back" autofocus>แก้ต่อ</button> <button id="commit">ยืนยันใช้แต้ม</button></div>'
 if(!dialog.open)dialog.showModal()
}
function career(){
 const card=(i,n,role)=>'<div class="job"><div class="portrait p'+i+'"></div><b>'+n+'</b><small>'+role+'</small></div>'
 return '<div class="career"><h2>เส้นทางอาชีพนักรบ</h2><p>เลือกหนึ่งสายเมื่อถึงระดับที่กำหนด · เงื่อนไขตัวอย่าง</p><div class="paths"><div>คลาส 1<br>ปัจจุบัน</div><div>คลาส 2<br>ตัวละคร Lv. 50 · อาชีพ Lv. 50</div><div>คลาส 3<br>ตัวละคร Lv. 80 · อาชีพ Lv. 50</div>'+
 card(0,'นักรบ','ตัวละคร Lv. 12 · อาชีพ Lv. 4')+card(1,'อัศวินคมดาบ','โจมตีต่อเนื่อง')+card(2,'จ้าวคมดาบ','เร่งความแรงของคอมโบ')+card(3,'พาลาดิน','ยืนแนวหน้า')+card(4,'พาลาดินหลวง','คุ้มครองทั้งปาร์ตี้')+'</div></div>'
}
