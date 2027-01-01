import {DatabaseSync} from "node:sqlite";
import {randomBytes,scrypt,timingSafeEqual,createHash} from "node:crypto";
import {LoginGuard} from "./login-guard.ts";
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:256*1024*1024},(error,key)=>error?reject(error):resolve(key)));
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");
const random=()=>randomBytes(32).toString("base64url");
/**
 * (G1.37 แชมป์ 28 ธ.ค. 2026) เซสชันที่ยังใช้อยู่ต่ออายุเป็น 7 วันนับจากครั้งล่าสุด แต่ไม่เกิน 30 วันนับจากเข้าสู่ระบบ
 * เวลาเข้าสู่ระบบอยู่ใน 6 ไบต์แรกของโทเคน (สุ่มอีก 26 ไบต์ ยาว 43 ตัวเท่าเดิม) จึงไม่ต้องเพิ่มช่องในฐานข้อมูล
 * โทเคนรุ่นเก่าไม่มีเวลา = หมดอายุตามเดิม · แก้เวลาในโทเคนเองไม่ได้ เพราะฐานข้อมูลเก็บแฮชของทั้งโทเคน
 */
const DAY=86400000;
export const SESSION_IDLE_MS=7*DAY,SESSION_MAX_MS=30*DAY;
function sessionToken(now:number){const b=randomBytes(32);b.writeUIntBE(now,0,6);return b.toString("base64url")}
function renewedExpiry(token:string,expires:number,now:number){
 const b=Buffer.from(token,"base64url");if(b.length!==32)return expires;
 const opened=b.readUIntBE(0,6);
 if(opened<expires-SESSION_MAX_MS||opened>expires-SESSION_IDLE_MS)return expires;
 return Math.min(now+SESSION_IDLE_MS,opened+SESSION_MAX_MS);
}
export class AccountError extends Error { constructor(readonly status:number,message:string){super(message)} }
/**
 * (G17.35 แชมป์ 23 ธ.ค. 2026) คิวตรวจรหัสผ่าน: ตรวจพร้อมกัน running ครั้ง (ครั้งละ 128 MiB) ที่เหลือรอตามลำดับมาก่อนได้ก่อน
 * รอได้ waiting คน คนละไม่เกิน waitMs · ที่อยู่เดียว (IP) ถือที่ได้ perAddress ที่ (ตรวจอยู่ + รอ) · เกิน = BUSY_TEXT ทันที
 * perAddress 8 (หัวหน้า 23 ธ.ค.): เพื่อนที่ลองเล่นด้วยกันในบ้านเดียวใช้ที่อยู่เดียวกัน · ยังเหลือที่ส่วนใหญ่ของ 22 ที่ให้คนอื่น
 * ด่านนับครั้งต่อ IP ใน auth/setup.ts ทำงานก่อนถึงคิวเหมือนเดิม
 */
export const PASSWORD_QUEUE={running:2,waiting:20,waitMs:10_000,perAddress:8};
export const BUSY_TEXT="มีคำขอมาก กรุณารอสักครู่";
/** คนที่รอตรวจรหัสผ่าน: who = ที่อยู่ของคนขอ · signal = ปิดหน้าแล้ว (ออกจากคิว) */
export interface PasswordTurn{who?:string;signal?:AbortSignal}
/** (G1.43) รหัสผ่านที่ตั้งได้ · กติกาเดียวกับตอนสมัคร */
export function checkNewPassword(value:unknown):asserts value is string{
 if(typeof value!=="string"||value.length<8||value.length>128)throw new AccountError(400,"ใช้รหัสผ่านตั้งแต่ 8 ถึง 128 ตัวอักษร");
}
export interface AccountOptions{derive?:(password:string,salt:string)=>Promise<Buffer>;queue?:Partial<typeof PASSWORD_QUEUE>}
export class Accounts {
 private busy=0;
 private readonly queue:{go:()=>void}[]=[];
 private readonly held=new Map<string,number>();
 private readonly guard:LoginGuard;
 private readonly derive:(password:string,salt:string)=>Promise<Buffer>;
 private readonly rules:typeof PASSWORD_QUEUE;
 readonly db:DatabaseSync;
 constructor(file:string,private now=Date.now,options:AccountOptions={}){
  this.guard=new LoginGuard(()=>this.now());
  this.derive=options.derive??derive;
  this.rules={...PASSWORD_QUEUE,...options.queue};
  this.db=new DatabaseSync(file);
  // (G18.99) ไม่ checkpoint เองในเธรดเกม: ไฟล์เดียวกับเซฟ ฐานของเกม (checkpoint-worker.ts) ดูแล WAL ทั้งไฟล์อยู่แล้ว
  this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0;
CREATE TABLE IF NOT EXISTS login_accounts(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_sessions(token TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES login_accounts(id), expires INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_tickets(token TEXT PRIMARY KEY, session_token TEXT NOT NULL REFERENCES login_sessions(token), expires INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_characters(account_id TEXT NOT NULL REFERENCES login_accounts(id), job TEXT NOT NULL, slot TEXT NOT NULL, raw_key TEXT NOT NULL, stored_key TEXT NOT NULL UNIQUE, PRIMARY KEY(account_id,job,slot)) STRICT;
CREATE INDEX IF NOT EXISTS login_session_account ON login_sessions(account_id);`);
 }
 /** ตรวจอยู่กี่ครั้ง รออยู่กี่คน */
 get passwordQueue(){return {running:this.busy,waiting:this.queue.length}}
 /** (G17.35) ได้ที่ตรวจทันที หรือรอคิวจนถึงตา · คืน who ให้ done ภายหลัง */
 private async turn({who="?",signal}:PasswordTurn={}){
  if(signal?.aborted)throw new AccountError(499,"ยกเลิกคำขอแล้ว");
  const mine=this.held.get(who)??0;
  if(mine>=this.rules.perAddress||(this.busy>=this.rules.running&&this.queue.length>=this.rules.waiting))throw new AccountError(429,BUSY_TEXT);
  this.held.set(who,mine+1);
  if(this.busy<this.rules.running){this.busy++;return who}
  try{
   await new Promise<void>((resolve,reject)=>{
    const quit=()=>{clearTimeout(timer);signal?.removeEventListener("abort",abort)};
    const leave=(error:AccountError)=>{quit();const i=this.queue.indexOf(place);if(i>=0)this.queue.splice(i,1);reject(error)};
    const abort=()=>leave(new AccountError(499,"ยกเลิกคำขอแล้ว"));
    const place={go:()=>{quit();this.busy++;resolve()}};
    const timer=setTimeout(()=>leave(new AccountError(429,BUSY_TEXT)),this.rules.waitMs);
    signal?.addEventListener("abort",abort,{once:true});
    this.queue.push(place);
   });
  }catch(e){this.done(who,false);throw e}
  return who;
 }
 /** คืนที่ของ who · ran = ตรวจจบแล้ว ให้คนต่อไปในคิว */
 private done(who:string,ran:boolean){
  const left=(this.held.get(who)??1)-1;
  if(left>0)this.held.set(who,left);else this.held.delete(who);
  if(ran){this.busy--;this.queue.shift()?.go()}
 }
 private async password(value:unknown,salt=randomBytes(16).toString("hex"),turn?:PasswordTurn){
  checkNewPassword(value);
  const who=await this.turn(turn);
  try{
   const key=await this.derive(value,salt);
   return salt+":"+key.toString("hex");
  }finally{this.done(who,true)}
 }
 /** created = งานที่ต้องสำเร็จพร้อมบัญชีใหม่ (โค้ดเพื่อน G11.119): ล้ม = ไม่มีบัญชี */
 async register(username:unknown,password:unknown,legacy:unknown=[],turn?:PasswordTurn,created?:(accountId:string)=>void){
  if(typeof username!=="string"||!/^[a-zA-Z0-9_]{3,24}$/.test(username))throw new AccountError(400,"ชื่อบัญชีใช้ A–Z ตัวเลขหรือ _ จำนวน 3–24 ตัว");
  const name=username.toLowerCase();
  const encoded=await this.password(password,undefined,turn);
  const id=randomBytes(16).toString("hex");
  try{
   this.db.exec("BEGIN IMMEDIATE");
   this.db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run(id,name,encoded,this.now());
   if(!Array.isArray(legacy)||legacy.length>6)throw new AccountError(400,"ข้อมูลตัวละครเดิมไม่ถูกต้อง");
   for(const item of legacy){
    if(!item||!["warrior","mage","archer"].includes(item.job)||!["main","extra"].includes(item.slot)||typeof item.key!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(item.key))throw new AccountError(400,"ข้อมูลตัวละครเดิมไม่ถูกต้อง");
    const stored=item.job==="warrior"?item.key:item.job+":"+hash(item.key);
    if(!this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='players'").get())continue;
    if(this.db.prepare("SELECT player_id FROM players WHERE player_key=?").get(stored)){
     if(this.db.prepare("SELECT account_id FROM login_characters WHERE stored_key=?").get(stored))throw new AccountError(409,"ตัวละครเดิมผูกกับบัญชีแล้ว");
     this.db.prepare("INSERT INTO login_characters VALUES(?,?,?,?,?)").run(id,item.job,item.slot,item.key,stored);
    }
   }
   created?.(id);
   this.db.exec("COMMIT");
  }
  catch(e){if(this.db.isTransaction)this.db.exec("ROLLBACK");if(e instanceof AccountError)throw e;if(this.db.prepare("SELECT id FROM login_accounts WHERE username=?").get(name))throw new AccountError(409,"ไม่สามารถใช้ชื่อบัญชีนี้ได้");throw e}
  // (G17.35) เพิ่งตรวจรหัสผ่านไปแล้ว: เปิดเซสชันเลย ไม่ตรวจซ้ำ (เดิมเรียก login = ตรวจสองครั้งต่อการสมัคร)
  return this.open(id,name);
 }
 async login(username:unknown,password:unknown,turn?:PasswordTurn){
  if(typeof username!=="string"||typeof password!=="string"||password.length<8||password.length>128)throw new AccountError(401,"ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
  // (G1.34) เดารหัสผิดหลายครั้ง: รอสั้น ๆ ก่อนตรวจครั้งต่อไป · ชื่อที่ไม่มีจริงก็ตอบเหมือนกัน
  const tries=this.guard.begin(username.toLowerCase(),turn?.who);
  if(!("right" in tries))throw new AccountError(429,"ลองรหัสผ่านผิดหลายครั้ง รออีก "+tries.wait+" วินาทีแล้วลองใหม่");
  const row=this.db.prepare("SELECT * FROM login_accounts WHERE username=?").get(username.toLowerCase()) as {id:string;username:string;password:string}|undefined;
  const salt=row?.password.split(":")[0]??"00000000000000000000000000000000";
  let actual:string;
  // คิวเต็มหรือปิดหน้าไปก่อน = ยังไม่ได้ตรวจ ไม่นับเป็นครั้งที่ผิด
  try{actual=await this.password(password,salt,turn)}catch(e){tries.undo();throw e}
  const expected=row?.password??salt+":"+"0".repeat(128);
  if(!timingSafeEqual(Buffer.from(actual),Buffer.from(expected))||!row)throw new AccountError(401,"ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
  // (G1.43) ระหว่างรอคิว เจ้าของอาจตั้งรหัสผ่านใหม่ไปแล้ว: รหัสเดิมเปิดเซสชันไม่ได้
  if((this.db.prepare("SELECT password FROM login_accounts WHERE id=?").get(row.id) as {password:string}|undefined)?.password!==row.password)throw new AccountError(401,"ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
  tries.right();
  return this.open(row.id,row.username);
 }
 /** (G1.43) ค่าที่เก็บของรหัสผ่านใหม่ ผ่านคิวเดียวกับเข้าสู่ระบบ */
 encode(password:unknown,turn?:PasswordTurn){return this.password(password,undefined,turn)}
 /** (G1.42 G1.44) ตรวจรหัสผ่านเดิมของคนที่เข้าสู่ระบบอยู่ · ผิดหลายครั้งต้องรอเหมือนหน้าเข้าสู่ระบบ */
 async checkPassword(account:{id:string;username:string},password:unknown,turn?:PasswordTurn){
  const wrong=()=>new AccountError(403,"รหัสผ่านเดิมไม่ถูกต้อง");
  if(typeof password!=="string"||password.length<8||password.length>128)throw wrong();
  const tries=this.guard.begin(account.username,turn?.who);
  if(!("right" in tries))throw new AccountError(429,"ลองรหัสผ่านผิดหลายครั้ง รออีก "+tries.wait+" วินาทีแล้วลองใหม่");
  const row=this.db.prepare("SELECT password FROM login_accounts WHERE id=?").get(account.id) as {password:string}|undefined;
  if(!row)throw wrong();
  let actual:string;
  try{actual=await this.password(password,row.password.split(":")[0],turn)}catch(e){tries.undo();throw e}
  if(!timingSafeEqual(Buffer.from(actual),Buffer.from(row.password)))throw wrong();
  tries.right();
 }
 /**
  * (G1.43 G1.44) เปลี่ยนรหัสผ่านและตัดทุกเครื่องออก · keep = โทเคนของเครื่องที่เปลี่ยน ถ้าเป็นบัญชีเดียวกันให้เล่นต่อได้
  * ห้องเกมตรวจเซสชันทุก 30 วินาที เครื่องอื่นที่เล่นค้างอยู่จึงหลุดเอง
  */
 replacePassword(account:{id:string;username:string},encoded:string,keep?:string){
  const mine=keep&&this.session(keep)?.id===account.id?hash(keep):"";
  this.db.exec("BEGIN IMMEDIATE");
  try{
   this.db.prepare("UPDATE login_accounts SET password=? WHERE id=?").run(encoded,account.id);
   this.db.prepare("DELETE FROM login_tickets WHERE session_token IN(SELECT token FROM login_sessions WHERE account_id=? AND token<>?)").run(account.id,mine);
   this.db.prepare("DELETE FROM login_sessions WHERE account_id=? AND token<>?").run(account.id,mine);
   this.db.exec("COMMIT");
  }catch(e){if(this.db.isTransaction)this.db.exec("ROLLBACK");throw e}
  return mine?{token:keep!,username:account.username}:this.open(account.id,account.username);
 }
 /** (G1.34) ที่อยู่ที่มีเซสชันของบัญชีนี้อยู่แล้ว: คนแปลกหน้าที่เดารหัสไม่ทำให้ที่อยู่นี้ต้องรอ */
 recognise(username:string,who?:string){this.guard.recognise(username,who)}
 /** (G17.72) เข้าสู่ระบบด้วยใบผ่านทางจากชื่อเว็บเดิม (moved-site.ts ตรวจใบแล้ว) */
 enter(accountId:string){
  const row=this.db.prepare("SELECT username FROM login_accounts WHERE id=?").get(accountId) as {username:string}|undefined;
  if(!row)throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
  return this.open(accountId,row.username);
 }
 private open(accountId:string,username:string){
  const now=this.now(),token=sessionToken(now);
  this.db.prepare("INSERT INTO login_sessions VALUES(?,?,?)").run(hash(token),accountId,now+SESSION_IDLE_MS);
  this.prune();
  return {token,username};
 }
 session(token:string|undefined){
  if(!token||token.length>100)return undefined;
  const now=this.now(),key=hash(token);
  const row=this.db.prepare("SELECT a.id,a.username,s.expires FROM login_accounts a JOIN login_sessions s ON a.id=s.account_id WHERE s.token=? AND s.expires>?").get(key,now) as {id:string;username:string;expires:number}|undefined;
  if(!row)return undefined;
  const next=renewedExpiry(token,row.expires,now);
  // เขียนไม่เกินวันละครั้ง · เขียนไม่ได้ตอนนี้ = ครั้งหน้าค่อยต่อ
  if(next-row.expires>=DAY)try{this.db.prepare("UPDATE login_sessions SET expires=? WHERE token=? AND expires=?").run(next,key,row.expires)}catch(e){console.error("[accounts] ต่ออายุเซสชันไม่สำเร็จ",e)}
  return {id:row.id,username:row.username};
 }
 ticket(token:string){
  if(!this.session(token))throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
  const ticket=random();
  this.db.prepare("INSERT INTO login_tickets VALUES(?,?,?)").run(hash(ticket),hash(token),this.now()+120000);
  this.prune();
  return ticket;
 }
 player(ticket:unknown,slot:unknown,job="warrior"){
  if(typeof ticket!=="string"||ticket.length>100||!["main","extra","third"].includes(String(slot)))throw new AccountError(401,"กรุณาเข้าสู่ระบบ");
  const row=this.db.prepare("SELECT a.id FROM login_tickets t JOIN login_sessions s ON s.token=t.session_token JOIN login_accounts a ON a.id=s.account_id WHERE t.token=? AND t.expires>? AND s.expires>?").get(hash(ticket),this.now(),this.now()) as {id:string}|undefined;
  if(!row)throw new AccountError(401,"กรุณาเข้าสู่ระบบใหม่");
  if(!["warrior","mage","archer"].includes(job))throw new AccountError(400,"อาชีพไม่ถูกต้อง");
  return this.slotKey(row.id, String(slot), job);
 }
 slotKey(accountId:string,slot:string,job="warrior"){
  if(!["main","extra","third"].includes(slot))throw new AccountError(400,"ช่องตัวละครไม่ถูกต้อง");
  const linked=this.db.prepare("SELECT raw_key FROM login_characters WHERE account_id=? AND job=? AND slot=?").get(accountId,job,slot) as {raw_key:string}|undefined;
  return linked?.raw_key??"account."+accountId+"."+slot;
 }
 logout(token:string){
  const key=hash(token);
  this.db.prepare("DELETE FROM login_tickets WHERE session_token=?").run(key);
  this.db.prepare("DELETE FROM login_sessions WHERE token=?").run(key);
 }
 private prune(){
  this.db.prepare("DELETE FROM login_tickets WHERE expires<=? OR session_token IN(SELECT token FROM login_sessions WHERE expires<=?)").run(this.now(),this.now());
  this.db.prepare("DELETE FROM login_sessions WHERE expires<=?").run(this.now());
 }
 admission(ticket:string){
  return (this.db.prepare("SELECT session_token FROM login_tickets WHERE token=?").get(hash(ticket)) as {session_token:string}|undefined)?.session_token;
 }
 activeSessionHash(key:string|undefined){
  return !!key&&!!this.db.prepare("SELECT token FROM login_sessions WHERE token=? AND expires>?").get(key,this.now());
 }
 close(){this.db.close()}
}
