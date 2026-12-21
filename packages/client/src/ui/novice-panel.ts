import type { GrowthSnapshot, NoviceLabMessage, ChangeJobResult } from "@upclass/shared";
import { CLASS_PROFILES, FIRST_CLASSES, type FirstClass } from "@upclass/shared/data/novice.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";

/** Visible only after the isolated playtest server confirms the Novice formula. */
export class NovicePanel {
  private readonly root=document.createElement("aside");
  private readonly values=document.createElement("div");
  private readonly points=document.createElement("p");
  private readonly heading=document.createElement("strong");
  private readonly levelButton=document.createElement("button");
  private readonly capButton=document.createElement("button");
  private readonly style=document.createElement("style");
  private readonly careers=document.createElement("section");
  private readonly choiceInfo=document.createElement("p");
  private readonly choiceConfirm=document.createElement("button");
  private readonly choiceStatus=document.createElement("p");
  private selected:FirstClass|undefined;
  private growth:GrowthSnapshot|undefined;
  private level=1;
  private pending=false;
  private key="";
  constructor(send:(action:NoviceLabMessage["action"])=>void,choose:(job:FirstClass)=>boolean) {
    this.style.textContent=`
      .novice-panel{position:fixed;left:12px;top:clamp(148px,24vh,190px);width:244px;max-height:calc(100dvh - 260px);overflow:auto;z-index:40;color:#f8eccb;background:#113e36f5;border:1px solid #c5a15a;border-radius:9px;padding:11px;box-shadow:0 4px 16px #0005;font:500 12px/1.5 Prompt,Tahoma,sans-serif}
      body:has(.v88:not([hidden]),.skw:not([hidden])) .novice-panel{visibility:hidden}
      .novice-panel strong{font-size:15px;color:#f2d48a}.novice-panel p{margin:5px 0}.novice-values{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}.novice-values span{background:#ffffff0c;padding:3px 5px;border-radius:4px}
      .novice-panel button{font:inherit;cursor:pointer;background:#f1ddb0;color:#173b32;border:1px solid #bb9451;border-radius:5px;padding:6px 8px;margin:3px 4px 3px 0}.novice-panel button:disabled{opacity:.5;cursor:default}.novice-panel button:focus-visible{outline:2px solid white;outline-offset:2px}.novice-panel small{display:block;color:#ccdbc8;font-size:11px}.novice-panel .fold{float:right;padding:0 6px;background:transparent;color:#e9d5a0}
      .novice-careers{border-top:1px solid #bca06577;margin-top:6px;padding-top:6px}.novice-careers [aria-pressed=true]{background:#dcba71;outline:1px solid white}.novice-careers p{font-size:11px}.novice-panel .bonus-status{color:#edce89}
      @media(max-height:750px){.novice-panel{font-size:11px;width:228px;padding:8px;top:150px;max-height:calc(100dvh - 380px)}.novice-panel small{font-size:10px}}
    `;
    this.root.className="novice-panel";this.root.setAttribute("aria-label","ทดลอง Novice");
    const toggle=document.createElement("button");toggle.className="fold";toggle.textContent="ย่อ";
    const body=document.createElement("div");body.className="novice-body";
    toggle.onclick=()=>{body.hidden=!body.hidden;toggle.textContent=body.hidden?"เปิด":"ย่อ";};
    this.values.className="novice-values";
    const note=document.createElement("small");note.textContent="เซฟทดลองแยก · กด C เพื่อลงแต้ม\nเดินตีมอนเก็บ EXP ได้ตามปกติ";note.style.whiteSpace="pre-line";
    this.levelButton.textContent="EXP เพิ่ม 1 ระดับ";this.levelButton.dataset.novice="level";
    this.capButton.textContent="EXP ถึง Lv.10";this.capButton.dataset.novice="to10";
    this.levelButton.onclick=()=>send("level");this.capButton.onclick=()=>send("to10");
    const fresh=document.createElement("button");fresh.textContent="สร้างตัวทดลองอีกตัว";fresh.dataset.novice="new";
    fresh.onclick=()=>{const url=new URL(location.href);url.searchParams.set("slot","novice-"+crypto.randomUUID());location.assign(url.href);};
    this.careers.className="novice-careers";
    const title=document.createElement("small");title.textContent="เลือกอาชีพเมื่อ Lv.10 · รับโบนัสถาวร";this.careers.append(title);
    for(const job of FIRST_CLASSES){const b=document.createElement("button");b.textContent=CLASS_PROFILES[job].name;b.dataset.noviceJob=job;b.setAttribute("aria-pressed","false");b.onclick=()=>{this.selected=job;this.describeChoice();};this.careers.append(b);}
    this.choiceConfirm.textContent="ยืนยันเปลี่ยนอาชีพ";this.choiceConfirm.dataset.novice="choose";this.choiceConfirm.disabled=true;
    this.choiceConfirm.onclick=()=>{if(this.selected&&this.level>=10&&!this.pending){this.pending=choose(this.selected);this.describeChoice();}};
    this.choiceStatus.className="bonus-status";
    this.careers.append(this.choiceInfo,this.choiceConfirm,this.choiceStatus);
    const accountEntry = new URLSearchParams(location.search).get("entry") === "1";
    if (accountEntry) {
      this.root.setAttribute("aria-label","เส้นทางอาชีพ Novice");
      note.textContent="กด C เพื่อดูสเตตัส · เก็บเลเวลจากการผจญภัย";
      body.append(this.values,this.points,this.careers,note);
    } else body.append(this.values,this.points,this.levelButton,this.capButton,this.careers,fresh,note);
    this.root.append(toggle,this.heading,body);
    for(const event of ["pointerdown","pointerup","mousedown","mouseup","click","wheel"])
      this.root.addEventListener(event,e=>e.stopPropagation());
    for(const event of ["keydown","keyup"])this.root.addEventListener(event,e=>{
      if(["Enter"," ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes((e as KeyboardEvent).key))e.stopPropagation();
    });
    document.head.append(this.style);document.body.append(this.root);
  }
  update(g:GrowthSnapshot,level:number):void {
    this.growth=g;this.level=level;
    const key=[g.jobId,level,g.statPoints,g.maxMp,g.combat?.maxHp,...Object.values(g.stats)].join("/");
    if(key===this.key)return;this.key=key;
    this.heading.textContent=`${CLASS_PROFILES[noviceClassOf(g.jobId)].name} · Lv.${level}`;
    this.values.replaceChildren();
    for(const[id,n]of Object.entries(g.stats)){const cell=document.createElement("span");cell.textContent=id.toUpperCase()+" "+n;cell.dataset.stat=id;this.values.append(cell);}
    this.points.textContent=`HP ${g.combat?.maxHp??"—"} · MP ${g.maxMp} · แต้มเหลือ ${g.statPoints}`;
    this.levelButton.disabled=this.capButton.disabled=level>=10;
    this.careers.hidden=g.jobId!=="novice";
    this.describeChoice();
  }
  private describeChoice():void {
    if(!this.selected||!this.growth){this.choiceInfo.textContent="กดชื่ออาชีพเพื่อดูโบนัสก่อนเลือก";return;}
    const job=this.selected,p=CLASS_PROFILES[job],before=noviceCombat(this.level,"novice",this.growth.statsAdded),after=noviceCombat(this.level,job,this.growth.statsAdded);
    const text=Object.entries(p.bonus).map(([id,n])=>id.toUpperCase()+" +"+n).join(" · ");
    this.choiceInfo.textContent=`${text}\nHP +${after.maxHp-before.maxHp} · MP +${after.maxMp-before.maxMp} (รวมผลสเตตัส)`;
    this.choiceInfo.style.whiteSpace="pre-line";
    this.choiceConfirm.disabled=this.level<10||this.pending;
    this.root.querySelectorAll<HTMLButtonElement>("[data-novice-job]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.noviceJob===job)));
  }
  result(e:ChangeJobResult):void {
    this.pending=false;
    this.choiceStatus.textContent=e.ok?"เปลี่ยนอาชีพแล้ว":({"not-ready":"ต้องมีเลเวล 10 ก่อน","not-next":"เลือกอาชีพไปแล้ว","unknown-job":"ไม่พบอาชีพนี้","busy":"รอให้ท่าโจมตีจบก่อน","transferring":"รอให้ย้ายแผนที่เสร็จก่อน","dead":"ฟื้นตัวก่อนเลือกอาชีพ","save-error":"บันทึกไม่สำเร็จ ลองอีกครั้ง","bag-full":"กระเป๋าเต็ม เว้นที่ 2 ช่องให้ดาบและโล่เริ่มต้นก่อน"}[e.reason??"save-error"]);
    this.describeChoice();
  }
  destroy():void{this.root.remove();this.style.remove();}
}
