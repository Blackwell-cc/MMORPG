// Draw in the same scaled world space as other Assassin players.
// Pull tip trails from the accepted preview. Only server hit messages start bursts.
let walk=false,swap=false
const strikes=[]
const info={walk,swap,state:'idle',contacts:0,ms:0}
window.__gale06=info
function costume(worn){
 const k={...rigs.gale}
 if(swap)for(const part of ['body','legs','gloves','boots','cape'])k[part]=rigs.assassin[part]
 for(const hand of ['left','right'])if(worn[hand]==='none')k[hand]='none'
 return k
}
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return
 if(e.code==='KeyV')info.walk=walk=!walk
 else if(e.code==='KeyO')info.swap=swap=!swap
 else return
 e.preventDefault()
 const pill=document.getElementById('gale06')||document.createElement('div')
 pill.id='gale06';pill.textContent='Gale Dancer   ·   '+(walk?'เดิน':'วิ่ง')+'   ·   '+(swap?'ชุด Assassin':'ชุดวายุ')
 pill.style.cssText='position:fixed;top:18%;left:50%;transform:translateX(-50%);padding:6px 14px;border-radius:18px;color:#ffedc2;background:#103d39ed;border:1px solid #c7a55c;z-index:99;pointer-events:none;font:15px Tahoma'
 document.body.append(pill)
 clearTimeout(pill.hide);pill.hide=setTimeout(()=>pill.remove(),1200)
})
export function direction(d,assassin){
 if(!walk||!assassin)return d
 const len=Math.hypot(d.x,d.y)
 return len?{x:d.x*.38/len,y:d.y*.38/len}:d
}
export function portrait(c,w,h,worn){
 renderG(c,'gale',costume(worn),motionAt(0,0,'idle'),w/2,h*.95,Math.min(w/460,h/500),1)
}
export function drawPlayer(c,p,b,now,calm,a,ms,alive,moving,worn,k,unit){
 const t=a?Math.min(combo.end,Math.max(0,ms*combo.end/a.move.durationMs)):0
 const state=a?'attack':moving?(walk?'walk':'run'):'idle'
 // Preserve the foot phase when changing pace mid-stride.
 const step=(walk?profiles.walk:profiles.jog).stride*scale
 if(!moving||b.galeDistance===undefined||b.walked<b.galeDistance)b.galeCycle=.47
 else b.galeCycle+=(b.walked-b.galeDistance)*unit/step
 b.galeDistance=moving?b.walked:undefined
 const cycle=b.galeCycle
 const r=a?combo.sample(t):motionAt(now*1000,cycle,state)
 const side=a?.facing??p.facing,kit=costume(worn)
 Object.assign(info,{state,side,ms:t,cycle,armed:kit.left!=='none'&&kit.right!=='none'})
 c.save()
 c.translate(p.x,p.y);c.scale(side*k/unit,k/unit)
 if(!alive){c.rotate(-1.12);c.globalAlpha*=.68}
 if(p.disconnected)c.globalAlpha*=.4
 const light=a&&info.armed&&!calm
 if(light)wind.paint(c,t,'miss',true)
 renderG(c,'gale',kit,r,0,0,1,1)
 if(light)wind.paint(c,t,'miss')
 c.restore()
}
export function contact(e,at,me){
 if(!me||e.hitIndex<0||e.hitIndex>2)return
 const side=at.x>=me.x?1:-1
 const dx=at.x-me.x,dy=at.y-me.y,dist=Math.hypot(dx,dy)||1
 strikes.push({ms:performance.now(),i:e.hitIndex,side,x:at.x-11*dx/dist,y:at.y-30-11*dy/dist})
 info.contacts++
}
export function sparks(c,now,calm,unit){
 while(strikes.length&&now*1000-strikes[0].ms>=350)strikes.shift()
 if(calm)return
 for(const h of strikes){
   c.save();c.translate(h.x/unit,h.y/unit);c.scale(.28*h.side/unit,.28/unit)
   wind.impact(c,Math.max(h.ms,now*1000),{...h,x:0,y:0})
   c.restore()
 }
}
