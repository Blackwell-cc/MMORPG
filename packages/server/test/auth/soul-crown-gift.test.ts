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

test("extension excludes original mail even unclaimed, alternate slots, retries and late joins",async t=>{
  const {extend}=await import("../../../../tools/soul-crown-extension.mts");
  const {EXPIRES_AT}=await import("../../src/mail/soul-crown-window.ts");
  const f=tempSaves(t),services=f.open({sqlite:{checkpointWorker:false}});
  const accounts=new Accounts(f.file),db=accounts.db;
  try {
    for(const [account,slot,name] of [["a","main","Old"],["a","extra","Alt"],["b","main","New"],["c","main","Late"]] as const){
      db.prepare("INSERT OR IGNORE INTO login_accounts VALUES(?,?,?,?)").run(account,account,"unused",0);
      const p=await services.save.loadOrCreatePlayer("account."+account+"."+slot,name);
      db.prepare("UPDATE players SET name_chosen=1 WHERE player_id=?").run(p.playerId);
    }
    deliverSoulCrowns(db,[{name:"Old",at:OPEN_AT}],true,CLOSE_AT);
    const entries=[{name:"Alt",at:CLOSE_AT},{name:"New",at:CLOSE_AT},{name:"Late",at:EXPIRES_AT}];
    assert.equal(extend(db,entries,false,()=>CLOSE_AT).sent,1);
    assert.equal(extend(db,entries,true,()=>CLOSE_AT).sent,1);
    assert.equal(extend(db,entries,true,()=>EXPIRES_AT-1).sent,0);
    assert.throws(()=>extend(db,entries,true,()=>EXPIRES_AT));
    assert.equal(db.prepare("SELECT count(*) n FROM mail_messages").get()!.n,2);
  } finally { accounts.close(); await services.save.close(); }
});

test("22:00 hides only extension mail and rejects stale claims without revoking claimed crowns",async t=>{
  const {MailboxLedger}=await import("../../src/persistence/mailbox-ledger.ts");
  const {EXTENSION,EXPIRES_AT}=await import("../../src/mail/soul-crown-window.ts");
  const f=tempSaves(t),services=f.open({sqlite:{checkpointWorker:false}});
  const accounts=new Accounts(f.file),db=accounts.db;
  try {
    let now=EXPIRES_AT-1, granted=0;
    const ledger=new MailboxLedger(db,fn=>fn(),()=>{granted++},()=>now);
    const {playerId}=await services.save.loadOrCreatePlayer("test.expire","Timer");
    const send=(deliveryId:string)=>{
      ledger.enqueue({playerId,deliveryId,kind:"admin",title:"Test",body:"",coins:0,items:[{itemTypeId:SOUL_CROWN,qty:1}]});
      return ledger.summary(playerId).latest;
    };
    const original=send(CAMPAIGN+":a"),received=send(EXTENSION+"b"),pending=send(EXTENSION+"c");
    assert.equal(ledger.act(playerId,{action:"claim",id:received})?.result?.status,"claimed");
    assert.equal(ledger.summary(playerId).pending,2);
    now=EXPIRES_AT;
    assert.deepEqual(ledger.summary(playerId),{unread:1,pending:1,latest:original});
    assert.deepEqual(ledger.act(playerId,{action:"list"})?.page?.messages.map(m=>m.id),[original]);
    assert.equal(ledger.act(playerId,{action:"claim",id:pending})?.result?.status,"not-found");
    ledger.act(playerId,{action:"read",id:pending});
    assert.equal(db.prepare("SELECT read_at FROM mail_messages WHERE id=?").get(pending)!.read_at,null);
    assert.equal(granted,1);
    assert.equal(ledger.act(playerId,{action:"claim",id:original})?.result?.status,"claimed");
    assert.equal(granted,2);
  } finally { accounts.close(); await services.save.close(); }
});
