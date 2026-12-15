// Local visual fixture only. No connection to the game, player storage, or network.
const $=id=>document.getElementById(id)
const fit=()=>document.documentElement.style.setProperty('--zoom',Math.min(1,(innerWidth-10)/1200,(innerHeight-10)/856))
fit();window.addEventListener('resize',fit)
const icons=n=>`<i style="background-position:${n%5*25}% ${Math.floor(n/5)*25}%"></i>`
document.querySelectorAll('[data-icon]').forEach(e=>e.outerHTML=icons(Number(e.dataset.icon)))
const skills={
 sweep:['ดาบกวาด','../../../art/proposals/growth-v109/skill-sweep.png'],
 thrust:['แทงเปิดทาง','../../../art/proposals/growth-v109/skill-thrust.png'],
 guard:['ตั้งโล่','../../../art/proposals/growth-v109/skill-guard.png'],
 bash:['กระแทกโล่','../../../art/proposals/growth-v109/skill-bash.png']
}
const names=['สไลม์ใบไม้','เห็ดปุ๊กปิ๊ก','กระต่ายใบอ่อน','ปูหินลำธาร','ด้วงลูกโอ๊ก','กอบลินฝึกหัด']
const initial={bar:['sweep','thrust','guard','bash',null,'hp','mp',null],selected:['sweep','guard','bash'],mobs:[0,1],mode:0,exit:0,attack:true,fair:true,loot:true,hp:55,mp:30,radius:15,back:true,assist:true,leave:true,follow:false,gear:'หายากขึ้นไป'}
let saved=structuredClone(initial),config=structuredClone(initial),prior,advanced=false,swap=null
const note=t=>$('message').textContent=t
const hint=()=>note(advanced?'ระยะล่ากำหนดขอบเขตการเดินของตัวละคร':'ติ๊กเฉพาะสกิลที่ต้องการให้ AUTO ใช้')
function drawTargets(){
 $('count').textContent=`เลือก ${config.mobs.length} / 4`
 $('monsters').innerHTML=names.map((name,i)=>{
  const on=config.mobs.includes(i)
  return `<button type="button" class="mob ${on?'picked':''}" aria-pressed="${on}" title="${name}" aria-label="${name}"><div class="portrait" style="background-position:${i%3*50}% ${i<3?0:100}%"></div><span class="tick">✓</span></button>`
 }).join('')
 Array.from($('monsters').children).forEach((b,i)=>b.onclick=()=>{
  if(config.mobs.includes(i))config.mobs=config.mobs.filter(n=>n!==i)
  else if(config.mobs.length>=4)return note('เลือกได้สูงสุด 4 ชนิด ลองเอาตัวที่เลือกไว้ออกก่อน')
  else config.mobs.push(i)
  drawTargets();note('เป้าหมายที่เลือก · '+(config.mobs.map(n=>names[n]).join(' · ')||'ยังไม่ได้เลือก'))
 })
}
function drawBar(){
 const used=config.bar.filter(k=>skills[k])
 const count=()=>$('picked').textContent=`ใช้ ${config.selected.length} / ${used.length} ท่า`
 count()
 for(const id of ['tray','slots']){
  const tray=id==='tray',el=$(id)
  el.replaceChildren()
  config.bar.forEach((k,i)=>{
   const skill=skills[k],name=skill?skill[0]:k?'ยา '+k.toUpperCase():'ช่องว่าง'
   const label='ช่อง '+(i+1)+' · '+name
   const face=`<div class="face ${k?'':'empty'}">${skill?`<img src="${skill[1]}" alt="">`:k?icons(k==='hp'?15:16):'–'}<b>${i+1}</b></div>`
   const cell=document.createElement(tray?'button':skill?'label':'div')
   cell.className='cell';cell.title=label;cell.innerHTML=face
   if(!tray&&skill){
    cell.onmouseenter=()=>note(label+' · '+(config.selected.includes(k)?'ใช้อัตโนมัติ':'กดเพื่อเปิดใช้อัตโนมัติ'))
    cell.onmouseleave=hint
   }
   if(tray){
    cell.disabled=!skill;cell.setAttribute('aria-label',label)
    if(swap===i)cell.classList.add('active')
    cell.onclick=()=>{
     if(swap===null){swap=i;note('เลือกอีกช่องเพื่อสลับกับ '+name)}
     else{
      const a=swap;swap=null
      ;[config.bar[a],config.bar[i]]=[config.bar[i],config.bar[a]]
      note(a===i?'ยกเลิกการสลับช่อง':'สลับช่องแล้ว · เครื่องหมายถูกย้ายตามสกิลเดิม')
     }
     drawBar()
    }
   }else if(skill){
    const cb=document.createElement('input');cb.type='checkbox';cb.setAttribute('aria-label',label)
    cb.checked=config.selected.includes(k)
    cb.onchange=()=>{
     if(cb.checked)config.selected.push(k)
     else config.selected=config.selected.filter(s=>s!==k)
     note(name+' · '+(cb.checked?'ใช้เมื่อเปิด AUTO':'ปิดการใช้สกิลนี้'));count()
    }
    cell.append(cb)
   }else cell.insertAdjacentHTML('beforeend','<small>'+(k?'ยา':'ว่าง')+'</small>')
   el.append(cell)
  })
 }
}
function update(){
 const local=!config.mode
 for(const id of ['hp','mp','radius']){
  const slider=$(id),n=config[id]
  slider.style.setProperty('--p',100*(n-slider.min)/(slider.max-slider.min)+'%')
  slider.nextElementSibling.textContent=id==='radius'?(local?n+' ม.':'ทั่วพื้นที่'):n?n+'%':'ปิด'
 }
 for(const id of ['exit','mode'])Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===config[id]))
 $('local').textContent=config.follow?'รอบหัวหน้าปาร์ตี้':'รอบจุดที่ยืน'
 $('brief').textContent=(local?'รัศมี '+config.radius+' ม.':'ทั่วพื้นที่')+' · ปาร์ตี้'
 $('stoptext').textContent='เมื่อกระเป๋าใกล้เต็มหรือยาหมด '+(config.exit?'ใช้ม้วนกลับเมือง':'ให้ยืนรอ')
 $('tag').textContent=local?$('local').textContent:'ทั่วทั้งพื้นที่'
 $('ring').hidden=!local
 $('ring').style.width=(95+config.radius*9)+'px'
 $('ring').style.height=(54+config.radius*3.7)+'px'
 $('radius').disabled=!local;$('back').disabled=!local||config.follow
 $('back').checked=!$('back').disabled&&config.back
}
function bind(){
 for(const id of ['attack','fair','loot','hp','mp','radius','back','assist','leave','follow','gear']){
  const el=$(id)
  if(el.type==='checkbox')el.checked=config[id]
  else el.value=config[id]
  el.oninput=()=>{
   config[id]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value
   if(id==='follow'&&el.checked)config.mode=0
   update();hint()
  }
 }
 for(const id of ['exit','mode'])Array.from($(id).children).forEach((button,i)=>button.onclick=()=>{
  config[id]=i
  if(id==='mode'&&i)config.follow=false
  update();hint()
 })
 drawTargets();drawBar();update();hint()
}
function page(next){
 advanced=next;swap=null
 $('home').hidden=next;$('advanced').hidden=!next;$('sample').style.visibility=next?'hidden':'visible'
 $('title').textContent=next?'ตั้งค่าเพิ่มเติม':'ตั้งค่า AUTO'
 $('save').textContent=next?'ยกเลิก':'บันทึก'
 $('start').textContent=next?'ตกลง':'▶　เริ่มล่า'
 bind()
}
function summary(text){
 $('window').hidden=true;$('sample').hidden=true;$('resume').hidden=false;$('summary').textContent=text
}
function cancel(){config=prior;page(false)}
$('more').onclick=()=>{prior=structuredClone(config);page(true)}
$('close').onclick=()=>advanced?cancel():summary('ปิดหน้าต่างแล้ว · กดกลับไปตั้งค่าเพื่อดูค่าที่บันทึกล่าสุด')
$('save').onclick=()=>{
 if(advanced)return cancel()
 saved=structuredClone(config);note('บันทึกตัวอย่างแล้ว · คงค่าไว้จนกว่าจะโหลดหน้าใหม่')
}
$('start').onclick=()=>{
 if(advanced)return page(false)
 if(!config.mobs.length)return note('เลือกมอนสเตอร์อย่างน้อย 1 ชนิด')
 if(!config.attack&&!config.selected.some(k=>k!=='guard'))return note('เลือกการโจมตีธรรมดาหรือสกิลโจมตีอย่างน้อย 1 ท่า')
 saved=structuredClone(config)
 summary('จำลองเท่านั้น · '+config.mobs.length+' เป้าหมาย · '+config.selected.length+' สกิล · โจมตีธรรมดา'+(config.attack?'เปิด':'ปิด'))
}
$('open').onclick=()=>{
 config=structuredClone(saved);$('window').hidden=false;$('sample').hidden=false;$('resume').hidden=true;page(false)
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('window').hidden)$('close').click()})
page(false)
