import * as fire from './frost-view.mjs'
import * as stone from './stone-view.mjs'
import {profileFor,setPath,resetPaths} from './mage-identity.mjs'
import {mageSpecialties} from '@upclass/shared/data/mage-ii.ts'
const describe=path=>'พลังเวท +'+mageSpecialties[path].matk+' · ความเร็วโจมตี +'+mageSpecialties[path].attackSpeedPct+'%'
let active,room,scene
export function bind(next){
 room=next;active=scene=undefined;resetPaths(room.sessionId)
 fire.bind(room);stone.bind(room)
 room.onMessage('mageAdvance',msg=>{
  if(room!==next)return
  if(msg.error){window.alert(msg.error);return}
  setPath(msg.actor,msg.path)
  if(msg.actor!==room.sessionId)return
  const before=active
  active=profileFor()?.id===1?fire:profileFor()?.id===2?stone:undefined
  if(active&&!before&&scene){
   scene.closeMage541()
   const note=document.createElement('div')
   note.className='ff-note';note.textContent=profileFor().title+' · '+describe(msg.path)+' · กด K เพื่ออัปสกิล'
   document.body.append(note);setTimeout(()=>note.remove(),4000)
  }
 })
}
export const jobLabel=()=>profileFor()?.title.replace(' Mage','')
export function offer(s){
 scene=s
 if(active)return {}
 return {advance(id,name){
  if(confirm('ยืนยันเปลี่ยนเป็น '+name+' ถาวร?\n'+describe(id)+'\nตัวละครนี้จะเลือกอีกสายไม่ได้'))room.send('mageAdvance',id)
 }}
}
export function toggle(s){
 scene=s
 if(!active||s.mage541Window)return false
 window.dispatchEvent(new Event('mage-plan-toggle'));return true
}
window.addEventListener('mage-first',()=>scene?.openMage541())
export const animate=(...args)=>active?.animate(...args)
export const draw=(...args)=>active?.draw(...args)
export const hero=(...args)=>active?.hero(...args)
export const pack=n=>active?.pack(n)??n
