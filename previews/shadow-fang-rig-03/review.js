{
const $=s=>document.querySelector(s),buttons=[...document.querySelectorAll('[data-mode]')]
const stage=$('#stage'),field=$('#field'), c=stage.getContext('2d'), f=field.getContext('2d')
let ms=0,cycles=0,scroll=0,mode='idle',dir=1,paused=false,slow=false,held=false
const groups={head:'หน้ากาก',body:'เสื้อ',cape:'ผ้าหลัง',legs:'กางเกง',boots:'รองเท้า',gloves:'ถุงมือ',right:'มีดขวา',left:'มีดซ้าย'}
const ids=Object.keys(groups)
const exchanged=new Set()
const chosen=(el,on)=>el.setAttribute('aria-pressed',String(on))
let loadouts
function dress(){
 loadouts=[{...rigs.assassin},{...rigs.fang}]
 for(const k of exchanged)[loadouts[0][k],loadouts[1][k]]=[loadouts[1][k],loadouts[0][k]]
 const off=$('#unequip').checked
 if(off)for(const k of exchanged)loadouts[0][k]=loadouts[1][k]='none'
 const swapped=!off&&exchanged.size===ids.length
 for(const [k,l] of Object.entries(groups))chosen($('[data-item='+k+']'),exchanged.has(k))
 const custom=(off?'ถอดแล้ว':'ชุดผสม')+'　·　'+exchanged.size+' ชิ้น'
 const info=['ชุดนักฆ่า　·　มีดคู่','ชุดพิษทมิฬ　·　มีดเขี้ยวพิษ']
 $('#first').textContent=swapped?info[1]:exchanged.size?custom:info[0]
 $('#second').textContent=swapped?info[0]:exchanged.size?custom:info[1]
 $('#swap').textContent=swapped?'สลับกลับ':'สลับทั้งชุด'
}
for(const [id,label] of Object.entries(groups)){
 const e=document.createElement('button');e.textContent=label;e.dataset.item=id
 e.onclick=()=>{$('#match').checked=false;if(!exchanged.delete(id))exchanged.add(id);dress()};$('#pieces').append(e)
}
function swap(){$('#match').checked=false;const all=!$('#unequip').checked&&exchanged.size===ids.length;$('#unequip').checked=false;exchanged.clear();if(!all)for(const k of ids)exchanged.add(k);dress()}
function setMode(m){mode=m;for(const e of buttons)chosen(e,e.dataset.mode===mode)}
function pause(){paused=!paused;$('#pause').textContent=paused?'เล่นต่อ':'หยุดภาพ';chosen($('#pause'),paused)}
for(const b of buttons)b.onclick=()=>{setMode(b.dataset.mode);if(paused)pause();$('#match').checked=false}
$('#turn').onclick=()=>{dir=-dir}
$('#swap').onclick=swap
$('#unequip').onchange=()=>{exchanged.clear();dress()}
$('#custom').onclick=()=>{const p=$('#pieces');p.hidden=!p.hidden;chosen($('#custom'),!p.hidden);if(!p.hidden)p.scrollIntoView({block:'nearest'})}
$('#reset').onclick=()=>{$('#unequip').checked=false;exchanged.clear();dress()}
$('#pause').onclick=pause
$('#slow').onclick=()=>{slow=!slow;chosen($('#slow'),slow)}
$('#match').onchange=()=>{if($('#match').checked){setMode('idle');exchanged.clear();dress()}}
const down=new Set()
function control(){
 if(!held)return
 const dx=Number(down.has('KeyD')||down.has('ArrowRight'))-Number(down.has('KeyA')||down.has('ArrowLeft'))
 if(dx){dir=dx;setMode(down.has('ShiftLeft')||down.has('ShiftRight')?'run':'walk')}
 else{held=false;setMode('idle')}
}
window.onkeydown=e=>{
 if(e.repeat)return
 down.add(e.code)
 if(e.code==='Space'){e.preventDefault();pause()}
 if(e.code==='KeyX')swap()
 if(['ArrowRight','ArrowLeft','KeyA','KeyD'].includes(e.code)){e.preventDefault();held=true;$('#match').checked=false;if(paused)pause()}
 control()
}
window.onkeyup=e=>{down.delete(e.code);control()}
window.onblur=()=>{down.clear();control()}
function resize(){
 const d=window.devicePixelRatio||1
 field.width=Math.round(field.clientWidth*d);field.height=Math.round(146*d)
 f.setTransform(d,0,0,d,0,0)
}
resize();window.addEventListener('resize',()=>{resize();frame()})
function frame(){
 const r=motionAt(ms,cycles,mode)
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,1440,548)
 c.fillStyle='#c49a5c70';c.fillRect(0,508,1440,1)
 for(let i=0;i<1440;i+=18)c.fillRect(i,508,1,i%90===0?8:4)
 f.clearRect(0,0,field.clientWidth,146)
 $('.field').style.backgroundPosition='center,calc(50% - '+scroll+'px) center'
 for(let i=0;i<2;i++){
  const who=i?'fang':'assassin', x=360+i*720
  if($('#match').checked&&i){
   c.save();c.translate(x,508);c.scale(dir,1);c.globalAlpha=.4
   c.drawImage(art.fang,-327*.697,-600*.697,627*.697,627*.697);c.restore()
  }
  renderF(c,who,loadouts[i],r,x,508,.91,dir,$('#bones').checked)
  renderF(f,who,loadouts[i],r,field.clientWidth*(i?.75:.25),127,.228*1.23*.805,dir)
 }
}
function advance(dt){
 ms+=dt
 if(mode!=='idle'){
  const g=profiles[mode==='run'?'jog':'walk']
  const distance=dt*g.stride/g.period
  cycles+=distance/g.stride
  scroll+=distance*dir*.228*1.23*.805
 }
}
let last=performance.now(),capture=false
function loop(now){
 const dt=Math.min(64,Math.max(0,now-last));last=now
 if(!capture){if(!paused)advance(dt*(slow?.25:1));frame()}
 requestAnimationFrame(loop)
}
dress();setMode('idle');frame();requestAnimationFrame(loop)
window.review={shot(m,phase,facing=1,outfit=[],time=0,offset=0){
 capture=true;setMode(m);ms=time;cycles=phase;dir=facing;scroll=offset
 exchanged.clear();for(const k of outfit===true?ids:outfit)exchanged.add(k)
 dress();frame()
},get state(){return {mode,dir,cycles,paused,gear:loadouts,ms}},motionAt}
}
