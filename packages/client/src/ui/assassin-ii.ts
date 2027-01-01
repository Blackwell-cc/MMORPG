import { paths, type AssassinPath } from "@upclass/shared/data/assassin-ii.ts";
import "./assassin-ii.css";

const atlas = {
  gale: new URL("../art/world/codex/assassin-ii/gale-dancer.png", import.meta.url).href,
  fang: new URL("../art/world/codex/assassin-ii/shadow-fang.png", import.meta.url).href,
};
const sun = new URL("../art/world/codex/assassin-ii/devour-sun.webp", import.meta.url).href;
const kind: Record<string,string> = {active:"โจมตี", buff:"บัฟ", passive:"ติดตัว", ultimate:"ท่าใหญ่"};
const elements: Record<string,string> = {wind:"ลม", poison:"พิษ", dark:"มืด"};
const names = {gale:"Gale Dancer", fang:"Shadow Fang"};
const groups = [[0,1],[2,3],[4,5],[6,7]];

function el<T extends keyof HTMLElementTagNameMap>(parent:HTMLElement,tag:T,css="",text=""){
  const node=document.createElement(tag);
  node.className=css;
  node.textContent=text;
  parent.append(node);
  return node;
}

// No game/room reference: this view can only change its selected card.
export function show(entry:HTMLButtonElement){
  if(document.querySelector("dialog.knife-ii[open]"))return;
  const dialog=el(document.body,"dialog","arc-ii knife-ii");
  dialog.setAttribute("aria-label","สกิลนักฆ่า คลาส 2");
  const close=()=>dialog.close();
  for(const event of ["pointerdown","mousedown","touchstart","wheel","click"]){
    dialog.addEventListener(event,e=>e.stopPropagation(),{passive:true});
  }
  function key(e:KeyboardEvent){
    if(!dialog.open)return;
    if(e.code==="Escape"||e.code==="KeyK"){e.preventDefault();close();}
    else if(!["Enter","Space","Tab"].includes(e.code))e.preventDefault();
    if(e.code!=="Tab")e.stopImmediatePropagation();
  }
  window.addEventListener("keydown",key,true);
  dialog.onclose=()=>{
    window.removeEventListener("keydown",key,true);
    dialog.remove();
    entry.focus({preventScroll:true});
  };
  function render(path:AssassinPath,pick:number){
    const cards=paths[path],s=cards[pick]!;
    const top=dialog.scrollTop;
    dialog.replaceChildren();
    dialog.dataset.path=path;
    const head=el(dialog,"header");
    el(head,"strong","",path==="gale"?"นักระบำวายุ  ·  คลาส 2":"เขี้ยวอำมหิต  ·  คลาส 2");
    for(const p of ["gale","fang"] as const){
      const button=el(head,"button",p===path?"on":"",names[p]);
      button.setAttribute("aria-pressed",String(p===path));
      button.onclick=()=>render(p,0);
    }
    const exit=el(head,"button","exit","✕");
    exit.setAttribute("aria-label","ปิด");
    exit.onclick=close;
    const main=el(dialog,"main"),grid=el(main,"section");
    function icon(parent:HTMLElement,i:number){
      const art=el(parent,"i");
      art.style.backgroundImage='url("'+atlas[path]+'")';
      art.style.backgroundSize="400% 200%";
      art.style.backgroundPosition=(i%4*100/3)+"% "+(i<4?0:100)+"%";
    }
    for(const group of groups){
      const row=el(grid,"div","row");
      for(const index of group){
        const v=cards[index]!;
        const b=el(row,"button",pick===index?"selected":"");
        b.setAttribute("aria-pressed",String(pick===index));
        icon(b,index);
        el(b,"span","",v.name);
        el(b,"small","",kind[v.type]+" · "+v.element.split(" ").map(x=>elements[x]).join(" / "));
        b.onclick=()=>{
          render(path,index);
          if(innerWidth<=700)dialog.querySelector("aside")?.scrollIntoView({block:"nearest"});
        };
      }
    }
    const panel=el(main,"aside");
    const heading=el(panel,"div","knife-title");
    icon(heading,pick);
    const caption=el(heading,"div");
    el(caption,"small","",kind[s.type]+"  ·  ระดับสูงสุด "+s.rank);
    el(caption,"h2","",s.name);
    const portrait=el(heading,"img");
    portrait.src=path==="fang"&&pick===7?sun:"/art/assassin-career/"+(path==="fang"?"shadow-fang":"gale-dancer")+".webp";
    portrait.alt="";
    el(panel,"p","",s.desc);
    el(panel,"b","",s.value);
    if(s.extra)el(panel,"p","knife-extra",(path==="gale"?"ปีกวายุ · ":"")+s.extra);
    el(panel,"p","",(s.cost?s.cost+" MP":"ติดตัว")+(s.cd?"  ·  "+(s.type==="passive"?"เว้นระยะ ":"คูลดาวน์ ")+s.cd+" วิ":""));
    el(panel,"div","requirements","เงื่อนไขตามผังสกิล\n"+s.requirement);
    el(panel,"output","","ยังไม่เปิดให้เรียนหรือใช้งาน");
    const foot=el(dialog,"footer");
    el(foot,"span","","ตัวอย่างสกิลระดับสูงสุด  ·  คลาส 2 ยังล็อกอยู่");
    el(foot,"button","","ปิด").onclick=close;
    dialog.scrollTop=top;
    dialog.querySelector<HTMLButtonElement>(".selected")?.focus({preventScroll:true});
  }
  render("gale",0);
  dialog.showModal();
}
