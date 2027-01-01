import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {MageAdvancement,canAdvanceMage} from '../../packages/server/src/growth/mage-advancement.ts'
import {MAGE_SKILLS} from '@upclass/shared/data/mage-skills.ts'
import {jobs,validate} from './learning.mjs'

test('Only a Mage meeting both class gates can advance',()=>{
 for(const row of [['mage',49,50],['mage',50,49],['warrior',80,80],['cleric',50,50],['novice',50,50]])assert.equal(canAdvanceMage(...row),false)
 assert.equal(canAdvanceMage('mage',50,50),true)
})
test('Two characters, two connections, one irreversible choice per character and no client-granted prerequisites',t=>{
 const folder=mkdtempSync(join(tmpdir(),'mage225-')),file=join(folder,'game.sqlite')
 const db=new DatabaseSync(file)
 db.exec(`CREATE TABLE players(player_id TEXT PRIMARY KEY,job_id TEXT,level INTEGER,job_level INTEGER);
 CREATE TABLE skill_ranks(player_id TEXT,skill_id TEXT,learned INTEGER);
 INSERT INTO players VALUES('a','mage',50,50),('b','mage',60,50),('c','mage',49,80),('d','cleric',50,50);`)
 const open=()=>new MageAdvancement(file,(key,a,b)=>validate(jobs.find(j=>j.key===key),a,b,Infinity))
 let one=open()
 const other=open()
 t.after(()=>{one.close();other.close();db.close();rmSync(folder,{recursive:true})})
 for(const id of ['c','d','missing'])assert.ok(one.choose(id,'frostfire').error)
 assert.ok(one.choose('a','skyshatter').error)
 assert.ok(one.choose('a',{path:'frostfire',level:50}).error)
 assert.deepEqual(one.choose('a','frostfire'),{path:'frostfire',repeated:false})
 assert.ok(other.choose('a','thunderstone').error)
 assert.equal(other.choose('a','frostfire').repeated,true)
 assert.equal(one.choose('b','thunderstone').path,'thunderstone')
 const empty=one.load('a'),ranks=[5,0,0,0,0,0,0,0]
 assert.ok(one.save('a',{...empty,b:ranks}).error)
 assert.ok(one.save('a',{...empty,a:empty.a.map(()=>5),b:ranks}).error)
 db.prepare('INSERT INTO skill_ranks VALUES(?,?,?)').run('a',MAGE_SKILLS[0].id,5)
 const valid={...one.load('a'),b:ranks}
 assert.equal(one.save('a',valid).plan.rev,1)
 assert.ok(other.save('a',valid).error)
 one.close();one=open()
 assert.equal(one.path('a'),'frostfire')
 assert.deepEqual(one.load('a').b,ranks)
 assert.equal(one.load('b').job,'thunderstone')
 assert.equal(one.load('b').rev,0)
 // The real base can exceed the sandbox planner's allowance after job bonuses.
 for(const s of MAGE_SKILLS.slice(0,16)){
  if(s.id.endsWith('.advanced')||s.id===MAGE_SKILLS[0].id)continue
  db.prepare('INSERT INTO skill_ranks VALUES(?,?,?)').run('a',s.id,5)
 }
 assert.equal(one.load('a').a.reduce((a,b)=>a+b),60)
 assert.deepEqual(one.load('a').b,ranks)
 db.exec("DELETE FROM skill_ranks WHERE player_id='a'")
 assert.deepEqual(one.load('a').b,Array(8).fill(0))
})
