import {funds,items} from './journey.mjs'
const a='../../art/final/',v97='../../art/proposals/bag-shop-v97/'
const img=(file,cls='')=>`<img src="${file}" class="${cls}" alt="">`
const art=(path,cls)=>img(a+path+'.png',cls)
const portrait=id=>img(a+'npc-lite-v81/portraits/'+id+'.webp','npc')
const crest=art('quest-ui-v71/guild-crest','crest')
const hero=art('warrior-v8/idle','hero')
const item=id=>art('items-v93/png/'+id,'item')
const money=n=>`<span class="money">${art('coin-v63/coin','coin')}${n}</span>`
const hud=i=>`<i class="hud" style="background-position:${i%5*25}% ${Math.floor(i/5)*25}%"></i>`
const close=`<button class="exit" aria-label="ปิดหน้าต่าง" data-op="close">${art('quest-ui-v71/close')}</button>`
const page=(cls,title,content,foot)=>`<main class="${cls}"><header>${title}</header><section>${content}</section><footer>${foot}</footer></main>`
const gold=(op,t)=>`<button data-op="${op}" class="gold target">${t}</button>`
const cap=n=>`<div class="capacity"><div><i style="width:${n/2}%"></i></div><b>${n}</b> / 200 ช่อง</div>`
const tabs=['ทั้งหมด','อาวุธ','อุปกรณ์','ยา / ของใช้','วัสดุตีบวก','ของดรอป','ของเควส']
const kinds=['all','weapon','gear','use','refine','drop','quest']
const group={'traveler-sword':1,jelly:5,'hp-s':3}
const css=dir=>`<link rel="stylesheet" href="../${dir}/style.css">`
const host=document.querySelector('#paper'),root=host.attachShadow({mode:'open'})
const common=`<style>
article{zoom:1.2!important}:host{display:grid;place-items:center;color:#37291e;font:500 18px/1.42 Prompt;white-space:nowrap}
input,button{font:inherit;color:inherit;min-width:0;background:none;border:0;padding:0}
button,[data-op]{cursor:pointer}button:hover,[data-op]:hover{filter:brightness(1.09)}
button:active{translate:0 1px} :focus-visible{outline:3px solid #008b8b;outline-offset:3px}
input{flex:1;width:100%} .entry:focus-within{outline:3px solid #449585;outline-offset:2px} input:focus{outline:none}
.entry input{font-size:23px;font-weight:600} .submit{width:100%}.submit:disabled{filter:grayscale(.85)}
.exit{position:absolute;right:0;width:40px;height:40px}.exit img{width:100%}
.gold{font-weight:600}.slot[data-op]{font:600 16px Prompt}.tools input{font-size:16px}
.tools .search{min-width:0}.tools .search i{flex:none}.tools button{display:flex;align-items:center}
.slot.empty{cursor:default}.slot:disabled,.product:disabled{cursor:default}
.A .btns{margin-top:11px}.detailrow span{display:block}.stepper button{display:contents}
.avatar .who{display:block;max-width:225px;overflow:hidden;text-overflow:ellipsis}
.guide{max-width:1120px}.guide b{display:block}.guide small{display:block}
.track>div{display:flex}.track .done b{font-family:Tahoma}
.order .stepper b:last-child{font-size:16px}
</style>`
// SVG from the selected guild-name A and tutorial-finish A mockups.
const dice=`<svg viewBox="0 0 42 42" class="dice">
  <g transform="rotate(-16 21 21)" stroke="#673b1b" stroke-linejoin="round" stroke-width="2.5">
    <path fill="#d18a39" d="M6 10l23-6 8 7v20l-24 6-7-8Z"/>
    <path fill="#ffde8b" d="m6 10 23-6 8 7-24 6Z"/>
    <path fill="#fffae4" d="m13 17 24-6v20l-24 6Z"/>
    <path d="m6 10 7 7v20" fill="none"/>
  </g>
  <g fill="#633719"><circle cx="18" cy="20" r="2.4"/><circle cx="26" cy="15" r="2.4"/><circle cx="24" cy="31" r="2.4"/><circle cx="32" cy="26" r="2.4"/><ellipse cx="18" cy="10" rx="3" ry="1.7"/><ellipse cx="10" cy="26" rx="1.7" ry="3"/></g>
</svg>`
const wing=`<svg viewBox="0 0 180 86" class="wing" aria-hidden="true">
 <defs><linearGradient id="foil" x2="0" y2="1"><stop stop-color="#fffcd0"/><stop offset=".46" stop-color="#ffc351"/><stop offset=".75" stop-color="#aa5920"/><stop offset="1" stop-color="#ffdf84"/></linearGradient></defs>
 <g stroke="#603618" stroke-width="2" fill="url(#foil)" stroke-linejoin="round">
 <path d="M176 42Q122 19 4 10Q41 45 158 46L176 60Z"/>
 <path d="M170 54Q95 39 44 39Q68 64 155 61L169 67Z"/>
 <path d="M166 66Q127 57 90 64Q128 85 166 70Z"/>
 </g><path fill="none" stroke="#fff6c3" stroke-width="2.5" d="M14 14Q105 23 154 39M53 42Q115 46 151 54M102 65Q135 63 155 67"/></svg>`
export const opened=()=>!host.hidden
export function hide(){host.hidden=true;root.replaceChildren();host.className=''}
function show(html){
  host.hidden=false
  root.innerHTML=html+common
  const ready=[...root.querySelectorAll('link')].map(l=>new Promise(ok=>{l.onload=l.onerror=ok}))
  host.style.visibility='hidden'
  Promise.all(ready).then(()=>{
    host.style.visibility=''
    const input=root.querySelector('#name')
    if(input){input.focus();input.setSelectionRange(input.value.length,input.value.length)}
    else (root.querySelector('button.gold')||root.querySelector('.exit'))?.focus({preventScroll:true})
  })
}
export function register(name,act){
  host.className='welcome'
  show(css('guild-name')+`<div class="A"><article>
    <main class="panel"><header>${crest}ลงทะเบียนนักผจญภัย</header>
      <div class="stage"><span class="tag"></span>${hero}</div>
      <div class="text"><h1>ตั้งชื่อตัวละคร</h1><p>เพื่อนร่วมทางจะเห็นชื่อนี้เหนือหัวคุณ</p>
      <form class="form"><label for="name">ชื่อตัวละคร</label>
        <div class="row"><div class="entry"><input id="name" maxlength="16" autocomplete="off" required><small></small></div>
        <button type="button" class="roll">${dice}สุ่มชื่อ</button></div>
        <button class="submit" type="submit">เริ่มผจญภัย <i></i></button>
      </form></div><footer>หมู่บ้านนักผจญภัย</footer></main>
  </article></div>`)
  const $=q=>root.querySelector(q),input=$('#name')
  input.value=name
  function sync(){
    $('.tag').textContent=input.value.trim()||'นักผจญภัย'
    $('.entry small').textContent=Array.from(input.value).length+' / 16'
    $('.submit').disabled=!input.value.trim()
  }
  input.oninput=sync;sync()
  $('.roll').onclick=()=>{
    const names=['ใบชา','ลมเหนือ','เมเปิล','Nori','Aster','มะลิ','Sky'].filter(n=>n!==input.value)
    input.value=names[Math.floor(Math.random()*names.length)];sync();input.select()
  }
  $('form').onsubmit=e=>{e.preventDefault();if(input.value.trim())act('name',input.value)}
}
function tools(label){
  return `<div class="tools"><label class="search"><i></i><input type="search" aria-label="${label}" placeholder="${label}"></label>
    <button data-op="sort" class="menu">ลำดับเดิม<em></em></button></div>`
}
function grid(data,n,selected){
  return '<div class="grid">'+Array.from({length:n},(_,i)=>{
    if(!data[i])return '<div class="slot empty"></div>'
    const [id,count,title]=data[i]
    return `<button data-op="${id}" aria-label="${title}" class="slot ${id===selected?'chosen':''}">${item(id)}${id==='traveler-sword'?'':`<strong>${count}</strong>`}</button>`
  }).join('')+'</div>'
}
const wallet=s=>`<div class="wallet">${money(funds(s))}</div>`
function trade(s,qty){
  const buy=s.stage===5,price=buy?12:2,cost=qty*price,id=buy?'hp-s':'jelly'
  const title=buy?'ยาฟื้นพลังขวดเล็ก':'เยลลี่สไลม์',verb=buy?'ซื้อ':'ขาย',data=items(s)
  const left=page('satchel',hud(0)+'กระเป๋าของฉัน',
    tools('ค้นหาในกระเป๋า')+`<div class="row">${cap(data.length)}<b>${buy?'':'เลือกของดรอป'}</b></div>`+
    grid(data,20,qty?id:'')+
    `<div class="vendor">${portrait(buy?'potion-seller':'merchant')}<div><b>${buy?'แม่ค้าน้ำยา':'ร้านรับซื้อ'}</b><small>${buy?'ซื้อยาไว้ใช้ตอนออกล่า':'ขายของดรอปเพื่อรับเหรียญ'}</small></div></div>`,
    buy?'ยาที่ซื้อจะอยู่ในกระเป๋า':'ดาบนักเดินทางเก็บไว้สวมใส่')
  const summary=[['ยอด'+verb,(buy?'−':'+')+cost],['เงินที่มี',funds(s)],['เงินหลัง'+verb,funds(s)+(buy?-cost:cost)]]
    .map(([l,n])=>`<div class="row">${l}${money(n)}</div>`).join('')
  const right=page('trade',crest+(buy?'ร้านน้ำยา':'ร้านรับซื้อ')+wallet(s)+close,
    `<div class="catalog"><nav>${['ซื้อ','ขาย','ซื้อคืน'].map(n=>`<b ${n!==verb?'data-op="hint"':''} class="${n===verb?'active':''}">${n}</b>`).join('')}</nav>
    ${tools('ค้นหาสินค้า')}<div class="products"><button data-op="${id}" class="product ${qty?'chosen':''}">${item(id)}<b>${title}</b>${money(price)}${qty?art('shop-v86/badge-checked','check'):''}</button></div>
    <div class="detailrow">${item(id)}<div>${title}<small>${buy?'ของใช้ · ฟื้นพลังชีวิต':'ของดรอป · ชิ้นละ 2 เหรียญ'}</small></div></div></div>
    <div class="cart"><div class="row"><b>${hud(7)}ตะกร้า</b><small>${qty} ชิ้น</small></div>
    <div class="order"><div class="row">${item(id)}<b>${title}</b>${money(price)}</div>
    <div class="stepper"><button data-op="minus"><b>−</b></button><output>${qty}</output><button data-op="plus"><b>+</b></button><button data-op="max"><b>สูงสุด</b></button></div></div>
    <div class="total">${summary}</div><div class="btns">${gold(verb==='ขาย'?'sell':'buy','ยืนยัน'+verb)}<button data-op="clear" class="pale">ล้าง</button></div></div>`,
    buy?'ตรวจเงินคงเหลือก่อนยืนยันซื้อ':`หลังขายจะเหลือเยลลี่สไลม์ ${7-qty} ชิ้นในกระเป๋า`)
  return left+right
}
function equip(s,selected,cat){
  const data=items(s),list=data.filter(([id])=>!cat||group[id]===cat)
  const sockets=[['head','หมวก'],['right-hand','มือขวา'],['left-hand','มือซ้าย'],['accessory-1','ประดับ 1'],['body','เสื้อ'],['legs','กางเกง'],['accessory-2','ประดับ 2']]
  const slots=sockets.map(([id,n])=>`<div class="socket ${id}">${id==='right-hand'&&s.equipped?item('traveler-sword'):img(v97+'empty-'+id+'.png')}${n}</div>`)
  const left=page('paper',crest+'ตัวละคร',
    `<div class="stage"><div>${slots.slice(0,4).join('')}</div><div class="avatar"><span class="who"></span><small>ฮันเตอร์ฝึกหัด · Lv. 1</small>${hero}</div><div>${slots.slice(4).join('')}</div></div>
    <div class="hp"><b>HP</b><div>82 / 100</div></div>`,s.equipped?'สวมดาบนักเดินทางแล้ว':'ช่องอุปกรณ์มือขวา')
  const pick=list.find(([id])=>id===selected)
  const detail=pick?item(pick[0])+`<div>${pick[2]}<small>${pick[3]}</small></div>`+(selected==='traveler-sword'?gold('equip','สวมใส่'):''):
    (s.equipped?'สวมใส่สำเร็จแล้ว':'เลือกไอเทมเพื่อดูรายละเอียด')+(s.equipped?gold('close','ปิดกระเป๋า'):'')
  return left+page('pack',hud(0)+'กระเป๋า'+wallet(s)+close,
    tools('ค้นหาในกระเป๋า')+`<div class="shelf"><div class="categories">${tabs.map((t,i)=>`<b role="button" tabindex="0" data-op="cat${i}" class="${i===cat?'active':''}">${img(v97+'bag-'+kinds[i]+'.png')}${t}</b>`).join('')}</div>
    ${grid(list,24,selected)}</div><div class="detailrow">${detail}</div>`,cap(data.length)+'<div>เลือกอุปกรณ์เพื่อดูรายละเอียด</div>')
}
export function town(s,act){
  host.className='town'
  const buying=s.stage===5,bag=s.stage>=6,limit=buying?1:7
  let qty=buying?1:6,selected=s.equipped?'':'traveler-sword',cat=0
  const render=()=>{
    const messages=[
      ['ขายเยลลี่สไลม์ 6 ชิ้น','ตรวจยอดก่อนขายนะคะ 12 เหรียญซื้อยาขวดเล็กได้พอดีค่ะ'],
      ['ซื้อยาฟื้นพลังขวดเล็ก 1 ขวด','ตรวจเงินหลังซื้อก่อนยืนยัน แล้วเก็บยาไว้ใช้ตอนออกล่าค่ะ'],
      s.equipped?['สวมดาบเรียบร้อยแล้ว','กดปิดกระเป๋าเพื่อกลับไปที่ตลาดค่ะ']:['สวมดาบนักเดินทาง','เลือกดาบในกระเป๋า กดสวมใส่เพื่อย้ายไปช่องมือขวาค่ะ']
    ]
    const i=Math.min(2,s.stage-4),[title,sub]=messages[i]
    const track=['ขายของ','ซื้อยา','สวมอุปกรณ์'].map((n,j)=>`<div class="${j===i?'current':j<i?'done':''}"><b>${j<i?'✓':j+1}</b>${n}</div>`).join('')
    const content=`<div class="A"><article><div class="track">${track}</div><div class="panels">${bag?equip(s,selected,cat):trade(s,qty)}</div>
      <div class="guide">${portrait('guild-clerk')}<div><b>${title}</b><small aria-live="polite">${sub}</small></div></div></article></div>`
    if(!root.querySelector('.panels'))show(css('storage-ui')+css('town-tutorial')+content)
    else root.querySelector('.A').outerHTML=content
    if(bag)root.querySelector('.who').textContent=s.name
    const hint=t=>root.querySelector('.guide small').textContent=t
    for(const el of root.querySelectorAll('[data-op]')){
      el.onclick=()=>{
        const op=el.dataset.op
        if(op==='close'||op==='equip')return act(op)
        if(op==='sell'||op==='buy'){
          if(qty<(buying?1:6))return hint(buying?'เลือกยาขวดเล็ก 1 ขวดก่อนค่ะ':'ต้องขายอย่างน้อย 6 ชิ้น จึงจะมีเงินพอซื้อยาค่ะ')
          return act(op,qty)
        }
        if(op==='sort'){
          const box=el.closest('section').querySelector('.grid,.products')
          const tiles=[...box.querySelectorAll('button')]
          if(tiles.length<2)return hint('มีเพียงรายการเดียวค่ะ')
          box.prepend(...tiles.reverse());return
        }
        if(op.startsWith('cat'))cat=Number(op.slice(-1))
        else if(bag)selected=op
        else if(op==='clear')qty=0
        else if(op==='plus'||op==='minus')qty=Math.max(0,Math.min(limit,qty+(op==='plus'?1:-1)))
        else if(op==='max')qty=limit
        else if(op===(buying?'hp-s':'jelly'))qty=buying?1:6
        else return hint(buying?'เลือกยาฟื้นพลังขวดเล็กในร้านค่ะ':'เก็บดาบไว้ก่อน เลือกขายเยลลี่สไลม์ค่ะ')
        render()
      }
      if(el.tagName==='B')el.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')el.click()}
    }
    for(const input of root.querySelectorAll('input'))input.oninput=()=>{
      for(const b of input.closest('section').querySelectorAll('.slot:not(.empty),.product')){
        b.style.visibility=(b.ariaLabel||b.textContent).includes(input.value.trim())?'':'hidden'
      }
    }
  }
  render()
}
const finish=document.querySelector('#banner').attachShadow({mode:'open'})
export function complete(){
  finish.innerHTML=css('tutorial-finish')+`<style>article{zoom:1.2!important}:host{display:grid;place-items:center}article{overflow:hidden}
  .notice{animation:arrive .32s ease-out both}.star{animation:shine 1s ease-in-out infinite alternate}
  @keyframes arrive{from{opacity:0;transform:translateY(-16px)}}@keyframes shine{to{opacity:.4}}
  @media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>
  <div class="A"><article><div class="vignette"></div><div class="burst"></div>
  <div class="notice"><div class="ribbon"><div><h1>จบบทสอนแล้ว</h1></div></div>
  <div class="medallion">${wing}${crest}${wing}</div>
  <div class="sub">ออกผจญภัยได้อย่างอิสระ</div><i class="glint"></i></div>
  ${[[500,107],[542,236],[643,70],[724,66],[924,85],[1040,102],[1104,207],[983,228]].map(([x,y])=>`<i class="star" style="left:${x}px;top:${y}px;width:14px;height:20px"></i>`).join('')}</article></div>`
}
export function clearBanner(){finish.replaceChildren()}
