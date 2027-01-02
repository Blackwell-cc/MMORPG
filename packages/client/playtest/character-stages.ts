import logo from "../src/art/brand/upclass-online.webp";
import { accountHref, accountPost } from "../src/logic/account.ts";
import { chooseEntryLanguage, entryEnglish } from "../src/logic/language.ts";
import { NameScreen } from "../src/ui/name-screen.ts";
import { NameFlow, randomName } from "../src/logic/player-name.ts";
import { JOB_NAMES as labels } from "@upclass/shared/avatar.ts";
import { encodeAppearance } from "@upclass/shared/rules/appearance.ts";
import type { NameResult, EquippedItem } from "@upclass/shared";
import { creatorLoadState } from "../src/ui/creator-art.ts";
import { paintCharacter } from "../src/ui/character-painter.ts";
import { prefetchTown, startGamePrefetch, stopGamePrefetch } from "../src/logic/game-prefetch.ts";
import { DeleteRequest, deleteAnswerStep, seatKey, selectAfterDelete } from "./stage-delete.ts";
import { RenameDialog } from "./stage-rename.ts";
import { initTouchPage } from "../src/ui/touch-page.ts";
import "./character-stages.css";

type Character = {name:string;level:number;job:"novice"|"warrior"|"mage"|"archer"|"assassin";appearance:string;equipment:EquippedItem[];mustRename?:boolean};
type Slot = {slot:"main"|"extra"|"third";character:Character|null};
// (G1.29 · แชมป์ ทีม G 23 ธ.ค. 2026) ไอคอนถังขยะเส้นเดียวสีตามปุ่ม ไม่ใช่ภาพวาดใหม่
const BIN='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9.5 7V4.6h5V7M6.4 7l1.1 12.4h9L17.6 7M10.2 10.6v5.6M13.8 10.6v5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const paint=(canvas:HTMLCanvasElement,c:Character)=>paintCharacter(canvas,{job:c.job,appearance:c.appearance,gear:Object.fromEntries(c.equipment.map(item=>[item.slot,item.itemTypeId]))});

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
    <dialog class="stage-delete" aria-labelledby="stage-delete-title" aria-describedby="stage-delete-warn">
      <form class="stage-delete-form" novalidate>
        <h2 id="stage-delete-title"></h2>
        <p class="stage-delete-who"><strong></strong><small></small></p>
        <p class="stage-delete-warn" id="stage-delete-warn"></p>
        <label for="stage-delete-name"></label>
        <input id="stage-delete-name" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-describedby="stage-delete-error">
        <p class="stage-delete-error" id="stage-delete-error" role="alert"></p>
        <div class="stage-delete-actions"><button type="button" class="stage-delete-cancel" autofocus></button><button type="submit" class="stage-delete-confirm" disabled></button></div>
      </form>
    </dialog>
  </main>`;
  const root = document.querySelector<HTMLElement>(".character-stages")!;
  const q = <T extends HTMLElement=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const enter=q<HTMLButtonElement>(".stage-enter"), message=q(".stage-message");
  let english=entryEnglish();
  let slots:Slot[]=[];
  let selected=0;
  let busy=false;
  let painting=0;
  const t=(th:string,en:string)=>english?en:th;
  // (G1.29) หนึ่งช่อง = แท่น (.stage-seat) ที่มีปุ่มช่อง (.stage-slot) กับปุ่มลบแยกกัน ไม่ซ้อนในปุ่มช่อง
  const seats:HTMLElement[]=[],buttons:HTMLButtonElement[]=[],bins:(HTMLButtonElement|undefined)[]=[],keys:string[]=[];
  let said=0;
  const say=(text:string)=>{message.textContent=text;const mine=++said;if(text)setTimeout(()=>{if(said===mine&&message.textContent===text)message.textContent="";},6000);};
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
      seats[i]!.classList.toggle("is-chosen",i===selected);
      seats[i]!.classList.toggle("has-character",!!c);
      b.querySelector(".stage-name-new")!.textContent=c?"":t("สร้างตัวละครใหม่","New character");
      const bin=bins[i];
      if(bin&&c){bin.disabled=busy;const label=t(`ลบตัวละคร ${c.name}`,`Delete ${c.name}`);bin.setAttribute("aria-label",label);bin.title=label;}
      b.setAttribute("aria-pressed",String(i===selected));
      b.disabled=busy;
      b.querySelector(".stage-name")!.textContent=c?`Lv. ${c.level} · ${c.name}`:i===selected?t("สร้างตัวละครใหม่","New character"):t("ช่องว่าง","Empty slot");
      b.querySelector(".stage-job")!.textContent=c?labels[c.job]:"";
      const must=c?.mustRename?t("ต้องตั้งชื่อใหม่","New name needed"):"";
      b.querySelector(".stage-must")!.textContent=must;
      b.setAttribute("aria-label",c?`${c.name}, Lv. ${c.level}, ${labels[c.job]}${must&&", "+must}`:t("สร้างตัวละครใหม่","Create new character"));
    });
  };
  const play=(slot:Slot)=>{
    const params=new URLSearchParams(location.search);
    for(const name of ["mage","archer","play","next"])params.delete(name);
    params.set("entry","1");params.set("slot",slot.slot);
    stopGamePrefetch(); // (G18.67 ต่อ) เข้าเกม: ไฟล์ที่โหลดล่วงหน้าค้างอยู่ไม่แย่งเน็ตกับหน้าเกม
    location.assign("/?"+params.toString());
  };
  // (G1.48) ชื่อไม่เหมาะสม = ตั้งใหม่ก่อน แล้วเข้าเกมต่อทันที · เซิร์ฟเวอร์ไม่ให้เข้าห้องอยู่แล้ว (4214)
  const enterGame=(slot:Slot)=>{
    const c=slot.character;
    if(c?.mustRename)renaming.open(slot.slot,c.name,`Lv. ${c.level} · ${labels[c.job]}`);
    else play(slot);
  };
  const renaming=new RenameDialog<Slot>(root,{
    post:(path,body)=>accountPost<unknown>(path,body),
    english:()=>english,
    busy:on=>{busy=on;update();},
    say:text=>say(text),
    done:(fresh,slotId,enterNow)=>{
      slots=fresh;buildSeats();update();
      const slot=slots.find(s=>s.slot===slotId);
      if(enterNow&&slot?.character&&!slot.character.mustRename){busy=true;update();play(slot);}
      else say(t("ตั้งชื่อใหม่แล้ว","Name saved"));
    },
  });
  initTouchPage(()=>renaming.fit()); // แป้นพิมพ์ขึ้นหรือหมุนจอ
  function create(slot:Slot) {
    if (busy) return;
    busy=true;update();root.hidden=true;
    prefetchTown(); // (G18.67 ต่อ) ตัวละครใหม่เริ่มที่เมือง: โหลดไฟล์ของเมืองระหว่างตั้งชื่อ (หลังภาพของหน้านี้และไฟล์ของหน้าเกม)
    const flow=new NameFlow();
    flow.required({current:randomName(""),maxLength:16});
    const screen=new NameScreen(document.body,flow,{
      onRandom:()=>{flow.setText(randomName(flow.text));screen.render();},
      checkName:name=>accountPost<unknown>("check-name",{name,slot:slot.slot}),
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
    const applyLanguage=()=>{
      const en=screen.creator.en;
      back.textContent=en?"← Back":"← ย้อนกลับ";
    };
    // (G15.79) ผู้เล่นกดเปลี่ยนภาษาในหน้าสร้าง: ทั้งเกมเปลี่ยน กลับมาที่หน้าเลือกตัวละคร
    screen.el.querySelectorAll<HTMLElement>("[data-lang]").forEach(b=>b.addEventListener("click",e=>{if(e.isTrusted&&chooseEntryLanguage(b.dataset.lang==="en"?"en":"th"))e.stopImmediatePropagation();},true));
    screen.el.querySelectorAll("[data-lang]").forEach(b=>b.addEventListener("click",applyLanguage));
    screen.render();
    if(english)screen.el.querySelector<HTMLButtonElement>('[data-lang="en"]')?.click();
    applyLanguage();
  }
  function buildSeats() {
    const box=q(".stage-slots");
    slots.forEach((slot,i)=>{
      const key=seatKey(slot);
      if(seats[i]&&keys[i]===key)return;
      const seat=document.createElement("div");seat.className="stage-seat";
      const button=document.createElement("button");button.type="button";button.className="stage-slot";button.dataset.slot=slot.slot;
      button.innerHTML=`<span class="stage-figure"></span><span class="stage-label"><strong class="stage-name"></strong><strong class="stage-name-new" aria-hidden="true"></strong><small class="stage-job"></small></span><span class="stage-must"></span>`;
      const figure=button.querySelector<HTMLElement>(".stage-figure")!;
      if(slot.character){const canvas=document.createElement("canvas");canvas.width=500;canvas.height=520;figure.append(canvas);painting++;void paint(canvas,slot.character).catch(()=>{figure.textContent=slot.character!.name;}).finally(()=>{painting--;});}
      else {figure.classList.add("stage-empty");figure.innerHTML='<span aria-hidden="true">+</span>';}
      button.onclick=()=>{selected=i;update();if(!slot.character)create(slot);};
      button.ondblclick=()=>{if(slot.character&&!busy)enterGame(slot);};
      seat.append(button);
      let bin:HTMLButtonElement|undefined;
      if(slot.character){bin=document.createElement("button");bin.type="button";bin.className="stage-bin";bin.innerHTML=BIN;bin.onclick=()=>openDelete(i);seat.append(bin);}
      if(seats[i])seats[i]!.replaceWith(seat);else box.append(seat);
      seats[i]=seat;buttons[i]=button;bins[i]=bin;keys[i]=key;
    });
    while(seats.length>slots.length){seats.pop()!.remove();buttons.pop();bins.pop();keys.pop();}
  }
  // (G1.29) กล่องยืนยันลบ: ยกเลิกได้โฟกัสก่อน · Esc ปิด · ปุ่มลบกดได้เมื่อพิมพ์ชื่อตรง · ส่งครั้งเดียวต่อการกด
  const dialog=q<HTMLDialogElement>(".stage-delete"),nameInput=q<HTMLInputElement>("#stage-delete-name");
  const confirm=q<HTMLButtonElement>(".stage-delete-confirm"),cancel=q<HTMLButtonElement>(".stage-delete-cancel"),problem=q(".stage-delete-error");
  let request:DeleteRequest<Slot>|undefined,requestIndex=-1;
  const renderDelete=()=>{
    const c=slots[requestIndex]?.character;if(!request||!c)return;
    q("#stage-delete-title").textContent=t("ลบตัวละคร","Delete character");
    q(".stage-delete-who strong").textContent=c.name;
    q(".stage-delete-who small").textContent=`Lv. ${c.level} · ${labels[c.job]}`;
    q(".stage-delete-warn").textContent=t("ลบแล้วเล่นตัวนี้ต่อไม่ได้","Once deleted, this character can no longer be played.");
    q('label[for="stage-delete-name"]').textContent=t(`พิมพ์ชื่อ “${c.name}” เพื่อยืนยัน`,`Type “${c.name}” to confirm`);
    cancel.textContent=t("ยกเลิก","Cancel");
    confirm.textContent=request.sending?t("กำลังลบ…","Deleting…"):t("ลบตัวละคร","Delete");
    confirm.disabled=!request.canSend(nameInput.value);cancel.disabled=request.sending;nameInput.readOnly=request.sending;
  };
  function openDelete(i:number) {
    const slot=slots[i];if(!slot?.character||busy||dialog.open)return;
    request=new DeleteRequest<Slot>(slot.slot,slot.character.name);requestIndex=i;
    nameInput.value="";problem.textContent="";renderDelete();
    dialog.showModal();cancel.focus();
  }
  nameInput.oninput=()=>{problem.textContent="";renderDelete();};
  cancel.onclick=()=>{if(!request?.sending)dialog.close();};
  dialog.addEventListener("cancel",e=>{if(request?.sending)e.preventDefault();});
  dialog.addEventListener("close",()=>{request=undefined;requestIndex=-1;});
  // Tab วนในกล่องตามลำดับที่เห็น: ช่องชื่อ → ยกเลิก → ลบ (ปุ่มที่กดไม่ได้ข้าม) · เปิดมาอยู่ที่ยกเลิก กด Tab แล้วถึงช่องชื่อ
  dialog.addEventListener("keydown",e=>{
    if(e.key!=="Tab")return;
    const order=[nameInput,cancel,confirm].filter(x=>!x.disabled);
    const at=order.indexOf(document.activeElement as HTMLInputElement|HTMLButtonElement);
    e.preventDefault();
    order[(at+(e.shiftKey?-1:1)+order.length)%order.length]?.focus();
  });
  q<HTMLFormElement>(".stage-delete-form").onsubmit=async e=>{
    e.preventDefault();
    const r=request;if(!r||!r.canSend(nameInput.value))return;
    const pending=r.send(nameInput.value,(path,body)=>accountPost<unknown>(path,body));
    busy=true;renderDelete();update();
    const outcome=await pending;
    if(!outcome){busy=false;update();return;}
    // กล่องอาจปิดไปแล้วระหว่างรอ (Esc สองครั้ง): ผลลบยังต้องขึ้นในหน้า ปัญหาแจ้งในหน้าแทนกล่อง
    const open=request===r&&dialog.open;
    const step=deleteAnswerStep(outcome,open,english);
    if(step.seats==="keep"){
      busy=false;
      if("dialog" in step){problem.textContent=step.dialog;renderDelete();update();if(step.retypeName){nameInput.focus();nameInput.select();}}
      // กล่องปิดระหว่างส่ง: ปุ่มถังถูกปิดไว้ตอนนั้น โฟกัสจึงหลุดไปที่หน้า · พาโฟกัสกลับมาที่ถังของตัวนั้น
      else {update();say(step.page);if(!document.activeElement||document.activeElement===document.body)(bins[selected]??buttons[selected])?.focus();}
      return;
    }
    let fresh:Slot[]|undefined=step.seats==="use"?step.slots:undefined;
    if(step.seats==="refetch"){try{fresh=(await accountPost<{slots:Slot[]}>("characters")).slots;}catch{}}
    busy=false;
    if(fresh)slots=fresh;
    selected=selectAfterDelete(slots,selected);
    buildSeats();
    if(request===r&&dialog.open)dialog.close();
    update();say(step.page);
    // ปุ่มถังที่โฟกัสอยู่หายไปกับช่องที่ลบ: ให้โฟกัสกลับมาที่ช่องที่เลือก (ถ้าผู้เล่นไม่ได้ไปโฟกัสที่อื่นแล้ว)
    if(open||!document.activeElement||document.activeElement===document.body)buttons[selected]?.focus();
  };
  const activate=()=>{const slot=slots[selected];if(!slot||busy)return;if(slot.character)enterGame(slot);else create(slot);};
  enter.onclick=activate;
  root.querySelectorAll<HTMLButtonElement>("[data-lang]").forEach(b=>b.onclick=()=>{
    // (G15.79) หน้าจริง: ทั้งเกมเปลี่ยนภาษา (โหลดหน้าใหม่) · ตอนพัฒนา: เฉพาะหน้านี้เหมือนเดิม
    const picked=b.dataset.lang==="en";if(chooseEntryLanguage(picked?"en":"th"))return;
    english=picked;update();});
  q<HTMLButtonElement>(".stage-logout").onclick=async()=>{if(busy)return;busy=true;update();try{await accountPost("logout");location.assign(accountHref());}catch{busy=false;update();message.textContent=t("ออกจากระบบไม่สำเร็จ กรุณาลองอีกครั้ง","Sign out failed. Try again.");}};
  update();message.textContent=t("กำลังโหลดตัวละคร…","Loading characters…");
  try {
    slots=(await accountPost<{slots:Slot[]}>("characters")).slots;
    selected=Math.max(0,slots.findIndex(s=>s.character!==null));
    const requested=new URLSearchParams(location.search).get("slot");
    const requestedIndex=slots.findIndex(s=>s.slot===requested);
    if(requestedIndex>=0)selected=requestedIndex;
    buildSeats();
    message.textContent="";update();
    // (G1.48) หน้าเกมส่งกลับมาเพราะตัวนี้ต้องตั้งชื่อใหม่: เปิดกล่องให้เลย
    if(requestedIndex>=0&&slots[requestedIndex]!.character?.mustRename)enterGame(slots[requestedIndex]!);
    // (G18.67) สคริปต์ของหน้าเกมโหลดล่วงหน้าแบบลำดับต่ำ เมื่อภาพของหน้านี้โหลดครบแล้ว: ภาพตัวละคร ภาพหน้าสร้างตัวละคร รูปในหน้า
    // ยังไม่มีตัวละครเลย = รอหน้าสร้างตัวละครโหลดภาพเสร็จก่อน (ผู้เล่นใหม่ต้องสร้างก่อนเข้าเกม ภาพหน้านั้นสำคัญกว่า)
    const hadCharacter=slots.some(s=>s.character);
    void startGamePrefetch(()=>{
      const creator=creatorLoadState();
      return document.readyState!=="complete"||painting>0||creator.loading>0||(!hadCharacter&&creator.started===0)
        ||[...document.images].some(img=>!img.complete&&img.loading!=="lazy");
    });
    if(!hadCharacter)prefetchTown(); // (G18.67 ต่อ) ยังไม่มีตัวละคร = แมพถัดไปคือเมือง
  }catch{message.textContent=t("โหลดตัวละครไม่ได้ กรุณารีเฟรชหน้า","Could not load characters. Refresh to retry.");}
}
