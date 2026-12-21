// Rebuild the browser-safe runtime catalogue from the approved source pack.
import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const path=new URL('../packages/shared/src/data/main-quests.ts',import.meta.url);
let out=readFileSync(path,'utf8');
const q=read('data/Quest/main-story/quests.json');
const sources={MAIN_QUEST_GOALS:q.parameters,MAIN_QUEST_DATA:q.quests.filter(q=>q.episode>1),MAIN_QUEST_CUES:read('data/Quest/main-story/dialogue.json').cues.map(c=>({id:c.id,speaker:c.speakerName,text:c.text})),MAIN_QUEST_FOREST_SITES:q.forestSites,MAIN_QUEST_FOREST_POINTS:q.forestPoints,MAIN_QUEST_SITES:read('data/Monster/meadow-levels/sites.json').sites};
const before=out.slice(0,out.indexOf('export const MAIN_QUEST_GOALS'));
let after=out.slice(out.indexOf('const clerk='));after=after.replace(/\.\.\.MAIN_QUEST_FOREST_POINTS,\s*/g,'').replace('mina:{','...MAIN_QUEST_FOREST_POINTS,\n mina:{');
out=before+Object.entries(sources).map(([name,value])=>'export const '+name+(name==='MAIN_QUEST_GOALS'?': Readonly<Record<string, number>>':'')+' = '+JSON.stringify(value,null,2)+(name==='MAIN_QUEST_GOALS'?'':' as const')+';').join('\n')+'\n'+after;
writeFileSync(path,out);
