// (G1.43 · แชมป์ · เจ้าของสั่ง 31 ธ.ค. 2026) ลืมรหัสผ่านที่หน้าเข้าสู่ระบบ
// ขั้น 1 ใส่ชื่อบัญชีหรืออีเมล → ขั้น 2 ใส่รหัสจากเมล (หรือรหัสกู้จากทีมงาน) กับรหัสผ่านใหม่ → เข้าเกมเลย
// เซิร์ฟเวอร์ตอบเหมือนกันทุกกรณีเมื่อขอรหัส หน้านี้จึงบอกได้แค่ "ถ้าผูกอีเมลไว้"
import {accountPost,type AccountStatus} from "../logic/account.ts";
import {forgotWhoProblem,passwordProblem} from "./account-rules.ts";
const q=<T extends HTMLElement>(s:string)=>document.querySelector<T>(s)!;
export const FORGOT_TEXT={
 ask:"ใส่ชื่อบัญชีหรืออีเมลที่ผูกไว้ เราจะส่งรหัสไปทางเมล",
 off:"ระบบส่งอีเมลยังไม่เปิด ติดต่อทีมงานเพื่อขอรหัสกู้บัญชี แล้วกด “มีรหัสแล้ว”",
 sent:"ถ้าบัญชีนี้ผูกอีเมลไว้ รหัสจะไปถึงในไม่กี่นาที ถ้าไม่เจอให้ดูในสแปม",
 have:"ใส่รหัสจากอีเมล หรือรหัสกู้จากทีมงาน",
};
/** done = ไปหน้าถัดไปหลังตั้งรหัสใหม่ · close = กลับฟอร์มเข้าสู่ระบบ */
export function initForgot(done:()=>void){
 const login=q<HTMLFormElement>("form"),tabs=q(".account-tabs"),title=q("h1"),heading=title.textContent;
 const form=q<HTMLFormElement>("#forgot-form"),who=q<HTMLInputElement>("#forgot-who"),code=q<HTMLInputElement>("#forgot-code"),next=q<HTMLInputElement>("#forgot-password"),repeat=q<HTMLInputElement>("#forgot-repeat");
 const step2=q("#forgot-step2"),note=q("#forgot-note"),message=q("#forgot-message"),submit=q<HTMLButtonElement>("#forgot-submit"),again=q<HTMLButtonElement>("#forgot-again"),have=q<HTMLButtonElement>("#forgot-have");
 let mail=false,second=false,timer:ReturnType<typeof setInterval>|undefined;
 const show=(two:boolean)=>{
  second=two;step2.hidden=!two;have.hidden=two;again.hidden=!two||!mail;message.textContent="";
  note.textContent=two?FORGOT_TEXT.have:mail?FORGOT_TEXT.ask:FORGOT_TEXT.off;
  submit.textContent=two?"ตั้งรหัสผ่านใหม่":"ส่งรหัสไปที่อีเมล";submit.disabled=!two&&!mail;
 };
 const toggle=(open:boolean)=>{form.hidden=!open;login.hidden=open;tabs.hidden=open;title.textContent=open?"ลืมรหัสผ่าน":heading;clearInterval(timer);code.value=next.value=repeat.value=""};
 const count=()=>{
  clearInterval(timer);const until=Date.now()+60_000;
  const tick=()=>{const left=Math.ceil((until-Date.now())/1000);again.disabled=left>0;again.textContent=left>0?"ส่งรหัสอีกครั้งได้ในอีก "+left+" วินาที":"ส่งรหัสอีกครั้ง";if(left<=0)clearInterval(timer)};
  timer=setInterval(tick,1000);tick();
 };
 const run=async(work:()=>Promise<void>)=>{
  const text=submit.textContent;submit.disabled=true;message.textContent="";submit.textContent="กำลังตรวจสอบ…";
  try{await work()}catch(e){submit.textContent=text;submit.disabled=false;message.textContent=e instanceof Error?e.message:"กรุณาลองใหม่"}
 };
 const sendCode=()=>run(async()=>{await accountPost("forgot",{who:who.value.trim()});show(true);note.textContent=FORGOT_TEXT.sent;count();code.focus()});
 const whoOk=()=>{const bad=forgotWhoProblem(who.value);if(bad){message.textContent=bad;who.focus()}return!bad};
 q<HTMLButtonElement>("#forgot").onclick=()=>{who.value=q<HTMLInputElement>("#username").value.trim();toggle(true);show(false);who.focus()};
 q<HTMLButtonElement>("#forgot-back").onclick=()=>{if(second)show(false);else toggle(false)};
 have.onclick=()=>{if(!whoOk())return;show(true);again.disabled=false;again.textContent="ส่งรหัสอีกครั้ง";code.focus()};
 again.onclick=()=>{if(whoOk())void sendCode()};
 form.onsubmit=e=>{
  e.preventDefault();
  if(!whoOk())return;
  if(!second){void sendCode();return}
  if(!code.value.trim()){message.textContent="กรอกรหัสยืนยันก่อน";code.focus();return}
  const bad=passwordProblem(next.value)??(next.value===repeat.value?undefined:"รหัสผ่านทั้งสองช่องไม่ตรงกัน");
  if(bad){message.textContent=bad;next.focus();return}
  void run(async()=>{await accountPost("reset",{who:who.value.trim(),code:code.value.trim(),password:next.value});code.value=next.value=repeat.value="";done()});
 };
 /** mail = ส่งเมลได้ */
 return(recovery:AccountStatus["recovery"])=>{mail=recovery?.mail===true};
}
