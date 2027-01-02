import {initTouchPage} from "./touch-page.ts";
import {accountStatus,accountPost} from "../logic/account.ts";
import {fetchBetaInfo,loadInviteCode,saveInviteCode} from "../logic/invite-code.ts";
import {defaultEndpoint} from "../net/endpoint.ts";
import {watchUpdates} from "./update-notice.ts";
import {checkUsername,nextPage,passwordProblem,readArrival} from "./account-rules.ts";
import {PAGES} from "../logic/pages.ts";
import {initForgot} from "./account-forgot.ts";
import {startLanguage,TWO_LANGUAGES} from "../logic/language.ts";
import {languageSwitch} from "./language-switch.ts";
// (G17.42) หน้านี้เปิดค้างไว้แล้วเกมอัปเดต: ขึ้นแผงให้รีเฟรช
initTouchPage();
if(import.meta.env?.PROD)watchUpdates(()=>fetchBetaInfo(defaultEndpoint()));
const q=<T extends HTMLElement>(s:string)=>document.querySelector<T>(s)!;
// (G15.79) ครั้งแรกเลือกภาษาตามเบราว์เซอร์ให้ก่อน · ปุ่มอยู่บนการ์ด เปลี่ยนได้ทุกเมื่อ
startLanguage();
if(TWO_LANGUAGES)q(".account-card").before(languageSwitch(q("main"),"account-language"));
const form=q<HTMLFormElement>("form"),username=q<HTMLInputElement>("#username"),password=q<HTMLInputElement>("#password"),confirm=q<HTMLInputElement>("#confirm"),submit=q<HTMLButtonElement>("#submit"),message=q("#message");
const params=new URLSearchParams(location.search);
const pickerTarget=PAGES.characters+(params.has("port")?"?port="+encodeURIComponent(params.get("port")!):"");
// (G1.32) ไปต่อเฉพาะหน้าของเกมในเว็บนี้ (account-rules.ts)
// (G17.72) มาจากลิงก์เดิม: ลบใบผ่านทางออกจากช่องที่อยู่ทันที
const arrival=readArrival(location.hash);
if(arrival)history.replaceState(null,"",location.pathname+location.search);
if(arrival?.invite&&!loadInviteCode())saveInviteCode(arrival.invite);
let target=nextPage(params.get("next")??arrival?.next,location.origin)??pickerTarget;
let mode="login";
let freshEntry=false,canForgot=false,friendCodes=false;
// (G11.119) โค้ดเพื่อนใส่ได้ตอนสร้างบัญชีเท่านั้น
const friendCode=q<HTMLInputElement>("#friend-code"),showFriend=()=>{q("#friend-row").hidden=!friendCodes||mode!=="register"};
for(const name of ["login","register"]){
 q<HTMLButtonElement>("#"+name).onclick=()=>{
  mode=name;message.textContent="";q("#legacy-row").hidden=freshEntry||name!=="register";q("#confirmation").hidden=name!=="register";confirm.required=name==="register";
  password.autocomplete=name==="register"?"new-password":"current-password";submit.textContent=name==="register"?"สร้างบัญชี":"เข้าสู่ระบบ";
  q("#forgot").hidden=!canForgot||name==="register";showFriend();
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
 submit.disabled=true;message.textContent="กำลังตรวจสอบ…";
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
 await accountPost(mode,{username:account.name,password:password.value,legacy,...(mode==="register"&&friendCode.value.trim()?{friendCode:friendCode.value}:{})});password.value="";confirm.value="";location.assign(target)}
 catch(error){message.textContent=error instanceof Error?error.message:"กรุณาลองใหม่";submit.disabled=false}
};
// (G17.49 แชมป์ 29 ธ.ค. 2026) เดิม (G9.97) หน้านี้โหลดไฟล์ของเกมล่วงหน้าระหว่างพิมพ์ · ตอนนี้ไฟล์ของเกมต้องเข้าสู่ระบบก่อน คิวจึงเริ่มที่หน้าเลือกตัวละคร
// (G1.43) ปุ่มลืมรหัสผ่าน
const setForgot=initForgot(()=>location.assign(target));
const arrived=async()=>{const status=await accountStatus();if(!arrival?.pass||status?.authenticated)return status;
 // ใบหมดเวลาหรือใช้แล้ว = เข้าสู่ระบบด้วยรหัสตามปกติ
 return accountPost("arrive",{pass:arrival.pass}).then(()=>accountStatus(),()=>status)};
void arrived().then(status=>{setForgot(status?.recovery);canForgot=!!status?.recovery;friendCodes=!!status?.codes;showFriend();q("#forgot").hidden=!canForgot||mode==="register";
 freshEntry=status?.characterEntry===true;if(freshEntry){q("#legacy-row").hidden=true;target=pickerTarget;}
 if(!status?.enabled){submit.disabled=true;message.textContent="ระบบบัญชียังไม่เปิดบนเซิร์ฟเวอร์นี้"}
 else if(status.authenticated)location.replace(target);
}).catch(()=>{submit.disabled=true;message.textContent="ติดต่อระบบบัญชีไม่ได้ กรุณาโหลดใหม่"});
