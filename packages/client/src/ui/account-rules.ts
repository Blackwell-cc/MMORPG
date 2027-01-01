// (G1.32 G1.33) กติกาของหน้าบัญชีที่ทดสอบได้โดยไม่ต้องมีหน้าเว็บ
/** หน้าของเกมที่ไปต่อได้หลังเข้าสู่ระบบ */
const GAME_PAGES=new Set(["/","/index.html","/characters.html","/characters"]);
/** ที่อยู่หลังเข้าสู่ระบบ: เฉพาะหน้าของเกมในเว็บเดียวกัน (อ่านแบบเดียวกับเบราว์เซอร์) · อย่างอื่น = undefined */
export function nextPage(next:string|null|undefined,origin:string):string|undefined{
 if(!next)return undefined;
 let url:URL;try{url=new URL(next,origin)}catch{return undefined}
 if(url.origin!==origin||url.username||url.password||!GAME_PAGES.has(url.pathname))return undefined;
 return url.pathname+url.search;
}
/** (G17.72) มาจากลิงก์เดิมของเกม (server/src/beta/moved-site.ts): ใบผ่านทาง รหัสเชิญที่เครื่องจำไว้ และหน้าที่จะไปต่อ อยู่หลัง # */
export function readArrival(hash:string):{pass?:string;invite?:string;next?:string}|undefined{
 const got=new URLSearchParams(hash.replace(/^#/,""));
 const pass=got.get("pass")||undefined,invite=got.get("invite")||undefined,next=got.get("next")||undefined;
 return pass||invite||next?{pass,invite,next}:undefined;
}
export const USERNAME_HELP="ชื่อบัญชีใช้ได้เฉพาะ A–Z ตัวเลข และ _ จำนวน 3–24 ตัว ไม่มีเว้นวรรคตรงกลาง";
/** ตัดช่องว่างหน้าและหลังชื่อบัญชี (มาจากแป้นมือถือหรือการวาง) · error = ข้อความที่ผู้เล่นเห็น */
export function checkUsername(raw:string):{name:string;error?:string}{
 const name=raw.trim();
 if(!name)return{name,error:"กรอกชื่อบัญชีก่อน"};
 return/^[a-zA-Z0-9_]{3,24}$/.test(name)?{name}:{name,error:USERNAME_HELP};
}
/** (G1.43) ช่อง "ชื่อบัญชีหรืออีเมล" ของหน้าลืมรหัสผ่าน */
export function forgotWhoProblem(raw:string):string|undefined{
 const text=raw.trim();
 if(!text)return "กรอกชื่อบัญชีหรืออีเมลก่อน";
 if(text.includes("@"))return/^\S+@\S+\.\S+$/.test(text)?undefined:"อีเมลไม่ถูกต้อง ตรวจตัวสะกดอีกครั้ง";
 return checkUsername(text).error;
}
/** รหัสผ่านใช้ตามที่พิมพ์ทุกตัว (ไม่ตัดช่องว่าง) ตรวจเฉพาะความยาว */
export function passwordProblem(password:string):string|undefined{
 return password.length<8||password.length>128?"ใช้รหัสผ่านตั้งแต่ 8 ถึง 128 ตัวอักษร":undefined;
}
