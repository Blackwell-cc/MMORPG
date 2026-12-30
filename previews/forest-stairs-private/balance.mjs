import {Arena,aim,escape,touches} from './arena.mjs';
import {kit,budget} from './tuning.mjs';
import {noviceCombat,noviceDefenseFactor} from '../../packages/shared/src/rules/novice.ts';
import assert from 'node:assert/strict';
for(const job of ['warrior','mage','cleric','archer','assassin']){
 const s=noviceCombat(22,job,{vit:5});
 const damage=kit.moves.map(m=>Math.round(m.damage*noviceDefenseFactor(s.def)));
 console.log(job,s.maxHp,s.def,damage);
 if(job==='warrior')assert.deepEqual(damage,[135,248,198,232,310]);
}
for(const size of [1,3,5]){
 const a=new Arena(1,1,size);
 const party=[a.p,...a.team];
 for(const id of [0,1,2,3,4]){
  const c=aim(id,a.b,party);assert(c,'no cast '+id+' size '+size);
  for(const p of party){
   const out=escape(c,p);
   assert(out&&!touches(c,out),'missed exit');
  }
  if(id===3)assert.equal(c.marks.length,Math.min(3,size));
 }
 console.log(size,budget(size));
}

// Everyone inside the same cross takes exactly one hit, including when
// both strokes overlap. Dashing protects only the character who dodged.
const stack=new Arena(1,1,5);
stack.status="playing";stack.engaged=true;
for(const q of stack.team)Object.assign(q,{x:stack.p.x,y:stack.p.y});
stack.bot();
const mark=stack.cast;
assert.equal(mark.id,1);
stack.team[0].safe=mark.at+1;
stack.t=mark.at;stack.bot();
stack.t+=20;stack.bot();
assert.deepEqual([stack.p,...stack.team].map(q=>q.hp),[20,268,20,20,20]);
assert.equal(mark.hits.length,5);
Math.random=()=>.5;
const still=new Arena();
still.start();still.message({key:'move',fire:true});
while(still.status==='playing'){
 if(still.p.hp<still.p.max*.8)still.message({key:'heal'});
 still.step();
}
console.log('no dodge, potion on cooldown',still.status,still.t);
assert.equal(still.status,'lost');

// Reproducible upper-skill reference, not an estimate of human clear time.
// No crits, fixed 260ms reaction threshold, aim toward nearest safe exit.
Math.random=()=>.5;
for(let size of [1,3,5])for(let power of [1,3]){
 const a=new Arena(1,power,size);a.start();
 for(let n=0;n<25000&&a.status==='playing';n++){
  const {p,b,cast:c}=a;
  let danger=c&&!c.resolved&&a.t-c.start>260&&touches(c,p);
  const q=danger?escape(c,p):c&&!c.resolved?p:b, moving=q&&Math.hypot(p.x-q.x,p.y-q.y)>(danger?0:160);
  if(danger&&q&&a.t>=p.dash){a.message({key:"move",x:q.x-p.x,y:q.y-p.y});a.message({key:"dash"})}
  a.message({key:'move',x:moving?q.x-p.x:0,y:moving?q.y-p.y:0,fire:!danger});
  if(p.hp<p.max*.7)a.message({key:'heal'});
  a.step();
 }
 if(size>1)assert.equal(a.status,"victory");
 console.log({size,power,seconds:(480000-a.timer)/1000,outcome:a.status,hp:a.b.hp,phase:a.phase,allies:a.team.map(q=>q.hp)});
}