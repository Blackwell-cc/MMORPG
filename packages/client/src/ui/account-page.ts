import {initTouchPage} from "./touch-page.ts";
import {accountStatus,accountPost} from "../logic/account.ts";
import {prefetchTown,startGamePrefetch,stopGamePrefetch} from "../logic/game-prefetch.ts";
import {fetchBetaInfo} from "../logic/invite-code.ts";
import {defaultEndpoint} from "../net/endpoint.ts";
import {watchUpdates} from "./update-notice.ts";
import {checkUsername,nextPage,passwordProblem} from "./account-rules.ts";
// (G17.42) หน้านี้เปิดค้างไว้แล้วเกมอัปเดต: ขึ้นแผงให้รีเฟรช
initTouchPage();
if(import.meta.env?.PROD)watchUpdates(()=>fetchBetaInfo(defaultEndpoint()));
const q=<T extends HTMLElement>(s:string)=>document.querySelector<T>(s)!;
const form=q<HTMLFormElement>("form"),username=q<HTMLInputElement>("#username"),password=q<HTMLInputElement>("#password"),confirm=q<HTMLInputElement>("#confirm"),submit=q<HTMLButtonElement>("#submit"),message=q("#message");
const params=new URLSearchParams(location.search);
const pickerTarget="/characters.html"+(params.has("port")?"?port="+encodeURIComponent(params.get("port")!):"");
// (G1.32) ไปต่อเฉพาะหน้าของเกมในเว็บนี้ (account-rules.ts)
let target=nextPage(params.get("next"),location.origin)??pickerTarget;
let mode="login";
let freshEntry=false;
for(const name of ["login","register"]){
 q<HTMLButtonElement>("#"+name).onclick=()=>{
  mode=name;if(name==="register")prefetchTown();message.textContent="";q("#legacy-row").hidden=freshEntry||name!=="register";q("#confirmation").hidden=name!=="register";confirm.required=name==="register";
  password.autocomplete=name==="register"?"new-password":"current-password";submit.textContent=name==="register"?"สร้างบัญชี":"เข้าสู่ระบบ";
  for(const id of ["login","register"])q("#"+id).setAttribute("aria-selected",String(id===name));
 };
}
q<HTMLButtonElement>("#reveal").onclick=()=>{const reveal=password.type==="password";password.type=reveal?"text":"password";q("#reveal").textContent=reveal?"ซ่อนรหัสผ่าน":"แสดงรหัสผ่าน";q("#reveal").setAttribute("aria-pressed",String(reveal))};
form.onsubmit=async e=>{
 e.preventDefault();
 // (G1.33) ฟอร์มเป็น novalidate: ตัดช่องว่างหน้าและหลังชื่อบัญชีก่อนตรวจ แล้วบอกเป็นภาษาไทย · รหัสผ่านไม่แตะ
 const account=checkUsername(username.value);username.value=account.name;
 if(account.error){message.textContent=account.error;username.focus();return}
 const badPassword=passwordProblem(password.value);
 if(badPassword){message.textContent=badPassword;password.focus();return}
 if(mode==="register"&&password.value!==confirm.value){message.textContent="รหัสผ่านทั้งสองช่องไม่ตรงกัน";confirm.focus();return}
 // (G9.97) กดส่ง: หยุดโหลดล่วงหน้า (ไฟล์ที่ค้างถูกตัดตอนย้ายหน้าอยู่แล้ว) เน็ตช้าว่างให้คำขอบัญชีและหน้าถัดไปทันที
 submit.disabled=true;stopGamePrefetch();message.textContent="กำลังตรวจสอบ…";
 try{
 const legacy:Array<{job:string;slot:string;key:string}>=[];
 if(mode==="register"&&!freshEntry&&q<HTMLInputElement>("#legacy").checked){
  for(const job of ["warrior","mage","archer"])for(const slot of ["main","extra"]){
   const base=slot==="main"?"": "picker-extra";
   const suffix=job==="warrior"?base:job+"."+(base||"main.default");
   const key=localStorage.getItem("upclass.playerKey"+(suffix?"."+suffix:""));
   if(key)legacy.push({job,slot,key});
  }
 }
 await accountPost(mode,{username:account.name,password:password.value,legacy});password.value="";confirm.value="";location.assign(target)}
 catch(error){void startGamePrefetch(pageBusy);message.textContent=error instanceof Error?error.message:"กรุณาลองใหม่";submit.disabled=false}
};
// (G9.97 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ระหว่างผู้เล่นพิมพ์: โหลดสคริปต์ของหน้าเกมล่วงหน้า หลังภาพและฟอนต์ของหน้านี้ครบ (ทุกคนต้องใช้ ไม่ขึ้นกับบัญชี)
// แท็บสร้างบัญชี = บัญชีใหม่ ตัวละครแรกเริ่มที่เมือง: ต่อคิวด้วยไฟล์ของการเข้าเมืองครั้งแรก · Save-Data / ?prefetch=0 = ไม่โหลด (game-prefetch.ts)
const pageBusy=()=>document.readyState!=="complete"||document.fonts?.status==="loading"||[...document.images].some(img=>!img.complete);
// ภาพและแบบอักษรของหน้าเข้าก่อน แล้วจึงโหลดล่วงหน้า (ส่งไม่ผ่านแล้วเริ่มใหม่ด้วยกติกาเดียวกัน)
void startGamePrefetch(pageBusy);
void accountStatus().then(status=>{
 freshEntry=status?.characterEntry===true;if(freshEntry){q("#legacy-row").hidden=true;target=pickerTarget;}
 if(!status?.enabled){submit.disabled=true;message.textContent="ระบบบัญชียังไม่เปิดบนเซิร์ฟเวอร์นี้"}
 else if(status.authenticated)location.replace(target);
}).catch(()=>{submit.disabled=true;message.textContent="ติดต่อระบบบัญชีไม่ได้ กรุณาโหลดใหม่"});
