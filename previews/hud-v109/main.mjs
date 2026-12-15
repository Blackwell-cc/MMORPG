import {initial,next,guide,steps,items,funds,inTown,objective,huntGoal} from './journey.mjs'
import {makeWorld,background} from './world.mjs'
import {town,guild,register,hide,opened,complete,clearBanner} from './panels.mjs'
const $=q=>document.querySelector(q)
const art='../../art/final/'
const icon=i=>`<i class="ico" style="background-position:${i%5*25}% ${Math.floor(i/5)*25}%"></i>`
const lock='<img class="lock" alt="ยังไม่เปิด" src="../../art/proposals/hud-v95/lock.png">'
const key='upclass.v109c.guild'
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const saved=read()
let size=saved.size||85,vol=saved.vol??45,calm=saved.calm??matchMedia('(prefers-reduced-motion:reduce)').matches
let s=saved.s||initial(),world,busy=false,collapsed=false,mutedHint=false,zoom=1,audio,toast,reviving=false,win,log=''
let currentVitals
function save(){try{localStorage.setItem(key,JSON.stringify({s,size,vol,calm}))}catch{}}
function scale(){
  $('#game').style.setProperty('--size',size/100)
  $('#game').dataset.calm=calm
}
function sound(win=false){
  if(!vol||!navigator.userActivation.hasBeenActive)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume()
    for(const [i,f] of (win?[523,659,784,1046]:[659,988]).entries()){
      const t=audio.currentTime+i*(win?.095:.046),o=audio.createOscillator(),g=audio.createGain()
      o.type='sine';o.frequency.value=f
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08*vol/100,t+.008)
      g.gain.exponentialRampToValueAtTime(.0001,t+(win?.58:.24))
      o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.63)
    }
  }catch{}
}
function combatSound(kind,event){
  if(!navigator.userActivation.hasBeenActive)return
  try{
    audio??=new AudioContext()
    const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),hit=kind==='impact'
    o.type=hit?'triangle':'sine';o.frequency.setValueAtTime(hit?(event.critical?465:215):510,t)
    o.frequency.exponentialRampToValueAtTime(hit?48:110,t+.095)
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol*(hit?.002:.0006),t+.01)
    g.gain.exponentialRampToValueAtTime(.0001,t+.12);o.connect(g).connect(audio.destination);o.start();o.stop(t+.13)
  }catch{}
}
function flash(text){
  clearTimeout(toast);$('#status').textContent=text
  toast=setTimeout(()=>$('#status').textContent='',1900)
}
// Keep the completed quantity visible while the next task is already navigable.
function completed(previous,detail=''){
  const [,goal]=objective(previous)
  flash('✓  '+guide[previous.stage][0]+'　'+goal+' / '+goal)
  const status=$('#status')
  const bar=document.createElement('div');bar.className='finishBar'
  status.append(bar)
  if(detail){const msg=document.createElement('small');msg.textContent=detail;status.append(msg)}
}
function nav(i,title,op,top=false,locked=false){
  return `<button title="${title}" data-act="${op}" class="nav ${top?'':'tile'}">${top?`<i class="paper">${icon(i)}</i>`:icon(i)}${title}${locked?lock:''}</button>`
}
const people={1:'รับภารกิจจากเจ้าหน้าที่กิลด์',3:'พบแม่ค้าน้ำยา',8:'พบพ่อค้ารับซื้อ',9:'ส่งภารกิจให้เจ้าหน้าที่กิลด์'}
const titles=['','ก้าวแรกของนักผจญภัย','เตรียมออกล่า','เตรียมออกล่า','เตรียมออกล่า','การล่าครั้งแรก','การล่าครั้งแรก','กลับหมู่บ้าน','กลับหมู่บ้าน','รายงานผลการล่า']
const shortAction={1:'คุยกับกิลด์',2:'เปิดกระเป๋า',3:'เปิดร้าน',5:'โจมตี',6:'เก็บของ',8:'เปิดร้าน',9:'คุยกับกิลด์'}
function render(){
  const st=s.stage,town=inTown(st),g=guide[st],[done,total]=objective(s)
  const area=town?'หมู่บ้านนักผจญภัย':'ทุ่งใบอ่อน'
  const mark=people[st]?`<button data-act="interact" id="questMark" class="${st===9?'report':''}" aria-label="${people[st]}" title="${people[st]}">${st===9?'?':'!'}</button>`:''
  const cue=st===4||st===7?`<button data-act="interact" id="tip">${st===4?'ไปทุ่งใบอ่อน':'กลับหมู่บ้าน'}　›</button>`:''
  $('#tag').innerHTML=mark||cue
  $('#tag').hidden=reviving||!(mark||cue)
  const hud=$('#hud')
  hud.innerHTML=`
  <section id="stats" class="hbox">
    <div class="stats frame">
      <div class="face"><img src="${art}warrior-v8/idle.png" alt=""></div>
      <div class="who"><b id="player"></b><span id="level">Lv. 1</span></div><div class="class">ฮันเตอร์ฝึกหัด<span id="jobLevel">Job Lv. 1</span></div>
      <div class="meter" id="hp">HP<i><em></em><span></span></i></div>
      <div class="meter" id="mp">MP<i><em></em><span></span></i></div>
      ${['Base EXP','Job EXP'].map((name,i)=>`<div class="xp" id="xp${i}"><b>${name}</b><i><em></em></i><span></span></div>`).join('')}
    </div>
    <div class="cash"><span><img src="${art}coin-v63/coin.png" alt="">เงิน<b>${funds(s)}</b></span>
    <span>${icon(0)}<b>${items(s).length} / 200 ช่อง</b></span></div>
  </section>
  <nav class="tools hbox">${['รางวัล','กิจกรรม','อันดับ','สมุดล่า','ตลาด','จดหมาย'].map((t,i)=>nav([10,11,12,13,7,6][i],t,'lock',true,true)).join('')}</nav>
  <section class="hbox" id="corner">
    <div class="mini"><strong>${area}<span>CH 1</span></strong>
    <div class="map" style="background-image:url(${art}${town?'village-v69':'meadow-v64'}/minimap.png)">
    <i class="pin"></i><i class="goalpin" hidden></i><button style="bottom:44px" data-act="zoomIn" aria-label="ซูมเข้า">+</button><button style="bottom:8px" data-act="zoomOut" aria-label="ซูมออก">−</button>
    </div></div>
    ${g?`<div class="task ${collapsed?'min':''}"><header>${icon(2)}<span>${titles[st]}</span><button data-act="toggle" aria-label="ย่อหรือขยายภารกิจ">${collapsed?'+':'−'}</button></header>
    <div class="obj"><img src="${art}${g[2]}" alt=""><div>${g[0]}<small>${g[1]}</small></div><b>${done} / ${total}</b></div>
    <div class="progress"><div class="rail" role="progressbar" aria-label="${g[0]}" aria-valuenow="${done}" aria-valuemin="0" aria-valuemax="${total}"><em style="width:${100*done/total}%"></em></div>
    <button data-act="go">${st===2?'เปิดกระเป๋า':'นำทาง'}</button></div><div id="travel" hidden></div></div>`:''}
  </section>
  <section class="bottom hbox"><div class="chat"><div class="row"><b>ทั้งหมด</b> โลก <span>ปาร์ตี้</span> กิลด์ <span>ระบบ</span></div>
  <div><b>[ระบบ]</b> เข้าสู่${area} · ช่อง 1</div><div><span>[กิลด์]</span> ${log||(g?g[0]:'จบบทสอนแล้ว')}</div>
  <button data-act="menu"><span>Shift</span> หลบ　 ·　 I กระเป๋า　 ·　 Esc ตั้งค่า</button></div></section>
  <nav class="grid hbox">${['กระเป๋า','สกิล','ภารกิจ','แผนที่','ปาร์ตี้','กิลด์','คลัง','ตั้งค่า'].map((t,i)=>{
    const op=['bag','lock','quest','map','lock','lock','lock','menu'][i]
    return nav([0,1,2,3,4,5,14,8][i],t,op,false,op==='lock')
  }).join('')}</nav>
  <div class="hot hbox"><div class="frame skills">
    ${['Shift','ตี','Q','3','4','5','6','7'].map((t,i)=>`<button aria-label="${t}" class="slot ${i>2?'empty':i===2||town&&i?'off':''}" data-act="${!i?'dash':i===1&&!town?'attack':'unavailable'}">${i<=2?icon([17,1,20][i]):''}${!i?'<span id="cd" hidden></span>':''}<b class="key">${t}</b></button>`).join('')}
    </div><button class="frame auto" data-act="lock">${lock}<b>⟳ AUTO</b><small>• ปิดอยู่</small></button></div>
  <button class="hbox" id="collect" data-act="pickupKey" hidden><kbd>F</kbd> เก็บของ</button>
  ${g&&!mutedHint&&!reviving?`<div class="hbox line"><div class="portrait"><img src="${art}npc-lite-v81/portraits/guild-clerk.webp" alt=""></div>
  <div><b>มีนา · เจ้าหน้าที่กิลด์</b><strong>${g[3]}</strong><small>${g[4]}</small></div><button data-act="hint" aria-label="ซ่อนคำแนะนำ">×</button></div>`:''}
  ${reviving?`<div id="revive"><div class="line"><div class="portrait"><img alt="" src="${art}npc-lite-v81/portraits/healer.webp"></div><div><strong id="seconds"></strong><small>ไอเทมและ EXP ยังอยู่ครบค่ะ</small><div id="timer"><i></i></div></div></div></div>`:''}`
  $('#player').textContent=s.name
  document.body.dataset.stage=String(st)
  paintStats(currentVitals||s.vitals)
}
function paintStats(p={}){
  const set=(q,t)=>{const el=$(q);if(el&&el.textContent!==t)el.textContent=t}
  set('#level','Lv. '+(p.level||1));set('#jobLevel','Job Lv. '+(p.jobLevel||1))
  function bar(q,n,max,percent=false){
    const ratio=max?Math.min(100,100*n/max):0
    set(q+' span',percent?Number(ratio.toFixed(1))+'%':n+' / '+max)
    const el=$(q+' em'),w=ratio+'%'
    if(el&&el.style.width!==w)el.style.width=w
  }
  bar('#hp',reviving?0:p.hp??100,p.maxHp??100)
  bar('#mp',p.mp??120,p.maxMp??120)
  bar('#xp0',p.exp||0,p.expToNext,true)
  bar('#xp1',p.jobExp||0,p.jobExpToNext,true)
}
const sceneFor=st=>inTown(st)?'town':'field'
function celebrate(){
  clearTimeout(toast);$('#status').textContent=''
  world.reward();sound(true);complete();clearTimeout(win);win=setTimeout(clearBanner,2800)
}
function closeMenu(){
  $('#menu').hidden=true;$('#menu').replaceChildren()
  $('#play').inert=false;$('#paper').inert=false
}
function review(){
  if(busy||reviving)return
  world?.stop();clearBanner()
  $('#play').inert=true;$('#paper').inert=true
  const menu=$('#menu');menu.hidden=false
  menu.innerHTML=`<div class="pop" role="dialog" aria-modal="true" aria-label="ตั้งค่าและเลือกช่วง">
    <header>${icon(8)}ตั้งค่าและเลือกช่วงทดลอง<button data-act="back" aria-label="ปิด"><img src="${art}quest-ui-v71/close.png" alt=""></button></header>
    <section>
      <div class="option"><label for="scale">ขนาด HUD</label><input id="scale" type="range" min="75" max="110" step="5" value="${size}"><b id="scaleval">${size}%</b><button class="soft" data-act="reset">คืนค่า</button></div>
      <div class="sound option"><label for="volume">เสียงตัวอย่าง</label><input id="volume" type="range" value="${vol}"><b id="volumeval">${vol}%</b><button class="soft" data-act="listen">ลองฟัง</button></div>
      <div class="option"><label><input type="checkbox" id="calm" ${calm?'checked':''}>ลดการเคลื่อนไหว</label><button data-act="faint" class="green">ลองล้มและฟื้น 3 วินาที</button></div>
      <h3>เส้นทางนักผจญภัย</h3><small>เลือกช่วงเพื่อเริ่มที่จุดนั้น บันทึกเฉพาะตัวอย่างในเครื่องนี้</small>
      <div class="chapters">${steps.map((n,i)=>`<button class="step soft ${s.stage===i?'active':''}" data-act="jump" data-stage="${i}"><b class="num">${i+1}</b>${n}</button>`).join('')}</div>
      <div class="row"><small>WASD หรือคลิกขวาเดิน · คลิกซ้ายโจมตี · I เปิดกระเป๋า</small><button class="gold" data-act="back">กลับ</button></div>
    </section></div>`
  $('#scale').oninput=e=>{size=Number(e.target.value);$('#scaleval').textContent=size+'%';scale();save()}
  $('#volume').oninput=e=>{vol=Number(e.target.value);$('#volumeval').textContent=vol+'%';save()}
  $('#calm').onchange=e=>{calm=e.target.checked;scale();save()}
  $('#scale').focus()
}
async function load(state,all=false,faint=false,jumpToEnd=false){
  busy=true;closeMenu();$('#play').classList.remove('talking');clearTimeout(win);clearBanner();hide();$('#status').textContent=''
  reviving=false;mutedHint=false;collapsed=false;log='';world?.stop()
  if(inTown(state.stage))world?.leave()
  currentVitals=null
  s=state
  if(!inTown(s.stage)&&!s.fieldKey)s.fieldKey=crypto.randomUUID()
  save();$('#play').hidden=!s.stage;$('#book').hidden=!!s.stage
  if(!s.stage){register(s.name,act);busy=false;return}
  const id=sceneFor(s.stage)
  const delay=setTimeout(()=>{$('#loading').hidden=false},120)
  try{
    const scene=await background(id)
    world??=await makeWorld($('#field'),act)
    await world.set(s,scene);zoom=1;world.zoom(1)
    if(faint){reviving=true;world.faint()}
    render()
    if(s.stage===2&&s.equipped)town(s,act,true)
    if(s.stage===10&&all&&jumpToEnd)celebrate()
    if(id==='town'&&s.stage>=3)background('field').catch(()=>{})
  }catch(e){
    console.error(e)
    $('#loading').textContent='เข้าฉากไม่ได้ · กดเพื่อเชื่อมต่อใหม่'
    $('#loading').onclick=()=>location.reload()
    throw e
  }finally{busy=false;clearTimeout(delay);$('#loading').hidden= !$('#loading').onclick}
}
function act(op,n){
  if(busy)return
  if(op==='disconnected'){world.stop();$('#loading').hidden=false;$('#loading').textContent='การเชื่อมต่อขาด · คลิกเพื่อกลับเข้าทุ่ง';$('#loading').onclick=()=>location.reload();return}
  if(op==='townGate'){
    if(s.stage===7)return act('return')
    return load(s,true).then(()=>act('gateLocked'))
  }
  if(op==='gateLocked')return flash('ทำภารกิจล่าและเก็บเยลลี่ก่อนกลับเมือง')
  if(op==='down'){reviving=true;hide();closeMenu();render();return}
  if(op==='swing'||op==='impact'){if(vol)combatSound(op,n);if(op==='swing'&&!mutedHint){mutedHint=true;render()}return}
  if(op==='alive'){reviving=false;log='ฟื้นแล้ว · ไอเทมและ EXP อยู่ครบ';render();return}
  if(op==='reward'||op==='pickup'){
    const previous=s
    s=next(s,op,n)
    mutedHint=s.stage===5
    log=op==='reward'?'กำจัดสไลม์ใบไม้ '+s.kills+' / '+huntGoal+'  ·  EXP +'+n.expGained:'เก็บ '+n.name+' × '+n.qty
    if(previous.stage!==s.stage){completed(previous,op==='pickup'?log:'');sound()}
    else if(op==='pickup'){flash(log);sound()}
    save();render();return
  }
  if(reviving)return
  if(op==='dash')return world.dash(s)
  if(op==='pickupKey')return world.collect(s)
  if(op==='attack')return world.basic()
  if(op==='noTarget')return flash('รอสไลม์เกิดใหม่สักครู่')
  if(op==='noDrop'||op==='missedDrop')return flash('ยังไม่มีของที่เก็บได้ · ล่าสไลม์ต่อได้เลย')
  if(op==='menu')return review()
  if(op==='back')return closeMenu()
  if(op==='jump')return load(initial(n,s.name),true,false,n===10)
  if(op==='faint')return load(s.stage===5?s:initial(5,s.name),true,true)
  if(op==='reset'){$('#scale').value=85;$('#scale').dispatchEvent(new Event('input'));return}
  if(op==='listen')return sound(true)
  if(op==='lock')return flash('เมนูนี้ยังไม่เปิดในบทสอน')
  if(op==='unavailable')return flash(inTown(s.stage)?'ในเมืองใช้ช่องนี้ไม่ได้ค่ะ':'ตัวอย่างนี้ใช้คลิกซ้ายเพื่อโจมตีค่ะ')
  if(op==='blocked')return flash('เดินไปตรงนี้ไม่ได้ ลองกดนำทางในช่องภารกิจค่ะ')
  if(op==='toggle'){collapsed=!collapsed;render();return}
  if(op==='hint'){mutedHint=true;render();return}
  if(op==='quest'){
    if(s.stage===10)return flash('จบบทสอนแล้ว')
    mutedHint=false;collapsed=false;render();return
  }
  if(op==='zoomIn'||op==='zoomOut'||op==='map'){
    zoom=Math.min(1.35,Math.max(1,op==='map'?1:zoom+(op==='zoomIn'?.05:-.05)))
    world.zoom(zoom);flash('มุมกล้อง '+Math.round(zoom*100)+'%');return
  }
  if(op==='go'||op==='interact'){
    if(s.stage===2)return act('bag')
    if(op==='go'&&world.guiding()){world.stop();return}
    if(s.stage<10){
      if(s.stage<5||s.stage>7)mutedHint=false
      collapsed=false;render()
      world.target(s)
    }
    return
  }
  if(op==='bag'&&s.stage===1)return flash('สมัครที่กิลด์ก่อนนะคะ เจ้าหน้าที่จะมอบดาบให้ค่ะ')
  if(['guild','bag','trade'].includes(op)){
    clearTimeout(toast);$('#status').textContent=''
    world.stop();render()
    if(op==='guild'){
      $('#play').classList.add('talking')
      guild(s,act)
    }else town({...s,vitals:currentVitals||s.vitals},act,op==='bag')
    return
  }
  if(op==='close'){$('#play').classList.remove('talking');hide()}
  const previous=s,state=next(s,op,n)
  if(state===s)return
  if(['name','depart','return'].includes(op)){
    if(op==='return')state.vitals=currentVitals
    sound();return load(state,true).then(()=>{if(op!=='name'&&s===state)completed(previous)})
  }
  s=state;save();mutedHint=false;collapsed=false
  if(['join','report','buy','sell'].includes(op)){
    hide();$('#play').classList.remove('talking');world.stop()
    log={join:'รับดาบและเงิน 12 เหรียญ',buy:'ได้รับยาฟื้นพลังขวดเล็ก',sell:'ขายเยลลี่ +'+funds(s)+' เหรียญ',report:'ส่งเควสเรียบร้อยแล้ว'}[op]
    if(op==='report')celebrate()
    else {sound();completed(previous,log)}
  }
  if(op==='equip'){hide();town(s,act,true);sound();render();return}
  if(op==='close'){log='สวมดาบนักเดินทางแล้ว';sound();completed(previous)}
  render()
}
const inGame=()=>!busy&&world&&s.stage&&!opened()&&$('#menu').hidden
async function menuArt(){
  // Downsample once so fractional HUD zoom does not alias the 5×5 icon atlas.
  const img=new Image();img.src='../field-hud/icons.png';await img.decode()
  const sheet=document.createElement('canvas');sheet.width=sheet.height=360
  const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high'
  ctx.drawImage(img,0,0,360,360)
  document.documentElement.style.setProperty('--sprites','url('+sheet.toDataURL()+')')
}
const refresh=()=>{
  const el=document.createElement('button');el.id='book';el.className='frame';el.dataset.act='menu'
  el.textContent='เลือกช่วงทดลอง  ·  Esc';$('#game').insertBefore(el,$('#menu'))
}
refresh()
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]')
  if(b)act(b.dataset.act,Number(b.dataset.stage))
  if(e.target===$('#menu'))closeMenu()
})
const canvas=$('#field')
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  if(!inGame()||reviving)return
  const r=canvas.getBoundingClientRect()
  world.pointer(s,[(e.clientX-r.left)*1920/r.width,(e.clientY-r.top)*1080/r.height],e.button===2)
}
const release=()=>world?.release()
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
window.addEventListener('blur',()=>{world?.stop()})
canvas.onwheel=e=>{if(inGame()&&!e.ctrlKey)act(e.deltaY<0?'zoomIn':'zoomOut')}
window.addEventListener('keydown',e=>{
  if(e.isComposing||busy)return
  if(e.key==='Escape'&&!e.repeat){
    e.preventDefault()
    if(!$('#menu').hidden)closeMenu()
    else if(opened()&&s.stage)act('close')
    else review()
    return
  }
  if(!$('#menu').hidden){
    if(e.key==='Tab'){
      const inputs=[...$('#menu').querySelectorAll('button,input')]
      if(e.shiftKey&&document.activeElement===inputs[0]){e.preventDefault();inputs.at(-1).focus()}
      else if(!e.shiftKey&&document.activeElement===inputs.at(-1)){e.preventDefault();inputs[0].focus()}
    }
    return
  }
  if(!s.stage||reviving||e.ctrlKey||e.altKey||e.repeat||e.composedPath()[0]?.tagName==='INPUT')return
  const k=e.code.slice(3).toLowerCase()
  if(k==='i'){act(opened()?'close':'bag');return}
  if(!inGame())return
  if(['w','a','s','d'].includes(k)){if(world.guiding())world.stop();world.keys.add(k)}
  if(k==='e'&&people[s.stage])world.target(s)
  if(k==='f'&&!inTown(s.stage))world.collect(s)
  if(e.code==='ShiftLeft'||e.code==='ShiftRight'){e.preventDefault();world.dash(s)}
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();act('go')}
})
window.addEventListener('keyup',e=>world?.keys.delete(e.code.slice(3).toLowerCase()))
let last=0
function tick(time){
  const dt=Math.min(50,time-last);last=time
  if(inGame()){
    const before=s
    const {focus,map,left,dest,moving,cooldown,vitals,loot,findJelly,view,targetMob}=world.draw(s,dt,calm)
    if(before===s&&!busy&&!opened()){
      if(vitals){currentVitals=vitals;paintStats(vitals)}
      if(query.has('verify')){
        canvas.dataset.frame=JSON.stringify({map,targetMob,view,cooldown})
      }
      const cd=$('#cd'),counter=String(Math.ceil(cooldown/1000))
      cd.hidden=!cooldown;if(cd.textContent!==counter)cd.textContent=counter
      $('#collect').hidden=!loot||reviving
      const pin=$('.pin');pin.style.left=map[0]*100+'%';pin.style.top=map[1]*100+'%'
      const tag=$('#tag'),task=$('.task')
      if(s.stage===6&&task){
        const line=task.querySelector('.obj small'),title=findJelly?'ล่าเพิ่มเพื่อหาเยลลี่':guide[6][1]
        if(line.textContent!==title)line.textContent=title
      }
      $('.goalpin').hidden=!dest
      if(dest){
        const marker=$('.goalpin')
        marker.hidden=false;marker.style.left=dest[0]*100+'%';marker.style.top=dest[1]*100+'%'
      }
      if(task){
        const b=task.querySelector('[data-act=go]'),travel=$('#travel')
        const prompt=moving?'หยุดนำทาง':findJelly?'ล่าเพิ่ม':(s.stage===2||world.near(s))&&shortAction[s.stage]||'นำทาง'
        if(b.textContent!==prompt)b.textContent=prompt
        b.classList.toggle('stop',moving)
        travel.hidden=!moving
        if(moving){
          const text='กำลังเดินไป · '+guide[s.stage][1]
          if(travel.textContent!==text)travel.textContent=text
        }
      }
      if(focus){
        const [x,y]=focus
        const anchor=y-(people[s.stage]?171:82)*view
        tag.hidden=reviving||!tag.childElementCount||x<48||x>1872||anchor<60||anchor>1030
        tag.style.left=x+'px'
        tag.style.top=anchor+'px'
      }else tag.hidden=true
      if(left!==null){
        $('#seconds').textContent=left?'จะฟื้นที่จุดเกิดใน '+Math.ceil(left/1000)+' วินาที':'กำลังฟื้น…'
        $('#timer i').style.width=(left/30)+'%'
      }
    }
  }
  requestAnimationFrame(tick)
}
scale()
const query=new URLSearchParams(location.search)
const jump=query.get('step')
if(jump!==null&&/^(?:[0-9]|10)$/.test(jump)){
  s=initial(Number(jump),s.name)
  history.replaceState(null,'',location.pathname)
}
try{
  await Promise.all([menuArt(),document.fonts.load('600 20px Prompt','ไทย Aster 123'),document.fonts.load('500 20px Prompt','ไทย')])
  $('#loading').hidden=true
  await load(s,true,false,jump==='10')
  document.body.dataset.ready='yes'
  requestAnimationFrame(tick)
}catch(e){$('#loading').hidden=false;$('#loading').textContent='โหลดภาพไม่สำเร็จ กรุณาตรวจไฟล์ตัวอย่าง V109';throw e}
