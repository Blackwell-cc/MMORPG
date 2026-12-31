const howls=new Map()
let token,localHowler
function mountHowl(){
 const row=meter.lastElementChild.cloneNode(true)
 row.firstChild.src=window.howlIcon
 row.lastChild.textContent=' 4 หอนปลุกคลั่ง'
 row.style.color='#ffb797'
 meter.append(row)
 token=document.createElement('span')
 token.id='howl-clock'
 token.hidden=true
 token.style.cssText='position:fixed;left:clamp(158px,12vw,240px);top:28%;width:39px;height:39px;border:2px solid #ffce67;border-radius:7px;background:linear-gradient(transparent 40%,#270b01ca),url('+window.howlIcon+') center/cover;color:white;text-align:center;font:bold 16px/59px system-ui;text-shadow:0 1px 3px #000,1px 1px 2px black;box-shadow:0 0 10px #ff641c91;cursor:help'
 document.body.append(token)
}
export function howlBegin(e,sid,serverNow){
 if(e.moveId!==howlId||!e.howl)return
 localHowler=sid
 const start=performance.now()-Math.max(0,serverNow-e.howl.from)
 howls.set(e.actorId,{...e.howl,start})
 if(e.actorId===sid)token.title='หอนปลุกคลั่ง · พลังโจมตีและความเร็วโจมตี +'+e.howl.pct+'% · เดิน +10% · รับความเสียหาย +8%'
}
export function syncHowl(sid,time,alive){
 if(!alive)howls.delete(sid)
 for(const [id,h] of howls)if(time>=h.until)howls.delete(id)
 const h=howls.get(sid)
 const seconds=inHowl(h,time)?Math.ceil((h.until-time)/1000):0
 if(token.hidden!==!seconds)token.hidden=!seconds
 if(seconds&&token.textContent!==String(seconds))token.textContent=String(seconds)
 return howlWalk(h,time)
}
export function activeHowl(actor){
 const h=howls.get(actor.isSelf?localHowler:actor.id)
 if(!h||actor.hp<=0)return
 const age=performance.now()-h.start
 if(age>=0&&age<h.until-h.from)return age
}
// A breathy pitch slide routed through the game's combat volume.
export function voice(bus){
 const a=bus?.audio
 if(a?.state!=='running')return
 const now=a.currentTime
 for(const [scale,level,delay] of [[1,.104,0],[2.006,.033,.026],[.5,.056,.01],[.982,.035,.14]]){
  const t=now+delay,o=a.createOscillator(),g=a.createGain()
  o.type=scale===.5?'triangle':'sine'
  o.frequency.setValueAtTime(173*scale,t)
  for(const [dt,hz] of [[.08,228],[.26,459],[.37,475],[.49,451],[.58,457],[.87,384],[1.23,192]])o.frequency.exponentialRampToValueAtTime(hz*scale,t+dt)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.22)
  g.gain.linearRampToValueAtTime(level*.81,t+.63);g.gain.exponentialRampToValueAtTime(.0001,t+1.25)
  o.connect(g).connect(bus.gain);o.start(t);o.stop(t+1.27)
 }
}
