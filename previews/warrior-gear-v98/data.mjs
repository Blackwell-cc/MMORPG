// Extract only art and time references. The game is never started.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mkdirSync } from 'node:fs';
import { WARRIOR_BASIC_COMBO, WARRIOR_SKILL1 } from '../../packages/shared/src/data/warrior.ts';
import { PLAYER } from '../../packages/shared/src/data/player.ts';
import { WARRIOR_POSES, COMBAT_MOUNTS, IDLE_MOUNT, RUN_MOUNT, BASIC_ATTACKS, ATTACK } from '../../packages/client/src/art/world/codex/painters.js';
import { IDLE_FIT, RUN_FITS, ATTACK_FITS } from '../warrior-wide-sweep/wardrobe-fit.mjs';
export const requireV71=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url));
export const {createCanvas,loadImage,Path2D,GlobalFonts}=requireV71('@napi-rs/canvas');
export const here=fileURLToPath(new URL('./',import.meta.url));
export const root=fileURLToPath(new URL('../../',import.meta.url));
export const out=root+'coord/screens-v98/';
mkdirSync(out,{recursive:true});
const poses=[[0,0,352,512,176,460,.228],...RUN_FITS.map(()=>[0,0,424,512,212,460,.228]),...WARRIOR_POSES];
const mounts=[IDLE_MOUNT,...RUN_FITS.map(()=>RUN_MOUNT),...COMBAT_MOUNTS];
const frames=[IDLE_FIT,...RUN_FITS,...ATTACK_FITS].map((fit,i)=>({
  id:i===0?'idle':i<9?'run-'+(i-1):'attack-'+(i-9),...fit,rect:poses[i],mount:mounts[i]}));
const actions=[...WARRIOR_BASIC_COMBO,WARRIOR_SKILL1].map((move,i)=>{
  const q=i===3?ATTACK.sweep:BASIC_ATTACKS[i],b=move.beats[0];
  return {name:move.name,timesMs:[0,b.swingAtMs,b.atMs,move.durationMs],holdMs:b.hitStopMs,reachOffset:b.lunge,
    sourceMs:[0,q.activeFrom*1000,q.contact*1000,q.end*1000].map(Math.round),poses:q.poses.map(([s,id])=>[Math.round(s*1000),id+9])};
});
export const data={frames,actions,distance:148*1.23,speed:PLAYER.walkSpeed,unit:1.23};
export const files={
  idle:'art/final/warrior-v8/idle.png',run:'art/final/warrior-v8/run.png',shadow:'art/final/warrior-v8/shadow.png',
  combo:'art/raw/warrior-v2/combo.png',between:'art/raw/warrior-v2/between.png',
  slime:'art/final/warrior-preview/slime.png',shield:'art/final/items-v93/png/azure-wolf-shield.png'
};
export async function sources(){
  return Object.fromEntries(await Promise.all(Object.entries(files).map(async ([key,path])=>[key,await loadImage(root+path)])));
}
