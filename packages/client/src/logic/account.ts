import {defaultEndpoint} from "../net/endpoint.ts";
import {PAGES} from "./pages.ts";
import {loadAccountWords,serverText} from "./server-words.ts";
import {SettingsSendError,type SettingsPost} from "./player-storage.ts";
export interface AccountStatus{enabled:boolean;authenticated:boolean;username?:string;characterEntry?:boolean;
 /** (G1.42) mail = เซิร์ฟเวอร์ส่งเมลได้ · email = เมลที่ผูกแล้ว ปิดบางส่วน */
 recovery?:{mail:boolean;email?:string};
 /** (G11.103) เซิร์ฟเวอร์รับการกรอกโค้ด */
 codes?:boolean;
 /** (G15.70) เซิร์ฟเวอร์จำการตั้งค่าของผู้เล่น */
 settings?:boolean}
/** ช่องตัวละครที่หน้าเกมนี้กำลังเล่น (จากที่อยู่ของหน้า) */
export function playingSlot(search:string):"main"|"extra"|"third"{
 const slot=new URLSearchParams(search).get("slot");
 return slot==="picker-extra"||slot==="extra"?"extra":slot==="third"?"third":"main";
}
export async function accountStatus():Promise<AccountStatus|undefined>{
 const res=await fetch(defaultEndpoint()+"/account-api/status",{credentials:"include",signal:AbortSignal.timeout(8000)});
 if(res.status===404)return undefined;
 if(!res.ok)throw new Error("ติดต่อระบบบัญชีไม่ได้");
 return res.json();
}
export async function accountPost<T={username?:string;ticket?:string}>(path:string,body:unknown={}):Promise<T>{
 const res=await fetch(defaultEndpoint()+"/account-api/"+path,{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 let data;try{data=await res.json()}catch{throw new Error("ติดต่อระบบบัญชีไม่ได้ กรุณาลองใหม่")}
 if(!res.ok){await loadAccountWords();throw Object.assign(new Error(data.message?serverText(data.message):"กรุณาลองใหม่"),{status:res.status});}
 return data as T;
}
/** (G15.70) การตั้งค่าของผู้เล่น · keepalive = ไปถึงแม้หน้าปิดแล้ว · ออกจากระบบแล้วหรือเป็นของบัญชีอื่น = ไม่ส่งซ้ำ */
export const settingsPost:SettingsPost=async(path,body,keepalive)=>{
 const res=await fetch(defaultEndpoint()+"/account-api/"+path,{method:"POST",credentials:"include",keepalive,headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw new SettingsSendError(res.status>=400&&res.status<500&&res.status!==429&&res.status!==408);
 return res.json();
};
export function accountHref(){
 const url=new URL(PAGES.signIn,location.origin);
 url.searchParams.set("next",location.pathname+location.search);
 const port=new URLSearchParams(location.search).get("port");if(port)url.searchParams.set("port",port);
 return url.pathname+url.search;
}
export async function requireAccount(){
 let status:AccountStatus|undefined;
 try{status=await accountStatus()}catch{location.replace(accountHref());return false}
 if(status?.enabled&&!status.authenticated){location.replace(accountHref());return false}
 return true;
}
