// Local comparison lens. Numbers come from a single authoritative hit.
let root, list, buttons, note, action, selected=5, pendingFlare
let blood=5, compareBlood=false
const hits=new Map()
const fangId='archer.drakeFang'
const flareId='archer.drakeFlare'
const skyId='archer.drakeSky'
const sealId='archer.drakeSeal'
let shared={eye:5,pierce:5}
export function showShared(ranks){shared=ranks;if(!ranks.pierce)breakEnd=0;syncBoard()}
const rootsId='archer.drakeRoots'
export function canBind(){return scales===5}
let rootAction
const rootRows=new Map()
function paintRoots(){
  root.dataset.branch='roots'
  root.querySelector('footer span').textContent='แตก ✦'
  root.querySelector('header b').textContent='พันธนาการมังกรบรรพกาล'
  root.querySelector('header i').style.backgroundPosition='100% 66.667%'
  const key=fangKey(rootsId)
  if(!rootRows.size){
    note.textContent=canBind()?'ตรึง 2.5 วิ · โล่ 5 วิ':'เปิดเกล็ดคืนชีพ Lv.5'
    const hint=document.createElement('div')
    hint.className='aim'
    hint.textContent=key?'กด '+key+' เมื่อมอนอยู่ในระยะยิง':'กด K เพื่อลากสกิลลงช่อง'
    list.append(hint)
    return
  }
  let count=0,total=0,broken=0,shield=0
  for(const [wave,row] of rootRows){
    const el=document.createElement('div')
    el.className='result'
    shield=row.shield
    const dmg=[...row.victims.values()].reduce((a,b)=>a+b,0)
    count=Math.max(count,row.victims.size)
    total+=dmg;broken+=row.broken
    Object.assign(el.dataset,{wave,count:row.victims.size,damage:dmg,broken:row.broken})
    for(const text of ['ครั้ง '+wave,row.victims.size+' ตัว',dmg,row.broken?'✦ '+row.broken:'']){
      const cell=document.createElement('span')
      cell.textContent=text
      el.append(cell)
    }
    list.append(el)
  }
  note.textContent=count+' เป้า · รวม '+total+' · แตก '+broken
  root.querySelector('footer span').textContent='โล่เริ่ม '+shield
}
const vineId='archer.drakeVine'
const ultimateId='archer.drakeCataclysm'
export function bloodRank(){return blood}
let cataclysmAction
const victims=new Map()

let scales=5,scaleReady=0,scaleTimer
function refreshScales(){
  const box=root?.querySelector('.scale-panel')
  if(!box)return
  const remain=Math.max(0,Math.ceil((scaleReady-(field?.serverNow??0))/1000))
  const state=box.querySelector('.scale-state')
  state.textContent=!scales?'ปิดอยู่':remain?'รอ '+remain+' วิ':'พร้อม'
  state.style.color=!scales||remain?'#ffcf80':'#92ffaf'
  box.querySelector('strong').textContent='เกล็ดคืนชีพ'+(scales?' Lv.'+scales:'')
  if(!remain){clearInterval(scaleTimer);scaleTimer=null}
}
export function showScales(rank){
  scales=rank
  const box=root.querySelector('.scale-panel')
  box.hidden=!!sharedTrial
  if(rank)action=rootAction==='rootReady'?rootAction:'vineReady'
  if(rank)hits.clear()
  box.querySelector('.scale-last').textContent=rank?'โดน 3 ตัวในชุดเดียว':'ปิดพาสซีฟอยู่'
  refreshScales()
  syncBoard()
}
function addScales(card,scene){
  const box=document.createElement('section')
  box.className='scale-panel'
  box.hidden=!new URLSearchParams(location.search).get('slot')?.startsWith('drakescales')
  box.innerHTML='<div><strong></strong><span class="scale-state"></span></div><div class="scale-last">ยิงศรเถาวัลย์ให้โดน 3 ตัว</div><button type="button">จำลอง HP เหลือ 70%</button>'
  box.querySelector('button').onclick=e=>{
    scene.link.send('drakePracticeHp',true)
    e.currentTarget.blur()
    scene.game.canvas.focus()
  }
  card.querySelector('footer').before(box)
  refreshScales()
}
function displayRecovery(gain){
  const box=root.querySelector('.scale-panel')
  if(new URLSearchParams(location.search).get('slot')?.startsWith('drakescales'))box.hidden=false
  scaleReady=gain.ready
  const row=box.querySelector('.scale-last')
  row.replaceChildren()
  row.setAttribute('aria-label','ฟื้นครั้งล่าสุด')
  for(const [label,value,color] of [['HP',gain.hp,'#8bff99'],['MP',gain.mp,'#83deff']]){
    const el=document.createElement('span')
    el.textContent=label+(value?' +'+value:' เต็ม')
    el.style.color=color
    row.append(el)
  }
  Object.assign(box.dataset,{at:gain.at,hp:gain.hp,mp:gain.mp,rank:gain.rank})
  refreshScales()
  clearInterval(scaleTimer)
  scaleTimer=setInterval(refreshScales,200)
}
function paintVine(rows){
  root.dataset.branch='vine'
  root.querySelector('header b').textContent='ศรเถาวัลย์ล่าเหยื่อ'
  root.querySelector('header i').style.backgroundPosition='0 66.667%'
  const labels=['เป้า','ดาเมจ','ดึง','ช้าลง','ร้าว']
  root.querySelectorAll('.columns span').forEach((n,i)=>n.textContent=labels[i])
  note.textContent=rows.length?rows.length+' เป้า · ดึง '+rows.filter(r=>r.pulled).length+' ตัว':'ลดความเร็ว 2 วิ · บอสไม่ถูกดึง'
  if(!rows.length){
    const hint=document.createElement('div')
    hint.className='aim'
    const key=fangKey(vineId)
    hint.textContent=key?'กด '+key+' ยิงตัวกลางฝูง':'กด K เพื่อลากสกิลลงช่อง'
    list.append(hint)
  }
  for(const row of rows){
    const el=document.createElement('div')
    el.className='result'
    Object.assign(el.dataset,row)
    for(const v of [row.order,row.damage,row.boss?'ต้าน':row.pulled?'✓':'–',row.slow?row.slow+'%':'–',row.stacks||'–']){
      const cell=document.createElement('span')
      cell.textContent=v
      el.append(cell)
    }
    list.append(el)
  }
}
function paintCataclysm(){
  root.dataset.branch='cataclysm'
  root.querySelector('header b').textContent='มังกรถล่มพิภพ'
  root.querySelector('header i').style.backgroundPosition='100% 33.333%'
  const columns=['เป้า','ศรไฟ','ปิดท้าย','รวม','แตก']
  root.querySelectorAll('.columns span').forEach((label,i)=>label.textContent=columns[i])
  if(!victims.size){
    const key=fangKey(ultimateId)
    note.textContent='ศรไฟ 3 ระลอก · มังกร 1 ครั้ง'
    const hint=document.createElement('div')
    hint.className='aim'
    hint.textContent=key?'กด '+key+' ถล่มฝูงมอน':'กด K ลากสกิลลงช่องลัด'
    list.append(hint)
    return
  }
  let broken=0
  for(const [index,row] of [...victims.values()].entries()){
    const el=document.createElement('div')
    el.className='result'
    Object.assign(el.dataset,row)
    if(row.burst)broken++
    const arrows=(row.wave1??0)+(row.wave2??0)+(row.wave3??0)
    for(const value of [index+1,arrows,row.wave4??'—',arrows+(row.wave4??0),row.burst?'✦':'–']){
      const cell=document.createElement('span')
      cell.textContent=value
      el.append(cell)
    }
    list.append(el)
  }
  note.textContent=victims.size+' เป้า · รอยร้าวแตก '+broken
}
export function rank(){return selected}
function fangKey(id=fangId){
  const slots=field?.potions?.slots
  return slots?.keyOfSkill(id,slots.page)?.slice(-1)??''
}
function paint(){
  if(sharedTrial)return updateShared()
  if(!root)return
  const rows=[...hits.values()].sort((a,b)=>a.order-b.order)
  list.replaceChildren()
  if(action===rootAction&&action!=null)return paintRoots()
  if(rows[0]?.vine||(!rows.length&&action==='vineReady'))return paintVine(rows)
  if(action===cataclysmAction && cataclysmAction!=null)return paintCataclysm()
  const fire=rows[0]?.fire??compareBlood
  const current=fire?blood:selected
  for(const b of buttons){
    const level=Number(b.value)
    b.setAttribute('aria-pressed',String(level===current))
    b.title=fire?'โบนัสไฟเมื่อติดตรา +'+level*4+'%':level?'Lv.'+level+' · เพิ่ม '+(2*level)+'% ต่อเป้า':'เทียบก่อนเรียนแรงทะลวง'
  }
  root.querySelector('footer span').textContent='รวมโล่ · ✦ คริ'
  root.dataset.branch=fire?'fire':'wind'
  root.querySelector('header b').textContent=fire?'เลือดมังกรเดือด':'แรงทะลวง'
  root.querySelector('header i').style.backgroundPosition=fire?'50% 33.333%':'50% 0'
  const columns=fire?['เป้า','แรก','ปะทุ','รวม','เพิ่ม']:['เป้า','ก่อน','จริง','โบนัส','']
  root.querySelectorAll('.columns span').forEach((n,i)=>n.textContent=columns[i])
  if(fire){
    note.textContent=blood?'ไฟ +'+blood*4+'% เมื่อมีตราไฟ':'ปิดโบนัสไฟ'
    if(!rows.length){
      const hint=document.createElement('div')
      hint.className='aim'
      hint.textContent=fangKey(flareId)?'กด '+fangKey(flareId)+' ยิงศรเพลิงปะทุ':'กด K ลากศรลงช่องลัด'
      list.append(hint)
      return
    }
    const bonusHits=rows.filter(row=>row.firstPct||row.secondPct).length
    const state=rows.some(r=>r.second!=null)?'โดนโบนัส '+bonusHits+'/'+rows.length:pendingFlare?'รอปะทุซ้ำ':'ไม่มีเป้ารอบสอง'
    note.textContent='ไฟ +'+blood*4+'% · '+state
    for(const row of rows){
      const el=document.createElement('div')
      el.className='result'
      Object.assign(el.dataset,row)
      const extra=(row.firstExtra??0)+(row.secondExtra??0)
      const total=(row.first??0)+(row.second??0)
      for(const v of [row.order,row.first??'—',row.second??'—',total,extra?'+'+extra:'—']){
        const n=document.createElement('span');n.textContent=v;el.append(n)
      }
      list.append(el)
    }
    return
  }
  note.textContent=rows.length ? rows[0].sky?'มังกร · '+rows.length+' เป้า · แตก '+rows.filter(r=>r.burst).length+' ตัว':'ศรล่าสุด · Lv.'+rows[0].rank+' · '+rows.length+' เป้า'
    : selected?'เพิ่ม '+selected*2+'% ต่อเป้า · สูงสุด '+selected*6+'%':'ปิดโบนัสแรงทะลวง'
  if(!rows.length){
    const key=fangKey()
    list.innerHTML='<div class="aim">'+(fangKey(flareId)?'กด '+fangKey(flareId)+' ยิงเพลิงใส่ฝูงมอน':key?fangKey(skyId)&&selected===5?'กด '+key+' สามครั้ง → กด '+fangKey(skyId):'กด '+key+' ยิงตามแนวสไลม์':'กด K ลากศรลงช่องลัด')+'</div>'
    return
  }
  for(const row of rows){
    const el=document.createElement('div')
    el.className='result'
    el.dataset.order=row.order
    el.dataset.rate=row.pct
    if(row.sky)el.dataset.burst=row.burst
    el.dataset.base=row.without
    el.dataset.damage=row.damage
    el.innerHTML='<span>'+row.order+(row.burst?' 💥':'')+(row.critical?' ✦':'')+'</span><span>'+row.without+'</span><strong>'+row.damage+'</strong><span>'+(row.pct?'+'+row.pct+'%':'—')+'</span>'
    list.append(el)
  }
}
export function showBlood(value){
  blood=value
  action=null
  compareBlood=true
  hits.clear()
  syncBoard()
}
export function showRank(value){
  action=null
  compareBlood=false
  selected=value
  syncBoard()
  hits.clear();paint()
}
export function mount(scene){
  root?.remove()
  action=null;hits.clear();selected=5
  blood=5
  scales=5;scaleReady=0;clearInterval(scaleTimer)
  victims.clear()
  cataclysmAction=new URLSearchParams(location.search).get('slot')==='drakecataclysm'?'ready':null
  rootRows.clear()
  rootAction=new URLSearchParams(location.search).get('slot')==='drakeroots'?'rootReady':null
  action=rootAction??(new URLSearchParams(location.search).get('slot')?.match(/^drake(vine|scales)/)?'vineReady':cataclysmAction)
  compareBlood=new URLSearchParams(location.search).get('slot')==='drakeblood'
  const card=root=document.createElement('section')
  card.id='drake-rank'
  card.setAttribute('aria-label','ผลทดสอบสกิล Drake Ranger')
  card.innerHTML=`<style>
  #drake-rank{position:fixed;bottom:20vh;right:1.4vw;width:218px;z-index:8;pointer-events:auto;
  padding:9px 10px 8px;box-sizing:border-box;border-radius:12px;border:1px solid #e4b351;
  background:linear-gradient(145deg,#1b4b41fa,#10272af7 56%);box-shadow:0 3px 10px #071d2399,inset 0 0 0 2px #112927;
  color:#fff3d7;font:600 13px/1.32 Tahoma,sans-serif;font-variant-numeric:tabular-nums;
  user-select:none;transform-origin:bottom right}
  #drake-rank *{box-sizing:border-box}
  #drake-rank header{display:flex;align-items:center;gap:7px}
  #drake-rank i{width:31px;height:31px;display:block;background:url('/fang-icons.png') 50% 0 / 300% 400%;border:1px solid #fdce72;border-radius:7px}
  #drake-rank b{font-size:16px;color:#ffdb87}
  #drake-rank small{font-size:11px;font-weight:normal;color:#bee6df;display:block}
  #drake-rank button{cursor:pointer;font:inherit;background:#183537;color:#ffeec8;border:1px solid #917d51;min-height:24px;border-radius:5px}
  #drake-rank header button{margin-left:auto;width:25px}
  #drake-rank nav{display:flex;gap:4px;margin:7px 0}
  #drake-rank nav button{flex:1;padding:0}
  #drake-rank button:is(:hover,[aria-pressed=true]){color:#291a08;background:linear-gradient(#fff0ba,#e0af50);border-color:#f8d789}
  #drake-rank .columns,#drake-rank .result{display:grid;grid-template-columns:21% 26% 26% 27%;text-align:center;align-items:center}
  #drake-rank .columns{color:#9dbfbb;font-weight:normal;font-size:11px;border-bottom:1px solid #759b9066;padding-bottom:2px}
  #drake-rank .result{line-height:19px}
  #drake-rank[data-branch=cataclysm] nav,#drake-rank[data-branch=cataclysm] footer :is(span,small){display:none}
  #drake-rank[data-branch=cataclysm] footer:before{content:'✦ รอยร้าว'}
  #drake-rank[data-branch=cataclysm] :is(.columns,.result){grid-template-columns:13% 23% 26% 23% 15%}
  #drake-rank[data-branch=cataclysm] .result span:last-child{color:#ffcc65}
  #drake-rank[data-branch=roots] :is(.columns,nav,footer small){display:none}
  #drake-rank[data-branch=roots]{width:246px}
  #drake-rank[data-branch=roots] i{flex:none}
  #drake-rank[data-branch=roots] b{font-size:13px;white-space:nowrap}
  #drake-rank[data-branch=roots] header{gap:4px}
  #drake-rank[data-branch=roots] .result{grid-template-columns:28% 24% 26% 22%}
  #drake-rank[data-branch=roots] .result span:last-child{color:#ffda61}
  #drake-rank[data-branch=vine] b{font-size:14px;white-space:nowrap}
  #drake-rank[data-branch=vine] header{gap:5px}
  #drake-rank[data-branch=vine] nav,#drake-rank[data-branch=vine] footer :is(span,small){display:none}
  #drake-rank[data-branch=vine] footer:before{content:'ช้า 2 วิ'}
  #drake-rank[data-branch=vine] :is(.columns,.result){grid-template-columns:15% 25% 17% 26% 17%}
  #drake-rank[data-branch=vine] .result span:nth-child(3){color:#a6ff7c}
  #drake-rank[data-branch=wind] .columns span:last-child{display:none}
  #drake-rank[data-branch=fire] :is(.columns,.result){grid-template-columns:14% 21% 21% 22% 22%}
  #drake-rank[data-branch=fire] .result span:last-child{color:#ffba57}
  #drake-rank[data-branch=fire] .result span:nth-child(4){color:#77f4f6}
  #drake-rank[data-branch=fire] footer small{font-size:11px;display:inline}
  #drake-rank[data-branch=wind] footer small,#drake-rank[data-branch=fire] footer span{display:none}
  #drake-rank .result strong{color:#ffdf87}
  #drake-rank .result span:last-child{color:#77f4f6}
  #drake-rank .result span:nth-child(2){color:#b2c8c5}
  #drake-rank[data-branch=vine]:has(.scale-panel:not([hidden])) :is(.columns,.results:has(.result)){display:none}
  #drake-rank .scale-panel{padding:6px 7px;margin:5px 0;border:1px solid #589f76;background:#0f302c;border-radius:8px}
  #drake-rank .scale-panel div{display:flex;align-items:center;justify-content:space-between}
  #drake-rank .scale-panel strong{color:#f8dfa0}
  #drake-rank .scale-panel .scale-last{margin:4px 0;font-size:14px}
  #drake-rank .scale-panel button{width:100%;font-size:12px}
  #drake-rank .aim{padding:10px 0;text-align:center;color:#f6da98}
  #drake-rank footer{text-align:center;font-size:11px;color:#c8dad4;border-top:1px solid #759b9050;margin-top:3px;padding-top:4px}
  #drake-rank footer button{color:#ffdc98;padding:0 5px}
  @media(max-height:850px){#drake-rank{transform:scale(.89)}}
  @media(max-height:690px),(max-width:940px){#drake-rank{transform:scale(.76)}}
  </style><header><i></i><div><b>แรงทะลวง</b><small></small></div><button aria-label="ย่อหรือขยายผล">−</button></header>
  <div class="content"><nav aria-label="เลเวลพาสซีฟ"></nav>
  <div class="columns"><span>เป้า</span><span>ก่อน</span><span>จริง</span><span>โบนัส</span><span></span></div>
  <div class="results"></div>
  <footer><span>รวมโล่ · ✦ คริ</span><small>รวมโบนัสแล้ว</small> · <button>ผังคลาส 2 · K</button></footer></div>`
  card.querySelector('footer button').onclick=toggleBoard
  const content=card.querySelector('.content')
  card.querySelector('header button').onclick=e=>{
    content.hidden=!content.hidden
    e.currentTarget.textContent=content.hidden?'+':'−'
    e.currentTarget.blur()
  }
  list=card.querySelector('.results')
  note=card.querySelector('small')
  buttons=[]
  for(let r=0;r<=5;r++){
    const b=document.createElement('button')
    b.value=r;b.textContent=r||'ปิด'
    b.onclick=()=>{scene.link.send(card.dataset.branch==='fire'?'drakeBlood':'drakeRank',r);b.blur()}
    buttons.push(b);card.querySelector('nav').append(b)
  }
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','click','contextmenu'])card.addEventListener(type,e=>e.stopPropagation())
  document.body.append(card)
  attachBoard(scene)
  addScales(card,scene)
  setupShared(card)
  scene.events.once('shutdown',()=>{clearTimeout(pendingFlare);clearInterval(scaleTimer);clearInterval(legacyTimer);card.remove()})
  paint()
}
export function record(e){
  if(e.actionId!==action){
    clearTimeout(pendingFlare)
    pendingFlare=undefined
    hits.clear();action=e.actionId
    if(e.drakeFlare?.phase===1){
      // There is no second hit event if the whole group dies or leaves the area.
      pendingFlare=setTimeout(()=>{pendingFlare=undefined;paint()},e.drakeFlare.delay+300)
    }
  }
  if(e.drakeScales)displayRecovery(e.drakeScales)
  if(e.drakeRoots){
    if(rootAction!==action){rootRows.clear();rootAction=action}
    const {wave,shield,burst}=e.drakeRoots
    const row=rootRows.get(wave)??{shield,broken:0,victims:new Map()}
    if(burst&&!row.victims.has(e.targetId))row.broken++
    row.victims.set(e.targetId,e.damage)
    rootRows.set(wave,row)
    paint()
    return
  }
  if(e.drakeVine){
    const {pulled,slow,boss,tx,ty,x,y,at}=e.drakeVine
    hits.set(e.targetId,{vine:true,order:hits.size+1,damage:e.damage,pulled,slow,boss:!!boss,stacks:e.drakeFang?.count??0,tx,ty,x,y,at})
    paint()
    return
  }
  if(e.drakeCataclysm){
    if(cataclysmAction!==action){
      victims.clear()
      cataclysmAction=action
    }
    const {wave,burst,at}=e.drakeCataclysm
    const row=victims.get(e.targetId)??{}
    row['wave'+wave]=e.damage
    row['at'+wave]=at
    if(e.drakeBlood)row.blood=e.drakeBlood.pct
    if(burst)row.burst=burst
    victims.set(e.targetId,row)
    paint()
    return
  }
  if(e.drakeFlare){
    const row=hits.get(e.targetId)??{fire:true,order:hits.size+1}
    const phase=e.drakeFlare.phase===1?'first':'second'
    row[phase]=e.damage
    row[phase+'At']=e.drakeFlare.at
    if(e.drakeBlood){
      row[phase+'Pct']=e.drakeBlood.pct
      row[phase+'Extra']=Math.max(0,e.damage-e.drakeBlood.without)
    }
    if(e.emberPct)row.ember=e.emberPct
    if(e.drakeFang)row.stacks=e.drakeFang.count
    hits.set(e.targetId,row)
    paint()
    return
  }
  hits.set(e.targetId,{...e.drakePierce,sky:!!e.drakeSky,burst:e.drakeSky?.burst??0,critical:e.critical,damage:e.damage,at:performance.now()})
  paint()
}
export function draw(c,monsters,calm){
  const now=performance.now()
  const used=[]
  for(const [id,h] of hits){
    const u=(now-h.at)/1150,m=monsters.get(id)
    if(u>1||!m||!m.hp||!h.pct)continue
    const x=m.wx
    let y=m.wy+27-(calm?0:Math.min(1,u*4)*8)
    while(used.some(p=>Math.abs(p.x-x)<86&&Math.abs(p.y-y)<28))y+=29
    used.push({x,y})
    c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-u)*4)
    const color=h.order>=4?'#ffe18a':'#8dfaff'
    const k=calm?1:1+.17*Math.sin(Math.min(1,u*5)*Math.PI)
    c.scale(k,k);c.fillStyle='#102033eb';c.strokeStyle=color;c.lineWidth=1.6
    c.beginPath();c.roundRect(-38,-13,76,26,9);c.fill();c.stroke()
    c.font='bold 16px Tahoma,sans-serif';c.fillStyle='#fff9e9';c.textAlign='center';c.textBaseline='middle'
    c.fillText(h.order,-24,0)
    c.fillStyle=color;c.fillText('+'+h.pct+'%',9,0)
    c.restore()
  }
}

let boardFrame, field
function syncBoard(placed){
  if(!hits.size)paint()
  const ranks=field?.knownSkillRanks??{}
  boardFrame?.contentWindow?.postMessage({type:'field',...shared,sealKey:fangKey(sealId),seal:ranks[sealId]??0,key:fangKey(),skyKey:fangKey(skyId),rootsKey:fangKey(rootsId),roots:ranks[rootsId]??0,vineKey:fangKey(vineId),vine:ranks[vineId]??0,cataclysmKey:fangKey(ultimateId),cataclysm:ranks[ultimateId]??0,flareKey:fangKey(flareId),flare:ranks[flareId]??0,sky:ranks[skyId]??0,placed,rank:selected,scales,dew:ranks['archer.dew']??0,blood,ember:ranks['archer.ember']??0,fang:ranks['archer.drakeFang']??0,
    volley:ranks['archer.volley']??0,wing:ranks['archer.wing']??0},location.origin)
}
export function toggleBoard(){
  if(!boardFrame)return false
  boardFrame.hidden=!boardFrame.hidden
  if(boardFrame.hidden){
    window.focus()
    field.game.canvas.focus()
  }else{
    syncBoard()
    boardFrame.contentWindow.focus()
  }
  return true
}
function attachBoard(scene){
  field=scene
  const frame=boardFrame=document.createElement('iframe')
  frame.title='Drake Ranger · ผังสกิลคลาส 2'
  frame.id='drake-board'
  frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:10000;pointer-events:auto'
  frame.hidden=true
  const receive=e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow)return
    if(e.data?.type==='ready'){
      syncBoard()
      if(!frame.hidden)frame.contentWindow.focus()
    }else if(!frame.hidden){
      if(e.data?.type==='place'){
        // Use the same rank check, slot rules, HUD update and save path as a normal skill drop.
        const key=e.data.key
        const current=scene.potions.slots.page===1?'b':''
        if(typeof key==='string'&&key.length===current.length+1&&key.startsWith(current)&&/\d$/.test(key)){
          const id=e.data.index===11&&[selected,blood,scales].includes(5)?sealId:e.data.index===8&&canBind()?rootsId:e.data.index===6?vineId:e.data.index===5&&blood===5?ultimateId:e.data.index===3?flareId:e.data.index===0?fangId:e.data.index===2&&selected===5?skyId:null
          syncBoard(!!id&&scene.hotbar.place(key,id))
          frame.contentWindow.focus()
        }
      }
      if(e.data?.type==='close')toggleBoard()
      if(e.data?.type==='legacy')scene.link.send('drakeLegacy',e.data.rank)
      if(e.data?.type==='rank')scene.link.send('drakeRank',e.data.rank)
      if(e.data?.type==='scales')scene.link.send('drakeScales',e.data.rank)
      if(e.data?.type==='blood')scene.link.send('drakeBlood',e.data.rank)
    }
  }
  window.addEventListener('message',receive)
  scene.events.once('shutdown',()=>{
    window.removeEventListener('message',receive)
    frame.remove()
    if(boardFrame===frame)boardFrame=field=undefined
  })
  frame.src='/drake-board.html'
  document.body.append(frame)
  const query=new URLSearchParams(location.search)
  if(query.get('skills')==='2'||query.get('slot')==='drakeforce')toggleBoard()
}
