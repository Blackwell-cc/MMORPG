// Rebuild the browser-safe runtime catalogue from the approved source pack.
import {readFileSync,writeFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const path=new URL('../packages/shared/src/data/main-quests.ts',import.meta.url);
let out=readFileSync(path,'utf8').replaceAll('\r\n','\n');
const q=read('data/Quest/main-story/quests.json');
const continuation=read('data/Quest/continuation/quests.json');
const regional=read('data/Quest/continuation/regions.json');
// Preserve the live first arc, including approved edits made after the original authoring pack.
function runtimeJSON(name){const a=out.indexOf('=',out.indexOf('export const '+name))+1;const b=out.indexOf(';\n',a);return JSON.parse(out.slice(a,b).replace(/ as const$/,''));}
const sources={MAIN_QUEST_GOALS:{...Object.fromEntries(Object.entries(runtimeJSON('MAIN_QUEST_GOALS')).filter(([k])=>Number(k.match(/episode(\d+)/)?.[1])<=6)),...continuation.parameters,...regional.parameters},MAIN_QUEST_DATA:[...runtimeJSON('MAIN_QUEST_DATA').filter(q=>q.episode<=6),...continuation.quests,...regional.quests],MAIN_QUEST_CUES:[...runtimeJSON('MAIN_QUEST_CUES').filter(c=>/^[ER][1-6]-/.test(c.id)),...[...continuation.cues,...regional.cues].map(c=>({id:c.id,speaker:c.speakerName,text:c.text}))],MAIN_QUEST_SITES:runtimeJSON('MAIN_QUEST_SITES'),MAIN_QUEST_REGIONAL_POINTS:{...continuation.points,...regional.points},MAIN_QUEST_REGIONAL_TARGETS:{...continuation.targets,...regional.targets}};
const before=out.slice(0,out.indexOf('export const MAIN_QUEST_GOALS'));
const after=out.slice(out.indexOf('const clerk='));
out=before+Object.entries(sources).map(([name,value])=>'export const '+name+(name==='MAIN_QUEST_GOALS'?': Readonly<Record<string, number>>':name.startsWith('MAIN_QUEST_REGIONAL_')?': Readonly<Record<string, MainQuestPoint>>':'')+' = '+JSON.stringify(value,null,2)+(name==='MAIN_QUEST_GOALS'?'':' as const')+';').join('\n')+'\n'+after;
writeFileSync(path,out);
