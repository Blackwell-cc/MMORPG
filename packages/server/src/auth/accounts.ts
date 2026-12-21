import {DatabaseSync} from "node:sqlite";
import {randomBytes,scrypt,timingSafeEqual,createHash} from "node:crypto";
const derive=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:131072,r:8,p:1,maxmem:256*1024*1024},(error,key)=>error?reject(error):resolve(key)));
const hash=(text:string)=>createHash("sha256").update(text).digest("hex");
const random=()=>randomBytes(32).toString("base64url");
export class AccountError extends Error { constructor(readonly status:number,message:string){super(message)} }
export class Accounts {
 private busy=0;
 readonly db:DatabaseSync;
 constructor(file:string,private now=Date.now){
  this.db=new DatabaseSync(file);
  this.db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS login_accounts(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL, created_at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_sessions(token TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES login_accounts(id), expires INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_tickets(token TEXT PRIMARY KEY, session_token TEXT NOT NULL REFERENCES login_sessions(token), expires INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_characters(account_id TEXT NOT NULL REFERENCES login_accounts(id), job TEXT NOT NULL, slot TEXT NOT NULL, raw_key TEXT NOT NULL, stored_key TEXT NOT NULL UNIQUE, PRIMARY KEY(account_id,job,slot)) STRICT;
CREATE INDEX IF NOT EXISTS login_session_account ON login_sessions(account_id);`);
 }
 private async password(value:unknown,salt=randomBytes(16).toString("hex")){
  if(typeof value!=="string"||value.length<8||value.length>128)throw new AccountError(400,"ใช้รหัสผ่านตั้งแต่ 8 ถึง 128 ตัวอักษร");
  if(this.busy>=2)throw new AccountError(429,"มีคำขอมาก กรุณารอสักครู่");
  this.busy++;
  try{
   const key=await derive(value,salt);
   return salt+":"+key.toString("hex");
  }finally{this.busy--}
 }
 async register(username:unknown,password:unknown,legacy:unknown=[]){
  if(typeof username!=="string"||!/^[a-zA-Z0-9_]{3,24}$/.test(username))throw new AccountError(400,"ชื่อบัญชีใช้ A–Z ตัวเลขหรือ _ จำนวน 3–24 ตัว");
  const name=username.toLowerCase();
  const encoded=await this.password(password);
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
   this.db.exec("COMMIT");
  }
  catch(e){if(this.db.isTransaction)this.db.exec("ROLLBACK");if(e instanceof AccountError)throw e;if(this.db.prepare("SELECT id FROM login_accounts WHERE username=?").get(name))throw new AccountError(409,"ไม่สามารถใช้ชื่อบัญชีนี้ได้");throw e}
  return this.login(name,password);
 }
 async login(username:unknown,password:unknown){
  if(typeof username!=="string"||typeof password!=="string"||password.length<8||password.length>128)throw new AccountError(401,"ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
  const row=this.db.prepare("SELECT * FROM login_accounts WHERE username=?").get(username.toLowerCase()) as {id:string;username:string;password:string}|undefined;
  const salt=row?.password.split(":")[0]??"00000000000000000000000000000000";
  const actual=await this.password(password,salt);
  const expected=row?.password??salt+":"+"0".repeat(128);
  if(!timingSafeEqual(Buffer.from(actual),Buffer.from(expected))||!row)throw new AccountError(401,"ชื่อบัญชีหรือรหัสผ่านไม่ถูกต้อง");
  const token=random();
  this.db.prepare("INSERT INTO login_sessions VALUES(?,?,?)").run(hash(token),row.id,this.now()+7*86400000);
  this.prune();
  return {token,username:row.username};
 }
 session(token:string|undefined){
  if(!token||token.length>100)return undefined;
  return this.db.prepare("SELECT a.id,a.username FROM login_accounts a JOIN login_sessions s ON a.id=s.account_id WHERE s.token=? AND s.expires>?").get(hash(token),this.now()) as {id:string;username:string}|undefined;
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
