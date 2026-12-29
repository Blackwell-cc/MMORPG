import {MAIN_QUEST_DATA,mainQuestPoint,type MainQuestView,type MainQuestAction} from "../../packages/shared/src/data/main-quests.ts";
import {journalEntries} from "../../packages/client/src/logic/quest-journal.ts";
import {MainQuestControl} from "../../packages/client/src/scenes/main-quest-control.ts";
import {QuestBoard} from "../../packages/client/src/ui/town-panels.ts";
import {needWindowPictures,setCoverUp} from "../../packages/client/src/art/ui/board-picture.ts";
const data=MAIN_QUEST_DATA as readonly any[];
const sent:MainQuestAction[]=[];let stopped=0;
const main=data.find(q=>q.episode===7)!;
const routes=data.filter(q=>q.episode===7||q.lane&&q.id.endsWith("-01")).map(q=>({lane:q.lane??"main",questId:q.id,title:q.title,mapName:q.mapName,category:q.category??"main",status:"available" as const,minLevel:q.recommendedLevel[0],maxLevel:q.recommendedLevel[1],trackable:true}));
const control=new MainQuestControl({connected:()=>true,position:()=>({x:0,y:0}),mapId:()=>"town-01",navigate:()=>{},stopNavigation:()=>stopped++,send:action=>{sent.push(action);return true;},requestId:()=>"browser-track-"+sent.length,talk:()=>{},notice:()=>{}});
function receive(id=main.id){const q=data.find(x=>x.id===id)!;const view:MainQuestView={questId:q.id,episode:q.episode,title:q.title,status:"available",npc:mainQuestPoint(q.acceptor),dialogue:[],canAccept:true,canSubmit:false,lane:q.lane??"main",category:q.category??"main",completedQuestIds:["main-return-06"],routes};control.receive(view);}
receive();
const board=new QuestBoard(document.querySelector<HTMLElement>("#host")!,()=>journalEntries(undefined,control.view,undefined,undefined,id=>control.track(id)));
function open(){board.open([],"tracker");setCoverUp(false);needWindowPictures();}
Object.assign(window,{qa:{open,receive,ack:()=>control.result({requestId:sent.at(-1)!.requestId,ok:true}),main:main.id,regional:routes.find(r=>r.category==="regional")!.questId,survey:routes.find(r=>r.category==="survey")!.questId,get sent(){return sent;},get stopped(){return stopped;},get current(){return control.view?.questId;}}});
open();
