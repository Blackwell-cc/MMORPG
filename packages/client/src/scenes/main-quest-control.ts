import {CLASS_POWER_ID} from "@upclass/shared/data/class-power-quest.ts";
import { storyNext, storyOffer, type TalkAction } from "../logic/quest-offer.ts";
import { GO_ON, QUEST_WAIT_MS } from "../logic/quest-key.ts";
import type { NextGoal } from "../logic/next-goal.ts";
import { storyAbout, storyObjectiveKind, storyParts } from "../logic/quest-box.ts";
import { surveyOf, surveyStopText, surveyWords } from "../logic/survey.ts";
import { SURVEY_MS, type SurveyStarted } from "@upclass/shared/data/survey.ts";
import type { QuestGuide, QuestLine } from "../view/renderer.ts";
import type { MainQuestAction, MainQuestPoint, MainQuestResult, MainQuestView } from "@upclass/shared/data/main-quests.ts";
/** (G10.79) หน้าสั้นหลังเซิร์ฟเวอร์รับขั้นที่กดแล้ว และขั้นต่อไปอยู่ที่อื่น: ปุ่มเดียว "ไปต่อ" */
export const MAIN_QUEST_NEXT_PAGE="main-quest-next";
const PASSED:Readonly<Partial<Record<MainQuestAction["action"],string>>>={accept:"รับเควสแล้ว",interact:"เรียบร้อย",submit:"ส่งเควสแล้ว"};
export interface MainQuestHost {
 connected():boolean;
 position():{x:number;y:number}|undefined;
 mapId():string;
 navigate(point:MainQuestPoint):void;
 walking?():boolean;
 stopNavigation?():void;
 openShop?(npcId:string):void;
 send(action:MainQuestAction):boolean;
 requestId():string;
 talk(id:string,title:string,lines:string[],action?:TalkAction):void;
 /** (G16.43) เสียงของตัวเรา: questAccept ตอนรับเควสสำเร็จ · deny ตอนยืนยันไม่ได้ */
 sound?(kind:string):void;
 notice(text:string):void;
 /** (G10.90) แจ้ง "เควสใหม่" ได้ไหม: ครั้งเดียวต่อตัวละครต่อเควส */
 firstNews?(questId:string):boolean;
 /** (G10.62) เป้าถัดไปหลังเควสหลักตอนสุดท้าย (ล่าถึง Lv 10 · เลือกอาชีพ · แมพที่เหมาะ) · ไม่ส่งมา = คงคำว่า สำเร็จแล้ว */
 nextGoal?():NextGoal|undefined;
 /** (G10.62) เปิดหน้าตัวละคร (ปุ่มเลือกอาชีพอยู่ในหน้านั้น) */
 openCharacter?():void;
 /** (G10.87) หยุดเดินก่อนเริ่มสำรวจ ไม่งั้นเซิร์ฟเวอร์เห็นว่ายังเดินอยู่ */
 halt?():void;
 /** (G10.87) บทของขั้นนี้เป็นข้อความเหนือหัวเราระหว่างสำรวจ */
 say?(text:string):void;
 /** (G10.87) แจ้งว่าสำรวจเสร็จและต้องทำอะไรต่อ (ไม่เปิดหน้าคุยกลางฝูงมอน) */
 good?(text:string):void;
}
/** Presents server snapshots. Navigation and dialogue never advance objectives. */
export class MainQuestControl {
 view?:MainQuestView;
 private pending?:MainQuestAction;
 private pendingLane?:string;
 private pendingObjective?:string;
 private pendingTitle?:string;
 private pendingAt=0;
 /** (G10.70) เซิร์ฟเวอร์ตอบผลแล้วแต่เควสชุดใหม่ยังไม่มา: ข้อมูลในมือเป็นของขั้นที่เพิ่งผ่าน */
 private stale=false;
 /** (G10.70) เซิร์ฟเวอร์รับขั้นที่กดแล้ว: ขั้นถัดไปทำได้ตรงนี้เลยก็เปิดต่อ (เช่นยืนยันการตรวจกับมีนา แล้วส่งเควสกับมีนา) */
 private goOn=false;
 private passed?:MainQuestAction["action"];
 private forgeNotified=false;
 private powerNotified=false;
 /** (G10.87) กำลังสำรวจ: until มาเมื่อเซิร์ฟเวอร์เริ่มจับเวลา */
 private survey?:{requestId:string;until?:number};
 private surveyed=false;
 constructor(private host:MainQuestHost){}
 receive(view:MainQuestView):void {
  const finishedDummy=this.view?.questId===CLASS_POWER_ID&&this.view.objective?.key==="dummy"&&view.questId===CLASS_POWER_ID&&view.objective?.key==="hunt";
  if(!this.powerNotified&&view.routes?.some(r=>r.questId===CLASS_POWER_ID&&r.status==="available")&&(this.host.firstNews?.(CLASS_POWER_ID)??true)){
   this.powerNotified=true;this.host.notice("เควสใหม่: พลังแห่งอาชีพ · เปิดสมุดภารกิจเพื่อเลือกติดตาม");
  }
  if(!this.forgeNotified&&view.routes?.some(r=>r.questId==="smith-first-forge"&&r.status==="available")&&(this.host.firstNews?.("smith-first-forge")??true)){
   this.forgeNotified=true;this.host.notice("เควสใหม่: ตีบวกครั้งแรกกับบรอน · เปิดสมุดภารกิจเพื่อเลือกติดตาม");
  }
  const p=this.pending;
  if(p&&((p.action==="track"&&view.lane===this.pendingLane)||view.questId!==p.questId||(p.action==="accept"&&view.status!=="available")||(p.action==="submit"&&view.status==="complete")||(p.action==="interact"&&(view.objective?.key!==this.pendingObjective||view.status==="ready"))))this.pending=undefined;
  this.view=view;this.stale=false;
  if(finishedDummy){
   this.host.talk(MAIN_QUEST_NEXT_PAGE,view.title,view.dialogue.map(l=>l.speaker+" — "+l.text),this.onward());
  }
  if(!this.pending)delete this.survey;
  // (G10.87) สำรวจเสร็จกลางแมพ: บอกขั้นต่อไปเป็นข้อความ กด E หรือปุ่มนำทางไปต่อได้เลย
  if(this.goOn&&this.surveyed){this.goOn=this.surveyed=false;const t="สำรวจเสร็จแล้ว · ต่อไป: "+storyNext(view);if(this.host.good)this.host.good(t);else this.host.notice(t);return;}
  if(this.goOn){this.goOn=false;if(this.ready)this.press();else this.showNext();}
 }
 /** (G10.79) ขั้นต่อไปอยู่ที่อื่น: บอกว่าต้องทำอะไร กด E (หรือปุ่ม) = นำทางไปทันที */
 private showNext():void {
  const v=this.view,go=this.onward(),passed=this.passed&&PASSED[this.passed];
  if(!v||!go||!passed||v.status==="complete")return;
  this.host.talk(MAIN_QUEST_NEXT_PAGE,v.title,v.questId===CLASS_POWER_ID&&v.dialogue.length?v.dialogue.map(l=>l.speaker+" — "+l.text):[passed+" · ต่อไป: "+storyNext(v)],go);
 }
 result(result:MainQuestResult):void {
  if(result.requestId!==this.pending?.requestId)return;
  const action=this.pending,survey=this.survey?.requestId===result.requestId;
  this.pending=undefined;
  delete this.survey;this.surveyed=survey&&result.ok;
  const stopped=survey&&!result.ok&&surveyStopText(result.reason);
  if(stopped){this.stale=this.goOn=false;this.host.say?.("");this.host.notice(stopped);return;}
  if(action.action==="track"){this.stale=false;this.goOn=false;this.host.notice(result.ok?"เปลี่ยนเส้นทางติดตามแล้ว ใช้ปุ่มนำทางเพื่อไปต่อได้เลย":"ยังเลือกเส้นทางนี้ไม่ได้ ตรวจเลเวลและเควสก่อนหน้าอีกครั้ง");return;}
  // ส่งเควสแล้วมีคำขอบคุณ: หน้านั้นพาไปเควสถัดไปเอง (follow)
  this.stale=result.ok;
  this.passed=action.action;
  this.goOn=result.ok&&!(action.action==="submit"&&result.completedDialogue?.length);
  if(result.ok&&action.action==="submit"&&result.completedDialogue?.length){
   this.host.talk("main-quest-completed",this.pendingTitle??"ภารกิจสำเร็จ",result.completedDialogue.map(l=>l.speaker+" — "+l.text));
  }
  if(result.ok&&action.action==="accept")this.host.sound?.("questAccept");
  // (G16.49) ส่งเควสสำเร็จ = q1 (หน้าคำขอบคุณที่เปิดตามมาไม่เล่นเสียงพลิกหน้าซ้อน)
  if(result.ok&&action.action==="submit")this.host.sound?.("quest");
  if(!result.ok)this.host.sound?.("deny");
  if(!result.ok)this.host.notice(result.reason==="learn-skill-first"?"เรียนสกิลโจมตีประจำอาชีพก่อน แล้วกลับมาให้ครูตรวจ":result.reason==="too-far"?"เข้าไปใกล้จุดหมายอีกนิดนะ":"ยังยืนยันไม่ได้ ลองตรวจภารกิจแล้วกดอีกครั้ง");
 }
 track(questId:string):void {
  const route=this.view?.routes?.find(r=>r.questId===questId);
  if(!route?.trackable||this.pending||!this.host.connected())return;
  const message:MainQuestAction={requestId:this.host.requestId(),questId,action:"track"};
  this.host.stopNavigation?.();
  if(this.host.send(message)){this.pending=message;this.pendingLane=route.lane;this.pendingAt=Date.now();}
 }
 reconnect():void {
  // (G10.87) หลุดหรือย้ายห้อง = เซิร์ฟเวอร์เลิกจับเวลาแล้ว: ไม่เริ่มสำรวจใหม่เอง
  if(this.survey){delete this.survey;this.pending=undefined;return;}
  if(this.pending)this.host.send(this.pending);
 }
 /** (G10.87) จุดสำรวจบนแมพนี้ที่เควสชี้มา */
 get surveyPoint():MainQuestPoint|undefined { const p=surveyOf(this.view);return p?.mapId===this.host.mapId()&&!this.stale?p:undefined; }
 /** (G10.87) ยืนในระยะแล้ว กดสำรวจได้ */
 get surveyReady():boolean { return this.ready&&!!this.surveyPoint; }
 /** (G10.87) เวลาที่จะครบ (นาฬิกาเซิร์ฟเวอร์) · ยังไม่ได้คำตอบ = undefined */
 get surveyUntil():number|undefined { return this.surveying?this.survey?.until:undefined; }
 /** (G10.87) กดแล้วยังไม่จบ: ไม่เดิน ไม่ตี · คำตอบหายเกินเวลา = เลิกรอ */
 get surveying():boolean {
  if(!this.survey)return false;
  if(Date.now()-this.pendingAt<QUEST_WAIT_MS+(this.survey.until===undefined?0:SURVEY_MS))return true;
  delete this.survey;this.pending=undefined;return false;
 }
 surveyStarted(msg:SurveyStarted):void {
  if(!this.survey||this.survey.requestId!==msg.requestId)return;
  this.survey.until=msg.until;
  if(this.view)this.host.say?.(surveyWords(this.view));
 }
 get point():MainQuestPoint|undefined {
  const v=this.view;if(!v||v.status==="locked")return;
  if(v.status==="complete")return this.next?.target;
  return v.canAccept||v.canSubmit?v.npc:v.objective?.target;
 }
 get near():boolean {
  const p=this.point,me=this.host.position();
  return !!p&&!!me&&p.mapId===this.host.mapId()&&Math.hypot(p.x-me.x,p.y-me.y)<=140;
 }
 /** (G10.70) ยืนอยู่ตรงจุดของขั้นถัดไปแล้ว และขั้นนั้นกดได้ (รับ ส่ง คุย ตรวจ · ไม่ใช่ขั้นล่ามอน) */
 get ready():boolean {
  const v=this.view;
  return !!v&&!this.waiting&&this.near&&(v.canAccept||v.canSubmit||(v.status==="active"&&!!v.objective&&v.objective.key!=="hunt"&&v.objective.key!=="dummy"));
 }
 /** (G10.70) ปุ่ม E ของหน้าคุยที่ข้อความหมดแล้ว แต่เควสยังทำต่อได้ตรงนี้ */
 follow():TalkAction|undefined {
  if(!this.ready)return;
  return {label:this.view!.canAccept?"เควสต่อไป":this.surveyPoint?"สำรวจ":"คุยเรื่องเควส",onPress:()=>this.press()};
 }
 /** (G10.79) ปุ่ม E "ไปต่อ" = นำทางไปจุดของขั้นถัดไป · ยืนตรงจุดแล้วหรือยังรอคำตอบ = ไม่มี */
 onward():TalkAction|undefined {
  if(this.waiting||!this.point||this.near)return;
  return {label:GO_ON,onPress:()=>this.press()};
 }
 /** รอคำตอบและเควสชุดใหม่ของขั้นที่เพิ่งกด: กด E ซ้ำระหว่างนี้ไม่เปิดหน้าเดิมอีก (เกิน 3 วินาทีเปิดดูได้) */
 get waiting():boolean { return this.surveying||(!!this.pending||this.stale)&&Date.now()-this.pendingAt<QUEST_WAIT_MS; }
 /** (G10.62) จบตอนสุดท้ายแล้ว (ไม่มีเควสหลักถัดไปให้รับ) = เป้าถัดไปตามเลเวลและอาชีพ */
 private get next():NextGoal|undefined { return this.view?.status==="complete"&&(!this.view.category||this.view.category==="main")?this.host.nextGoal?.():undefined; }
 get line(){
  const v=this.view;if(!v||v.status==="locked")return;
  const next=this.next;if(next)return next.line;
  const o=v.objective;
  // (G10.68) about คงเดิมทั้งตอน · parts เปลี่ยนแค่ตัวเลขกับเครื่องหมายถูก (objective เดิมยังอยู่ให้สมุดเควสและบันทึกทดสอบ)
  const line:QuestLine={questId:v.questId+":"+v.status+":"+(o?.key??""),title:v.title,
   objective:v.status==="complete"?"สำเร็จแล้ว":v.canAccept?"คุยเพื่อรับเควส":v.canSubmit?"กลับไปส่งภารกิจ":o?.label??"ตรวจภารกิจ",
   progress:o?.progress??0,goal:o?.goal??1,completed:v.status==="complete"};
  const about=storyAbout(v.questId),parts=storyParts(v);
  if(about)line.about=about;
  if(parts.length)line.parts=parts;
  return line;
 }
 /** (G10.67) ป้ายปุ่มเมื่อถึงจุดหมาย: รับ/ส่ง/คุยกับคน = "คุย" · ตรวจเอกสารในเมือง = "ตรวจ" · จุดสำรวจ = "สำรวจ" · จุดล่า = ไม่มีปุ่ม (ล่าเอง) */
 private get nearLabel():string|undefined{
  const v=this.view;if(!v)return;
  if(v.canAccept||v.canSubmit)return "คุย";
  if(v.questId==="smith-first-forge"&&v.objective?.key==="forge-first"&&!v.forgePreparation?.reviewExisting)return "เปิดร้าน";
  const kind=v.objective&&storyObjectiveKind(v.questId,v.objective.key);
  return kind==="interaction-confirm"?"คุย":kind==="inspect-confirm"?(this.surveying?"กำลังสำรวจ":surveyOf(v)?"สำรวจ":"ตรวจ"):undefined;
 }
 get guide():QuestGuide|undefined{
  const next=this.next;
  if(next?.openCharacter&&this.host.openCharacter){const open=()=>this.host.openCharacter?.();return {label:"เลือกอาชีพ",walking:false,onPress:open};}
  if(!this.point)return;
  if(next&&this.near)return;
  const walking=this.host.walking?.()??false;
  const near=this.near?this.nearLabel:"นำทาง";
  if(!walking&&!near)return;
  return {label:walking?"หยุดนำทาง":near!,walking,onPress:()=>walking?this.host.stopNavigation?.():this.press()};
 }
 press():void {
  const v=this.view,p=this.point;if(!v||!p||!this.host.connected())return;
  if(!this.near){this.host.navigate(p);return;}
  if(v.status==="complete"||this.waiting)return;
  if(v.questId==="smith-first-forge"&&v.status==="active"&&v.objective?.key==="forge-first"&&!v.forgePreparation?.reviewExisting){
   this.host.openShop?.("smith");return;
  }
  if(v.questId===CLASS_POWER_ID&&v.objective?.key==="dummy"&&!v.canSubmit){this.host.notice("ใช้สกิลโจมตีให้โดนหุ่นฝึกได้เลย");return;}
  const action=v.canAccept?"accept":v.canSubmit?"submit":v.objective?.key!=="hunt"?"interact":undefined;
  // (G10.87) จุดสำรวจ: กดครั้งเดียวเริ่มเลย ไม่เปิดหน้าคุย
  if(action==="interact"&&surveyOf(v)){
   this.host.halt?.();
   this.confirm("interact",v.questId,v.objective?.key);
   if(this.pending)this.survey={requestId:this.pending.requestId};
   return;
  }
  const text=v.dialogue.map(l=>l.speaker+" — "+l.text);
  let button: TalkAction | undefined;
  if(action==="accept"){
   const offer=storyOffer(v.questId);
   if(!offer){this.host.notice("ยังโหลดรายละเอียดเควสไม่ได้ ลองใหม่อีกครั้ง");return;}
   button={label:"เควส",offer,onPress:()=>this.confirm("accept",v.questId)};
  }else if(action){
   button={label:action==="submit"?"ส่งเควส":"ยืนยันการตรวจ",onPress:()=>this.confirm(action,v.questId,v.objective?.key)};
  }
  this.host.talk(p.id,v.title,text.length?text:[v.objective?.label??v.title],button);
 }
 private confirm(action:MainQuestAction["action"],questId:string,objectiveKey?:string):void {
  if(this.pending||!this.host.connected()||this.view?.questId!==questId)return;
  if((action==="accept"&&!this.view.canAccept)||(action==="submit"&&!this.view.canSubmit))return;
  if(action==="interact"&&this.view.objective?.key!==objectiveKey)return;
  const message:MainQuestAction={requestId:this.host.requestId(),questId,action,...(action==="interact"?{objectiveKey}:{})};
  if(this.host.send(message)){this.pending=message;this.pendingAt=Date.now();this.pendingObjective=this.view?.objective?.key;this.pendingTitle=this.view.title;}
 }
 read(){return {view:this.view,pending:this.pending,near:this.near};}
}
