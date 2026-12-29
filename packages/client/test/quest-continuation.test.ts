import {test} from "node:test";
import assert from "node:assert/strict";
import {MAIN_QUEST_DATA,mainQuestPoint,type MainQuestView,type MainQuestAction} from "@upclass/shared/data/main-quests.ts";
import {journalEntries} from "../src/logic/quest-journal.ts";
import {storyOffer} from "../src/logic/quest-offer.ts";
import {MainQuestControl} from "../src/scenes/main-quest-control.ts";
const data=MAIN_QUEST_DATA as readonly any[];
test("G10.73 journal shows only actual completed ids and offers route tracking without accepting remotely",()=>{
 const main=data.find(q=>q.episode===7)!,side=data.find(q=>q.category==="regional")!;
 const view:MainQuestView={questId:side.id,episode:side.episode,title:side.title,status:"available",npc:mainQuestPoint(side.acceptor),dialogue:[],canAccept:true,canSubmit:false,lane:side.lane,category:"regional",completedQuestIds:["main-return-06"],
 routes:[{lane:"main",questId:main.id,title:main.title,mapName:main.mapName,category:"main",status:"active",minLevel:10,maxLevel:12,trackable:true}]};
 let picked="";const rows=journalEntries(undefined,view,undefined,undefined,id=>picked=id);
 assert.equal(rows.find(r=>r.id===main.id)?.status,"กำลังทำ");assert.equal(rows.some(r=>r.id==="main-return-42"),false);
 rows.find(r=>r.id===main.id)!.onTrack!();assert.equal(picked,main.id);
 assert.equal(rows.find(r=>r.id==="main-return-06")?.status,"สำเร็จแล้ว");
 assert.match(storyOffer(side.id)!.category,/เควสภูมิภาค/);assert.doesNotMatch(storyOffer(side.id)!.category,/ตอนที่/);
 const survey=data.find(q=>q.category==="survey")!;assert.match(storyOffer(survey.id)!.category,/เควสสำรวจ/);
});
test("G10.73 track sends one preference request and stops old navigation; server snapshot supplies progress",()=>{
 const main=data.find(q=>q.episode===7)!,side=data.find(q=>q.category==="regional")!,sent:MainQuestAction[]=[];let stopped=0;
 const control=new MainQuestControl({connected:()=>true,position:()=>({x:0,y:0}),mapId:()=>"town-01",navigate:()=>{},stopNavigation:()=>stopped++,send:x=>{sent.push(x);return true;},requestId:()=>"track-1",talk:()=>{},notice:()=>{}});
 control.receive({questId:main.id,episode:7,title:main.title,status:"available",dialogue:[],npc:mainQuestPoint(main.acceptor),canAccept:true,canSubmit:false,lane:"main",
 routes:[{lane:side.lane,questId:side.id,title:side.title,mapName:side.mapName,category:"regional",status:"available",minLevel:10,maxLevel:12,trackable:true}]});
 control.track(side.id);control.track(side.id);assert.equal(sent.length,1);assert.equal(sent[0]!.action,"track");assert.equal(stopped,1);
 assert.equal(control.view?.questId,main.id,"no local quest progress or selection invented");
 control.result({requestId:"track-1",ok:true});assert.equal(sent.length,1);
});
test("G10.73 journal prioritizes tracked quest, accepted work, then available main and ascending region levels",()=>{
 const main=data.find(q=>q.episode===7)!,side=data.filter(q=>q.category==="regional"&&q.id.endsWith("-01")),survey=data.find(q=>q.category==="survey")!;
 const route=(q:any,status:"available"|"active"="available",minLevel=10)=>({lane:q.lane??"main",questId:q.id,title:q.title,mapName:q.mapName,category:q.category??"main",status,minLevel,maxLevel:49,trackable:true});
 const view:MainQuestView={questId:side[0].id,episode:side[0].episode,title:side[0].title,status:"available",dialogue:[],npc:mainQuestPoint(side[0].acceptor),canAccept:true,canSubmit:false,completedQuestIds:["main-return-06"],routes:[route(survey,"available",44),route(side[2],"available",15),route(main),route(side[1],"active",20),route(side[0])]};
 const rows=journalEntries(undefined,view);
 assert.deepEqual(rows.slice(0,5).map(r=>r.id),[side[0].id,side[1].id,main.id,side[2].id,survey.id]);
 assert.equal(rows.at(-1)?.id,"main-return-06");
});
test("G10.77 the tracked quest stays on top when side quests are already finished; history comes last",()=>{
 const main=data.find(q=>q.episode===7)!,cave=data.filter(q=>q.lane==="crystal-cavern-01"),other=data.find(q=>q.category==="regional"&&q.lane!=="crystal-cavern-01")!;
 const view:MainQuestView={questId:main.id,episode:7,title:main.title,status:"available",dialogue:[],npc:mainQuestPoint(main.acceptor),canAccept:true,canSubmit:false,lane:"main",
  completedQuestIds:["main-return-06",...cave.map(q=>q.id)],
  routes:[{lane:other.lane,questId:other.id,title:other.title,mapName:other.mapName,category:"regional",status:"available",minLevel:10,maxLevel:12,trackable:true}]};
 const rows=journalEntries(undefined,view),ids=rows.map(r=>r.id);
 assert.deepEqual(ids.slice(0,2),[main.id,other.id]);
 assert.ok(rows.slice(2).every(r=>r.status==="สำเร็จแล้ว"));assert.equal(new Set(ids).size,ids.length);
 assert.ok(cave.every(q=>ids.includes(q.id)));
});
