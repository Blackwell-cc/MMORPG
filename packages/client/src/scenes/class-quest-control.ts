import {CLASS_TRAINER,CLASS_WEAPONS,type ClassQuestView,type ClassQuestAction,type ClassQuestResult} from "@upclass/shared/data/class-quest.ts";
import {CLASS_PROFILES,FIRST_CLASSES,type FirstClass} from "@upclass/shared/data/novice.ts";
import {MAIN_QUEST_SITES,type MainQuestPoint} from "@upclass/shared/data/main-quests.ts";
import {MONSTER_TYPES} from "@upclass/shared/data/slime.ts";
import {ITEM_TYPES} from "@upclass/shared/data/items.ts";
import type {JournalEntry} from "../logic/quest-journal.ts";
import type {QuestOffer} from "../logic/quest-offer.ts";
import {ensureHudStyle} from "../art/hud/assets.ts";
import "../ui/class-quest.css";
export interface ClassQuestHost{connected():boolean;position():{x:number;y:number}|undefined;mapId():string;navigate(p:MainQuestPoint):void;send(a:ClassQuestAction):boolean;requestId():string;notice(t:string):void;walking?():boolean;stopNavigation?():void;}
export class ClassQuestControl{
 view?:ClassQuestView;private pending?:ClassQuestAction;private panel?:HTMLDialogElement;private chosen:FirstClass="warrior";
 constructor(private host:ClassQuestHost){}
 receive(v:ClassQuestView){this.view=v;if(v.selectedJob)this.chosen=v.selectedJob;else if(FIRST_CLASSES.includes(v.jobId as FirstClass))this.chosen=v.jobId as FirstClass;this.render();if(v.open)this.open();}
 result(r:ClassQuestResult){if(r.requestId!==this.pending?.requestId)return;const a=this.pending;this.pending=undefined;this.receive(r.view);this.host.notice(r.ok?a.action==="change"?"เปลี่ยนอาชีพสำเร็จและสวมอาวุธฝึกให้แล้ว ของเดิมเก็บในกระเป๋า":"บันทึกภารกิจแล้ว":r.reason==="too-far"?"กลับไปใกล้นาเดียก่อนยืนยัน":r.reason==="bag-full"?"กระเป๋าเต็ม จัดที่ว่างแล้วส่งใหม่ได้":"ยังยืนยันไม่ได้ ตรวจระดับ เป้าหมาย และอาวุธที่สวมอีกครั้ง");}
 reconnect(){if(this.pending)this.host.send(this.pending);}
 get tracking(){return !!this.view&&["active","ready","training-active","training-ready"].includes(this.view.status);}
 get point():MainQuestPoint|undefined{const v=this.view;if(!v)return;const g=this.tracking&&v.goals.find(g=>g.progress<g.goal);if(g){const key=MONSTER_TYPES[g.typeId]?.codexKey;const s=MAIN_QUEST_SITES.find(s=>s.key===key&&s.level>=g.minLevel&&s.level<=g.maxLevel);if(s)return{id:"class-"+g.key,label:g.label,mapId:g.mapId,x:s.x,y:s.y};}return v.trainer;}
 get near(){const p=this.point,me=this.host.position();return !!p&&!!me&&p.mapId===this.host.mapId()&&Math.hypot(p.x-me.x,p.y-me.y)<=140;}
 get line(){const v=this.view;if(!v||!this.tracking)return;return{questId:"class-"+v.status,title:v.status.startsWith("training")?"ฝึก"+CLASS_PROFILES[this.chosen].name:"เลือกทางของตัวเอง",objective:v.goals.some(g=>g.progress<g.goal)?v.goals.map(g=>g.label+" "+g.progress+"/"+g.goal).join(" · "):"กลับไปคุยกับนาเดีย",progress:v.goals.reduce((n,g)=>n+g.progress,0),goal:v.goals.reduce((n,g)=>n+g.goal,0)||1,completed:false};}
 get guide(){if(!this.tracking)return;const walking=this.host.walking?.()??false;return{label:walking?"หยุดนำทาง":this.near?"คุย / ตรวจ":"นำทาง",walking,onPress:()=>walking?this.host.stopNavigation?.():this.press()};}
 press(){const p=this.point;if(!p)return;if(!this.near){this.host.navigate(p);return;}this.open();}
 open(){if(!this.view){this.host.notice("กำลังโหลดข้อมูลครูฝึก ลองคุยอีกครั้ง");return;}ensureHudStyle();if(!this.panel){this.panel=document.createElement("dialog");this.panel.className="quest-offer class-quest";this.panel.setAttribute("aria-label","นาเดีย · เปลี่ยนอาชีพ");document.body.append(this.panel);this.panel.oncancel=e=>{e.preventDefault();this.close();};this.panel.onkeydown=e=>{if(e.code==="KeyE"){e.preventDefault();e.stopPropagation();if(!e.repeat)this.panel?.querySelector<HTMLButtonElement>("[data-primary]")?.click();}};for(const event of["pointerdown","mousedown","click","wheel"])this.panel.addEventListener(event,e=>e.stopPropagation());}this.render();if(!this.panel.open)this.panel.showModal();}
 close(){this.panel?.close();}
 destroy(){this.panel?.remove();this.panel=undefined;}
 get entry():JournalEntry|undefined{const v=this.view;if(!v||v.status==="locked")return;const training=v.status.startsWith("training"),job=v.selectedJob??this.chosen;const offer:QuestOffer={title:training?"ฝึก"+CLASS_PROFILES[job].name:"เลือกทางของตัวเอง",category:"เควสอาชีพ",level:"10",recipient:"นาเดีย",goals:v.goals.map(g=>({icon:{monster:g.typeId},title:g.label,location:"ทุ่งใบอ่อน · Lv. "+(g.minLevel===g.maxLevel?g.minLevel:g.minLevel+"–"+g.maxLevel),count:g.progress+" / "+g.goal})),reward:training&&v.reward?v.reward:{baseExp:0,jobExp:0,coins:0,items:[{itemTypeId:CLASS_WEAPONS[job],qty:1}]},...(!training?{classReward:"เปลี่ยนเป็น "+CLASS_PROFILES[job].name+" · โบนัสอาชีพถาวรตามหน้าครูฝึก (ครั้งเดียว)"}:{})};return{id:"class-career",offer,status:v.status==="complete"?"สำเร็จแล้ว":v.status.includes("ready")?"พร้อมส่ง":this.tracking?"กำลังทำ":"รับได้",action:"คุยกับนาเดียที่ลานฝึก · "+(v.dialogue[0]??"ตรวจเป้าหมาย")};}
 private act(action:ClassQuestAction["action"]){if(this.pending||!this.host.connected())return;const msg:ClassQuestAction={requestId:this.host.requestId(),action,jobId:this.chosen};if(this.host.send(msg)){this.pending=msg;this.render();}}
 private render(){const v=this.view,p=this.panel;if(!v||!p)return;const focus=(document.activeElement as HTMLElement)?.dataset.job; p.replaceChildren();const add=(tag:string,cls:string,text:string,parent:HTMLElement=p)=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;};
 const head=add("header","qo-head","");const title=add("div","qo-heading","",head);add("div","qo-kicker","ครูฝึกอาชีพ · Base Lv.10",title);add("h2","","นาเดีย · เลือกทางของตัวเอง",title);const close=add("button","qo-later","ปิด",head)as HTMLButtonElement;close.onclick=()=>this.close();
 const body=add("div","qo-body","");for(const text of v.dialogue)add("p","qo-intro",text,body);
 if(v.status==="available"){const choices=add("div","cq-choices","",body);for(const job of FIRST_CLASSES){const b=add("button","qo-goal",CLASS_PROFILES[job].name,choices)as HTMLButtonElement;b.dataset.job=job;b.setAttribute("aria-pressed",String(job===this.chosen));b.onclick=()=>{this.chosen=job;this.render();};}}
 const selected=CLASS_PROFILES[this.chosen];const stats=Object.entries(selected.bonus).map(([k,n])=>k.toUpperCase()+" +"+n).join(" · ");add("p","qo-current","สายที่เลือก: "+selected.name+" · "+stats+" · HP +"+selected.hp+" / MP +"+selected.mp,body);
 add("p","qo-intro", "รับโบนัสและอาวุธฝึกครั้งเดียวเมื่อเปลี่ยนอาชีพ · ยืนยันแล้วเลือกใหม่ไม่ได้",body);
 for(const g of v.goals)add("div","qo-goal",g.label+"   "+g.progress+" / "+g.goal,body);
 const weapon=v.weapon??CLASS_WEAPONS[this.chosen];if(ITEM_TYPES[weapon])add("p","qo-intro","อาวุธฝึก: "+ITEM_TYPES[weapon]!.name+" · สวมให้เมื่อเปลี่ยนอาชีพ ของเดิมคืนกระเป๋า หากถอดแล้วให้สวมก่อนฝึก",body);
 if(v.reward)add("p","qo-current","รางวัลฝึก: "+v.reward.baseExp+" EXP · "+v.reward.jobExp+" Job EXP · "+v.reward.coins+" เหรียญ · "+v.reward.items.map(it=>(ITEM_TYPES[it.itemTypeId]?.name??it.itemTypeId)+" "+it.qty).join(" · "),body);
 const foot=add("footer","qo-foot","");const later=add("button","qo-later","ไว้ก่อน",foot)as HTMLButtonElement;later.onclick=()=>this.close();const action=v.status==="available"?"accept":v.status==="ready"&&v.canChange?"change":v.status==="training-available"?"accept-training":v.status==="training-ready"?"submit-training":undefined;if(action){const labels={accept:"รับเควสสอบ",change:"ยืนยันเปลี่ยนเป็น "+selected.name,"accept-training":"รับเควสฝึก","submit-training":"ส่งเควสฝึกและรับรางวัล"};const b=add("button","qo-accept",this.pending?"กำลังบันทึก…":labels[action],foot)as HTMLButtonElement;b.dataset.primary="";b.disabled=!!this.pending;b.onclick=()=>this.act(action);}
 if(focus)p.querySelector<HTMLButtonElement>('[data-job="'+focus+'"]')?.focus();
 }
}
