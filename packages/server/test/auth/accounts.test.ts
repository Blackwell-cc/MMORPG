import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {DatabaseSync} from "node:sqlite";
import {Accounts,AccountError} from "../../src/auth/accounts.ts";
const pass="A long adventurer passphrase";

test("eight-character passwords register and log in after restart; shorter passwords are rejected",async t=>{
 const dir=mkdtempSync(join(tmpdir(),"account-eight-")),file=join(dir,"game.sqlite");
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let accounts=new Accounts(file);
 try{
  await assert.rejects(accounts.register("shortuser","1234567"),AccountError);
  const first=await accounts.register("eightuser","Test1234");
  assert.equal(first.username,"eightuser");
  accounts.close();accounts=new Accounts(file);
  const back=await accounts.login("eightuser","Test1234");
  assert.equal(back.username,"eightuser");
  await assert.rejects(accounts.login("eightuser","Test1235"),AccountError);
 }finally{accounts.close()}
});
test("accounts survive restart, preserve game schema and slots, revoke tickets on logout",async t=>{
 const dir=mkdtempSync(join(tmpdir(),"account-test-")),file=join(dir,"game.sqlite");
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 let now=1000;let a=new Accounts(file,()=>now);
 try{
  await assert.rejects(a.register("a","short"),AccountError);
  await assert.rejects(a.register("adventurer","short"),AccountError);
  const user=await a.register("Adventurer",pass);
  assert.equal(user.username,"adventurer");
  assert.equal(a.session(user.token)?.username,"adventurer");
  const ticket=a.ticket(user.token),key=a.player(ticket,"main"),extra=a.player(ticket,"extra");
  assert.notEqual(key,extra);assert.equal(a.player(ticket,"main"),key);
  assert.throws(()=>a.player(ticket,"any"),AccountError);
  await assert.rejects(a.login("ADVENTURER","another incorrect password"),AccountError);
  await assert.rejects(a.login("unknown",pass),AccountError);
  await assert.rejects(a.register("ADVENTURER",pass),AccountError);
  const row=a.db.prepare("SELECT password FROM login_accounts").get()!;
  assert.notEqual(row.password,pass);
  assert(!JSON.stringify(a.db.prepare("SELECT * FROM login_sessions").all()).includes(user.token));
  const admission=a.admission(ticket)!;
  assert(a.activeSessionHash(admission));
  now+=120001;assert.throws(()=>a.player(ticket,"main"),AccountError);
  assert(a.activeSessionHash(admission));
  const newTicket=a.ticket(user.token);assert.equal(a.player(newTicket,"main"),key);
  a.close();a=new Accounts(file,()=>now);
  const back=await a.login("Adventurer",pass);assert.equal(a.player(a.ticket(back.token),"main"),key);
  const other=await a.register("SecondUser",pass);assert.notEqual(a.player(a.ticket(other.token),"main"),key);
  a.logout(back.token);assert.equal(a.session(back.token),undefined);
  assert.throws(()=>a.player(newTicket+"x","main"),AccountError);
  a.logout(user.token);assert(!a.activeSessionHash(admission));assert.throws(()=>a.player(newTicket,"main"),AccountError);
  now+=8*86400000;assert.equal(a.session(other.token),undefined);
  a.close();const db=new DatabaseSync(file);assert.equal((db.prepare("PRAGMA user_version").get() as any).user_version,0);db.close();
 }catch(error){a.close();throw error}
});
