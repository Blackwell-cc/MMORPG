import { DEFAULT_FASHION, FASHION_SLOTS, FASHION_SLOT_LABELS, fashionGear, fashionItem, fashionToggle, fashionVisible, isFashionPresetUnlocked, type FashionSettings, type FashionPreset } from "@upclass/shared/fashion.ts";
import { JOB_NAMES, lookFor, type AvatarJob } from "@upclass/shared/avatar.ts";
import type { EquippedLine, PlayerStats } from "../view/renderer.ts";
import { gearOfEquipped } from "../logic/warrior-look.ts";
import { itemIcon } from "./item-icon.ts";
import { bindHover, itemTip } from "./item-hover.ts";
import { v97Art } from "../art/ui/v97-art.ts";
import { fashionPreviewPlacement, portraitFoot, type PortraitFoot } from "../logic/fashion-preview.ts";
import "./fashion-panel.css";

interface Actions {
  save(settings:FashionSettings):boolean;
  inspect(slot:string,anchor:HTMLElement):void;
  close():void;
  notice(text:string):void;
}
function node<K extends keyof HTMLElementTagNameMap>(host:HTMLElement,tag:K,cls="",text?:string):HTMLElementTagNameMap[K] {
  const e=document.createElement(tag);e.className=cls;if(text!==undefined)e.textContent=text;host.append(e);return e;
}
function button(host:HTMLElement,text:string,fn:()=>void,cls=""):HTMLButtonElement {
  const b=node(host,"button",cls,text);b.type="button";b.onclick=fn;return b;
}
interface Picture { url:string; foot:PortraitFoot }
const pictures=new Map<string,Promise<Picture>>();
function picture(job:AvatarJob,appearance:string,gear:ReturnType<typeof gearOfEquipped>):Promise<Picture> {
  const key=JSON.stringify([job,appearance,gear]);
  let pending=pictures.get(key);
  if(!pending){
    pending=import("./character-painter.ts").then(async ({paintCharacter})=>{
      const canvas=document.createElement("canvas");
      await paintCharacter(canvas,{job,appearance,gear});
      const {width,height}=canvas;
      const pixels=canvas.getContext("2d")!.getImageData(0,0,width,height).data;
      return {url:canvas.toDataURL("image/webp"),foot:portraitFoot(pixels,width,height)};
    });
    pictures.set(key,pending);
    pending.catch(()=>pictures.delete(key));
    if(pictures.size>64)pictures.delete(pictures.keys().next().value!);
  }
  return pending;
}

export class FashionPanel {
  readonly root:HTMLElement;
  private current:FashionSettings={...DEFAULT_FASHION};
  private draft:FashionSettings={...DEFAULT_FASHION};
  private equipped:readonly EquippedLine[]=[];
  private stats?: PlayerStats;
  private last="";
  private previewResize?:ResizeObserver;
  constructor(host:HTMLElement,private actions:Actions){
    this.root=node(host,"section","v88-fashion-panel");
    this.root.hidden=true;
  }
  get open(){return !this.root.hidden;}
  show():void{
    this.draft={...this.current};
    this.root.hidden=false;
    this.last="";
    this.render();
  }
  hide():void{this.root.hidden=true;this.previewResize?.disconnect();itemTip().hide();}
  setSettings(settings:FashionSettings):void {
    if(JSON.stringify(settings)===JSON.stringify(this.current))return;
    if(this.open && JSON.stringify(this.draft)===JSON.stringify(settings)) this.actions.notice("บันทึกรูปแบบแล้ว");
    this.current={...settings};this.draft={...settings};this.render();
  }
  setEquipped(lines:readonly EquippedLine[]):void{this.equipped=lines;this.render();}
  setStats(stats:PlayerStats|undefined):void{this.stats=stats;this.render();}
  private select(preset:FashionPreset):void{if(!isFashionPresetUnlocked(preset))return;this.draft={...this.draft,preset,enabled:true};this.render();}
  private render():void{
    if(!this.open)return;
    const role=this.stats?.equipmentClass??"novice";
    const job=(role==="hunter-trainee"?"novice":role) as AvatarJob;
    const appearance=lookFor(job,this.stats?.appearance); // (G7.224) ไม่มีทรงในเซฟ = ทรงเดียวกับในฉาก
    const key=JSON.stringify([this.draft,this.equipped.map(e=>[e.slot,e.stackId,e.itemTypeId]),role,appearance,this.stats?.name]);
    if(this.last===key)return;
    this.last=key;
    this.previewResize?.disconnect();
    this.root.replaceChildren();
    const mobile=node(this.root,"div","vf-mobile");
    button(mobile,"อุปกรณ์",()=>this.actions.close());
    node(mobile,"strong","","แฟชั่น");
    const layout=node(this.root,"div","vf-layout");
    const preview=node(layout,"div","vf-preview");
    preview.style.backgroundImage=`url("${v97Art("glade")}")`;
    node(preview,"h3","",this.stats?.name??JOB_NAMES[job]);
    node(preview,"p","",JOB_NAMES[job]+" · "+(this.draft.preset?"คลาส "+this.draft.preset:"ชุดปัจจุบัน"));
    const sprite=node(preview,"img","vf-hero");
    if(this.stats?.outfitPortrait?.url)sprite.src=this.stats.outfitPortrait.url;
    sprite.alt="ตัวอย่างแฟชั่น";
    let foot:PortraitFoot={x:194,y:498,width:388,height:524};
    const placeHero=()=>{
      const position=fashionPreviewPlacement(preview.clientWidth,preview.clientHeight,foot);
      Object.assign(sprite.style,{left:`${position.left}px`,top:`${position.top}px`,width:`${position.width}px`,height:`${position.height}px`});
    };
    this.previewResize=new ResizeObserver(placeHero);
    this.previewResize.observe(preview);
    placeHero();
    const base=gearOfEquipped(this.equipped);
    const look=fashionGear(base,this.draft,role);
    picture(job,appearance,look).then(result=>{if(sprite.isConnected){foot=result.foot;sprite.src=result.url;placeHero();}}).catch(()=>{if(sprite.isConnected&&this.stats?.outfitPortrait?.url)sprite.src=this.stats.outfitPortrait.url;});
    const slots=node(preview,"div","vf-slots");
    for(const slot of FASHION_SLOTS){
      const item=this.equipped.find(e=>e.slot===slot);
      const holder=node(slots,"div","vf-slot");
      const ico=button(holder,"",()=>{
        if(!item)return;
        this.actions.inspect(slot,ico);
      },"vf-icon");
      if(item)ico.dataset.stack=item.stackId;
      ico.setAttribute("aria-label",item?("ดู "+item.name):FASHION_SLOT_LABELS[slot]+" ว่าง");
      if(item){itemIcon(item.itemTypeId,ico,42);bindHover(ico,()=>itemTip().show(ico,item),()=>itemTip().hide(ico));}
      else node(ico,"span","","–");
      const eye=button(holder,fashionVisible(this.draft,slot)?"◉":"⊘",()=>{this.draft=fashionToggle(this.draft,slot);this.render();},"vf-eye");
      eye.setAttribute("aria-label",(fashionVisible(this.draft,slot)?"ซ่อน ":"แสดง ")+FASHION_SLOT_LABELS[slot]);
      eye.setAttribute("aria-pressed",String(fashionVisible(this.draft,slot)));
      node(holder,"small","",FASHION_SLOT_LABELS[slot]);
    }
    const controls=node(layout,"div","vf-controls");
    node(controls,"h3","","รูปแบบชุดประจำคลาส");
    const presets=node(controls,"div","vf-presets");
    for(const tier of [1,2,3] as const){
      const b=button(presets,"",()=>this.select(tier),"vf-preset");
      b.classList.toggle("selected",this.draft.preset===tier);
      b.setAttribute("aria-pressed",String(this.draft.preset===tier));
      if(isFashionPresetUnlocked(tier)){
        const img=node(b,"img");img.alt="";
        picture(job,appearance,fashionGear(base,{enabled:true,preset:tier,hidden:15},role)).then(result=>{if(img.isConnected)img.src=result.url;}).catch(()=>{});
      } else {
        b.disabled=true;
        b.classList.add("locked");
        b.title="ยังไม่เปิดใช้งาน";
        node(b,"span","vf-lock","🔒").setAttribute("aria-hidden","true");
        node(b,"small","","ยังไม่เปิด");
      }
      node(b,"span","",`คลาส ${tier}`);
    }
    const master=node(controls,"div","vf-master");
    node(master,"strong","","แสดงแฟชั่น");
    const toggle=button(master,this.draft.enabled?"ON":"OFF",()=>{this.draft={...this.draft,enabled:!this.draft.enabled};this.render();},"vf-toggle");
    toggle.classList.toggle("on",this.draft.enabled);
    toggle.setAttribute("aria-pressed",String(this.draft.enabled));
    toggle.setAttribute("aria-label","แสดงแฟชั่น");
    node(controls,"h3","","แฟชั่นที่สวมใส่");
    const list=node(controls,"div","vf-list");
    for(const slot of FASHION_SLOTS){
      const row=node(list,"div","vf-line");
      const item=this.equipped.find(e=>e.slot===slot);
      if(item)itemIcon(item.itemTypeId,node(row,"span","vf-mini"),22);
      node(row,"span","",FASHION_SLOT_LABELS[slot]+": "+(item?.name??"ว่าง"));
      const eye=button(row,fashionVisible(this.draft,slot)?"◉":"⊘",()=>{this.draft=fashionToggle(this.draft,slot);this.render();},"vf-eye");
      eye.setAttribute("aria-label",(fashionVisible(this.draft,slot)?"ซ่อน ":"แสดง ")+FASHION_SLOT_LABELS[slot]);
      eye.setAttribute("aria-pressed",String(fashionVisible(this.draft,slot)));
    }
    const agi=this.equipped.reduce((sum,e)=>sum+(fashionItem(e.itemTypeId)?.stats?.agi??0),0);
    const bonus=node(controls,"div","vf-bonus");
    node(bonus,"span","","โบนัสแฟชั่น");
    node(bonus,"strong","",agi?`AGI +${agi}`:"ไม่มีโบนัส");
    const footer=node(controls,"div","vf-footer");
    button(footer,"ชุดที่สวมจริง",()=>this.select(0));
    const save=button(footer,"บันทึกรูปแบบ",()=>{
      if(this.actions.save(this.draft))this.actions.notice("กำลังบันทึกรูปแบบ");
      else this.actions.notice("ยังไม่ได้เชื่อมต่อ");
    },"vf-save");
    save.disabled=JSON.stringify(this.current)===JSON.stringify(this.draft);
  }
}
