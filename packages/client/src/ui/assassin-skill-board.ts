import { poolTickPercent, volleyPercent, GUST, GUST_MOVE, gustPercent, DAGGERS, KNIFE_MOVES, TRIAL_POINTS } from "@upclass/shared/data/assassin.ts";
import { ASSASSIN_SKILL_BOOK } from "@upclass/shared/data/assassin.ts";
import type { GrowthView } from "../view/renderer.ts";
import type { ArcherResetDeps } from "./archer-skill-board.ts";
import { SkillResetButton } from "./skill-reset.ts";
import "./assassin-skill-board.css";
import { skillManaText } from "../logic/skill-mana.ts";
import { TH } from "../logic/text-th.ts";
import { place } from "./shop-d2.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "./skill-frame.ts";
import { startPicture } from "../art/ui/board-picture.ts";
import "./archer-skill-board.css";
const atlas=new URL("../../../../previews/assassin-skill-board/icons-v2.png",import.meta.url).href;
type Id = "gust"|"spin"|"step"|"storm"|"venom"|"mist"|"deep"|"maze"|"lunge"|"cross"|"mark"|"night"|"instinct"|"critical"|"breath";
type Kind = "active" | "buff" | "passive" | "ultimate";
type Element = "wind" | "poison" | "dark" | "shared";
type Skill = {
  id: Id; name: string; kind: Kind; element: Element; index: number;
  max: number; cd: number; mp: number; effect: string; value: (rank: number) => string;
};
const damage = (base:number, step:number) => (r:number) => `รวม ${base + (r-1)*step}% ต่อเป้า`;
const ranks = (values:number[], suffix:string) => (r:number) => `${values[r-1]}${suffix}`;
const skill = (id:Id,name:string,kind:Kind,element:Element,index:number,max:number,cd:number,mp:number,effect:string,value:Skill["value"]): Skill => ({
  id,name,kind,element,index,max,cd,mp,effect,value
});
const skills: Skill[] = [
  skill("gust",GUST.name,"active","wind",0,GUST.maxRank,GUST_MOVE.cooldownMs/1000,GUST.mpCost,"ฟัน 2 ครั้ง ส่งคมลมทะลุแนวไกล 310 หน่วย สูงสุด 3 ตัว",r=>`รวม ${gustPercent(r)}% ต่อเป้า`),
  skill("spin","คมวายุวน","active","wind",1,10,3,10,"หมุนฟันรอบตัว 2 รอบ โดนสูงสุด 5 ตัว",damage(150,8)),
  skill("step","ก้าววายุ","buff","wind",2,5,30,10,"เพิ่มความเร็วโจมตีและเคลื่อนที่ นาน 12 วินาที",r=>`โจมตี / เดิน +${[5,6,7,8,10][r-1]}%`),
  skill("storm","พายุมีด","ultimate","wind",3,5,12,18,"สร้างพายุคมมีดรอบตัว โดนสูงสุด 6 ตัว",ranks([300,325,350,375,400],"% ต่อเป้า")),
  skill("venom","คมพิษคราม","active","poison",5,10,2,7,"ฟันกว้างแนวราบ ฝังพิษ 3 วินาที สูงสุด 3 ตัว · โจมตีซ้ำต่อเวลาพิษ",r=>`ฟัน ${95+(r-1)*5}% + พิษ ${15+r-1}%/วิ ×3`),
  skill("mist","ละอองพิษ","active","poison",6,10,3,11,"โยนขวดตามเมาส์หรือเป้าล็อก แอ่งอยู่ 4 วิ โดน 5 ตัวพร้อมกัน ติดพิษตามคมพิษคราม",r=>"พื้น "+poolTickPercent(r)+"%/วิ ×4 + พิษ 3 วิ"),
  skill("deep","พิษฝังลึก","passive","poison",7,5,0,0,"เพิ่มดาเมจพิษที่ทำตามเวลาของสายพิษ",r=>`ดาเมจพิษ +${[8,12,16,20,24][r-1]}%`),
  skill("maze","วงกตพิษ","ultimate","poison",8,5,10,18,"ขว้างมีด 5 เล่มใส่เป้าเดียว ต่อเวลาพิษตามคมพิษคราม",r=>"รวม "+volleyPercent(r)+"% + พิษ 3 วิ"),
  skill("lunge","เงาลอบเชือด","active","dark",10,10,2,7,"วาร์ปหลังเป้าฟัน 1 ครั้ง ทิ้งรอยเงา 4 วิ · โดนอีก 2 ตัวใกล้เคียง",r=>`เป้าหลัก ${110+(r-1)*5}% · รอบข้าง 50%`),
  skill("cross","คมเงาไขว้","active","dark",11,10,2.5,11,"ฟันไขว้สูงสุด 4 ตัว · ทำลายรอยเงาเพิ่มดาเมจเป้าหลัก 20%",damage(140,8)),
  skill("mark","รอยสังหาร","passive","dark",12,5,0,0,"คมเงาไขว้ที่ใช้รอยเงาได้รับโบนัสเพิ่ม",r=>`โบนัสคอมโบรวม ${[25,27,30,32,35][r-1]}%`),
  skill("night","ราตรีไร้เสียง","ultimate","dark",13,5,12,20,"ฟันรอบตัว 5 ครั้ง ปิดท้ายด้วยคมยักษ์ · สูงสุด 4 ตัว",ranks([320,345,370,395,420],"% ต่อเป้า")),
  skill("instinct","สัญชาตญาณนักฆ่า","passive","shared",4,5,0,0,"ฝึกจังหวะเข้าประชิดและชักมีดคู่ · เพิ่ม AGI",r=>`AGI +${r}`),
  skill("critical","คมสังหาร","passive","shared",9,5,0,0,"เพิ่มโอกาสคริติคอลของคอมโบมีดคู่และสกิล Assassin",r=>`คริติคอล +${r+1}%`),
  skill("breath","ลมหายใจนักฆ่า","passive","shared",14,5,0,0,"สังหารมอนด้วยสกิล Assassin แล้วฟื้น MP · นับช่วงพักต่อผู้เล่น",r=>`คืน ${[1,2,2,3,3][r-1]} MP / ${[5,5,4,4,3][r-1]} วิ`)
];
const byId = Object.fromEntries(skills.map(s=>[s.id,s])) as Record<Id,Skill>;
const paths = [
  { label:"วายุ", tone:"#197d90", ids:["gust","spin","step","storm"] },
  { label:"เขี้ยวพิษ", tone:"#25784b", ids:["venom","mist","deep","maze"] },
  { label:"เงาทมิฬ", tone:"#814e85", ids:["lunge","cross","mark","night"] },
] as const;
const shared=["instinct","critical","breath"] as const;
const baseIds=paths.map(p=>p.ids[0]!), areaIds=paths.map(p=>p.ids[1]!), supportIds=paths.map(p=>p.ids[2]!);
type Plan = Record<Id,number>;
const empty=():Plan=>Object.fromEntries(skills.map(s=>[s.id,0])) as Plan;
type Live = {
 openCareer: () => void;
 learn: (ranks: Record<string,number>) => boolean;
 drag: (id:string,e:PointerEvent) => void;
 /** (G4.41) ปุ่มรีเซ็ตแต้มแทน "ดูแผน" เหมือนทุกอาชีพ */
 reset: ArcherResetDeps;
};
export function createAssassinBoard(stage:HTMLElement, close:()=>void, live?:Live) {
let learned=empty(), pending=false, needsTicket=false;
let plan=empty();
let budget=57;
const example:Plan={...empty(),gust:3,spin:3,step:2,storm:1,venom:3,mist:1,deep:1,maze:1,lunge:3,cross:1,mark:1,night:1,instinct:3,critical:1,breath:1};
if (!live) plan={...example};
let current:Id="gust";
type Gate={ids:Id[], label:string, text:string, met:boolean};
function gates(id:Id,p:Plan):Gate[] {
  const one=(ids:Id[],rank:number,label:string,text:string):Gate=>({ids,label,text,met:ids.some(k=>p[k]>=rank)});
  const specific=(source:Id,lv:number)=>one([source],lv,`Lv. ${lv}`,`${byId[source].name} Lv.${lv}`);
  // The standalone design preview keeps its original thresholds. The live tree follows G5-c78.
  if(live) {
    for(const {ids:[base,area,support,last]} of paths){
      if(id===area || id===support) return [specific(base,5)];
      if(id===last) return [specific(area,5),specific(support,5)];
    }
    const main=one(baseIds,5,"ท่าหลัก Lv.5","ท่าหลักใดก็ได้ Lv.5");
    if(id==="instinct") return [main];
    if(id==="critical") return [specific("instinct",5),main];
    if(id==="breath") return [one(areaIds,5,"ท่าหมู่ Lv.5","ท่าหมู่ใดก็ได้ Lv.5"),one(supportIds,5,"เสริม Lv.5","บัฟ/พาสซีฟธาตุใดก็ได้ Lv.5")];
    return [];
  }
  for (const {ids:[base,area,support,last]} of paths) {
    if(id===area) return [specific(base,2)];
    if(id===support) return [specific(base,3)];
    if(id===last) return [specific(area,1),specific(support,1)];
  }
  if(id==="instinct") return [one(baseIds,2,"ท่าหลัก Lv.2","ท่าหลักใดก็ได้ Lv.2")];
  if(id==="critical") return [specific("instinct",3),
    {ids:baseIds,label:"หลัก 5 หรือ 3+3",text:"ท่าหลัก 1 สาย Lv.5 หรือ 2 สาย Lv.3",met:baseIds.some(k=>p[k]>=5)||baseIds.filter(k=>p[k]>=3).length>=2}];
  if(id==="breath") return [one(areaIds,3,"ท่าหมู่ Lv.3","ท่าหมู่ใดก็ได้ Lv.3"),one(supportIds,2,"เสริม Lv.2","บัฟ/พาสซีฟธาตุใดก็ได้ Lv.2")];
  return [];
}
const sum=(p:Plan)=>skills.reduce((n,s)=>n+p[s.id],0);
const allowed=(id:Id,p:Plan)=>gates(id,p).every(g=>g.met);
const allValid=(p:Plan)=>skills.every(s=>!p[s.id]||allowed(s.id,p));
function block(delta:number) {

  if(pending) return TH.skills.sending;
  if(live && delta<0 && plan[current]<=learned[current]) return "ยืนยันแล้ว";
  if(delta===1){
    if(plan[current]>=byId[current].max)return TH.skills.block.max!;
    if(!allowed(current,plan))return "ยังไม่ครบเงื่อนไข";
    if(sum(plan)>=budget)return TH.skills.noPoints;
  } else {
    if(!plan[current])return "ยังไม่ได้เรียน";
    if(!allValid({...plan,[current]:plan[current]-1}))return "ต้องคืนแต้มสกิลที่ต่อจากท่านี้ก่อน";
  }
  return "";
}
const make=(tag:string,cls:string,parent:HTMLElement,text?:string)=>{
  const n=document.createElement(tag);n.className=cls;parent.append(n);if(text)n.textContent=text;return n;
};
const kinds:Record<Kind,string>={active:"กดใช้",buff:"บัฟ",passive:"ติดตัว",ultimate:"ท่าใหญ่"};
const elementNames:Record<Element,string>={wind:"ธาตุลม",poison:"ธาตุพิษ",dark:"ธาตุความมืด",shared:"ทุกธาตุ"};
const marks:Record<Element,string>={
 wind:'<path d="M3 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M5 17h4a2 2 0 1 1-2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
 poison:'<path fill="currentColor" d="M12 1C9 6 4 11 4 16a8 8 0 0 0 16 0c0-5-5-10-8-15Z"/><path d="m9 13 6 6m0-6-6 6" stroke="#285b32" stroke-width="2" stroke-linecap="round"/>',
 dark:'<path fill="currentColor" d="M19 2a10 10 0 1 0 3 15A9 9 0 0 1 19 2Z"/><path fill="currentColor" d="m18 5 2 4 4 2-4 1-2 4-1-4-4-1 4-2Z"/>',
 shared:'<path fill="currentColor" fill-rule="evenodd" d="m12 0 4 8 7 4-7 4-4 8-4-8-7-4 7-4Zm0 7-4 5 4 5 4-5Z"/>'
};
function icon(target:HTMLElement,id:Id,badge=false){
  const s=byId[id], a=make("span","skw-node-ico as-art",target);
  a.style.backgroundImage=`url("${atlas}")`;
  a.style.backgroundSize="500% 300%";
  a.style.backgroundPosition=`${s.index%5*25}% ${Math.floor(s.index/5)*50}%`;
  if(badge){
    const m=make("span","as-element",target);m.dataset.element=s.element;m.title=elementNames[s.element];
    m.innerHTML=`<svg viewBox="0 0 24 24">${marks[s.element]}</svg>`;
    m.setAttribute("aria-hidden","true");
  }
}
const ui=createSkillFrame(stage,"ผังสกิลนักฆ่า","Assassin · คลาส 1",close);
ui.frame.classList.add("as-frame","assassin-board");
ui.career.textContent="เส้นทางอาชีพ ›";
ui.career.disabled=!live;
const fill = document.createElement("button");
if(live) {
 const entry=document.createElement('button');
 entry.type='button';
 entry.className='arc-path-entry';
 entry.textContent='ดูสกิลคลาส 2  ›';
 entry.setAttribute('aria-haspopup','dialog');
 ui.legend.append(entry);
 const legendNote=ui.legend.querySelector<HTMLElement>('.skw-legend-note');
 if(legendNote)legendNote.hidden=true;
 entry.onclick=async()=>{
   ui.planPanel.hidden=true;
   const { show }=await import('./assassin-ii.ts');
   if(entry.isConnected&&!ui.frame.hidden)show(entry);
 };
 ui.career.onclick=()=>{
   ui.planPanel.hidden=true;
   live.openCareer();
 };
 fill.type="button";
 fill.className="skw-nav d2-abs";
 fill.textContent="จัดเต็มผัง";
 fill.title="ทดสอบทุกสกิล · กดยืนยันอีกครั้งเพื่อบันทึก";
 place(ui.sub,272,14,155,36);
 place(fill,430,12,106,40);
 ui.head.append(fill);
 fill.onclick=()=>{
   if(pending || budget<TRIAL_POINTS)return;
   for(const s of skills) plan[s.id]=s.max;
   feedback="จัดเต็มผังแล้ว · กดยืนยันอัปสกิลเพื่อบันทึก";
   render();
 };
}
ui.dt.facts.hidden=true;
const resetPoints=live && new SkillResetButton(ui.summary,ui.frame,{
 state:()=>{
  const info=live.reset.info();
  const refund=skills.reduce((n,s)=>n+Math.max(0,learned[s.id]-(ASSASSIN_SKILL_BOOK.get(DAGGERS[s.id].id)?.startRank??0)),0);
  return {...info,refund,needsTicket,pending:info.pending||pending};
 },
 send:()=>live.reset.send(),
 go:()=>live.reset.go(),
});

const nodes=new Map<Id,ReturnType<typeof createSkillNode>&{x:number;y:number}>();
const counts:HTMLElement[]=[];
function title(label:string,color:string,x:number,y:number){
 const h=make("div","skw-line d2-abs",ui.board);place(h,x,y-14,170,28);h.style.color=color;
 make("span","skw-line-name",h,label); counts.push(make("span","skw-line-count",h));
}
function node(id:Id,x:number,y:number){
 const s=byId[id], n=createSkillNode(ui.board,id,s.name,s.kind,x,y);
 n.tag.textContent=kinds[s.kind];icon(n.btn,id,true);n.btn.onclick=()=>select(id);
 if(live && KNIFE_MOVES.has(DAGGERS[id].id)) n.btn.onpointerdown=e=>{if(learned[id]>0)live.drag(DAGGERS[id].id,e)};
 nodes.set(id,{...n,x,y});
}
paths.forEach((p,i)=>{
 const y=[81,257,434][i]!, top=[33,214,393][i]!, bottom=[123,302,482][i]!;
 title(p.label,p.tone,30,[32,209,390][i]!);
 node(p.ids[0],89,y);node(p.ids[1],281,top);node(p.ids[2],281,bottom);
 node(p.ids[3],473,y);node(shared[i]!,665,y);
});
title("สกิลร่วม","#855a21",589,32);
function select(id:Id){current=id;feedback="";ui.planPanel.hidden=true;render();}
if(!live){
const selector=make("select","",ui.note) as HTMLSelectElement;
ui.note.textContent="";
ui.note.append("งบแต้มทดลอง ",selector);
for(const n of [9,24,57]){const o=document.createElement("option");o.value=String(n);o.textContent=String(n)+" แต้ม";selector.append(o)}
selector.value=String(budget);
selector.onchange=()=>{budget=Number(selector.value);plan=empty();render()};
const preset=make("button","skw-nav",ui.note,"แผนตัวอย่าง 57 แต้ม") as HTMLButtonElement;
preset.style.cssText="display:block;margin:8px auto 0;padding:4px 12px";
preset.onclick=()=>{budget=57;selector.value="57";plan={...example};render()};
} else ui.note.textContent="วายุสะบั้นจะลงช่องว่างแรกเมื่อเรียนแล้ว";
let feedback="", why="";
ui.minus.onclick=()=>{if(!block(-1)){plan[current]--; feedback="";render()}};
ui.dt.btn.onclick=()=>{if(!block(1)){plan[current]++;feedback="";render()}};
ui.reset.onclick=()=>{if(pending)return;plan={...learned};feedback="ล้างแผนแล้ว";render()};
ui.confirm.onclick=()=>{
 if(live){
   const changes=skills.filter(s=>plan[s.id]>learned[s.id]).map(({id})=>[DAGGERS[id].id,plan[id]]);
   if(!pending && changes.length) pending=live.learn(Object.fromEntries(changes));
   why=pending?"":TH.skills.unsent;
   feedback=why||TH.skills.sending;
   render();return;
 }
 feedback="ตรวจแผนแล้ว · เงื่อนไขครบและแต้มถูกต้อง";render()};
function render(){
 const s=byId[current], rank=plan[current], {dt}=ui;
 ui.points.textContent=`แต้มคงเหลือ ${budget-sum(plan)}`;
 if(resetPoints) resetPoints.render();
 else ui.summary.textContent=`ดูแผน · ${skills.filter(s=>plan[s.id]).length} สกิล · ${sum(plan)} แต้ม ▾`;
 [...paths.map(p=>p.ids),shared].forEach((ids,i)=>counts[i]!.textContent=`${ids.filter(k=>plan[k]).length}/${ids.length}`);
 ui.changes.replaceChildren();
 for(const k of skills.filter(k=>plan[k.id] && (!live || plan[k.id]>learned[k.id]))){
  const b=make("button","skw-change",ui.changes);b.onclick=()=>select(k.id);b.setAttribute("aria-pressed",String(k.id===current));
  icon(b,k.id);make("b","",b,k.name);make("span","",b,`Lv. ${plan[k.id]} / ${k.max}`);
 }
 for(const [id,n] of nodes){
   n.btn.dataset.state=plan[id]?"learned":allowed(id,plan)?"ready":"locked";
   n.btn.classList.toggle("selected",id===current);
   n.btn.setAttribute("aria-pressed",String(id===current));
   n.btn.setAttribute("aria-label",`${byId[id].name} Lv. ${plan[id]} / ${byId[id].max}`);
   n.lv.textContent=plan[id]?`Lv. ${plan[id]}/${byId[id].max}`:allowed(id,plan)?"เรียนได้":"";
 }
 ui.links.replaceChildren();
 for(const p of paths){
   for(const id of p.ids.slice(1)){
     const gs=gates(id,plan);
     for(const g of gs) drawSkillLink(ui.links,nodes.get(g.ids[0]!)!,nodes.get(id)!,p.tone,
      g.ids[0]+">"+id,g.label,g.met,{join:id===p.ids[3],allMet:gs.every(g=>g.met)});
   }
 }
 for(const id of shared){
   const dest=nodes.get(id)!,gs=gates(id,plan);
   gs.forEach((g,i)=>drawSkillLink(ui.links,{x:502,y:dest.y+(gs.length===1?0:i===0?-16:16)},dest,"#956a2c",g.ids.join("|")+">"+id,
     g.ids[0]==="instinct"?"สัญชาตฯ "+g.label:g.label,g.met,{join:true,group:true,allMet:gs.every(g=>g.met)}));
 }
 dt.ico.replaceChildren();dt.ico.dataset.state="learned";icon(dt.ico,current,true);
 dt.line.textContent=elementNames[s.element];
 dt.kind.className="skw-tag d2-abs "+s.kind;dt.kind.textContent=kinds[s.kind];
 dt.name.textContent=s.name;dt.name.style.fontSize=s.name.length>15?"20px":"25px";
 dt.lv.textContent=`Lv. ${rank} / ${s.max}`;dt.pips.replaceChildren();
 for(let i=0;i<s.max;i++)make("i",i<rank?"on":"",dt.pips);
 dt.effect.textContent=s.effect;dt.mana.textContent=skillManaText("assassin."+current,rank)||"ไม่ใช้";
 dt.cooldown.textContent=s.cd?s.cd+" วินาที":"—";
 dt.cast.textContent=s.kind==="passive"?"อัตโนมัติ":s.kind==="buff"?"ทันที":s.kind==="ultimate"?"1–1.3 วิ":"0.5–0.8 วิ";
 ui.levels.replaceChildren();
 const h=make("div","skw-level-head",ui.levels); make("b","",h,"ผลตามระดับ");
 if(s.kind==="active"||s.kind==="ultimate")make("small","",h,"100% = คอมโบปกติ 3 ฮิต");
 const v=make("div","skw-values",ui.levels);
 for(const [r,label,k] of [[rank,"ปัจจุบัน",""],[Math.min(rank+1,s.max),"ถัดไป","next"]] as const){
   const c=make("div","skw-value "+k,v);make("span","",c,`${label} · Lv. ${r}`);make("b","",c,r?s.value(r):"ยังไม่ได้เรียน");
 }
 make("div","skw-level-head",ui.levels,"ระดับสำคัญ");
 const list=make("div","skw-bonus-list",ui.levels);
 for(const r of s.max===10?[5,10]:[3,5]){
  const row=make("div","skw-bonus",list);row.dataset.state=rank>=r?"active":"locked";
  make("i","",row,rank>=r?"✓":"·");make("b","",row,`Lv. ${r}`);make("span","",row,s.value(r));
  make("small","",row,rank>=r?"ถึงแล้ว":r===s.max?"สูงสุด":"เป้าหมาย");
 }
 const gs=gates(current,plan);ui.titleNeeds.textContent=gs.length>1?"เงื่อนไขการเรียน · ต้องครบทั้งสองข้อ":"เงื่อนไขการเรียน";
 dt.chain.replaceChildren();

 if(!gs.length)make("span","skw-chain-item done",dt.chain,"✓ ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย");
 for(const g of gs){
  const row=make("div","skw-chain-item "+(g.met?"done":""),dt.chain);
  const body=make("div","as-rule",row);
  make("b","",body,g.text);
  const choices=make("div","as-choices",body);
  for(const id of g.ids){
    const b=make("button","",choices);b.title=byId[id].name;b.onclick=()=>select(id);
    icon(b,id);make("span","",b,String(plan[id]));
  }
  make("i","",row,g.met?"✓":"");
 }
 dt.status.classList.toggle("failed",!!why && feedback===why);
 dt.status.textContent=feedback||block(1)||(live?"ใช้ 1 แต้มต่อระดับ · ลากสกิลที่เรียนแล้วลงช่องลัดได้":"ทดลองวางแต้ม · ใช้ 1 แต้มต่อระดับ");
 dt.btn.disabled=!!block(1);ui.minus.disabled=!!block(-1);
 // (G15.72) ปุ่มบอกเองว่าเต็มระดับหรือแต้มหมด
 const open=rank<s.max && !(allowed(current,plan) && sum(plan)>=budget);
 dt.btnMain.textContent=rank>=s.max?TH.skills.block.max!:open?`＋ วางแต้ม Lv. ${rank+1}`:TH.skills.noPoints;dt.btnCost.textContent=open?"ใช้ 1 แต้ม":"";
 ui.confirm.disabled=!allValid(plan)||sum(plan)>budget;ui.confirm.textContent="ยืนยันแผนทดลอง";
 if(live){
  const delta=sum(plan)-sum(learned);
  if(!feedback && learned[current] && KNIFE_MOVES.has(DAGGERS[current].id))
    dt.status.textContent="ลากไอคอนลงช่องด้านล่างเพื่อจัดสกิล";
  fill.hidden=budget<TRIAL_POINTS;
  fill.disabled=pending || budget<TRIAL_POINTS || sum(plan)===TRIAL_POINTS;
  ui.confirm.disabled=pending||delta<=0||sum(plan)>budget||!allValid(plan);
  const picked=skills.filter(k=>plan[k.id]>learned[k.id]).length;
  ui.confirm.textContent=pending?TH.skills.sending:delta>0?`ยืนยันอัปสกิล · ${picked} สกิล · ${delta} แต้ม`:"ยืนยันอัปสกิล";
  ui.reset.disabled=pending||delta<=0;
  const move=KNIFE_MOVES.get(DAGGERS[current].id);
  if(move)dt.cast.textContent=move.durationMs/1000+" วิ";
 }
}

ui.frame.querySelectorAll("img").forEach(startPicture);
render();
return {
 frame:ui.frame,
 sync(g?:GrowthView, opening=false){
   const rank=empty();
   for(const {id} of skills)rank[id]=g?.skillRanks?.[DAGGERS[id].id]??0;
   const total=sum(rank)+(g?.skillPoints??0);
   const changed=skills.some(s=>rank[s.id]!==learned[s.id]);
   const ticket=g?.skillResetNeedsTicket===true;
   if(!opening && !changed && total===budget && ticket===needsTicket)return;
   needsTicket=ticket;
   if(changed || (opening&&!pending)) {
     plan={...rank};
     feedback="";
     ui.planPanel.hidden=true;
   }
   learned=rank;
   budget=total;
   render();
 },
 outcome(ok:boolean, text:string=TH.skills.fail){
   if(!pending)return;
   pending=false;
   why=ok?"":text;
   feedback=why||"บันทึกแล้ว · ลากไอคอนลงช่องด้านล่างเพื่อสลับท่า";
   render();
 },
 /** (G4.41) ผลรีเซ็ตมาแล้ว: ปุ่มกลับมากดได้ (ระดับใหม่มาทาง sync) */
 resetOutcome(){render();},
 askReset(){if(resetPoints)resetPoints.askNow();},
 dismissPanel(){
   if(resetPoints && resetPoints.dismiss())return true;
   if(ui.planPanel.hidden)return false;
   ui.planPanel.hidden=true;
   return true;
 },
};
}
