import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {randomUUID,createHash} from "node:crypto";
import {createDurableServices} from "../../src/persistence/index.ts";
import {Accounts} from "../../src/auth/accounts.ts";
test("existing device credentials bind each class once, retain names and appearance, reject conflicts atomically",async t=>{
 const dir=mkdtempSync(join(tmpdir(),"g1-legacy-")),file=join(dir,"save.sqlite");
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const services=createDurableServices(file),accounts=new Accounts(file);
 try{
  const legacy=[];
  for(const job of ["warrior","mage","archer"]){
   const key=randomUUID(),stored=job==="warrior"?key:job+":"+createHash("sha256").update(key).digest("hex");
   const p=await services.save.loadOrCreatePlayer(stored,"Old"+job);
   await services.save.chooseName!({playerId:p.playerId,requestId:"old-"+job,name:"Old"+job,appearance:"F05:5:2"});
   legacy.push({job,slot:"main",key,stored});
  }
  const first=await accounts.register("Owner","A long adventurer passphrase",legacy);
  const ticket=accounts.ticket(first.token);
  for(const old of legacy){
   const raw=accounts.player(ticket,"main",old.job);assert.equal(raw,old.key);
   const back=await services.save.loadOrCreatePlayer(old.stored,"ignored");assert.equal(back.appearance,"F05:5:2");assert.equal(back.name,"Old"+old.job);
  }
  await assert.rejects(accounts.register("Second","A long adventurer passphrase",legacy),/ผูก/);
  assert.equal(accounts.db.prepare("SELECT COUNT(*) AS n FROM login_accounts").get()!.n,1);
  await assert.rejects(accounts.register("Invalid","A long adventurer passphrase",[{job:"warrior",slot:"main",key:"known-key"}]));
  assert.equal(accounts.db.prepare("SELECT COUNT(*) AS n FROM login_accounts").get()!.n,1);
 }finally{accounts.close();await services.save.close()}
});
