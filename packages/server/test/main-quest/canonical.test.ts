import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MAIN_QUEST_DATA,MAIN_QUEST_GOALS,MAIN_QUEST_CUES,MAIN_QUEST_SITES,mainQuestPoint} from '@upclass/shared/data/main-quests.ts';
import {MEADOW_LEVEL_PROFILES,meadowVariants} from '@upclass/shared/data/meadow-levels.ts';
import {TUTORIAL_COMPLETION_REWARD} from '@upclass/shared/data/tutorial.ts';
const read=(p:string)=>JSON.parse(readFileSync(new URL('../../../../'+p,import.meta.url),'utf8'));
test('G10.53 first completion reward has one canonical authority and both starter potions',()=>{
 const first=read('data/Quest/main-story/quests.json').quests.find((q:any)=>q.episode===1);
 assert.deepEqual(TUTORIAL_COMPLETION_REWARD,{coins:first.reward.coins,baseExp:first.reward.experience,jobExp:first.reward.jobExperience,items:first.reward.items});
 assert.equal(first.reward.additionalGrant,false);
 assert.equal(first.reward.authority,'G10.2/tutorial-completion');
});
test('browser catalogue and all dialogue match canonical format 3',()=>{
 const q=read('data/Quest/main-story/quests.json');assert.equal(q.formatVersion,3);
 const extra=read('data/Quest/continuation/quests.json'),regional=read('data/Quest/continuation/regions.json');
 assert.deepEqual(MAIN_QUEST_DATA,[...q.quests.filter((q:any)=>q.episode>1),...extra.quests,...regional.quests]);
 assert.deepEqual(MAIN_QUEST_GOALS,{...q.parameters,...extra.parameters,...regional.parameters});
 assert.deepEqual(MAIN_QUEST_CUES,[...read('data/Quest/main-story/dialogue.json').cues,...extra.cues,...regional.cues].map((c:any)=>({id:c.id,speaker:c.speakerName,text:c.text})));
 assert.deepEqual(MAIN_QUEST_SITES,read('data/Monster/meadow-levels/sites.json').sites);
 assert.throws(()=>mainQuestPoint('unbound-objective'),/Unknown quest point/);
});
test('runtime variants reconcile every updated level profile, HP, shield, damage and EXP',()=>{
 for(const [key,profiles] of Object.entries(MEADOW_LEVEL_PROFILES)){
  assert.deepEqual(profiles,read('data/Monster/'+key+'.json').design.levelProfiles,key);
 }
 for(const m of meadowVariants()){
  const profiles=MEADOW_LEVEL_PROFILES[m.def.codexKey! as keyof typeof MEADOW_LEVEL_PROFILES];
  const row=profiles.find(r=>r.level===m.def.level)!;
  assert.equal(m.def.maxHp,row.maxHp);assert.equal(m.def.exp,row.exp);assert.equal(m.def.shield!.max,row.maxShield);assert.equal(m.def.attackCycle[0]!.move.beats[0]!.damage,row.basicDamage);
 }
});
