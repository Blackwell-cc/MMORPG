import { initTouchPage } from "../src/ui/touch-page.ts";
import { entryEnglish, startLanguage } from "../src/logic/language.ts";
import { accountStatus, accountHref, accountPost } from "../src/logic/account.ts";
import archer from "./archer.png?url";
import mage from "./mage-03.png?url";
import { classGameHref, pickerUsesSharedServer } from "../src/logic/class-pick.ts";
// (G18.67) endpoint.ts ไม่ดึงสคริปต์ connection (Colyseus ข้อมูลแมพ) มาหน้าเลือกตัวละคร
import { defaultEndpoint } from "../src/net/endpoint.ts";
import { fetchBetaInfo } from "../src/logic/invite-code.ts";
import { watchUpdates } from "../src/ui/update-notice.ts";

// (G18.29 แชมป์ ทีม H) ไฟล์ build จริง (เบต้าออนไลน์): ไม่มี /__playtest ไม่สลับพอร์ต ไม่มีห้อง Warrior Lv.10
// เลือกแล้วไปหน้าเกมบนเซิร์ฟเวอร์เดียวกันทันที · เซิร์ฟเวอร์ไม่เปิดคลาสทดลอง = กลับหน้าเกมแบบเดิม (Warrior)
const online = import.meta.env.PROD;
const sharedServer = pickerUsesSharedServer(location.search, online, /^(1|true)$/i.test(import.meta.env.VITE_UPCLASS_CLASSES ?? ""));

// (G17.42) หน้านี้เปิดค้างไว้แล้วเกมอัปเดต: ขึ้นแผงให้รีเฟรช
startLanguage(); // (G15.79)
initTouchPage();
if (online) watchUpdates(() => fetchBetaInfo(defaultEndpoint()));

type Job = "warrior" | "mage" | "archer" | "assassin" | "cleric";
if (import.meta.env.DEV && import.meta.env.VITE_UPCLASS_ASSASSIN === "1") {
  const button = document.querySelector<HTMLButtonElement>('[data-card="assassin"]')!;
  button.hidden = false;
  document.querySelector<HTMLButtonElement>('[data-job="assassin"]')!.hidden = false;
  document.querySelector<HTMLImageElement>("#assassin")!.src = new URL("../../../previews/assassin-concept/02-A-intermediate.png", import.meta.url).href;
}
const clericMode = import.meta.env.DEV && import.meta.env.VITE_UPCLASS_CLERIC === "1";
if (clericMode) {
  for (const node of document.querySelectorAll<HTMLElement>('[data-card="cleric"],[data-job="cleric"]')) node.hidden=false;
  void import("../src/art/world/cleric-art.ts").then(async art => {
    await art.ready();
    document.querySelector<HTMLImageElement>("#cleric")!.src=art.portrait()!.url;
  });
}
type Card = Job | "extra";
const jobs = { warrior: "Warrior", mage: "Mage", archer: "Archer", assassin: "Assassin", cleric: "Cleric" };
const cards = document.querySelectorAll<HTMLButtonElement>("[data-card]");
const options = document.querySelectorAll<HTMLButtonElement>("[data-job]");
const choice = document.querySelector<HTMLElement>("#choice")!;
const enter = document.querySelector<HTMLButtonElement>("#enter")!;
const note = document.querySelector<HTMLParagraphElement>("#note")!;
const lab = document.querySelector<HTMLButtonElement>("#lab")!;
let card: Card = "warrior";
let extra: Job = "warrior";
let revision = 0;
// ปุ่มห้อง Warrior Lv.10 ซ่อนไว้ใน HTML (ไม่กระพริบบนเบต้า) · ตอนพัฒนาแสดงตามเดิม
lab.hidden = sharedServer;
const extraKey = (job: Job) => job !== "warrior" ? "upclass.extra.shared." + job : "upclass.extra.warrior";

function select(next: Card) {
  card = next;
  revision++;
  for (const b of cards) b.setAttribute("aria-pressed", String(b.dataset.card === card));
  for (const b of options) b.setAttribute("aria-pressed", String(b.dataset.job === extra));
  choice.hidden = card !== "extra";
  const job = card === "extra" ? extra : card;
  const exists = localStorage.getItem(extraKey(job));
  enter.querySelector("span")!.textContent = card !== "extra" ? "เข้าเกมด้วย " + jobs[job]
    : (exists ? "เข้าช่องสำรอง " : "สร้างตัวละคร ") + jobs[job];
  note.className = "";
  note.textContent = card === "extra"
    ? "มีช่องสำรองอาชีพละ 1 ช่อง · ตั้งชื่อเมื่อเข้าเกมครั้งแรก"
    : card === "cleric" ? "คลิกมอนเพื่อล็อกเป้าแล้วเดินยิงแสงขาวทองด้วย WASD" : card === "assassin" ? "คลิกมอนเพื่อเข้าประชิดและฟันมีดคู่ · เซฟแยกในเครื่อง" : card === "archer" ? "คลิกมอนเพื่อล็อกเป้า · เดินและยิงต่อเนื่องได้ด้วย WASD" : card === "mage" ? "เล่นร่วมกับ Warrior ในแผนที่เดียวกัน · แยกเซฟตามตัวละคร" : "ใช้เซฟ Warrior เดิมบนเบราว์เซอร์นี้";
  if (online && job !== "warrior") note.textContent += " · อาชีพทดลอง ตัวละครอาจถูกรีเซ็ตเมื่อเปิดอาชีพจริง";
}

async function launch(target: Job | "lab") {
  if (sharedServer) {
    if (target === "lab") return;
    if (card === "extra") localStorage.setItem(extraKey(target), "1");
    location.assign(classGameHref(location.search, target, card === "extra"));
    return;
  }
  const id = ++revision;
  note.className = "";
  note.textContent = "กำลังเชื่อมต่อเซิร์ฟเวอร์…";
  try {
    const reply = await fetch("/__playtest/" + target, { cache: "no-store" });
    if (id !== revision) return;
    if (reply.status !== 204) throw Error();
    const url = new URL(target === "cleric" ? "/?cleric=1" : target === "assassin" ? "/?assassin=1" : target === "archer" ? "/?archer=1" : target === "mage" ? "/?mage=1"
      : target === "lab" ? "/?port=28914" : "/?play=warrior", location.href);
    const port = reply.headers.get("X-Playtest-Port");
    if (port && target !== "lab") url.searchParams.set("port",port);
    if (card === "extra" && target !== "lab") {
      url.searchParams.set("slot", "picker-extra");
      localStorage.setItem(extraKey(target), "1");
    }
    location.assign(url);
  } catch {
    if (id !== revision) return;
    note.className = "error";
    note.textContent = "ห้อง " + (target === "lab" ? "Warrior Lv.10" : jobs[target]) + " ยังไม่เปิด · เปิดเซิร์ฟเวอร์แล้วลองอีกครั้ง";
  }
}

for (const button of cards) button.onclick = () => select(button.dataset.card as Card);
for (const button of options) button.onclick = () => { extra = button.dataset.job as Job; select("extra"); };
enter.onclick = () => launch(card === "extra" ? extra : card);
lab.onclick = () => launch("lab");
window.addEventListener("pageshow", () => select(card));
select(clericMode ? "cleric" : "warrior");
const oldPicker=document.querySelector<HTMLElement>("main")!;
oldPicker.hidden=true;
// (G18.67) ภาพการ์ด Mage/Archer ของหน้าเลือกแบบเดิม โหลดเมื่อแสดงหน้านั้น (หน้าเลือกตัวละครแบบใหม่ไม่ใช้ ~350 kB)
const showOldPicker=()=>{
 document.querySelector<HTMLImageElement>("#mage")!.src = mage;
 document.querySelector<HTMLImageElement>("#archer")!.src = archer;
 oldPicker.hidden=false;
};
// (G18.67) สคริปต์ของหน้าโหลดไม่ได้ (เน็ตหลุด หรือเซิร์ฟเวอร์อัปเดตแล้ว ไฟล์ชื่อเดิมหายไป): บอกตรง ๆ พร้อมปุ่มโหลดใหม่ ไม่ปล่อยหน้าว่าง
const reloadLine=()=>{
 if(document.querySelector(".reload-line"))return;
 const en=entryEnglish();
 const line=document.createElement("p");
 line.className="account-line reload-line";line.setAttribute("role","alert");
 line.textContent=en?"Some game files did not load · ":"โหลดไฟล์ของหน้าไม่ครบ · ";
 const again=document.createElement("button");again.type="button";again.textContent=en?"Reload":"โหลดใหม่";
 again.onclick=()=>location.reload();
 line.append(again);
 const message=document.querySelector(".stage-message");
 if(message)message.after(line);else document.body.append(line);
};
window.addEventListener("vite:preloadError",reloadLine);
void accountStatus().then(async status=>{
 if(status?.characterEntry){
   if(!status.authenticated){location.replace(accountHref());return;}
   let stages:typeof import("./character-stages.ts");
   try{stages=await import("./character-stages.ts");}catch{reloadLine();return;}
   await stages.showCharacterStages();return;
 }
 showOldPicker();
 if (online) {
   enter.disabled = true;
   const info=await fetchBetaInfo(defaultEndpoint());
   if (info?.trialClasses !== true) {location.replace(classGameHref(location.search));return;}
   enter.disabled = false;
 }
 if(!status?.enabled)return;
 if(!status.authenticated){location.replace(accountHref());return}
 const line=document.createElement("p");
 line.className="account-line";
 const label=document.createElement("span");label.textContent="บัญชี "+status.username+" · ";
 const logout=document.createElement("button");logout.type="button";logout.textContent="ออกจากระบบ";
 logout.onclick=()=>{logout.disabled=true;void accountPost("logout").then(()=>location.assign(accountHref())).catch(()=>{logout.disabled=false;logout.textContent="ลองออกจากระบบอีกครั้ง"})};
 line.append(label,logout);document.querySelector("main")!.append(line);
}).catch(()=>{showOldPicker();note.textContent="ติดต่อระบบบัญชีไม่ได้ กรุณาโหลดใหม่";enter.disabled=true});
