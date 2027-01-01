import {DatabaseSync} from 'node:sqlite'
import {MageAdvancement,useMageAdvancement} from '../../packages/server/src/growth/mage-advancement.ts'
import {jobs,validate,useCharacterPlans} from './learning.mjs'
import {MAGE_SKILLS} from '@upclass/shared/data/mage-skills.ts'

// Only the isolated full-game test seeds Class I characters. No legacy save is imported.
export function start(file){
 if(process.env.UPCLASS_PLAYTEST!=='1'||process.env.UPCLASS_ENV==='production'||!file.endsWith('mage-ii-advance.sqlite'))throw Error('Private fixture only')
 const db=new DatabaseSync(file)
 const ledger=new MageAdvancement(file,(key,a,b)=>validate(jobs.find(j=>j.key===key),a,b,Infinity))
 useMageAdvancement(ledger)
 useCharacterPlans(ledger)
 function prepare(id){
  db.exec('BEGIN IMMEDIATE')
  try{
   const init=db.prepare("UPDATE players SET level=50,job_id='mage',job_level=50,job_exp=0 WHERE player_id=? AND job_id IN ('hunter-trainee','novice')").run(id)
   if(init.changes){
    const add=db.prepare('INSERT OR IGNORE INTO skill_ranks(player_id,skill_id,learned,updated_at) VALUES(?,?,?,?)')
    // Both paths start with the first two attacks available to learn.
    const ranks=[5,5,5,0,5,5,0,0,5,5,5,0,5,5,0,0]
    for(const [i,s] of MAGE_SKILLS.entries()){
     const rank=ranks[i]
     if(rank)add.run(id,s.id,rank,Date.now())
    }
   }
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {prepare,close(){useMageAdvancement(undefined);useCharacterPlans(undefined);ledger.close();db.close()}}
}
