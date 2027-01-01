import {storyOffer} from "../src/logic/quest-offer.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
import type {TalkAction} from "../src/logic/quest-offer.ts";
import {MAIN_QUEST_DATA} from "@upclass/shared/data/main-quests.ts";
import {mainQuestReward} from "@upclass/shared/data/quest-pace.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {MainQuestControl,type MainQuestHost} from "../src/scenes/main-quest-control.ts";
import type {MainQuestAction,MainQuestView} from "@upclass/shared/data/main-quests.ts";
function fixture(){
 let position={x:50,y:50},map="town-01",connected=true;
 const sent:MainQuestAction[]=[],walks:unknown[]=[],talks:Array<{lines:string[];action?:TalkAction}>=[];
 const notices:string[]=[],sounds:string[]=[];
 const host:MainQuestHost={connected:()=>connected,position:()=>position,mapId:()=>map,
 navigate:p=>walks.push(p),send:a=>{sent.push(a);return connected},requestId:()=>String(sent.length+1),
 talk:(_id,_title,lines,action)=>talks.push({lines,action}),notice:t=>notices.push(t),sound:k=>sounds.push(k)};
 return {control:new MainQuestControl(host),sent,walks,talks,notices,sounds,
 move:(x:number,y:number)=>position={x,y},map:(v:string)=>map=v,disconnect:()=>connected=false};
}
const view=(episode:number,status:MainQuestView["status"]="available"):MainQuestView=>({
 questId:"main-return-0"+episode,episode,title:"ตอน "+episode,status,
 npc:{id:"mina",mapId:"town-01",x:50,y:50,label:"มีนา"},
 dialogue:[{speaker:"มีนา",text:"งานทดสอบ"}],canAccept:status==="available",canSubmit:status==="ready",
 ...(status==="active"?{objective:{key:"hunt",label:"เห็ด Lv2–3",progress:0,goal:5,target:{id:"m2",mapId:"meadow-01",x:5760,y:3380,label:"เห็ด"}}}:{})
});
for(let ep=2;ep<=6;ep++)test("ตอน "+ep+" snapshots do not advance; accept and submit need explicit confirmation",()=>{
 const f=fixture(),c=f.control;c.receive(view(ep));
 assert.equal(f.sent.length,0);assert.equal(f.talks.length,0);c.press();
 assert.equal(f.sent.length,0);assert.equal(f.talks[0]!.action!.label,"เควส");
 const offer=f.talks[0]!.action!.offer!,q=MAIN_QUEST_DATA[ep-2]!;
 assert.equal(offer.title,q.title);assert.equal(offer.goals.length,q.objectives.length);
 assert.equal(offer.goals[0]!.count,(q.objectives[0].target as {quantity:number}).quantity+" ตัว");
 assert.deepEqual(offer.reward,mainQuestReward(q));
 f.talks[0]!.action!.onPress();f.talks[0]!.action!.onPress();assert.equal(f.sent.length,1);
 assert.equal(f.sent[0]!.action,"accept");
 c.receive(view(ep,"active"));assert.equal(f.talks.length,1);assert.equal(c.line?.progress,0);
 c.receive({...view(ep,"active"),objective:{...view(ep,"active").objective!,progress:4}});
 assert.equal(c.line?.progress,4);assert.equal(f.sent.length,1);assert.equal(f.talks.length,1);
 c.receive(view(ep,"ready"));c.press();assert.equal(f.sent.length,1);
 f.talks.at(-1)!.action!.onPress();assert.equal(f.sent.at(-1)!.action,"submit");
 c.receive(view(ep,"complete"));assert.equal(c.line?.completed,true);assert.equal(c.guide,undefined);
});
test("far target navigates without acting; (G10.87) surveying starts with one press and no dialogue page",()=>{
 const f=fixture(),c=f.control;c.receive(view(3,"active"));c.press();assert.equal(f.walks.length,1);assert.equal(f.sent.length,0);
 f.map("meadow-01");f.move(5760,3380);const v=view(3,"active");v.objective!.key="inspect-front";c.receive(v);
 const pages=f.talks.length;c.press();assert.equal(f.talks.length,pages);assert.equal(f.sent[0]!.action,"interact");
 assert.equal(f.sent[0]!.objectiveKey,"inspect-front");
 c.reconnect();assert.equal(f.sent.length,1,"หลุดแล้วไม่เริ่มสำรวจใหม่เอง");
});

test("submit result freezes completion dialogue across next snapshot and reconnect",()=>{
 const f=fixture(),c=f.control;c.receive(view(2,"ready"));c.press();f.talks.at(-1)!.action!.onPress();
 const requestId=f.sent[0]!.requestId;
 c.result({requestId,ok:true,completedDialogue:[{speaker:"ไค",text:"ขอบใจนะ"}]});
 const completion=f.talks.at(-1)!;assert.deepEqual(completion.lines,["ไค — ขอบใจนะ"]);
 c.receive(view(3));c.reconnect();assert.equal(f.talks.at(-1),completion);
 c.result({requestId,ok:true,completedDialogue:[{speaker:"ไค",text:"ขอบใจนะ"}]});
 assert.equal(f.talks.length,2);assert.equal(c.view?.episode,3);
 assert.deepEqual(f.sounds,["quest"],"ส่งเควสสำเร็จเล่น q1 ครั้งเดียว");
});

test("an old inspection dialogue cannot confirm a newer objective",()=>{
 const f=fixture(),c=f.control;f.map("meadow-01");f.move(5760,3380);
 // (G10.87) หน้ายืนยันเหลือเฉพาะเอกสารในเมือง (main-return-05)
 const v=view(5,"active");v.objective!.key="compare-report";c.receive(v);c.press();
 const old=f.talks.at(-1)!.action!;
 c.receive({...v,objective:{...v.objective!,key:"survey-return"}});old.onPress();
 assert.equal(f.sent.length,0);
});
test("reconnect retains request identity; authoritative state clears stale pending",()=>{
 const f=fixture(),c=f.control;c.receive(view(2));c.press();f.talks[0]!.action!.onPress();
 const original=f.sent[0];c.reconnect();assert.deepEqual(f.sent[1],original);
 c.receive(view(2,"active"));assert.equal(c.read().pending,undefined);
 c.receive(view(2,"ready"));c.press();f.talks.at(-1)!.action!.onPress();
 c.result({requestId:f.sent.at(-1)!.requestId,ok:false,reason:"too-far"});
 assert.match(f.notices[0]!,/ใกล้/);assert.deepEqual(f.sounds,["deny"]);assert.equal(c.read().pending,undefined);
 f.disconnect();c.press();assert.equal(f.sent.length,3);
});

test("ไม่มีข้อมูลเควสหรือสถานะเปลี่ยนระหว่างดูรายละเอียด ต้องไม่ส่งคำขอรับ",()=>{
 const f=fixture(),c=f.control;
 c.receive({...view(2),questId:"unavailable"});
 c.press();
 assert.equal(f.talks.length,0);
 assert.equal(f.notices.length,1);
 c.receive(view(2));c.press();
 c.receive(view(2,"active"));
 f.talks[0]!.action!.onPress();
 assert.equal(f.sent.length,0);
});

test("G10.93 reward preview shows the chapter 12 bag expansion with its existing rewards",()=>{
 const offer=storyOffer("main-return-12")!;
 assert.equal(offer.title,"รากที่งับซ้ำ");
 assert.deepEqual(offer.reward?.items,[{itemTypeId:ITEM.hpPotionS,qty:3},{itemTypeId:ITEM.mpPotionS,qty:2},{itemTypeId:ITEM.bagExpansion,qty:1}]);
});
