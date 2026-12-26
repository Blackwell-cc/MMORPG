import { MAGE_SKILL_BOOK, MAGE_SKILLS, type MageSkill } from "@upclass/shared/data/mage-skills.ts";
import { elementSpell, FLAME_PILLAR, pillarPercent, trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import elementIcons from "../art/world/mage-elements.webp?url";
import baseIcons from "../../../../previews/mage-541-bas/spell-art.png?url";
import upgradeIcons from "../../../../previews/mage-541-bas/upgrade-icons.png?url";
import finalIcons from "../../../../previews/mage-541-bas/tier-3-icons.png?url";
import supportIcons from "../../../../previews/mage-541-bas/support-icons.png?url";
import { d2Fit } from "../art/ui/v86-art.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "../ui/skill-frame.ts";
import { ensureStyle } from "../ui/skill-window.ts";
import { ensureStyle as ensureD2Style, place } from "../ui/shop-d2.ts";
import { el } from "../ui/town-panels.ts";
import { SkillResetButton } from "../ui/skill-reset.ts";
import type { ResetState } from "../logic/skill-reset.ts";
import { TH } from "../logic/text-th.ts";
import "./mage-skill-board.css";

const elements = [
  ["fire","ไฟ","#ae4920","♨"], ["ice","น้ำแข็ง","#196a97","❄"],
  ["lightning","สายฟ้า","#5c55a5","ϟ"], ["earth","ดิน","#8d5a2e","◆"],
  ["spirit","วิญญาณ","#8d4c9c","✦"],
] as const;
const kindLabels = {active:"กดใช้",buff:"บัฟ",passive:"ติดตัว"};
const supportCells: Readonly<Record<string,number>> = {shield:0,haste:1,power:2,slow:3,reveal:4};
const classOneY = [40,141,242,343,444];
type Point = {x:number;y:number};

const elementIconsById = ["mage541.ice.1","mage541.ice.2","mage541.lightning.1","mage541.lightning.2"];

export function mageSkillSprite(id:string) {
  if(!MAGE_SKILL_BOOK.has(id)) return;
  const icon=elementIconsById.indexOf(id);
  if(icon>=0) return {src:elementIcons,columns:2,rows:2,cell:icon};
  const [,element,stage]=id.split(".");
  let cell=elements.findIndex(e=>e[0]===element);
  if (cell<0 && element!=="mana" && element!=="mastery") {
    const supportCell=supportCells[element ?? ""];
    if(supportCell === undefined) return;
    return {src:supportIcons,columns:3,cell:supportCell,rows:2};
  }
  const second=stage==="2" || element==="mana" || element==="mastery";
  const third=stage==="3";
  if(stage==="advanced") cell+=5;
  if(element==="mana" || element==="mastery") cell=element==="mana" ? 5 : 6;
  return {src:third ? finalIcons : second ? upgradeIcons : baseIcons,cell,columns:3,rows:third ? 2 : 3};
}

export function applyMageSprite(art:HTMLElement,sprite:NonNullable<ReturnType<typeof mageSkillSprite>>) {
  const {src,columns,rows,cell}=sprite;
  art.style.backgroundImage="url("+src+")";
  art.style.backgroundSize=(columns*100)+"% "+(rows*100)+"%";
  art.style.backgroundPosition=(cell%columns*100/(columns-1))+"% "+(Math.floor(cell/columns)*100/(rows-1))+"%";
}

function paintIcon(parent:HTMLElement,skill:MageSkill) {
  const sprite=mageSkillSprite(skill.id);
  if(!sprite) return;
  const art=el("span","skw-node-ico mage-art",parent);
  art.setAttribute("aria-hidden","true");
  applyMageSprite(art,sprite);
}

function describe(skill:MageSkill,rank:number): string {
  if (rank<1) return "ยังไม่ได้เรียน";
  if (skill.id===FLAME_PILLAR) return pillarPercent(rank)+"% MATK × 3";
  if (skill.id==="mage541.mana") return `มานาสูงสุด +${rank*2} · ฟื้นเพิ่ม ${(rank*.4).toFixed(1)} MP/วิ`;
  if (skill.id==="mage541.mastery") return `ความแรงเวท +${rank}%`;
  if (skill.id==="mage541.shield") return `แบ่งความเสียหาย ${15+rank*2}% ให้มานา`;
  if (skill.id==="mage541.haste") return `ลดเวลาร่ายและคูลดาวน์ ${5+rank*2}%`;
  if (skill.id==="mage541.power") return `ความแรงเวท +${rank*2}% ชั่วคราว`;
  if (skill.id==="mage541.slow") return "ลดความเร็วศัตรูเป็นระลอก";
  if (skill.id==="mage541.reveal") return "เปิดเผยมอนที่ซ่อนในระยะ";
  const spell=trialMageAttack(skill.id,rank);
  if (!spell) return "—";
  if(elementSpell(skill.id)) return spell.move.beats.map(b=>Math.round(b.damage*10)+"%").join(" + ")+" MATK";
  const damage=spell.move.beats[0]?.damage ?? 0;
  return `${damage} พลังเวทพื้นฐาน${spell.move.beats.length>1 ? ` × ${spell.move.beats.length} ระลอก` : ""}`;
}

export function mage541Picker(options:{
  cast:(id:string)=>string;
  beginSkillDrag?:(id:string,event:PointerEvent)=>void;
  learn:(ranks:Record<string,number>)=>boolean;
  close:()=>void;
  selected:string;
  ranks:Readonly<Record<string,number>>;
  points:number;
  /** (G4.8) รีเซ็ตต้องใช้ตั๋ว (growth.skillResetNeedsTicket) */
  needsTicket:boolean;
  /** (G4.8) ปุ่มรีเซ็ตแต้มที่หัวหน้าต่าง (แทน "ดูแผน" และปุ่ม "รีแต้ม" เดิมของเซิร์ฟเวอร์ทดสอบ) */
  resetSkills:()=>boolean;
  resetInfo:()=>Omit<ResetState,"refund"|"needsTicket">;
  /** (G5.92) ร่ายจากหน้าต่างได้ไหม · ในเมือง = false: ลงแต้มและลากไปแถบลัดได้ แต่ไม่มีปุ่มร่ายเวท */
  canCast?:boolean;
}) {
  ensureD2Style();
  ensureStyle();
  const panel=el("div","d2 skw mage-skill-root",document.body);
  const stage=el("div","d2-stage",panel);
  const ui=createSkillFrame(stage,"ผังสกิลเมจ","Mage · คลาส 1",options.close);
  ui.frame.classList.add("mage-skill-frame");
  const classOne=el("button","skw-nav d2-abs",ui.head);
  classOne.type="button";
  classOne.textContent="คลาส 1";
  place(classOne,438,12,100,40);
  ui.career.textContent="คลาส 2";
  const nodes=el("div","mage-nodes",ui.board);
  const cast=el("button","skw-nav d2-abs mage-cast",ui.dt.status.parentElement!);
  cast.type="button";
  place(cast,21,435,138,28);
  cast.textContent="ร่ายเวท";
  cast.hidden=options.canCast===false;
  place(ui.dt.status,166,435,280,28);
  place(ui.dt.line,88,16,92,22);
  place(ui.dt.kind,182,16,53,22);
  place(ui.dt.name,88,40,228,38);
  place(ui.dt.effect,21,78,426,37);
  ui.note.textContent="ใช้แต้มเมื่อกดยืนยันอัปสกิล";

  let ranks=options.ranks, points=options.points, needsTicket=options.needsTicket, plan:Record<string,number>={};
  let selected=MAGE_SKILL_BOOK.get(options.selected) ?? MAGE_SKILLS[0]!;
  let page=selected.page, pending=false;
  let status="";
  const base=(s:MageSkill)=>ranks[s.id] ?? s.startRank;
  const level=(s:MageSkill)=>plan[s.id] ?? base(s);
  const spent=()=>Object.entries(plan).reduce((n,[id,rank])=>n+rank-base(MAGE_SKILL_BOOK.get(id)!),0);
  const parent=(s:MageSkill)=>s.needs ? MAGE_SKILL_BOOK.get(s.needs.skillId) : undefined;
  const unlocked=(s:MageSkill)=> {
    const need=parent(s);
    return !need || level(need)>=(s.needs?.rank ?? 0);
  };
  const showResult=(message:string)=>{status=message;ui.dt.status.textContent=message;};
  function choose(s:MageSkill,focus=false){
    selected=s;
    status="";
    render();
    if(focus) nodes.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }
  function switchPage(next:1|2){
    page=next;
    choose(MAGE_SKILLS.find(s=>s.page===next)!);
  }
  function heading(text:string,tone:string,x:number,y:number) {
    const tag=el("div","skw-line d2-abs mage-branch",nodes);
    place(tag,x,y,102,24);
    tag.style.color=tone;
    tag.textContent=text;
  }
  function add(s:MageSkill,{x,y}:Point,ghost=false) {
    const node=createSkillNode(nodes,s.id,s.name,s.kind,x,y);
    const state=level(s)>0 ? "learned" : unlocked(s) && spent()<points ? "ready" : "locked";
    node.btn.dataset.state=state;
    node.btn.setAttribute("aria-pressed",String(!ghost && s===selected));
    node.btn.classList.toggle("selected",!ghost && s===selected);
    node.btn.classList.toggle("planned",level(s)>base(s));
    node.lv.textContent=`${level(s)}/${s.maxRank}`;
    node.btn.setAttribute("aria-label",`${s.name} · Lv. ${level(s)} / ${s.maxRank}`);
    paintIcon(node.btn,s);
    const element=elements.find(entry=>s.id.split(".")[1]===entry[0]);
    const badge=el("span","mage-element",node.btn);
    badge.style.background=element?.[2] ?? "#8d5a2e";
    badge.textContent=element?.[3] ?? "✦";
    if(!ghost && base(s)>0 && s.kind!=="passive") {
      node.btn.addEventListener("pointerdown",event=>options.beginSkillDrag?.(s.id,event));
    }
    node.btn.onclick=ghost ? ()=>{page=1;choose(s,true);} : ()=>choose(s,true);
    if(ghost) node.btn.title="ไปดูสกิลต้นทางในคลาส 1";
  }
  function renderBoard() {
    nodes.replaceChildren();
    ui.links.replaceChildren();
    if(page===1) {
      elements.forEach(([element,label,tone],index)=>{
        const y=classOneY[index]!;
        const row=[1,2,3].map(stage=>MAGE_SKILL_BOOK.get(`mage541.${element}.${stage}`)!);
        const coords=[{x:158,y},{x:323,y},{x:488,y}];
        heading(label,tone,23,y-13);
        row.forEach((s,i)=>{
          add(s,coords[i]!);
          if(i>0) drawSkillLink(ui.links,coords[i-1]!,coords[i]!,tone,s.id,`Lv. ${s.needs!.rank}`,unlocked(s));
        });
      });
      heading("สกิลติดตัว","#855824",587,18);
      add(MAGE_SKILL_BOOK.get("mage541.mana")!,{x:643,y:141});
      add(MAGE_SKILL_BOOK.get("mage541.mastery")!,{x:643,y:343});
    } else {
      elements.slice(0,4).forEach(([element,label,tone],index)=>{
        const y=66+index*123;
        const source=MAGE_SKILL_BOOK.get(`mage541.${element}.1`)!;
        const advanced=MAGE_SKILL_BOOK.get(`mage541.${element}.advanced`)!;
        const a={x:147,y}, b={x:346,y};
        heading(label,tone,23,y-14);
        add(source,a,true);
        add(advanced,b);
        drawSkillLink(ui.links,a,b,tone,advanced.id,"คลาส 1 Lv. 5",unlocked(advanced),{group:true});
      });
      heading("สกิลสนับสนุน","#855824",520,18);
      ["shield","haste","power","slow","reveal"].forEach((id,i)=>
        add(MAGE_SKILL_BOOK.get(`mage541.${id}`)!,{x:i===4 ? 587 : i%2 ? 663 : 513,y:92+Math.floor(i/2)*145}));
    }
  }
  function renderDetail() {
    const s=selected,r=level(s),next=Math.min(r+1,s.maxRank);
    const spell=trialMageAttack(s.id,Math.max(r,1));
    const {dt}=ui;
    dt.ico.replaceChildren();
    dt.ico.dataset.state="learned";
    paintIcon(dt.ico,s);
    dt.kind.className=`skw-tag d2-abs ${s.kind}`;
    dt.kind.textContent=kindLabels[s.kind];
    dt.line.textContent=elements.find(e=>s.id.split(".")[1]===e[0])?.[1] ?? "สกิลร่วม";
    dt.name.textContent=s.name;
    dt.lv.textContent=`Lv. ${r} / ${s.maxRank}`;
    dt.pips.replaceChildren(...Array.from({length:s.maxRank},(_,i)=>el("i",i<r?"on":"")));
    dt.effect.textContent=s.detail.split(" · ")[0] ?? s.detail;
    dt.mana.textContent=spell ? `${spell.mp} MP` : "—";
    dt.cooldown.textContent=spell ? `${spell.move.cooldownMs/1000} วินาที` : "—";
    dt.cast.textContent=spell ? `${spell.move.beats[0]!.atMs/1000} วินาที` : "—";
    ui.levels.replaceChildren();
    el("strong","skw-level-head",ui.levels).textContent="ผลตามระดับ";
    const compare=el("div","mage-compare",ui.levels);
    el("span","",compare).textContent=`ปัจจุบัน · Lv. ${r}\n${describe(s,r)}`;
    el("b","",compare).textContent="→";
    el("span","",compare).textContent=`ถัดไป · Lv. ${next}\n${describe(s,next)}`;
    el("strong","skw-level-head",ui.levels).textContent="ระดับสำคัญ";
    el("div","mage-milestones",ui.levels).textContent=s.detail.split(" · ").slice(1).join("\n") ||
      `Lv. ${s.maxRank} · ${describe(s,s.maxRank)}`;
    dt.chain.replaceChildren();
    const need=parent(s);
    const requirement=el("span",`mage-requirement ${unlocked(s)?"met":""}`,dt.chain);
    requirement.textContent=need ? `${unlocked(s)?"✓":"🔒"} ${need.name} Lv. ${s.needs!.rank} · มี Lv. ${level(need)}` :
      // (G5.92) ทุกท่าเริ่มที่ 0 ไม่มีระดับฟรี
      "✓ ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย";
    dt.btnMain.textContent=r>=s.maxRank?"ระดับสูงสุด":!unlocked(s)?"ยังไม่ครบเงื่อนไข":spent()>=points?"แต้มสกิลหมด":`+ วางแต้ม Lv. ${next}`;
    dt.btnCost.textContent="ใช้ 1 แต้ม";
    dt.btn.disabled=pending || r>=s.maxRank || !unlocked(s) || spent()>=points;
    ui.minus.disabled=pending || r<=base(s) || MAGE_SKILLS.some(other=>other.needs?.skillId===s.id && level(other)>0 && r<=other.needs.rank);
    cast.disabled=base(s)<1 || s.kind==="passive";
    dt.status.textContent=status;
  }
  function render() {
    ui.head.querySelector(".skw-sub")!.textContent=`Mage · คลาส ${page}`;
    classOne.setAttribute("aria-pressed",String(page===1));
    ui.career.setAttribute("aria-pressed",String(page===2));
    ui.points.textContent=`แต้มสกิลคงเหลือ ${points-spent()}`;
    resetPoints.render();
    ui.changes.replaceChildren(...Object.entries(plan).map(([id,r])=>{
      const row=el("div","mage-plan-row");
      row.textContent=`${MAGE_SKILL_BOOK.get(id)!.name} · Lv. ${r}`;
      return row;
    }));
    ui.reset.disabled=pending || !spent();
    ui.confirm.disabled=pending || !spent();
    ui.confirm.textContent=pending?"กำลังบันทึก…":spent()?`ยืนยันอัปสกิล · ${Object.keys(plan).length} สกิล · ${spent()} แต้ม`:"ยืนยันอัปสกิล";
    renderBoard();
    renderDetail();
  }
  classOne.onclick=()=>switchPage(1);
  ui.career.onclick=()=>switchPage(2);
  ui.dt.btn.onclick=()=>{plan[selected.id]=level(selected)+1;render();};
  ui.minus.onclick=()=>{
    const rank=level(selected)-1;
    if(rank===base(selected)) delete plan[selected.id];
    else plan[selected.id]=rank;
    render();
  };
  ui.reset.onclick=()=>{plan={};render();};
  // (G4.8) แต้มที่ได้คืน = ระดับที่เกินระดับเริ่มต้นของทุกสกิล Mage · ฟรีหรือใช้ตั๋วตามเซิร์ฟเวอร์
  const resetPoints=new SkillResetButton(ui.summary,ui.frame,{
    state:()=>{
      const info=options.resetInfo();
      const refund=MAGE_SKILLS.reduce((n,sk)=>n+Math.max(0,base(sk)-sk.startRank),0);
      return {...info,refund,needsTicket,pending:info.pending||pending};
    },
    send:()=>{const sent=options.resetSkills();if(sent){status=TH.skills.resetPoints.sending;render();}return sent;},
  });
  ui.confirm.onclick=()=>{if(options.learn({...plan})){pending=true;render();}};
  cast.onclick=()=>showResult(options.cast(selected.id));
  const layout=()=>{
    const {scale,x,y}=d2Fit(window.innerWidth,window.innerHeight);
    stage.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
  };
  window.addEventListener("resize",layout);
  panel.addEventListener("pointerdown",e=>e.stopPropagation());
  panel.addEventListener("keydown",e=>{
    if(e.code==="Escape"){e.stopPropagation();if(!resetPoints.dismiss())options.close();}
  });
  layout();
  render();
  return {panel,showResult,
    destroy(){window.removeEventListener("resize",layout);panel.remove();},
    outcome(ok:boolean,message:string) {
      if(!pending) return;
      pending=false;
      if(ok) plan={};
      status=message;
      render();
    },
    /** (G4.8) ผลรีเซ็ตแต้ม (ข้อมูลใหม่มาทาง setGrowth) */
    resetOutcome(message:string){
      status=message;
      render();
    },
    setGrowth(next:Readonly<Record<string,number>>,available:number,ticket:boolean){
      const changedTicket=needsTicket!==ticket;
      needsTicket=ticket;
      if(!changedTicket && available===points && Object.keys(next).length===Object.keys(ranks).length &&
        Object.keys(next).every(key=>next[key]===ranks[key])) return;
      ranks=next;
      points=available;
      for(const id of Object.keys(plan)) if(plan[id]!<=base(MAGE_SKILL_BOOK.get(id)!)) delete plan[id];
      if(spent()>points) plan={};
      render();
    },
  };
}
