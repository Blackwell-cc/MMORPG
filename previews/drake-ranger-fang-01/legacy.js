// Private trial readout. Timers derive from the room clock, not input presses.
const sharedTrial=new URLSearchParams(location.search).get('slot')?.startsWith('drakelegacy')
let sealState,breakEnd=0,shotCount=0,flashShot=0,legacyTimer
const sparks=[]
export function onSeal(s){
  sealState=s
  shotCount=flashShot=0
  updateShared()
}
export function onSharedHit(ev){
  const h=ev.drakeLegacy
  if(h.shot){
    shotCount=h.shot
    flashShot=h.at+500
  }
  if(h.pen)breakEnd=h.at+4000
  if(h.shot===3||h.eye||h.pen)sparks.push(h)
}
function setupShared(card){
  clearInterval(legacyTimer)
  sealState=undefined;shotCount=breakEnd=flashShot=0;sparks.length=0
  shared={eye:5,pierce:5}
  if(!sharedTrial)return
  card.dataset.branch='shared'
  card.querySelector('header i').style.backgroundPosition='100% 100%'
  card.querySelector('header b').textContent='ปลดผนึกมังกร'
  for(const x of card.querySelectorAll('nav,.columns,footer small'))x.remove()
  list.innerHTML='<div class="shared-meter"><i></i><span>เนตรมังกร</span><strong></strong></div><div class="shared-meter"><i style="background-position:50% 100%"></i><span>ทะลวงเกล็ด</span><strong></strong></div>'
  card.querySelector('style').textContent+='#drake-rank .shared-meter{display:flex;align-items:center;gap:6px;margin:5px 0;color:#ffecc2}#drake-rank .shared-meter strong{margin-left:auto;color:#8df6fc}#drake-rank .shared-meter i{width:24px;height:24px;background-position:0 100%}#drake-rank[data-branch=shared]{width:255px}'
  legacyTimer=setInterval(updateShared,100)
  updateShared()
}
function updateShared(){
  if(!field||!sharedTrial||root?.dataset.branch!=='shared')return
  const now=field.serverNow,p=field.rangedPlayer(),left=(sealState?.until??0)-now
  const [eye,pen]=list.querySelectorAll('strong')
  const write=(el,text)=>{if(el.textContent!==text)el.textContent=text}
  const key=fangKey(sealId)
  const count=shotCount===3&&now>=flashShot?0:shotCount
  write(root.querySelector('header small'),left>0?
    'โจมตี +20% · เร็ว +15% · '+Math.ceil(left/1000)+' วิ':
    ![selected,blood,scales].includes(5)?'ต้องมีพาสซีฟธาตุ Lv.5':
    p?.burstReadyAt>now?'คูลดาวน์ '+Math.ceil((p.burstReadyAt-now)/1000)+' วิ':key?'กด '+key+' แล้วโจมตีปกติ':'ลากบัฟลงแถบลัด')
  write(eye,shared.eye?'คริ +'+shared.eye+'%':'ปิดอยู่')
  write(pen,!shared.pierce?'ล็อก / ปิด':breakEnd>now?'เจาะ '+shared.pierce*3+'% · '+Math.ceil((breakEnd-now)/1000)+' วิ':'หมายหัว '+(p?.markCount??0)+'/4')
  write(root.querySelector('footer span'),left>0?'ยิงปกติ '+count+'/3':'3 ชั้นเพิ่มแรงคริ')
  Object.assign(root.dataset,{shots:shotCount,eye:shared.eye,pen:shared.pierce,until:sealState?.until??0,breakEnd})
}
// The seal follows the caster. A blue iris, gold hexagon fragments and a rising
// arrowhead distinguish the three procs even when they overlap.
export function drawShared(c,players,calm){
  if(!field)return
  const now=field.serverNow,p=players.get(field.link.sessionId)
  if(!p||!field.rangedPlayer()?.hp){sealState=undefined;breakEnd=0;sparks.length=0;return}
  const left=((sealState?.until??0)-now)/1000
  const sun='#ffca54',aqua='#73faff',white='#fffbe2'
  function stroke(points,col,width,fill){
    c.beginPath();c.moveTo(...points[0])
    for(const xy of points.slice(1))c.lineTo(...xy)
    if(fill){c.fillStyle=fill;c.fill()}
    c.strokeStyle=col;c.lineWidth=width;c.stroke()
  }
  if(left>0){
    const age=12-left,u=calm?0:age
    c.save();c.translate(p.wx,p.wy)
    c.lineJoin='round'
    c.globalAlpha=Math.min(1,left*3)
    c.save();c.scale(1,.36)
    const r=calm?93:93+38*Math.exp(-age*3)
    c.shadowColor='#ff9317';c.shadowBlur=8
    c.rotate(u*.92)
    for(let i=0;i<12;i++){
      c.rotate(Math.PI/6)
      c.beginPath();c.arc(0,0,r,.018,.49)
      c.strokeStyle=i%3?sun:white;c.lineWidth=4;c.stroke()
      stroke([[r-14,-10],[r+6,0],[r-14,10],[r-14,-10]],sun,2,'#1e3852')
    }
    c.restore()
    if(!calm&&age<1){
      c.save();c.globalAlpha=.7*(1-age)
      const glow=c.createRadialGradient(0,0,0,0,0,103)
      glow.addColorStop(0,sun);glow.addColorStop(1,'#ffaf0000')
      c.scale(1,2.15);c.fillStyle=glow;c.fillRect(-105,-108,210,117)
      for(let i=0;i<12;i++){
        const x=80*Math.sin(i*2.4),y=-(age*95+i*11)%97
        stroke([[x,y],[x,y-12]],i%3?white:aqua,1.6)
      }
      c.restore()
    }
    for(let i=0;i<3;i++){
      const a=u*2.9+i*2*Math.PI/3
      c.save();c.translate(Math.cos(a)*102,-57+Math.sin(a)*36)
      c.rotate(Math.sin(a)*.55)
      const lit=i<shotCount&&(shotCount<3||now<flashShot)
      c.shadowBlur=10;c.shadowColor=lit?aqua:sun
      stroke([[-10,3],[0,-21],[10,3],[0,17],[-10,3]],white,2.5,lit?aqua:'#be6a12')
      stroke([[0,-16],[0,13]],lit?white:sun,4)
      c.restore()
    }
    c.restore()
  }
  for(let i=sparks.length-1;i>=0;i--){
    const h=sparks[i],t=Math.max(0,(now-h.at)/1000)
    if(t>=.95){sparks.splice(i,1);continue}
    c.save();c.translate(h.x,h.y-60)
    c.globalAlpha=Math.min(1,(.95-t)*3)
    const r=calm?65:38+62*(1-Math.exp(-6*t))
    if(!calm)for(let j=0;j<8;j++){
      c.rotate(Math.PI/4)
      stroke([[r-10,-6],[r+16,0],[r-6,7],[r-10,-6]],white,2,h.pen?sun:aqua)
    }
    c.translate(0,calm?85:103-t*32)
    if(h.eye){
      stroke([[-40,0],[0,-18],[40,0],[0,18],[-40,0]],aqua,4,'#07355a')
      stroke([[0,-15],[6,0],[0,15],[-6,0],[0,-15]],white,2,sun)
      c.translate(0,-37)
    }
    c.font='bold 27px Tahoma';c.textAlign='center';c.lineWidth=7
    c.strokeStyle='#0c172e';c.fillStyle=h.pen?sun:aqua
    const label=h.pen?'เจาะเกราะ +'+h.pen+'%':h.shot===3?'รอยร้าว +1':'คริ +'+h.eye+'%'
    c.strokeText(label,0,0);c.fillText(label,0,0)
    c.restore()
  }
}
