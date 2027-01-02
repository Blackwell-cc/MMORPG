import { getServices } from "../services.ts";
import type { BattlePassAction } from "@upclass/shared/battle-pass.ts";
interface PassClient {sessionId:string;send(type:string,payload:unknown):void}
interface PassRoom {state:{players:{get(sessionId:string):{id:string;hp:number;disconnected:boolean}|undefined}};onMessage(type:string,cb:(client:PassClient,raw:unknown)=>unknown):unknown}
interface PassHooks {frozen(id:string):boolean;busy?(sid:string):unknown;loading?(sid:string):boolean;refreshBag(client:PassClient,id:string):void}
/** (G15.85) Until UPCLASS_BATTLE_PASS_START is set nobody is told about the pass: its button stays locked and its reward table stays private. */
const openPass=()=>{const pass=getServices().battlePass;return pass?.season?pass:undefined;};
export function sendBattlePass(client:Pick<PassClient,"send">,playerId:string):void {const pass=openPass();if(pass)client.send("battlePassState",pass.state(playerId));}
export function attachBattlePassRoom(room:PassRoom,hooks:PassHooks):void {
  const last=new WeakMap<PassClient,number>();
  room.onMessage("battlePassAction",(client,raw)=>{
    const p=room.state.players.get(client.sessionId),pass=openPass();
    if(!p?.id||p.disconnected||!pass||!raw||typeof raw!=="object")return;
    const r=raw as Record<string,unknown>;let action:BattlePassAction;
    if(r.action==="status"||r.action==="claim-all"||r.action==="premium")action={action:r.action};
    else if(r.action==="claim"&&typeof r.level==="number"&&Number.isInteger(r.level)&&r.level>=1&&r.level<=30&&(r.choice===undefined||r.choice==="stat"||r.choice==="skill"))action={action:"claim",level:r.level,choice:r.choice as "stat"|"skill"|undefined};
    else return;
    if(action.action!=="status"&&action.action!=="premium"){
      const now=performance.now();if(now-(last.get(client)??-Infinity)<200||p.hp<=0||hooks.frozen(p.id)||hooks.busy?.(client.sessionId)||hooks.loading?.(client.sessionId)){
        client.send("battlePassState",pass.state(p.id,{status:"unavailable",levels:[]}));return;}
      last.set(client,now);
    }
    try {
      const state=pass.act(p.id,action);client.send("battlePassState",state);
      if(state.result?.levels.length){hooks.refreshBag(client,p.id);if(state.result.status==="mailed"&&getServices().mailbox)client.send("mailboxState",getServices().mailbox!.summary(p.id));}
    }catch(error){console.error("[battle-pass]",error);client.send("battlePassState",pass.state(p.id,{status:"unavailable",levels:[]}));}
  });
}
