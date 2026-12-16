import type { MainQuestAction, MainQuestPoint, MainQuestResult, MainQuestView } from "@upclass/shared/data/main-quests.ts";
export interface MainQuestHost {
 connected():boolean;
 position():{x:number;y:number}|undefined;
 mapId():string;
 navigate(point:MainQuestPoint):void;
 send(action:MainQuestAction):boolean;
 requestId():string;
 talk(id:string,title:string,lines:string[],action?:{label:string;onPress:()=>void}):void;
 notice(text:string):void;
}
/** Presents server snapshots. Navigation and dialogue never advance objectives. */
export class MainQuestControl {
 view?:MainQuestView;
 private pending?:MainQuestAction;
 private pendingObjective?:string;
 constructor(private host:MainQuestHost){}
 receive(view:MainQuestView):void {
  const p=this.pending;
  if(p&&(view.questId!==p.questId||(p.action==="accept"&&view.status!=="available")||(p.action==="submit"&&view.status==="complete")||(p.action==="interact"&&(view.objective?.key!==this.pendingObjective||view.status==="ready"))))this.pending=undefined;
  this.view=view;
 }
 result(result:MainQuestResult):void {
  if(result.requestId!==this.pending?.requestId)return;
  this.pending=undefined;
  if(!result.ok)this.host.notice(result.reason==="too-far"?"เข้าไปใกล้จุดหมายอีกนิดนะ":"ยังยืนยันไม่ได้ ลองตรวจภารกิจแล้วกดอีกครั้ง");
 }
 reconnect():void { if(this.pending)this.host.send(this.pending); }
 get point():MainQuestPoint|undefined {
  const v=this.view;if(!v||v.status==="locked"||v.status==="complete")return;
  return v.canAccept||v.canSubmit?v.npc:v.objective?.target;
 }
 get near():boolean {
  const p=this.point,me=this.host.position();
  return !!p&&!!me&&p.mapId===this.host.mapId()&&Math.hypot(p.x-me.x,p.y-me.y)<=140;
 }
 get line(){
  const v=this.view;if(!v||v.status==="locked")return;
  const o=v.objective;
  return {questId:v.questId+":"+v.status+":"+(o?.key??""),title:v.title,
   objective:v.status==="complete"?"สำเร็จแล้ว":v.canAccept?"คุยเพื่อรับภารกิจ":v.canSubmit?"กลับไปส่งภารกิจ":o?.label??"ตรวจภารกิจ",
   progress:o?.progress??0,goal:o?.goal??1,completed:v.status==="complete"};
 }
 get guide(){
  if(!this.point)return;
  return {label:this.near?"คุย / ตรวจ":"นำทาง",walking:false,onPress:()=>this.press()};
 }
 press():void {
  const v=this.view,p=this.point;if(!v||!p||!this.host.connected())return;
  if(!this.near){this.host.navigate(p);return;}
  const action=v.canAccept?"accept":v.canSubmit?"submit":v.objective?.key!=="hunt"?"interact":undefined;
  const text=v.dialogue.map(l=>l.speaker+" — "+l.text);
  this.host.talk(p.id,v.title,text.length?text:[v.objective?.label??v.title],
   action?{label:action==="accept"?"รับภารกิจ":action==="submit"?"ส่งเควส":"ยืนยันการตรวจ",
    onPress:()=>this.confirm(action,v.questId)}:undefined);
 }
 private confirm(action:MainQuestAction["action"],questId:string):void {
  if(this.pending||!this.host.connected()||this.view?.questId!==questId)return;
  const message:MainQuestAction={requestId:this.host.requestId(),questId,action};
  if(this.host.send(message)){this.pending=message;this.pendingObjective=this.view?.objective?.key;}
 }
 read(){return {view:this.view,pending:this.pending,near:this.near};}
}
