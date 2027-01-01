import { MAGE_GATE, MAGE_SKILL_BOOK, MAGE_SKILLS, type MageSkill } from "@upclass/shared/data/mage-skills.ts";
import { mageBonus, trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import atlas from "../art/world/mage-class1.webp?url";
import { d2Fit } from "../art/ui/v86-art.ts";
import { createSkillFrame, createSkillNode, drawSkillLink } from "../ui/skill-frame.ts";
import { ensureStyle } from "../ui/skill-window.ts";
import { MageCareer } from "../ui/mage-career.ts";
import type { CareerContext } from "../ui/career-dialog.ts";
import { ensureStyle as ensureD2Style, place } from "../ui/shop-d2.ts";
import { el } from "../ui/town-panels.ts";
import { SkillResetButton } from "../ui/skill-reset.ts";
import { ranksDropped, type ResetState } from "../logic/skill-reset.ts";
import { skillManaText } from "../logic/skill-mana.ts";
import { TH } from "../logic/text-th.ts";
import "./mage-skill-board.css";

const elements = [
  ["fire","ไฟ","#ae4920","♨"], ["ice","น้ำแข็ง","#196a97","❄"],
  ["lightning","สายฟ้า","#5c55a5","ϟ"], ["earth","ดิน","#8d5a2e","◆"],
] as const;
const kindLabels = {active:"กดใช้",buff:"บัฟ",passive:"ติดตัว"};
type Point = {x:number;y:number};

export function mageSkillSprite(id:string) {
  const s=MAGE_SKILL_BOOK.get(id);
  if(s) return {src:atlas,columns:4,rows:5,cell:s.cell};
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
  const value=mageBonus(skill.id,rank);
  if(skill.kind==="passive" && skill.id.endsWith(".passive")) return "ความเสียหาย +"+value+"%";
  if(skill.kind==="passive") return skill.id==="mage541.mana" ? "+"+value+" MP/วิ" :
    (skill.id==="mage541.haste"?"เวลาร่าย":"คูลดาวน์")+" −"+value+"%";
  const spell=trialMageAttack(skill.id,rank)!;
  const powers=spell.move.beats.map(b=>Math.round(b.damage*10)+"%");
  if(powers.length>1 && powers.every(p=>p===powers[0])) return powers[0]+" × "+powers.length+" MATK";
  return powers.join(" + ")+" MATK";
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
  /** (G4.41) พาไปหาครูนาเดีย */
  goReset:()=>void;
  resetInfo:()=>Omit<ResetState,"refund"|"needsTicket">;
  /** (G5.92) ร่ายจากหน้าต่างได้ไหม · ในเมือง = false: ลงแต้มและลากไปแถบลัดได้ แต่ไม่มีปุ่มร่ายเวท */
  canCast?:boolean;
  career?: CareerContext;
}) {
  ensureD2Style();
  ensureStyle();
  const panel=el("div","d2 skw mage-skill-root",document.body);
  const stage=el("div","d2-stage",panel);
  const ui=createSkillFrame(stage,"ผังสกิลเมจ","Mage · คลาส 1",options.close);
  ui.frame.classList.add("mage-skill-frame");
  const career=options.career ? new MageCareer(panel, options.career) : undefined;
  ui.career.hidden=!career;
  ui.career.onclick=()=>career?.open();
  const castLabel=ui.dt.cast.parentElement!.querySelector(".skw-info-label")!;
  ui.legend.hidden=true;
  if (!career) {
    place(ui.points.parentElement!,984,12,210,40);
    place(ui.summary,763,12,204,40);
  }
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
  let pending=false;
  let status="";
  /** (G15.72) เหตุที่อัปสกิลไม่สำเร็จครั้งล่าสุด */
  let why="";
  const failed=()=>!!why && status===why;
  const base=(s:MageSkill)=>ranks[s.id] ?? s.startRank;
  const level=(s:MageSkill)=>plan[s.id] ?? base(s);
  const spent=()=>Object.entries(plan).reduce((n,[id,rank])=>n+rank-base(MAGE_SKILL_BOOK.get(id)!),0);
  const parent=(s:MageSkill)=>s.needs ? MAGE_SKILL_BOOK.get(s.needs.skillId) : undefined;
  const total=(s:MageSkill)=>s.pointGate?.ids.reduce((n,k)=>n+level(MAGE_SKILL_BOOK.get(k)!),0)??0;
  const unlocked=(s:MageSkill)=> {
    if(s.pointGate) return total(s)>=s.pointGate.points;
    const need=parent(s);
    return !need || level(need)>=(s.needs?.rank ?? 0);
  };
  const showResult=(message:string)=>{status=message;ui.dt.status.textContent=message;ui.dt.status.classList.toggle("failed",failed());};
  function choose(s:MageSkill,focus=false){
    selected=s;
    status="";
    render();
    if(focus) nodes.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }
  function add(s:MageSkill,{x,y}:Point,side=false) {
    const node=createSkillNode(nodes,s.id,s.name,s.kind,x,y);
    const state=level(s)>0 ? "learned" : unlocked(s) && spent()<points ? "ready" : "locked";
    node.btn.dataset.state=state;
    node.btn.setAttribute("aria-pressed",String(s===selected));
    node.btn.classList.toggle("selected",s===selected);
    node.btn.classList.toggle("planned",level(s)>base(s));
    node.lv.textContent=`${level(s)}/${s.maxRank}`;
    node.btn.setAttribute("aria-label",`${s.name} · Lv. ${level(s)} / ${s.maxRank}`);
    paintIcon(node.btn,s);
    if(side){
      place(node.label,x+34,y-21,139,21);
      place(node.row,x+34,y+1,139,19);
      node.label.style.textAlign="left";
      node.row.style.justifyContent="flex-start";
    }
    if(base(s)>0 && s.kind!=="passive") {
      node.btn.addEventListener("pointerdown",event=>options.beginSkillDrag?.(s.id,event));
    }
    node.btn.onclick=()=>choose(s,true);
  }
  function renderBoard() {
    nodes.replaceChildren();
    ui.links.replaceChildren();
    elements.forEach(([,label,tone,mark],index)=>{
      const y=61+index*120;
      const group=MAGE_SKILLS.slice(index*4,index*4+4);
      const [first,attack,passive,final]=group as [MageSkill,MageSkill,MageSkill,MageSkill];
      const root={x:113,y:y-14},end={x:642,y:y-14};
      const badge=el("span","mage-orb d2-abs",nodes);
      place(badge,21,y-29,32,32);
      badge.style.background=tone;
      badge.title=label;
      badge.textContent=mark;
      if(index!==1){
        const shape=["M12 2C14 9 23 10 20 18Q17 24 10 22C1 21 2 12 7 9Q6 14 10 13Q14 10 12 2Z","","M12 1L4 14H10L8 23L20 9H14L17 1Z","M1 19L9 6L13 13L16 8L23 19Z"][index]!;
        badge.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="'+shape+'"/></svg>';
      }
      const middle=[{x:320,y:y-27},{x:320,y:y+27}];
      for(const [i,s] of [attack,passive].entries()) {
        const m=middle[i]!;
        drawSkillLink(ui.links,root,m,tone,s.id,`Lv. ${s.needs!.rank}`,unlocked(s));
        add(s,m,true);
      }
      const sum=total(final);
      // Join after the middle captions, keeping the progress badge on the common branch.
      const link=el("div","mage-join d2-abs",ui.links);
      place(link,472,y-28,144,56);
      link.style.color=tone;
      link.classList.toggle("met",unlocked(final));
      const progress=el("span","mage-progress",link);
      progress.textContent=sum+" / "+MAGE_GATE;
      progress.title="แต้มธาตุ"+label;
      add(first,root);
      add(final,end);
      if(index>0)place(el("i","mage-rule d2-abs",nodes),17,y-61,710,1);
    });
    place(el("i","mage-rule mage-divider d2-abs",nodes),17,482,710,1);
    const title=el("div","mage-common d2-abs",nodes);
    place(title,26,510,140,40);
    title.textContent="สกิลติดตัว";
    MAGE_SKILLS.slice(16).forEach((s,i)=>add(s,{x:177+184*i,y:533},true));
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
    dt.mana.textContent=skillManaText(s.id,r) || "ไม่ใช้ MP";
    dt.cooldown.textContent=spell ? `${spell.move.cooldownMs/1000} วินาที` : "ไม่มี";
    castLabel.textContent=spell?"เวลาร่าย":"การทำงาน";
    dt.cast.textContent=spell ? `${spell.move.beats[0]!.atMs/1000} วินาที` : "อัตโนมัติ";
    ui.levels.replaceChildren();
    el("strong","skw-level-head",ui.levels).textContent="ผลตามระดับ";
    const compare=el("div","mage-compare",ui.levels);
    el("span","",compare).textContent=`ปัจจุบัน · Lv. ${r}\n${describe(s,r)}`;
    el("b","",compare).textContent="→";
    el("span","",compare).textContent=`${r===s.maxRank?"สูงสุด":"ถัดไป"} · Lv. ${next}\n${describe(s,next)}`;
    const milestone=s.detail.split(" · ").slice(1).join("\n");
    const extra=s.pointGate ? s.pointGate.ids.map(id=>{
      const part=MAGE_SKILL_BOOK.get(id)!;
      return part.name+" "+level(part)+"/"+part.maxRank;
    }).join("   ·   ") : s.kind==="passive"
      ? [1,Math.ceil(s.maxRank/2),s.maxRank].map(lv=>"Lv. "+lv+"   "+describe(s,lv)).join("\n")
      : "Lv. "+s.maxRank+"   "+describe(s,s.maxRank);
    el("strong","skw-level-head",ui.levels).textContent=s.pointGate?"แต้มประจำธาตุ":"ระดับสำคัญ";
    el("div","mage-milestones",ui.levels).textContent=[milestone,extra].filter(Boolean).join("\n");
    dt.chain.replaceChildren();
    const need=parent(s);
    const requirement=el("span",`mage-requirement ${unlocked(s)?"met":""}`,dt.chain);
    requirement.textContent=s.pointGate ?
      (unlocked(s)?"✓ ":"🔒 ")+"สะสมแต้มธาตุ"+dt.line.textContent+" "+total(s)+" / "+s.pointGate.points+" แต้ม · รวมทั้ง 3 ท่าก่อนหน้า" : need ? `${unlocked(s)?"✓":"🔒"} ${need.name} Lv. ${s.needs!.rank} · มี Lv. ${level(need)}` :
      // (G5.92) ทุกท่าเริ่มที่ 0 ไม่มีระดับฟรี
      "✓ ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย";
    dt.btnMain.textContent=r>=s.maxRank?TH.skills.block.max!:!unlocked(s)?"ยังไม่ครบเงื่อนไข":spent()>=points?TH.skills.noPoints:`+ วางแต้ม Lv. ${next}`;
    dt.btnCost.textContent=r>=s.maxRank || spent()>=points?"":"ใช้ 1 แต้ม";
    dt.btn.disabled=pending || r>=s.maxRank || !unlocked(s) || spent()>=points;
    ui.minus.disabled=pending || r<=base(s) || MAGE_SKILLS.some(other=>level(other)>0 && ((other.needs?.skillId===s.id && r<=other.needs.rank) || other.pointGate?.ids.includes(s.id)));
    cast.disabled=base(s)<1 || s.kind==="passive";
    cast.textContent=s.kind==="passive"?"ทำงานอัตโนมัติ":"ร่ายเวท";
    dt.status.textContent=status;
    dt.status.classList.toggle("failed",failed());
  }
  function render() {
    ui.points.textContent=`แต้มสกิลคงเหลือ ${points-spent()}`;
    resetPoints.render();
    ui.changes.replaceChildren(...Object.entries(plan).map(([id,r])=>{
      const row=el("div","mage-plan-row");
      row.textContent=`${MAGE_SKILL_BOOK.get(id)!.name} · Lv. ${r}`;
      return row;
    }));
    ui.reset.disabled=pending || !spent();
    ui.confirm.disabled=pending || !spent();
    ui.confirm.textContent=pending?TH.skills.sending:spent()?`ยืนยันอัปสกิล · ${Object.keys(plan).length} สกิล · ${spent()} แต้ม`:"ยืนยันอัปสกิล";
    renderBoard();
    renderDetail();
  }
  ui.dt.btn.onclick=()=>{if(pending)return;status="";plan[selected.id]=level(selected)+1;render();};
  ui.minus.onclick=()=>{
    if(pending)return;
    status="";
    const rank=level(selected)-1;
    if(rank===base(selected)) delete plan[selected.id];
    else plan[selected.id]=rank;
    render();
  };
  ui.reset.onclick=()=>{if(pending)return;status="";plan={};render();};
  // (G4.8) แต้มที่ได้คืน = ระดับที่เกินระดับเริ่มต้นของทุกสกิล Mage · ฟรีหรือใช้ตั๋วตามเซิร์ฟเวอร์
  const resetPoints=new SkillResetButton(ui.summary,ui.frame,{
    state:()=>{
      const info=options.resetInfo();
      const refund=MAGE_SKILLS.reduce((n,sk)=>n+Math.max(0,base(sk)-sk.startRank),0);
      return {...info,refund,needsTicket,pending:info.pending||pending};
    },
    send:()=>{const sent=options.resetSkills();if(sent){status=TH.skills.resetPoints.sending;render();}return sent;},
    go:()=>{options.close();options.goReset();},
  });
  ui.confirm.onclick=()=>{
    if(pending)return;
    pending=options.learn({...plan});
    why=pending?"":TH.skills.unsent;
    status=why||TH.skills.sending;
    render();
  };
  cast.onclick=()=>showResult(options.cast(selected.id));
  const layout=()=>{
    career?.layout();
    const {scale,x,y}=d2Fit(window.innerWidth,window.innerHeight);
    stage.style.transform=`translate(${x}px,${y}px) scale(${scale})`;
  };
  window.addEventListener("resize",layout);
  panel.addEventListener("pointerdown",e=>e.stopPropagation());
  panel.addEventListener("keydown",e=>{
    if(e.code==="Escape"){
      e.stopPropagation();
      if(career?.isOpen) { e.preventDefault(); career.back(); return; }
      if(!resetPoints.dismiss())options.close();
    }
  });
  layout();
  render();
  return {panel,
    /** ผลร่ายเวท · AUTO ร่ายอยู่ข้างหลังได้: ไม่ทับผลอัปสกิลที่กำลังรอหรือไม่สำเร็จ */
    showResult(message:string){if(!pending && !failed())showResult(message);},
    hide(){career?.close();panel.hidden=true;},
    destroy(){career?.close();window.removeEventListener("resize",layout);panel.remove();},
    outcome(ok:boolean,message:string) {
      if(!pending) return;
      pending=false;
      if(ok) plan={};
      why=ok?"":message;
      status=message;
      render();
    },
    /** (G4.41) เปิดจากหน้าคุยของครูนาเดีย */
    askReset(){resetPoints.askNow();},
    /** (G4.8) ผลรีเซ็ตแต้ม (ข้อมูลใหม่มาทาง setGrowth) */
    resetOutcome(message:string){
      status=message;
      render();
    },
    setGrowth(next:Readonly<Record<string,number>>,available:number,ticket:boolean){
      career?.refresh();
      const changedTicket=needsTicket!==ticket;
      needsTicket=ticket;
      if(!changedTicket && available===points && Object.keys(next).length===Object.keys(ranks).length &&
        Object.keys(next).every(key=>next[key]===ranks[key])) return;
      if(ranksDropped(ranks,next)) plan={}; // (G4.48) รีเซ็ตแต้มแล้ว: ล้างแผนที่วางค้างไว้
      ranks=next;
      points=available;
      for(const id of Object.keys(plan)) if(plan[id]!<=base(MAGE_SKILL_BOOK.get(id)!)) delete plan[id];
      if(spent()>points) plan={};
      render();
    },
  };
}
