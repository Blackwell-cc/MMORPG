import {initial,next,guide,steps,items,funds,inTown} from './journey.mjs'
import {makeWorld,background} from './world.mjs'
import {town,guild,register,hide,opened,complete,clearBanner} from './panels.mjs'
const $=q=>document.querySelector(q)
const art='../../art/final/'
const icon=i=>`<i class="ico" style="background-position:${i%5*25}% ${Math.floor(i/5)*25}%"></i>`
const lock='<img class="lock" alt="ยังไม่เปิด" src="../../art/proposals/hud-v95/lock.png">'
const mouse=`<svg class="mouse" viewBox="0 0 52 68" fill="#fff3d1" stroke="#432d1c" stroke-width="3.3" stroke-linejoin="round">
  <rect x="5" y="6" width="42" height="57" rx="20"/>
  <path d="M5 32V26A20 20 0 0126 6V32Z" fill="#ffac39"/>
  <path d="M5 32H47"/><rect x="22" y="16" width="8" height="15" rx="4"/>
  <path d="M2 6L7 11M13 1L14 6M1 18L5 19" stroke="#ffcb52" stroke-linecap="round"/>
</svg>`
const key='upclass.v109b.guild'
function read(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const saved=read()
let size=saved.size||85,vol=saved.vol??45,calm=saved.calm??matchMedia('(prefers-reduced-motion:reduce)').matches
let s=saved.s||initial(),world,busy=false,collapsed=false,mutedHint=false,zoom=1,audio,toast,reviving=false,win,log=''
let holding=false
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
function flash(text){
  clearTimeout(toast);$('#status').textContent=text
  toast=setTimeout(()=>$('#status').textContent='',1900)
}
function nav(i,title,op,top=false,locked=false){
  return `<button title="${title}" data-act="${op}" class="nav ${top?'':'tile'}">${top?`<i class="paper">${icon(i)}</i>`:icon(i)}${title}${locked?lock:''}</button>`
}
const tipData={1:['E','เจ้าหน้าที่กิลด์'],3:['E','แม่ค้าน้ำยา'],4:['WASD','ออกไปทุ่งใบอ่อน'],6:['F','เก็บเยลลี่'],7:['WASD','กลับหมู่บ้าน'],8:['E','ร้านรับซื้อ'],9:['E','ส่งเควสที่กิลด์']}
const titles=['','ก้าวแรกของนักผจญภัย','เตรียมออกล่า','เตรียมออกล่า','เตรียมออกล่า','การล่าครั้งแรก','การล่าครั้งแรก','กลับหมู่บ้าน','กลับหมู่บ้าน','รายงานผลการล่า']
const shortAction={1:'คุยกับกิลด์',2:'เปิดกระเป๋า',3:'เปิดร้าน',5:'โจมตี',6:'เก็บของ',8:'เปิดร้าน',9:'คุยกับกิลด์'}
function render(){
  const st=s.stage,town=inTown(st),k=s.kills,g=guide[st],hp=100-k*6
  const area=town?'หมู่บ้านนักผจญภัย':'ทุ่งใบอ่อน'
  const cue=st===5?`${mouse}<div>คลิกซ้ายที่สไลม์<small>กดค้างเพื่อโจมตีต่อเนื่อง</small></div>`:
    tipData[st]?`<kbd>${tipData[st][0]}</kbd>${tipData[st][1]}`:''
  $('#tag').innerHTML=cue?`<button data-act="interact" id="tip">${cue}</button>`:''
  $('#tag').hidden=reviving||mutedHint||!cue
  const hud=$('#hud')
  hud.innerHTML=`
  <section id="stats" class="hbox">
    <div class="stats frame">
      <div class="face"><img src="${art}warrior-v8/idle.png" alt=""></div>
      <div class="who"><b id="player"></b>Lv. 1</div><div class="class">ฮันเตอร์ฝึกหัด<span>Job Lv. 1</span></div>
      <div class="meter">HP<i><em style="width:${reviving?0:hp}%"></em><span>${reviving?0:hp} / 100</span></i></div>
      <div class="meter">MP<i><span>—</span></i></div>
      ${['Base EXP','Job EXP'].map((name,i)=>{
        const percent=Number((k*(i?38:62.4)/3).toFixed(1))
        return `<div class="xp"><b>${name}</b><i><em style="width:${percent}%"></em></i><span>${percent}%</span></div>`
      }).join('')}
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
    <div class="obj"><img src="${art}${g[2]}" alt=""><div>${g[0]}<small>${g[1]}</small></div><b>${st===5?k+' / 3':st+' / 9'}</b></div>
    <div class="progress"><div class="rail"><em style="width:${st===5?100*k/3:100*(st-1)/9}%"></em></div>
    <button data-act="go">${st===2?'เปิดกระเป๋า':'นำทาง'}</button></div><div id="travel" hidden></div></div>`:''}
  </section>
  <section class="bottom hbox"><div class="chat"><div class="row"><b>ทั้งหมด</b> โลก <span>ปาร์ตี้</span> กิลด์ <span>ระบบ</span></div>
  <div><b>[ระบบ]</b> เข้าสู่${area} · ช่อง 1</div><div><span>[กิลด์]</span> ${log||(g?g[0]:'จบบทสอนแล้ว')}</div>
  <button data-act="menu">Esc　ตั้งค่าและเลือกช่วงทดลอง　›</button></div></section>
  <nav class="grid hbox">${['กระเป๋า','สกิล','ภารกิจ','แผนที่','ปาร์ตี้','กิลด์','คลัง','ตั้งค่า'].map((t,i)=>{
    const op=['bag','lock','quest','map','lock','lock','lock','menu'][i]
    return nav([0,1,2,3,4,5,14,8][i],t,op,false,op==='lock')
  }).join('')}</nav>
  <div class="hot hbox"><div class="frame skills">
    ${['Shift','ตี','Q','3','4','5','6','7'].map((t,i)=>`<button aria-label="${t}" class="slot ${i>2?'empty':town&&i?'off':''}" data-act="${i===1&&st===5?'interact':'unavailable'}">${i<=2?icon([17,1,20][i]):''}<b class="key">${t}</b></button>`).join('')}
    </div><button class="frame auto" data-act="lock">${lock}<b>⟳ AUTO</b><small>• ปิดอยู่</small></button></div>
  ${g&&!mutedHint&&!reviving?`<div class="hbox line"><div class="portrait"><img src="${art}npc-lite-v81/portraits/guild-clerk.webp" alt=""></div>
  <div><b>เจ้าหน้าที่กิลด์</b><strong>${g[3]}</strong><small>${g[4]}</small></div><button data-act="hint" aria-label="ซ่อนคำแนะนำ">×</button></div>`:''}
  ${reviving?`<div id="revive"><div class="line"><div class="portrait"><img alt="" src="${art}npc-lite-v81/portraits/healer.webp"></div><div><strong id="seconds"></strong><small>ไอเทมและ EXP ยังอยู่ครบค่ะ</small><div id="timer"><i></i></div></div></div></div>`:''}`
  $('#player').textContent=s.name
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
  world?.stop();holding=false;clearBanner()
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
  reviving=false;mutedHint=false;collapsed=false;log='';holding=false;world?.stop()
  s=state;save();$('#play').hidden=!s.stage;$('#book').hidden=!!s.stage
  if(!s.stage){register(s.name,act);busy=false;return}
  const id=sceneFor(s.stage)
  const delay=setTimeout(()=>{$('#loading').hidden=false},120)
  try{
    const scene=await background(id)
    world??=await makeWorld($('#field'),act)
    world.set(s,scene);zoom=1;world.zoom(1)
    if(faint){reviving=true;world.faint()}
    render()
    if(s.stage===2&&s.equipped)town(s,act,true)
    if(s.stage===10&&all&&jumpToEnd)celebrate()
    if(id==='town'&&s.stage>=3)background('field').catch(()=>{})
  }finally{busy=false;clearTimeout(delay);$('#loading').hidden=true}
}
function act(op,n){
  if(busy)return
  if(op==='alive'){reviving=false;log='ฟื้นแล้ว · ไอเทมและ EXP อยู่ครบ';render();return}
  if(reviving)return
  if(op==='menu')return review()
  if(op==='back')return closeMenu()
  if(op==='jump')return load(initial(n,s.name),true,false,n===10)
  if(op==='faint')return load(s.stage===5?s:initial(5,s.name),true,true)
  if(op==='reset'){$('#scale').value=85;$('#scale').dispatchEvent(new Event('input'));return}
  if(op==='listen')return sound(true)
  if(op==='lock')return flash('เมนูนี้ยังไม่เปิดในบทสอน')
  if(op==='unavailable')return flash(inTown(s.stage)?'ในเมืองใช้ช่องนี้ไม่ได้ค่ะ':'ตัวอย่างนี้ใช้คลิกซ้ายเพื่อโจมตีค่ะ')
  if(op==='blocked')return flash('เดินไปตรงนี้ไม่ได้ ลองกดนำทางในช่องภารกิจค่ะ')
  if(op==='ready')return flash('ถึงแล้ว · คลิกซ้ายที่สไลม์เพื่อเริ่มโจมตี')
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
    if(op==='go'&&world.guiding()){world.stop();holding=false;return}
    if(s.stage<10){
      mutedHint=false;collapsed=false;render()
      world.target(s,undefined,op==='go'&&s.stage===5&&!world.near(s))
    }
    return
  }
  if(op==='bag'&&s.stage===1)return flash('สมัครที่กิลด์ก่อนนะคะ เจ้าหน้าที่จะมอบดาบให้ค่ะ')
  if(['guild','bag','trade'].includes(op)){
    clearTimeout(toast);$('#status').textContent=''
    holding=false;world.stop();render()
    if(op==='guild'){
      $('#play').classList.add('talking')
      guild(s,act)
    }else town(s,act,op==='bag')
    return
  }
  if(op==='close'){$('#play').classList.remove('talking');hide()}
  const state=next(s,op,n)
  if(state===s)return
  if(['name','depart','return'].includes(op)){sound();return load(state,true)}
  s=state;save();mutedHint=false;collapsed=false
  if(op==='hit'){log='กำจัดสไลม์ใบไม้ '+s.kills+' / 3 ตัว';sound()}
  if(['join','report','buy','sell','take'].includes(op)){
    hide();$('#play').classList.remove('talking');holding=false;world.stop()
    log={join:'รับดาบและเงิน 12 เหรียญ',buy:'ได้รับยาฟื้นพลังขวดเล็ก',take:'เก็บเยลลี่สไลม์ 3 ชิ้น',sell:'ขายเยลลี่ +'+funds(s)+' เหรียญ',report:'ส่งเควสเรียบร้อยแล้ว'}[op]
    if(op==='report')celebrate()
    else {sound();flash(log)}
  }
  if(op==='equip'){hide();town(s,act,true);sound();return}
  if(op==='close'){log='สวมดาบนักเดินทางแล้ว';sound()}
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
  holding=world.pointer(s,[(e.clientX-r.left)*1920/r.width,(e.clientY-r.top)*1080/r.height],e.button===2)===true
}
const release=()=>holding=false
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
window.addEventListener('blur',()=>{holding=false;world?.stop()})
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
  if(['w','a','s','d'].includes(k)){holding=false;if(world.guiding())world.stop();world.keys.add(k)}
  if((k==='f'&&s.stage===6)||(k==='e'&&[1,3,8,9].includes(s.stage)))world.target(s)
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();act('go')}
})
window.addEventListener('keyup',e=>world?.keys.delete(e.code.slice(3).toLowerCase()))
let last=0
function tick(time){
  const dt=Math.min(50,time-last);last=time
  if(inGame()){
    const before=s
    const {focus,map,left,dest,moving,progress}=world.draw(s,dt,calm)
    if(before===s&&!busy&&!opened()){
      const pin=$('.pin');pin.style.left=map[0]*100+'%';pin.style.top=map[1]*100+'%'
      const tag=$('#tag'),task=$('.task')
      if(dest){
        const marker=$('.goalpin')
        marker.hidden=false;marker.style.left=dest[0]*100+'%';marker.style.top=dest[1]*100+'%'
      }
      if(task){
        const b=task.querySelector('[data-act=go]'),travel=$('#travel')
        const prompt=moving?'หยุดนำทาง':(s.stage===2||world.near(s))&&shortAction[s.stage]||'นำทาง'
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
        tag.hidden=reviving||mutedHint||x<190||x>1500||y<210||y>816||progress>685
        const anchor=y-(s.stage===5?187:[4,7].includes(s.stage)?88:201)
        tag.style.left=Math.max(230,Math.min(1460,x))+'px'
        tag.style.top=Math.max(186,anchor)+'px'
      }else tag.hidden=true
      if(left!==null){
        $('#seconds').textContent=left?'จะฟื้นที่จุดเกิดใน '+Math.ceil(left/1000)+' วินาที':'กำลังฟื้น…'
        $('#timer i').style.width=(left/30)+'%'
      }
      if(holding&&s.stage===5&&!world.enRoute())world.target(s)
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
