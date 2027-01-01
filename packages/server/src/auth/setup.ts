import type {IncomingMessage,ServerResponse} from "node:http";
import {Room,ServerError} from "colyseus";
import type {CreateServerOptions} from "../app.ts";
import {Accounts,AccountError,SESSION_MAX_MS,checkNewPassword} from "./accounts.ts";
import {accountCookie as cookie,cookieName} from "./cookie.ts";
import type {CharacterEntry} from "./character-entry.ts";
import {MAIL_OFF,type AccountRecovery} from "./recovery.ts";
import {entryMapHint} from "./entry-hint.ts";
import type {RedeemCodes} from "./redeem.ts";
import type {PlayerSettings} from "./player-settings.ts";
import type {MovedSite} from "../beta/moved-site.ts";
import {SETTINGS_REQUEST_BYTES} from "@upclass/shared/player-settings.ts";
import type {SeatGate} from "./seat-gate.ts";
/** (G1.48) เหตุที่เข้าห้องไม่ได้ (รหัส 4214) จนกว่าจะตั้งชื่อใหม่ผ่าน /account-api/rename-character */
export const MUST_RENAME="ต้องตั้งชื่อใหม่ก่อนเข้าเกม";
type Middleware=(req:IncomingMessage,res:ServerResponse,next:()=>void)=>void;
async function body(req:IncomingMessage,limit=4096){
 let text="",large=false;
 for await(const chunk of req){if(!large){text+=String(chunk);if(Buffer.byteLength(text)>limit){large=true;text=""}}}
 if(large)throw new AccountError(413,"คำขอยาวเกินไป");
 try{return JSON.parse(text||"{}")}catch{throw new AccountError(400,"คำขอไม่ถูกต้อง")}
}
export function accountSetup(base:CreateServerOptions,accounts:Accounts,origin:string,secure:boolean,entry?:CharacterEntry,recovery?:AccountRecovery,codes?:RedeemCodes,settings?:PlayerSettings,moved?:MovedSite):CreateServerOptions{
 const allowed=new URL(origin).origin;
 if(secure&&!allowed.startsWith("https://"))throw new Error("Account origin must use HTTPS in production");
 const rates=new Map<string,{count:number;until:number}>();
 const send=(res:ServerResponse,status:number,data:unknown)=>{if(res.destroyed)return;res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer"});res.end(JSON.stringify(data))};
 const middleware:Middleware=(req,res,next)=>{
  const path=(req.url??"").split("?")[0]!;
  if(!path.startsWith("/account-api/"))return next();
  const incoming=req.headers.origin;
  // (G17.72) แท็บที่เปิดค้างบนชื่อเดิมยังใช้บัญชีได้จนกว่าจะรีเฟรช
  const old=!!moved&&incoming===moved.from&&moved.isOld(req.headers.host),own=incoming===allowed||old;
  if(incoming&&!own){send(res,403,{message:"ไม่อนุญาตคำขอจากเว็บไซต์นี้"});return}
  res.setHeader("Access-Control-Allow-Origin",old?moved!.from:allowed);res.setHeader("Access-Control-Allow-Credentials","true");res.setHeader("Vary","Origin");
  if(req.method==="OPTIONS"){res.setHeader("Access-Control-Allow-Headers","Content-Type");res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");res.statusCode=204;res.end();return}
  void (async()=>{
   try{
    if(req.method==="GET"&&path==="/account-api/status"){
     const session=accounts.session(cookie(req));return send(res,200,{enabled:true,authenticated:!!session,username:session?.username,...(entry?{characterEntry:true}:{}),...(recovery?{recovery:recovery.view(session?.id)}:{}),...(codes?{codes:true}:{}),...(settings?{settings:true}:{})});
    }
    if(req.method!=="POST"||!own||!req.headers["content-type"]?.startsWith("application/json"))throw new AccountError(403,"คำขอไม่ถูกต้อง");
    const now=Date.now();for(const [key,v]of rates)if(v.until<=now)rates.delete(key);
    const remote=req.socket.remoteAddress??"local";
    const forwarded=req.headers["cf-connecting-ip"];
    const ip=(remote==="127.0.0.1"||remote==="::1"||remote==="::ffff:127.0.0.1")&&typeof forwarded==="string"?forwarded:remote;
    const key=ip+":"+path,rate=rates.get(key)??{count:0,until:now+60000};rates.set(key,rate);
    // (G1.34) ที่อยู่มากผิดปกติ: ลืมอันเก่าสุด (เดิมตอบ 429 ทุกคน คนแปลกหน้าจึงกันทุกคนออกจากเกมได้)
    if(rates.size>2000)rates.delete(rates.keys().next().value!);
    if(++rate.count>(path.endsWith("ticket")?120:path.startsWith("/account-api/settings")?600:path==="/account-api/check-name"?300:20))throw new AccountError(429,"คำขอมากเกินไป กรุณารอสักครู่");
    // (G17.35) รอคิวตรวจรหัสผ่านตามลำดับ · ปิดหน้าระหว่างรอ = ออกจากคิว
    const leaving=new AbortController();res.on("close",()=>{if(!res.writableFinished)leaving.abort()});
    const turn={who:ip,signal:leaving.signal};
    const signIn=(token:string)=>res.setHeader("Set-Cookie",cookieName+"="+token+"; HttpOnly; SameSite=Lax; Path=/; Max-Age="+SESSION_MAX_MS/1000+(secure?"; Secure":""));
    // (G17.72) ขอใบผ่านทางบนชื่อเดิม แล้วแลกเป็นการเข้าสู่ระบบบนชื่อใหม่ · เข้าสู่ระบบบนชื่อใหม่อยู่แล้ว = ไม่สลับบัญชีให้
    if(moved&&path==="/account-api/move"){
     const mine=old?accounts.session(cookie(req)):undefined;
     if(!mine)throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
     return send(res,200,{pass:moved.issue(mine.id)});
    }
    if(moved&&path==="/account-api/arrive"){
     const here=accounts.session(cookie(req)),{pass}=await body(req),account=moved.take(pass);
     if(here)return send(res,200,{username:here.username});
     if(old||!account)throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
     const result=accounts.enter(account);
     signIn(result.token);accounts.recognise(result.username,ip);
     return send(res,200,{username:result.username});
    }
    if(path==="/account-api/login"||path==="/account-api/register"){
     const input=await body(req);
     const result=path.endsWith("register")?await accounts.register(input.username,input.password,entry?[]:input.legacy,turn,codes?.signUp(input.friendCode,ip)):await accounts.login(input.username,input.password,turn);
     signIn(result.token);
     return send(res,200,{username:result.username});
    }
    // (G1.43) ลืมรหัสผ่าน: ขอรหัสทางเมล (ตอบเหมือนกันทุกกรณี) แล้วตั้งรหัสใหม่ · ทำได้ทั้งก่อนเข้าสู่ระบบและในเกม
    if(recovery&&path==="/account-api/forgot"){
     const {who}=await body(req);
     if(!recovery.view().mail)throw new AccountError(503,MAIL_OFF);
     // คนที่เข้าสู่ระบบบัญชีนี้อยู่ (จำรหัสเดิมไม่ได้ ในเกม) ได้คำตอบตามจริง
     const mine=accounts.session(cookie(req));
     if(mine&&typeof who==="string"&&who.trim().toLowerCase()===mine.username)return send(res,200,await recovery.sendReset(mine,ip));
     // ตอบก่อนแล้วค่อยหาบัญชี: เวลาที่ใช้ไม่บอกว่ามีบัญชีหรือผูกเมลไว้ไหม
     send(res,200,{ok:true,wait:60});
     setImmediate(()=>{try{recovery.forgot(who,ip)}catch(e){console.error("[mail] ขอรหัสลืมรหัสผ่านไม่สำเร็จ",(e as Error).message)}});
     return;
    }
    if(recovery&&path==="/account-api/reset"){
     const input=await body(req);
     const result=await recovery.reset(input.who,input.code,input.password,turn,cookie(req));
     signIn(result.token);accounts.recognise(result.username,ip);
     return send(res,200,{username:result.username});
    }
    const token=cookie(req);const session=accounts.session(token);if(!token||!session)throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
    accounts.recognise(session.username,ip);
    // (G1.42 G1.44) ผูกอีเมลและเปลี่ยนรหัสผ่านในเกม
    // รอรับข้อมูลคำขอเสร็จแล้วตรวจเซสชันอีกครั้ง: คำขอที่เปิดค้างไว้ก่อนถูกตัดออก ผูกอีเมลต่อไม่ได้
    const alive=()=>{if(!accounts.session(token))throw new AccountError(401,"กรุณาเข้าสู่ระบบ")};
    if(recovery&&path==="/account-api/email-code"){const input=await body(req);alive();return send(res,200,await recovery.sendBind(session,input.email,input.password,turn))}
    if(recovery&&path==="/account-api/email-verify"){const {code}=await body(req);alive();return send(res,200,recovery.verifyBind(session,code))}
    if(recovery&&path==="/account-api/change-password"){
     const input=await body(req);checkNewPassword(input.password);
     await accounts.checkPassword(session,input.current,turn);
     const encoded=await accounts.encode(input.password,turn);
     // ระหว่างรอ บัญชีอาจถูกตั้งรหัสใหม่จากเมลไปแล้ว: เซสชันที่ถูกตัดเปลี่ยนรหัสทับไม่ได้
     alive();
     accounts.replacePassword(session,encoded,token);recovery.passwordChanged(session);
     return send(res,200,{ok:true});
    }
    // (G11.103 G11.104) โค้ดเพื่อนของบัญชีนี้ และใส่โค้ดของขวัญ {code,slot} · slot = ตัวละครที่กำลังเล่น ได้รับจดหมาย
    if(codes&&path==="/account-api/code-state")return send(res,200,codes.view(session.id));
    if(codes&&path==="/account-api/code-use"){const input=await body(req);alive();return send(res,200,codes.redeem(session.id,input?.slot,input?.code,ip))}
    // (G15.70) การตั้งค่าของบัญชีและตัวละคร · จำนวนครั้งนับต่อบัญชีใน player-settings.ts (บ้านเดียวกันใช้ที่อยู่เดียวกัน)
    if(settings&&path==="/account-api/settings"){const input=await body(req);return send(res,200,settings.load(session.id,input?.slot,input?.job))}
    if(settings&&path==="/account-api/settings-save"){const input=await body(req,SETTINGS_REQUEST_BYTES);alive();return send(res,200,settings.save(session.id,input))}
    if(entry&&path==="/account-api/characters")return send(res,200,{slots:await entry.roster(session.id)});
    if(entry&&path==="/account-api/create-character")return send(res,200,await entry.create(session.id,await body(req)));
    // (G1.28) ลบตัวละคร {slot,name} → {ok:true,slots} | {ok:false,reason} · ด่านเดียวกับสร้างตัวละคร (คุกกี้ ต้นทาง จำนวนครั้ง ขนาดคำขอ)
    if(entry&&path==="/account-api/delete-character")return send(res,200,await entry.delete(session.id,await body(req)));
    // (G1.46) ตรวจชื่อก่อนสร้าง {name,slot?} → {ok:true,name} | {ok:false,reason} · นับ 30 ครั้งต่อนาทีต่อบัญชีใน character-entry.ts
    if(entry&&path==="/account-api/check-name"){const input=await body(req);alive();return send(res,200,entry.check(session.id,input))}
    // (G1.48) ตั้งชื่อใหม่แทนชื่อที่ไม่เหมาะสม {slot,name} → {ok:true,name,slots} | {ok:false,reason}
    if(entry&&path==="/account-api/rename-character"){const input=await body(req);alive();return send(res,200,await entry.rename(session.id,input))}
    // (G9.90) ส่ง {slot} มาด้วย = ตอบแมพที่ตัวละครในช่องนั้นจะได้เข้า (คำใบ้ให้หน้าเกมขอห้องที่ถูกตั้งแต่ครั้งแรก ห้องยังตัดสินเอง) · entry-hint.ts
    if(path==="/account-api/ticket"){const input=await body(req).catch(()=>({}));codes?.catchUp(session.id);const map=entry?await entryMapHint(accounts,entry,session.id,input?.slot):undefined;const ticket=accounts.ticket(token);return send(res,200,map?{ticket,map}:{ticket})}
    if(path==="/account-api/logout"){accounts.logout(token);res.setHeader("Set-Cookie",cookieName+"=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"+(secure?"; Secure":""));return send(res,200,{ok:true})}
    throw new AccountError(404,"ไม่พบคำสั่ง");
   }catch(e){send(res,e instanceof AccountError?e.status:500,{message:e instanceof AccountError?e.message:"ระบบบัญชีไม่พร้อม กรุณาลองใหม่"})}
  })();
 };
 /** ตัวละครของคำขอเข้าห้อง: ไม่ได้เข้าสู่ระบบหรือยังไม่มีตัวละคร = 4214 (ใช้ทั้งก่อนสร้างห้องและใน onAuth) */
 const identify=(options:any)=>{
  let key:string;try{key=accounts.player(options?.accountTicket,options?.accountSlot,entry?"warrior":options?.mageTrial===true?"mage":options?.archerTrial===true?"archer":"warrior")}catch{throw new ServerError(4214,"กรุณาเข้าสู่ระบบ")}
  const named=entry?.named(key) as {player_id:string}|undefined;
  if(entry&&!named)throw new ServerError(4214,"กรุณาสร้างตัวละครก่อนเข้าเกม");
  if(entry?.mustRename(key))throw new ServerError(4214,MUST_RENAME);
  return {key,named};
 };
 // (G17.45) ก่อนสร้างห้อง · เกมใช้ joinOrCreate กับ reconnect เท่านั้น: create ตรง ๆ (เปิดห้องใหม่ทุกครั้งที่ขอ) ไม่เปิดให้ใคร
 const seatGate:SeatGate={
  admit(method,options){identify(options);if(method==="create")throw new ServerError(4214,"คำขอไม่ถูกต้อง")},
  playerId(options){try{return identify(options).named?.player_id}catch{return undefined}},
 };
 const previous=base.server?.express;
 return {...base,seatGate,server:{...base.server,express:app=>{app.use(middleware);previous?.(app)}},wrapRoom:<T extends new(...a:any[])=>Room>(klass:T,name:string)=>{
  const Base=base.wrapRoom?.(klass,name)??klass;
  const Guard=class extends (Base as new(...a:any[])=>Room){
   private readonly accountSessions=new Map<string,string>();
   /** (G1.48) กุญแจตัวละครของแต่ละที่นั่ง ใช้ตรวจชื่ออีกครั้งตอนต่อห้องเดิม */
   private readonly playerKeys=new Map<string,string>();
   // (G1.28) ตัวละครที่จองไว้ตั้งแต่ตรวจชื่อใน onAuth จนจบ onJoin (ลบตัวละครระหว่างนี้ = online) · joining = อยู่ใน onJoin
   private readonly entering=new Map<string,()=>void>();
   private readonly joining=new Set<string>();
   private letGo(sessionId:string){const release=this.entering.get(sessionId);this.entering.delete(sessionId);release?.()}
   override async onCreate(options:any){
    await Base.prototype.onCreate?.call(this,options);
    this.clock.setInterval(()=>{for(const client of this.clients){if(!accounts.activeSessionHash(this.accountSessions.get(client.sessionId)))client.leave(4214,"Session expired")}},30000);
   }
   override async onReconnect(client:any){
    if(!accounts.activeSessionHash(this.accountSessions.get(client.sessionId))){client.leave(4214,"Session expired");return}
    if(entry?.mustRename(this.playerKeys.get(client.sessionId)??"")){client.leave(4214,MUST_RENAME);return}
    return Base.prototype.onReconnect?.call(this,client);
   }
   override async onLeave(client:any,code?:number){
    await Base.prototype.onLeave?.call(this,client,code);
    if(!this.clients.some(c=>c.sessionId===client.sessionId)){this.accountSessions.delete(client.sessionId);this.playerKeys.delete(client.sessionId)}
   }
   override async onAuth(client:any,options:any,context:any){
    const {key,named}=identify(options);
    // (G1.28) จองต่อจากตรวจชื่อทันที (ไม่มี await คั่น) · กำลังลบอยู่ = เหมือนไม่มีตัวละคร
    const release=named?entry!.enter(named.player_id):undefined;
    if(named&&!release)throw new ServerError(4214,"กรุณาสร้างตัวละครก่อนเข้าเกม");
    if(release)this.entering.set(client.sessionId,release);
    try{
     this.accountSessions.set(client.sessionId,accounts.admission(options.accountTicket)!);
     this.playerKeys.set(client.sessionId,key);
     const safe={...options,playerKey:key,...(entry?{mageTrial:false,archerTrial:false}:{})};
     const parent=Base.prototype.onAuth;
     const result=parent?await parent.call(this,client,safe,context):true;
     // Colyseus เรียก onJoin ต่อทันที หรือทิ้งการเข้า (ปิดหน้าไปก่อน) โดยไม่เรียก onJoin: ไม่ได้เข้า onJoin = ปล่อยจอง
     if(release){const t=setTimeout(()=>{if(this.entering.get(client.sessionId)===release&&!this.joining.has(client.sessionId))this.letGo(client.sessionId)},1000);t.unref?.()}
     return result;
    }catch(e){this.letGo(client.sessionId);throw e}
   }
   override async onJoin(client:any,...rest:any[]){
    this.joining.add(client.sessionId);
    try{return await Base.prototype.onJoin?.call(this,client,...rest)}
    finally{this.joining.delete(client.sessionId);this.letGo(client.sessionId)}
   }
  };
  return Guard as unknown as T;
 }};
}
