import {SURVEY_FIRST} from "./main-quest-service.ts";
import {getServices} from "../services.ts";
import {inventorySnapshot} from "../items/inventory-snapshot.ts";
import type {MainQuestAction} from "@upclass/shared/data/main-quests.ts";
export async function sendMainQuest(client:{send(t:string,p:unknown):void},id:string){
 const service=getServices().mainQuest;if(service)client.send("mainQuest",await service.view(id));
}
/** (แชมป์ G10.80) ยอดวัตถุดิบของเควสตีบวกครั้งแรก: ส่งเฉพาะคนที่กำลังทำเควสนี้ (กรอบเควสหนัก ~5 KB คนอื่นเก็บของรัว ๆ ไม่ต้องรับ) */
export async function sendForgeCount(client:{send(t:string,p:unknown):void},id:string){
 if(await getServices().mainQuest?.forging(id))await sendMainQuest(client,id);
}
export async function handleMainQuest(client:{send(t:string,p:unknown):void},raw:unknown,ctx:{playerId:string;mapId:string;position:{x:number;y:number};frozen:boolean;
 /** (G10.87) จุดสำรวจ: ให้ห้องเริ่มจับเวลา (ผลตอบตอนจบ) */survey?(msg:MainQuestAction):void;/** ห้องจับเวลาครบแล้ว */surveyed?:boolean}){
 const m=raw as Partial<MainQuestAction>|null;
 if(!m||typeof m.requestId!=="string"||m.requestId.length>128||!m.requestId||typeof m.questId!=="string"||!["accept","interact","submit","track"].includes(m.action??""))return;
 const service=getServices().mainQuest;
 try{
 const r=ctx.frozen?{ok:false,reason:"transferring"}:service?await service.act(ctx.playerId,m as MainQuestAction,ctx.mapId,ctx.position,ctx.surveyed):{ok:false,reason:"unavailable"};
 if(r.reason===SURVEY_FIRST&&ctx.survey)return ctx.survey(m as MainQuestAction);
 client.send("mainQuestResult",{requestId:m.requestId,...r});
 if(r.ok&&m.action==="submit")client.send("inventory",await inventorySnapshot(getServices(),ctx.playerId));
 await sendMainQuest(client,ctx.playerId);
 }catch{client.send("mainQuestResult",{requestId:m.requestId,ok:false,reason:"save-error"});}
}
