// Only the killer sees the receipt. The movement clock follows the server.
// An overlapping kill refreshes the trail without interrupting the healing burst.
let bloodBuff, recovery, bloodTimer, bloodRow, bloodStatus
function mountBlood(meter, image, tile, context) {
 const width = image.naturalWidth / 4
 const height = image.naturalHeight / 4
 context.clearRect(0,0,128,128)
 context.drawImage(image,width+2,height+2,width-4,height-4,0,0,128,128)
 window.bloodIcon = tile.toDataURL()
 bloodRow = meter.children[2].cloneNode(true)
 bloodRow.firstChild.src = window.bloodIcon
 bloodRow.lastChild.textContent = ' กลิ่นคาวเลือด'
 bloodRow.style.color = '#aefed8'
 bloodStatus = document.createElement('span')
 bloodStatus.style.cssText = 'line-height:26px;color:#94ffc0'
 bloodRow.append(bloodStatus)
 meter.append(bloodRow)
 meter.style.rowGap = '4px'
 bloodTimer = document.createElement('span')
 bloodTimer.style.cssText = 'position:fixed;left:clamp(206px,calc(12vw + 48px),288px);top:28%;width:39px;height:39px;border:2px solid #f7bd65;border-radius:7px;background:linear-gradient(transparent 32%,#250404de),url('+window.bloodIcon+') center/cover;color:white;text-align:center;font:bold 16px/59px system-ui;text-shadow:0 1px 3px black;box-shadow:0 0 11px #ff632579'
 bloodTimer.hidden = true
 document.body.append(bloodTimer)
}
export function confirmBlood(event, sid, now) {
 const buff = event.blood
 if (!buff || buff.owner !== sid || buff.until <= now) return
 if (bloodBuff && buff.start < bloodBuff.start) return
 bloodBuff = buff
 bloodTimer.title = 'กลิ่นคาวเลือด · เดินเร็วขึ้น '+buff.speedPct+'% นาน 3 วินาที'
 if (buff.healed > 0) {
  recovery = {time:performance.now(), amount:buff.healed, x:boltUnit(buff.x), y:boltUnit(buff.y)}
 }
}
export function syncBlood(now, alive) {
 if (!alive || now >= bloodBuff?.until) bloodBuff = recovery = undefined
 const left = bloodBuff ? Math.ceil((bloodBuff.until-now)/1000) : 0
 if (bloodTimer.hidden !== !left) bloodTimer.hidden = !left
 if (left && bloodTimer.textContent !== String(left)) bloodTimer.textContent = String(left)
 const healing = recovery && performance.now()-recovery.time < 1200
 const text = healing ? '+'+recovery.amount+' HP' : left ? '+'+bloodBuff.speedPct+'%' : ''
 if (bloodStatus.textContent !== text) {
  bloodStatus.textContent = text
  bloodRow.style.background = text ? 'linear-gradient(90deg,transparent,#24543b98)' : ''
 }
 return bloodWalk(bloodBuff,now)
}
const fullCircle = 2*Math.PI
function bloodGlow(c,x,y,r,color) {
 const radial = c.createRadialGradient(x,y,0,x,y,r)
 radial.addColorStop(0,color+'db')
 radial.addColorStop(.46,color+'74')
 radial.addColorStop(1,color+'00')
 c.fillStyle = radial
 c.fillRect(x-r,y-r,2*r,2*r)
}
export function bloodNear(monster,actor) {
 return actor && recovery && performance.now()-recovery.time < 1080 &&
  Math.abs(monster.x-actor.x)<167 && Math.abs(monster.y-actor.y)<151
}
function bloodPulse(c, phase) {
 c.save()
 c.scale(1,.39)
 c.globalAlpha *= 1-phase
 bloodGlow(c,0,0,100,'#21fa85')
 c.rotate(phase*.95)
 for (let i=0; i<6; i++) {
  c.rotate(fullCircle/6)
  const r = 53 + 65*(1-(1-phase)**3)
  c.strokeStyle = '#92ffac'
  c.lineWidth = 4
  c.beginPath()
  c.arc(0,0,r,.07,.93)
  c.stroke()
  c.fillStyle = '#fff5ae'
  c.beginPath()
  c.moveTo(r-13,0)
  c.lineTo(r,-4)
  c.lineTo(r+12,0)
  c.lineTo(r,4)
  c.fill()
 }
 c.restore()
}
export function bloodGround(c, actor, calm) {
 if (!actor || !bloodBuff) return
 const t = performance.now()
 c.save()
 c.translate(actor.x,actor.y)
 if (calm) c.globalAlpha *= .55
 // Ember crescents remain at the boots for the three-second speed bonus.
 c.save()
 c.scale(1,.38)
 bloodGlow(c,0,0,78,'#fe3723')
 for(let side=0; side<2; side++) {
  c.rotate(Math.PI + (side ? 0 : calm ? 0 : t*.005))
  c.beginPath()
  c.moveTo(-59,20)
  c.quadraticCurveTo(0,86,65,0)
  c.quadraticCurveTo(19,78,-59,20)
  c.fillStyle='#ff4b24'
  c.fill()
  c.strokeStyle='#ffce73'
  c.lineWidth=1.8
  c.stroke()
 }
 c.restore()
 const age = t-recovery?.time
 if (age < 965) {
  bloodPulse(c,age/965)
  c.globalAlpha *= Math.min(1,(965-age)/370)
  const glow = c.createLinearGradient(0,0,0,-134)
  glow.addColorStop(0,'#59ff9abe')
  glow.addColorStop(.4,'#5efca44d')
  glow.addColorStop(1,'#44f98b00')
  c.fillStyle = glow
  c.fillRect(-49,-134,98,134)
  for (let i=0; i<11; i++) {
   const x = Math.cos(i*2.4)*57, y = -((age*.16+i*37)%146)
   c.fillStyle = i%3===0 ? '#fff7b4' : '#a5ffbc'
   c.fillRect(x,y,1.6,11)
  }
 }
 c.restore()
}
function healCross(c,x,y,r) {
 c.save()
 c.translate(x,y)
 bloodGlow(c,0,0,r*2.7,'#00f070')
 c.beginPath()
 c.rect(-r,-r*.34,2*r,r*.68)
 c.rect(-r*.34,-r,r*.68,2*r)
 c.fillStyle='#edffcf'
 c.fill()
 c.restore()
}
function intakeSound(bus) {
 const audio = bus?.audio
 if (audio?.state !== 'running') return
 const start = audio.currentTime
 const tone = audio.createOscillator(), gain = audio.createGain()
 tone.frequency.setValueAtTime(325,start)
 tone.frequency.exponentialRampToValueAtTime(975,start+.19)
 gain.gain.setValueAtTime(0,start)
 gain.gain.linearRampToValueAtTime(.055,start+.085)
 gain.gain.exponentialRampToValueAtTime(.0001,start+.4)
 tone.connect(gain).connect(bus.gain)
 tone.start(start)
 tone.stop(start+.41)
}
export function bloodFlare(c, actor, calm, numbers, bus) {
 if (!actor || !bloodBuff || !recovery) return
 const age = performance.now()-recovery.time
 if (age>1200) return
 if (!recovery.played) {
  recovery.played = true
  intakeSound(bus)
 }
 c.save()
 c.translate(actor.x,actor.y)
 c.globalAlpha *= Math.min(1,(1200-age)/300)
 if (!calm && age<350) {
  for (let i=0;i<3;i++) {
   const u = Math.max(0,Math.min(1,(age-40*i)/235))
   const x = (recovery.x-actor.x)*(1-u) + Math.sin(Math.PI*u)*(i-1)*35
   const y = (recovery.y-actor.y-19)*(1-u)-48*u-Math.sin(Math.PI*u)*70
   bloodGlow(c,x,y,19,'#ff3625')
   c.beginPath()
   c.arc(x,y,4,0,fullCircle)
   c.fillStyle='#fff39e'
   c.fill()
  }
 }
 c.save()
 c.globalAlpha *= calm?.55:1
 for (let i=0;i<6;i++) {
  const u = (age-76*i)/690
  if (u<0 || u>=1) continue
  const side = i%2 ? 1 : -1
  const x = side*(42+15*Math.sin(Math.PI*(u+i*.18)))
  const y = -19-u*98
  healCross(c,x,y,(i<2?12:8)*Math.sin(Math.PI*u)**.5)
 }
 c.restore()
 if (numbers) {
  const x = -actor.facing*115
  const y = -68-(calm?0:Math.min(1,age/900)*37)
  const label = '+'+recovery.amount+' HP'
  c.font='900 26px Prompt,system-ui'
  c.textAlign='center'
  c.lineJoin='round'
  c.strokeStyle='#032922'
  c.lineWidth=6
  c.strokeText(label,x,y)
  c.fillStyle='#8bff9c'
  c.fillText(label,x,y)
 }
 c.restore()
}
