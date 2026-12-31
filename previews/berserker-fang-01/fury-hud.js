// The class trait is always present. Its number is a stack count, never a timer.
const furyArt='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
 <defs>
  <radialGradient id="embers"><stop stop-color="#ff7217"/><stop offset=".65" stop-color="#b01608"/><stop offset="1" stop-color="#320714"/></radialGradient>
  <linearGradient id="fur" x2="0" y2="1"><stop stop-color="#fff5a6"/><stop offset=".4" stop-color="#ffab30"/><stop offset="1" stop-color="#d6380b"/></linearGradient>
  <g id="half"><path fill="url(#fur)" stroke="#731105" d="M32 8 24 5 26 10 19 11 6 2 8 22 1 31 9 29 5 39 20 34 32 50"/>
   <path fill="#400c12" d="M32 16 24 11 26 18 10 8 16 22 10 27 18 26 13 32 24 30 32 45"/>
   <path fill="#ff4309" d="M12 12 19 17 16 19Z"/>
   <path fill="#fffcd1" d="M15 19 28 23 29 28 22 26Z"/>
   <path fill="#ffc157" d="M18 30 26 29 32 41 27 40Z"/></g>
 </defs>
 <path fill="url(#embers)" d="M0 0h64v64H0z"/>
 <use href="#half"/><use href="#half" transform="translate(64) scale(-1 1)"/>
 <path fill="#ffdf62" d="M32 5 36 12 32 25 28 12Z"/><path fill="#fffeab" d="M26 35 32 30 38 35 32 40Z"/>
 <path fill="#220610" d="M27 35H37L32 39Z"/>
</svg>`)
let furyStrip, furyCard
const boltCount={hidden:true}
function showCombo(n,label){
 boltCount.hidden=n===0
 boltCount.textContent=String(n)
 boltCount.title='คมอัสนี · คอมโบ '+n+'/3'+(label==='คมอัสนี'?'':' · '+label)
}
function initFury(){
 // Keep the old trial clocks as inputs only, never show two copies of a buff.
 token.remove(); bloodTimer.remove(); beastClock.remove()
 const style=document.createElement('style')
 style.textContent=`
 .ahud .ahud-buff b,.ahud .ahud-guard-buff b,.ahud .boost-strip b{
  font:600 24px/1 Prompt,Tahoma,sans-serif;font-variant-numeric:tabular-nums;
  -webkit-text-stroke:4px #281011;paint-order:stroke fill;text-shadow:0 2px 2px #240805}
 .ahud-buff.wolf-buff{border-color:#f6c374;box-shadow:0 0 0 2px #502d1d,0 3px 4px #16131988}
 .ahud-buff.wolf-buff b{font:600 23px/1 Prompt,Tahoma,sans-serif;bottom:-1px;right:2px;-webkit-text-stroke:4px #281011;paint-order:stroke fill}
 .ahud-buff.wolf-buff[data-tier=low]{border-color:#cab8a2}
 .ahud-buff.wolf-buff[data-tier=ready]{border-color:#ffbf45;box-shadow:0 0 0 2px #672419,0 0 10px #ff7900}
 .ahud-buff.wolf-buff[data-tier=full]{border-color:#fff396;color:#fff39c;box-shadow:0 0 0 2px #9f1f00,0 0 14px 3px #ff5722}
 .wolf-buff .ahud-buff-tip,.fury-info .ahud-buff-tip{bottom:calc(100% + 14px);font-size:20px;line-height:1.55;white-space:pre-line;width:max-content;max-width:460px}
 .wolf-buff:is(:focus,:hover),.fury-info:is(:focus,:hover){z-index:15}
 .wolf-buff:focus .ahud-buff-tip,.fury-info:is(:focus,:hover) .ahud-buff-tip{display:block}
 .fury-info{position:absolute;z-index:2;left:26px;top:198px;display:flex;align-items:center;gap:12px;padding:5px 14px 5px 6px;border:1px solid #cca05c;border-radius:10px;background:#ffefc9;color:#873713;font:600 19px/1.25 Prompt,Tahoma,sans-serif;text-align:left;cursor:help;pointer-events:auto}
 .fury-info img{width:46px;height:46px;border-radius:7px;border:2px solid #c98332}
 .fury-info small{display:block;color:#72533d;font-size:15px}
 .fury-info .ahud-buff-tip{left:100%;bottom:auto;top:-56px;transform:translateX(12px);font-size:17px}
 `
 document.head.append(style)
}
export function installFury(parent,x,y,keepClick){
 const icons=[['fury',furyArt],['howl',window.howlIcon,token],['blood',window.bloodIcon,bloodTimer],['instinct',window.instinctIcon,beastClock],['bolt',window.boltIcon,boltCount]]
 furyStrip=icons.map(([key,src,clock])=>{
  const box=document.createElement('div')
  box.className='ahud-buff wolf-buff'
  box.hidden=true
  box.dataset.buff=key
  box.tabIndex=0
  box.setAttribute('role','img')
  box.style.top=y+'px'
  box.innerHTML='<span class="as-art"></span><b></b><span class="ahud-buff-tip" role="tooltip"></span>'
  box.firstChild.style.background='url("'+src+'") center/cover'
  keepClick(box)
  parent.append(box)
  return {box,x,clock,count:box.children[1],tip:box.lastChild}
 })
 lastValue=-1
 return furyStrip.map(item=>item.box)
}
export function addFuryInfo(board){
 furyCard=document.createElement('button')
 furyCard.type='button'
 furyCard.className='fury-info'
 furyCard.innerHTML='<img alt=""><span>โทสะหมาป่า<small></small></span><span class="ahud-buff-tip" role="tooltip"></span>'
 furyCard.firstChild.src=furyArt
 board.append(furyCard)
 lastValue=-1
}
function updateFury(n,item){
 const {atk,speed}=furyBonuses(n)
 const bonus=v=>Math.round((v-1)*100)
 const cost=n===100?'ใช้ 100 แต้ม':n>=50?'ใช้ 50 แต้ม':'ขาดอีก '+(50-n)+' แต้ม'
 const info=[
  'โทสะหมาป่า · '+n+'/100 แต้ม',
  'พลังติดตัว Berserker · ได้ฟรีเมื่อเปลี่ยนอาชีพ',
  'ATK +'+bonus(atk)+'% · ความเร็วโจมตี +'+bonus(speed)+'%',
  'โจมตีปกติโดน +5 · สกิลโดน +10 · สังหาร +8',
  'หยุดตี 5 วินาที ลด 10 แต้มต่อวินาที',
  'ตั้งแต่ 50 แต้ม เขี้ยวขย้ำไกลขึ้น 30%',
  'พิโรธหมาป่า · '+cost,
  'ครบ 100 แต้ม ระเบิดเพิ่ม 150% ATK'
 ].join('\n')
 item.box.dataset.tier=n===100?'full':n>=50?'ready':'low'
 item.count.textContent=String(n)
 item.tip.textContent=info
 item.box.setAttribute('aria-label',info)
 if(furyCard){
  furyCard.querySelector('small').textContent='ติดตัวฟรี · '+n+'/100 แต้ม'
  furyCard.lastChild.textContent=info
 }
}
export function syncFury(alive){
 if(!furyStrip||!receipt)return
 const n=valueAt(receipt.n,performance.now()-receipt.at)
 if(n!==lastValue){updateFury(n,furyStrip[0]);lastValue=n}
 let slot=0
 for(const {box,x,clock,count,tip} of furyStrip){
  const hide=!alive||!!clock?.hidden
  if(box.hidden!==hide)box.hidden=hide
  if(hide)continue
  const left=(x+66*Math.min(slot++,3))+'px'
  if(clock===boltCount&&slot===5){box.style.transform='translateY(-66px)'}else if(box.style.transform)box.style.transform=''
  if(box.style.left!==left)box.style.left=left
  if(!clock)continue
  if(count.textContent!==clock.textContent||tip.textContent!==clock.title){
   count.textContent=clock.textContent
   tip.textContent=clock.title
   box.dataset.expiring=String(clock!==boltCount&&Number(clock.textContent)<=3)
   box.setAttribute('aria-label',clock===boltCount?clock.title:clock.title+' · เหลือ '+clock.textContent+' วินาที')
  }
 }
}
