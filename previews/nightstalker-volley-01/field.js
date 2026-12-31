export const icon=new Image()
icon.src='/moon-icons.png'
let scene,frame
const skill='archer.nightVolley'
export function sync(){
 if(!scene||!frame)return
 const slots=scene.potions.slots
 frame.contentWindow?.postMessage({type:'state',rank:scene.knownSkillRanks[skill]||1,key:slots.keyOfSkill(skill,slots.page)?.slice(-1)},location.origin)
}
export function toggle(){
 if(!frame)return false
 frame.hidden=!frame.hidden
 if(frame.hidden){window.focus();scene.game.canvas.focus()}
 else{sync();frame.contentWindow.focus()}
 return true
}
export function mount(s){
 if(frame)return
 scene=s
 frame=document.createElement('iframe')
 frame.title='Nightstalker · ผังสกิลคลาส 2'
 frame.id='moon-board'
 frame.hidden=true
 frame.style.cssText='position:fixed;inset:0;width:100%;height:100%;border:0;z-index:10000'
 const receive=e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow)return
  const {type,key,rank}=e.data||{}
  if(type==='ready')sync()
  if(frame.hidden)return
  if(type==='close')toggle()
  if(type==='rank')scene.link.send('nightRank',rank)
  if(type==='place'&&typeof key==='string'&&/^(b)?[0-9]$/.test(key)){
   scene.hotbar.place(key,skill);sync()
  }
 }
 window.addEventListener('message',receive)
 scene.events.once('shutdown',()=>{
  window.removeEventListener('message',receive);frame.remove();frame=scene=undefined;marks.clear();events.length=0
 })
 frame.src='/moon-board.html'
 document.body.append(frame)
 if(new URLSearchParams(location.search).get('skills')==='2')toggle()
}
