import logo from "../src/art/brand/upclass-online.webp";
import { accountHref, accountPost } from "../src/logic/account.ts";
import { NameScreen } from "../src/ui/name-screen.ts";
import { NameFlow, randomName } from "../src/logic/player-name.ts";
import { encodeAppearance } from "@upclass/shared/rules/appearance.ts";
import type { NameResult, EquippedItem } from "@upclass/shared";
import { loadNovicePreview, Portrait, sheet } from "../src/ui/creator-art.ts";
import { WORLD_ART, type WorldImages } from "../src/art/world/assets.ts";
import { MageArt } from "../src/art/world/mage-art.ts";
import { ArcherArt } from "../src/art/world/archer-art.ts";
import { outfitReady } from "../src/art/world/outfit-layers.ts";
import { lookBits, type WornGear } from "../src/logic/warrior-look.ts";
import "./character-stages.css";

type Character = {name:string;level:number;job:"novice"|"warrior"|"mage"|"archer";appearance:string;equipment:EquippedItem[]};
type Slot = {slot:"main"|"extra"|"third";character:Character|null};
const labels = { novice:"Novice", warrior:"Warrior", mage:"Mage", archer:"Archer" };

let portraitArt:Promise<WorldImages>|undefined;
const mageArt=new MageArt(), archerArt=new ArcherArt();
function loadPortraitArt() {
  return portraitArt ??= Promise.all(Object.entries(WORLD_ART).map(async ([key,asset])=>{
    const img=new Image();img.src=("base" in asset?"/art/":"/art/v62/")+asset.file;
    await img.decode();return [key,img] as const;
  })).then(entries=>Object.fromEntries(entries) as WorldImages).catch(error=>{portraitArt=undefined;throw error;});
}

async function paintCharacter(canvas: HTMLCanvasElement, character: Character) {
  const [style="M01", dye="3", skin="0"] = character.appearance.split(":");
  const [atlas, art, {createFitting}] = await Promise.all([sheet(style.startsWith("F"),style),loadPortraitArt(),import("../src/art/world/headwear.ts"),loadNovicePreview()]);
  const portrait = new Portrait(style,atlas);
  portrait.tint(Number(dye),Number(skin));
  const head=await createFitting(character.appearance,portrait);
  const gear:WornGear=Object.fromEntries(character.equipment.map(item=>[item.slot,item.itemTypeId]));
  const bits=lookBits(gear);
  const archer=character.job==="archer",mage=character.job==="mage";
  if(archer)archerArt.set("picker",true);else if(mage)mageArt.set("picker",true);
  canvas.width=388;canvas.height=524;
  const c=canvas.getContext("2d")!;
  // Use the same equipment, hair fitting and class painters as the live HUD.
  const deadline=performance.now()+12000;
  while(performance.now()<deadline){
    if(outfitReady(bits)){
      c.clearRect(0,0,canvas.width,canvas.height);
      const drawn=archer?archerArt.drawPortrait(c,art,bits,head,true):mageArt.drawPortrait(c,art,bits,mage,head,true);
      if(drawn)return;
    }
    await new Promise<void>(resolve=>setTimeout(resolve,60));
  }
  throw new Error("Character art unavailable");
}

export async function showCharacterStages() {
  document.body.className="character-stages-body";
  document.body.innerHTML=`<main class="character-stages" aria-label="เลือกตัวละคร">
    <img class="stage-logo" src="${logo}" alt="UPCLASS ONLINE">
    <nav class="stage-langs" aria-label="ภาษา"><button data-lang="th">ไทย</button><span> | </span><button data-lang="en">EN</button></nav>
    <header class="stage-title"><h1></h1><div class="stage-rule">◆</div><p></p></header>
    <div class="stage-slots" role="group" aria-label="ตัวละคร"></div>
    <button class="stage-enter" type="button" disabled></button>
    <p class="stage-motto"></p><p class="stage-message" role="status" aria-live="polite"></p>
    <button class="stage-logout" type="button"></button>
  </main>`;
  const root = document.querySelector<HTMLElement>(".character-stages")!;
  const q = <T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const enter=q<HTMLButtonElement>(".stage-enter"), message=q(".stage-message");
  let english=localStorage.getItem("upclass.entry.language")==="en";
  let slots:Slot[]=[];
  let selected=0;
  let busy=false;
  const t=(th:string,en:string)=>english?en:th;
  const buttons:HTMLButtonElement[]=[];
  const update=()=>{
    q("h1").textContent=t("เลือกตัวละคร","Select character");
    q("header p").textContent=t("การผจญภัยครั้งใหม่รอคุณอยู่","A new adventure awaits");
    q(".stage-motto").textContent=t("ทุกตำนาน เริ่มต้นจากก้าวแรก","Every legend begins with a first step");
    q(".stage-logout").textContent=t("⇥ ออกจากระบบ","⇥ Sign out");
    enter.textContent=slots[selected]?.character?t("เข้าเกม","Enter game"):t("สร้างตัวละคร","Create character");
    enter.disabled=busy||!slots.length;
    root.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===(english?"en":"th"))));
    buttons.forEach((b,i)=>{
      const c=slots[i]!.character;
      b.setAttribute("aria-pressed",String(i===selected));
      b.disabled=busy;
      b.querySelector(".stage-name")!.textContent=c?`Lv. ${c.level} · ${c.name}`:i===selected?t("สร้างตัวละครใหม่","New character"):t("ช่องว่าง","Empty slot");
      b.querySelector(".stage-job")!.textContent=c?labels[c.job]:"";
      b.setAttribute("aria-label",c?`${c.name}, Lv. ${c.level}, ${labels[c.job]}`:t("สร้างตัวละครใหม่","Create new character"));
    });
  };
  const play=(slot:Slot)=>{
    const params=new URLSearchParams(location.search);
    for(const name of ["mage","archer","play","next"])params.delete(name);
    params.set("entry","1");params.set("slot",slot.slot);
    location.assign("/?"+params.toString());
  };
  function create(slot:Slot) {
    if (busy) return;
    busy=true;update();root.hidden=true;
    const flow=new NameFlow();
    flow.required({current:randomName(""),maxLength:16});
    const screen=new NameScreen(document.body,flow,{
      onRandom:()=>{flow.setText(randomName(flow.text));screen.render();},
      onSubmit:()=>{
        const draft=flow.submit(()=>crypto.randomUUID());
        screen.render();if(!draft)return;
        back.disabled=true;
        void accountPost<Omit<NameResult,"requestId">>("create-character",{slot:slot.slot,name:draft.name,appearance:encodeAppearance(screen.creator.selection)}).then(result=>{
          flow.result({...result,requestId:draft.requestId});
          if(flow.phase==="done"){play(slot);return;}
          back.disabled=false;screen.render();
        }).catch(()=>{flow.sendFailed();back.disabled=false;screen.render();});
      },
    });
    screen.creator.setNovice();
    const back=document.createElement("button");back.type="button";back.className="stage-creator-back";
    back.textContent=t("← ย้อนกลับ","← Back");
    back.onclick=()=>{if(flow.phase==="sending")return;screen.destroy();root.hidden=false;busy=false;update();buttons[selected]?.focus();};
    screen.el.append(back);
    screen.el.classList.add("stage-creator");
    const intro=document.createElement("small");intro.className="stage-creator-intro";
    screen.el.querySelector(".nm-hero")!.append(intro);
    const applyLanguage=()=>{
      const en=screen.creator.en;
      back.textContent=en?"← Back":"← ย้อนกลับ";
      intro.textContent=en?"Novice · Lv. 1 — Choose your class in game":"Novice · Lv. 1 — เลือกอาชีพภายในเกม";
    };
    screen.el.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",applyLanguage));
    screen.render();
    if(english)screen.el.querySelector<HTMLButtonElement>('[data-lang="en"]')?.click();
    applyLanguage();
  }
  const activate=()=>{const slot=slots[selected];if(!slot||busy)return;if(slot.character)play(slot);else create(slot);};
  enter.onclick=activate;
  root.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach(b=>b.onclick=()=>{english=b.dataset.lang==="en";localStorage.setItem("upclass.entry.language",english?"en":"th");update();});
  q<HTMLButtonElement>(".stage-logout").onclick=async()=>{if(busy)return;busy=true;update();try{await accountPost("logout");location.assign(accountHref());}catch{busy=false;update();message.textContent=t("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง","Sign out failed. Try again.");}};
  update();message.textContent=t("กำลังโหลดตัวละคร…","Loading characters…");
  try {
    slots=(await accountPost<{slots:Slot[]}>("characters")).slots;
    selected=Math.max(0,slots.findIndex(s=>s.character!==null));
    const requested=new URLSearchParams(location.search).get("slot");
    const requestedIndex=slots.findIndex(s=>s.slot===requested);
    if(requestedIndex>=0)selected=requestedIndex;
    slots.forEach((slot,i)=>{
      const button=document.createElement("button");button.type="button";button.className="stage-slot";button.dataset.slot=slot.slot;
      button.innerHTML=`<span class="stage-ring" aria-hidden="true"></span><span class="stage-figure"></span><span class="stage-label"><strong class="stage-name"></strong><small class="stage-job"></small></span>`;
      const figure=button.querySelector<HTMLElement>(".stage-figure")!;
      if(slot.character){const canvas=document.createElement("canvas");canvas.width=500;canvas.height=520;figure.append(canvas);void paintCharacter(canvas,slot.character).catch(()=>{figure.textContent=slot.character!.name;});}
      else {figure.classList.add("stage-empty");figure.innerHTML='<span aria-hidden="true">+</span>';}
      button.onclick=()=>{selected=i;update();if(!slot.character)create(slot);};
      button.ondblclick=()=>{if(slot.character)play(slot);};
      buttons.push(button);q(".stage-slots").append(button);
    });
    message.textContent="";update();
  }catch{message.textContent=t("โหลดตัวละครไม่ได้ กรุณารีเฟรชหน้า","Could not load characters. Refresh to retry.");}
}
