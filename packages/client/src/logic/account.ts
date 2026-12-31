import {defaultEndpoint} from "../net/endpoint.ts";
export interface AccountStatus{enabled:boolean;authenticated:boolean;username?:string;characterEntry?:boolean;
 /** (G1.42) mail = เซิร์ฟเวอร์ส่งเมลได้ · email = เมลที่ผูกแล้ว ปิดบางส่วน */
 recovery?:{mail:boolean;email?:string};
 /** (G11.103) เซิร์ฟเวอร์รับการกรอกโค้ด */
 codes?:boolean}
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
 if(!res.ok)throw new Error(data.message??"กรุณาลองใหม่");
 return data as T;
}
export function accountHref(){
 const url=new URL("/account.html",location.origin);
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
