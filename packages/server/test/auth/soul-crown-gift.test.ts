import assert from "node:assert/strict";
import { test } from "node:test";
import { SOUL_CROWN } from "@upclass/shared/fashion.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { CAMPAIGN, CLOSE_AT, OPEN_AT, deliverSoulCrowns, entriesFromLogs } from "../../../../tools/soul-crown-gift.mts";

test("only the half-open event window, one crown per account, claim and retry",async t=>{
  const f=tempSaves(t),services=f.open({sqlite:{checkpointWorker:false}});
  const accounts=new Accounts(f.file),db=accounts.db;
  const add=async(account:string,slot:string,name:string)=>{
    db.prepare("INSERT OR IGNORE INTO login_accounts VALUES(?,?,?,?)").run(account,account,"unused",0);
    const p=await services.save.loadOrCreatePlayer(`account.${account}.${slot}`,name);
    db.prepare("UPDATE players SET name_chosen=1 WHERE player_id=?").run(p.playerId);
    return p.playerId;
  };
  const event=(name:string,at:number,ev="join")=>JSON.stringify({name,t:new Date(at).toISOString(),ev});
  try {
    const first=await add("a","main","First");
    await add("a","extra","Second");
    const third=await add("b","main","Third");
    await add("c","main","Before");
    await add("d","main","After");
    const entries=entriesFromLogs([[event("Before",OPEN_AT-1),event("First",OPEN_AT),event("Second",OPEN_AT+1),event("Third",CLOSE_AT-1,"reconnect"),event("After",CLOSE_AT),event("Third",OPEN_AT,"join-rejected"),"bad json"].join("\n")]);
    assert.equal(entries.length,3);
    assert.throws(()=>deliverSoulCrowns(db,entries,true,CLOSE_AT-1));
    assert.deepEqual(deliverSoulCrowns(db,entries,false,OPEN_AT),{mode:"preview",entryNames:3,accounts:2,unresolved:0,delivered:2,alreadySent:0});
    assert.equal(deliverSoulCrowns(db,entries,true,CLOSE_AT).delivered,2);
    assert.equal(deliverSoulCrowns(db,entries,true,CLOSE_AT+1).alreadySent,2);
    const mail=db.prepare("SELECT id,items_json FROM mail_messages WHERE player_id=? AND delivery_id=?").get(first,CAMPAIGN+":a")!;
    assert.deepEqual(JSON.parse(String(mail.items_json)),[{itemTypeId:SOUL_CROWN,qty:1}]);
    assert.equal(services.mailbox!.act(first,{action:"claim",id:Number(mail.id)})!.result!.status,"claimed");
    assert.equal((await services.save.getInventory(first)).find(i=>i.itemTypeId===SOUL_CROWN)?.qty,1);
    assert.equal(Number(db.prepare("SELECT count(*) n FROM mail_messages WHERE delivery_id LIKE ?").get(CAMPAIGN+":%")!.n),2);
    assert.ok(db.prepare("SELECT 1 FROM mail_messages WHERE player_id=? AND delivery_id=?").get(third,CAMPAIGN+":b"));
  } finally { accounts.close(); await services.save.close(); }
});
