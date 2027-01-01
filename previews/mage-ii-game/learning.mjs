// Private FieldRoom adapters only. The full-rank review rooms never open this database.
import {DatabaseSync} from 'node:sqlite'
import {MAGE_SKILLS} from '../../packages/shared/src/data/mage-skills.ts'
import {mageTree} from '../mage-ii-board/skills.js'

const {paths,first,template,sum,eligible,validFirst}=mageTree({
 first:MAGE_SKILLS.map(s=>({...s,max:s.maxRank}))
})
export const jobs=paths
const valid=(a,table,cap)=>Array.isArray(a)&&a.length===table.length&&
 table.every(({max},i)=>Number.isInteger(a[i])&&a[i]>=0&&a[i]<=max)&&sum(a)<=cap
// The standalone planner has its own 58-point budget. The character store
// reads the real Class I allocation (including earned bonus points) from SQLite.
export function validate(job,a,b,baseCap=58){
 if(!valid(a,first,baseCap)||!valid(b,job.skills,30))return 'แต้มไม่พอหรือระดับไม่ถูกต้อง'
 for(let i=0;i<a.length;i++)if(a[i]&&!validFirst(a,i))return 'ต้องเรียนท่าก่อนหน้า '+first[i].name
 for(let i=0;i<b.length;i++)if(b[i]&&!eligible(job,a,b,i))return 'ยังไม่ครบเงื่อนไข '+job.skills[i].name
 return ''
}
export function plans(file,side){
 const db=new DatabaseSync(file),job=paths[side]
 db.exec('CREATE TABLE IF NOT EXISTS mage_plan (player TEXT, job TEXT, base TEXT NOT NULL, ranks TEXT NOT NULL, rev INTEGER NOT NULL, PRIMARY KEY(player,job))')
 const select=db.prepare('SELECT base,ranks,rev FROM mage_plan WHERE player=? AND job=?')
 const put=db.prepare('UPDATE mage_plan SET base=?,ranks=?,rev=rev+1 WHERE player=? AND job=? AND rev=?')
 const initial=db.prepare('INSERT OR IGNORE INTO mage_plan VALUES (?,?,?,?,0)')
 function load(id){
  let row=select.get(id,job.key)
  if(!row){
   initial.run(id,job.key,JSON.stringify(template(job.skills)),'[1,1,0,0,0,0,0,0]')
   row=select.get(id,job.key)
  }
  const a=JSON.parse(row.base),b=JSON.parse(row.ranks)
  const error=validate(job,a,b)
  if(error)throw Error(error)
  return {a,b,rev:row.rev,job:job.key}
 }
 function save(id,{a,b,rev}){
  const error=validate(job,a,b)
  if(error)return {error}
  if(!Number.isSafeInteger(rev)||!put.run(JSON.stringify(a),JSON.stringify(b),id,job.key,rev).changes)
   return {error:'มีแผนใหม่แล้ว ปิดแล้วเปิดผังอีกครั้ง',plan:load(id)}
  return {plan:load(id)}
 }
 return {load,save,close:()=>db.close()}
}
let store
export function useCharacterPlans(ledger){store=ledger}
export function setupLearning(file,side){
 store=plans(file,side)
 return ()=>store.close()
}
function apply(g,plan){
 g.plan=plan
 g.baseRecord=g.rt.growth.record
 const job=paths.find(j=>j.key===plan.job)
 g.stats=job.skills.map((s,i)=>plan.b[i]?s.values(plan.b[i]).map(n=>n/100):[])
 if(plan.job==='thunderstone')g.stepLevel=plan.b[2]
 g.dirty=true
}
export function learn(g){
 if(store)apply(g,store.load(g.rt.playerId))
}
export function syncClassI(g){
 if(g.plan?.permanent&&g.baseRecord!==g.rt.growth.record)learn(g)
}
export const learned=(g,i)=>!g.plan||g.plan.b[i===4?7:i]>0
export {effectAt} from './rank-effect.mjs'
export function editPlan(g,client,channel,msg){
 if(!g?.plan||!msg?.plan)return false
 syncClassI(g)
 const send=result=>client.send(channel,{review:result})
 if(g.cast||g.wait||g.queue||g.ult||g.storm||g.wing?.wave||g.wing?.zone||g.wing?.burns.size||
    g.mastery?.ultimate||g.mastery?.shots.length||g.mastery?.active(g.time)||
    g.armor?.until>g.t||g.core?.until>g.t){
  send({error:'รอให้สกิลหรือบัฟจบก่อนยืนยันแต้ม'});return true
 }
 try{
  const result=store.save(g.rt.playerId,msg.plan)
  if(result.plan){
   apply(g,result.plan)
   if(g.charge!==undefined&&!g.plan.b[4])g.charge=0
   if(g.hero&&!g.plan.b[5])g.hero.rootShield=g.hero.rootShieldUntil=0
  }
  send(result)
 }catch{send({error:'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'})}
 return true
}
