import {test} from "node:test";
import assert from "node:assert/strict";
import {noviceCombat,noviceStats} from "@upclass/shared/rules/novice.ts";
import {statPreview,type PreviewSource} from "../src/logic/stat-preview.ts";

test("Novice previews show the exact new VIT and INT effects without legacy Warrior coefficients",()=>{
 const src:PreviewSource={level:2,jobId:"novice",stats:noviceStats({},"novice"),skillRanks:{},combat:noviceCombat(2,"novice",{})};
 assert.deepEqual(Object.fromEntries(statPreview(src,{vit:1}).map(x=>[x.key,x.delta])),{def:1,maxHp:4,hpRegen:0.04});
 assert.deepEqual(Object.fromEntries(statPreview(src,{int:1}).map(x=>[x.key,x.delta])),{matk:1,mdef:1,maxMp:2,magicPenetrationPct:.2});
});
test("Archer DEX preview works after its permanent bonus and preserves invested points",()=>{
 const added={dex:15,agi:9,vit:3},src:PreviewSource={level:10,jobId:"archer",stats:noviceStats(added,"archer"),skillRanks:{},combat:noviceCombat(10,"archer",added)};
 // (G4.29) DEX also raises penetration (G4.28), shown with the + so the player sees what DEX does
 assert.deepEqual(Object.fromEntries(statPreview(src,{dex:1}).filter(x=>!x.unused).map(x=>[x.key,x.delta])),{atk:1,penetrationPct:0.5});
 assert.equal(src.stats.dex,25);
});
