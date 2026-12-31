let scene,frame,ranks=caps.slice()
export const icon=new Image()
icon.src='/moon-icons.png'
export function sync(){
 if(!scene||!frame)return
 const slots=scene.potions.slots
 frame.contentWindow?.postMessage({type:'state',ranks,slots:ids.map(id=>slots.keyOfSkill(id,slots.page)?.slice(-1))},location.origin)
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
  const {type,key,rank,index}=e.data||{}
  if(type==='ready')sync()
  if(frame.hidden)return
  if(type==='close')toggle()
  if(type==='rank')scene.link.send('nightRank',rank)
  if(type==='place'&&keys.includes(index)&&ranks[index]&&typeof key==='string'&&/^(b)?[0-9]$/.test(key)){
   scene.hotbar.place(key,ids[index]);sync()
  }
 }
 window.addEventListener('message',receive)
 scene.events.once('shutdown',()=>{
  window.removeEventListener('message',receive);frame.remove();frame=scene=undefined;marks.clear();events.length=0;effects.length=0
 })
 frame.src='/moon-board.html'
 document.body.append(frame)
 scene.link.send('nightRank','sync')
 if(new URLSearchParams(location.search).get('skills')==='2')toggle()
}
