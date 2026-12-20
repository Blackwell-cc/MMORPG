import {TalkDialog} from "../../packages/client/src/ui/town-panels.ts";
import {openQuestOffer} from "../../packages/client/src/ui/quest-offer.ts";
import {firstHuntOffer} from "../../packages/client/src/logic/quest-offer.ts";
import {clerkDialogue} from "../../packages/client/src/logic/quest-dialogue.ts";
const host=document.querySelector("#host") as HTMLElement;const w=window as any;let talk:TalkDialog|undefined;
w.requests=[];w.showFixture=(state:string)=>{talk?.close();host.replaceChildren();w.requests=[];const ready=state==="submit";
if(state==="journal"||state==="history"){const entry:any={status:state==="history"?"สำเร็จแล้ว":"พร้อมส่ง",action:"กลับไปคุยกับมีนา",offer:firstHuntOffer(false),id:"tutorial",progress:"3 / 3"};openQuestOffer(host,entry.offer,{entry,exit:()=>host.replaceChildren()},()=>host.replaceChildren());return;}
talk=new TalkDialog(host);talk.open("guild-clerk","มีนา",clerkDialogue(ready?"report-guild":"join-guild")!,{label:ready?"ส่งเควส":"รับเควส",offer:firstHuntOffer(ready),onPress:()=>w.requests.push({step:ready?"report-guild":"join-guild"})});w.next=()=>talk?.next();
};w.showFixture(new URLSearchParams(location.search).get("state")||"accept");
