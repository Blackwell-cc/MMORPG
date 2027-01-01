import {dawnKeys,clericCell,apostateKeys,apostateFull} from "@upclass/shared/data/cleric-ii.ts";
import {byId,book,keyOf,spellId} from "@upclass/shared/data/cleric-plan.ts";
import type {LightFx} from "@upclass/shared/data/cleric.ts";
function sprite(el:HTMLElement,id:string) {
  const n=clericCell(id);
  el.style.backgroundImage="url(/dawn-skills.png)";
  el.style.backgroundSize="400% 400%";
  el.style.backgroundPosition=(n%4)*100/3+"% "+Math.floor(n/4)*100/3+"%";
}
export function dawnPanel(stage:HTMLElement,send:(ranks:Record<string,number>)=>boolean,drag:(id:string,e:PointerEvent)=>void) {
  const sub=stage.querySelector<HTMLElement>(".skw-sub")!;
  sub.style.display="none";
  stage.querySelector<HTMLElement>(".cl-select")!.style.display="none";
  const tab=document.createElement("button");
  tab.className="skw-nav d2-abs";
  tab.style.cssText="left:276px;top:12px;width:256px;height:40px";
  sub.parentElement!.append(tab);
  const grid=document.createElement("section");
  grid.style.cssText="position:absolute;inset:66px 6px 6px;z-index:3;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,1fr);gap:10px;padding:14px;background:#f6eace;color:#173b37;border-radius:0 0 14px 14px";
  stage.querySelector(".skw-board")!.parentElement!.append(grid);
  const toggle=(show:boolean)=>{
    grid.style.display=show?"grid":"none";
    tab.textContent=show?"‹  กลับสู่ผัง Cleric":apostateFull?"Apostate · คลาส 2  ›":"Dawn Bishop · คลาส 2  ›";
  };
  tab.onclick=()=>toggle(grid.style.display==="none");
  toggle(true);
  const updates=(apostateFull?apostateKeys:dawnKeys).map(k=>{
    const s=byId[k],id=spellId(k),def=book.get(id)!;
    const card=document.createElement("article");
    card.style.cssText="display:grid;align-items:center;grid-template-columns:82px 1fr 108px;gap:10px;padding:7px 12px;border-radius:12px;background:#fff5df;border:1px solid #c59c59;box-shadow:0 2px 0 #9d753833";
    const art=document.createElement("div");
    art.style.cssText="width:77px;height:77px;border:2px solid #b38844;border-radius:12px";
    sprite(art,id);
    const info=document.createElement("div");
    info.style.cssText="font-size:14px;line-height:1.38;font-weight:600";
    const title=document.createElement("strong"),desc=document.createElement("div"),value=document.createElement("div"),need=document.createElement("div");
    title.style.cssText="font-size:19px;color:"+(s.element==="water"?"#075cad":s.element==="dark"?"#802763":"#925410");
    value.style.color="#0e735d";need.style.cssText="font-size:12px;color:#755a3f";
    desc.textContent=s.effect;
    info.append(title,desc,value,need);
    const plus=document.createElement("button");
    plus.style.cssText="font:inherit;font-size:14px;font-weight:bold;border:1px solid #a36924;border-radius:8px;background:linear-gradient(#fff4ad,#e2ac47);color:#3a280f;padding:9px 3px;cursor:pointer";
    card.append(art,info,plus);grid.append(card);
    return (r:Record<string,number>,left:number)=>{
      const rank=r[id]??0,passive=s.kind==="passive";
      title.textContent=s.name+"  Lv."+rank+"/"+def.maxRank+"  ·  "+(passive?"ติดตัว":s.mp+" MP")+(s.cd?"  "+s.cd+" วิ":"");
      value.textContent=s.value(Math.max(1,rank));
      art.style.cursor=rank&&!passive?"grab":"default";
      art.onpointerdown=e=>{if(rank&&!passive)drag(id,e)};
      const needs=[def.needs,def.alsoNeeds].filter(x=>!!x);
      const any=def.needsAny;
      const name=(id:string)=>byId[keyOf(id)].name;
      const ok=needs.every(g=>(r[g.skillId]??0)>=g.rank)&&(!any||any.skillIds.some(i=>(r[i]??0)>=any.rank));
      need.textContent=(ok?"✓ ":"ต้องมี ")+[...(any?[any.skillIds.map(name).join(" หรือ ")+" Lv."+any.rank]:[]),...needs.map(g=>name(g.skillId)+" Lv."+g.rank)].join(" · ");
      plus.disabled=!ok||rank>=def.maxRank||!left;
      plus.textContent=!ok?"ล็อก":rank===def.maxRank?"เต็มแล้ว":left?"＋ 1 แต้ม":"แต้มหมด";
      plus.title=rank===def.maxRank?"":s.value(rank+1);
      plus.style.opacity=plus.disabled?".58":"1";
      plus.onclick=()=>{if(send({[id]:rank+1}))plus.disabled=true};
    };
  });
  return (r:Record<string,number>,left:number)=>updates.forEach(update=>update(r,left));
}

export function timers(anchor:HTMLElement){
  const active=new Map<string,{node:HTMLElement,end:number}>();
  const row=document.createElement("div");
  row.style.cssText="position:fixed;left:calc(clamp(196px,24.5vw,340px) + 51px);top:3vh;display:flex;gap:4px;z-index:4";
  if(apostateFull){row.style.left="clamp(196px,24.5vw,340px)";document.body.append(row)}
  else anchor.after(row);
  return {
    put(e:Extract<LightFx,{kind:"aid"}>,at:number){
      const key=e.id;
      if(e.bonus==="end"){active.get(key)?.node.remove();active.delete(key);return}
      const node=active.get(key)?.node??document.createElement("div");
      node.style.cssText="width:43px;height:43px;font-weight:800;font-size:15px;text-align:center;color:white;line-height:68px;text-shadow:0 1px 3px #000,0 0 4px #000;background-color:#142e31;border-radius:8px;border:2px solid #efbe57";
      sprite(node,key);
      node.style.boxShadow="inset 0 -15px 7px -3px rgba(15,20,25,.88),0 2px 4px #231711";
      node.style.lineHeight="65px";
      node.title=byId[keyOf(key)].name+" · "+(key==="cleric.sunrise"?"ATK/MATK +"+e.value+"% · "+e.bonus:key==="cleric.pact"?"MATK +"+e.value+"% · "+e.bonus:"โล่คงเหลือ "+e.value+" HP"+(key==="cleric.delirium"?" · ดูดชีวิต +50%":""));
      if(!node.isConnected)row.append(node);
      active.set(key,{node,end:at+e.seconds*1000});
    },
    tick(now:number){
      for(const [k,v] of active){
        if(v.end<=now){v.node.remove();active.delete(k);continue}
        const time=String(Math.ceil((v.end-now)/1000));
        if(v.node.textContent!==time){
          v.node.textContent=time;
          v.node.style.color=Number(time)<=3?"#ffca75":"#ffffef";
        }
      }
    },
    remove:()=>row.remove(),
  };
}
