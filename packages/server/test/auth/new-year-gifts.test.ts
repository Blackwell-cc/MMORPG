import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { boostId, BOOST_KINDS } from "@upclass/shared/boosts.ts";
import { NEW_YEAR_ANTLERS } from "@upclass/shared/fashion.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { deliverNewYearGifts, NEW_YEAR_DELIVERY, NEW_YEAR_LIMIT } from "../../src/auth/new-year-gifts.ts";
import { insertMail } from "../../src/persistence/mailbox-ledger.ts";
import { tempSaves } from "../persistence/temp-save.ts";

test("G7.164 first 100 accounts only, existing and future characters, one bound set each, durable and idempotent", async t => {
  const f=tempSaves(t);
  const services=f.open({sqlite:{checkpointWorker:false}});
  const accounts=new Accounts(f.file);
  const db=accounts.db;
  const addAccount=(id:string,at:number)=>db.prepare("INSERT INTO login_accounts VALUES(?,?,?,?)").run(id,id,"unused",at);
  const addChar=async(id:string,slot="main",key=`account.${id}.${slot}`)=>{
    const p=await services.save.loadOrCreatePlayer(key,`${id}${slot}`);
    db.prepare("UPDATE players SET name_chosen=1,created_at=? WHERE player_id=?").run(slot==="main"?1:2,p.playerId);
    return p.playerId;
  };
  try {
    // Existing account with two characters and one previously delivered test hat on its second one.
    addAccount("a000",0);
    const original=await addChar("a000");
    const tested=await addChar("a000","extra");
    insertMail(db,{playerId:tested,deliveryId:"new-year-antlers-cc-20270101",kind:"admin",title:"Test",body:"",items:[{itemTypeId:NEW_YEAR_ANTLERS,qty:1}],coins:0});
    addAccount("a001",1);
    const legacy=await addChar("a001","main","legacy-gift-character");
    db.prepare("INSERT INTO login_characters VALUES(?,?,?,?,?)").run("a001","warrior","main","legacy-gift-character","legacy-gift-character");
    addAccount("a002",2); // reserves a place even before choosing a character
    assert.deepEqual(deliverNewYearGifts(db),{eligible:3,delivered:2,total:2,remaining:98});
    assert.equal(db.prepare("SELECT COUNT(*) n FROM mail_messages WHERE player_id=? AND delivery_id=?").get(original,NEW_YEAR_DELIVERY)!.n,0);
    const gift=(id:string)=>JSON.parse(String(db.prepare("SELECT items_json FROM mail_messages WHERE player_id=? AND delivery_id=?").get(id,NEW_YEAR_DELIVERY)!.items_json)) as {itemTypeId:string;qty:number}[];
    assert.equal(gift(tested).length,4);
    assert.equal(gift(legacy).length,5);
    assert.equal(gift(legacy).find(i=>i.itemTypeId===NEW_YEAR_ANTLERS)?.qty,1);
    for(const kind of BOOST_KINDS)assert.equal(gift(legacy).find(i=>i.itemTypeId===boostId(kind,true))?.qty,3);
    const mailId=Number(db.prepare("SELECT id FROM mail_messages WHERE player_id=? AND delivery_id=?").get(legacy,NEW_YEAR_DELIVERY)!.id);
    assert.equal(services.mailbox.act(legacy,{action:"claim",id:mailId})!.result!.status,"claimed");
    assert.equal(services.mailbox.act(legacy,{action:"claim",id:mailId})!.result!.status,"already-claimed");
    const bag=await services.save.getInventory(legacy);
    assert.equal(bag.find(i=>i.itemTypeId===NEW_YEAR_ANTLERS)?.qty,1);
    for(const kind of BOOST_KINDS)assert.equal(bag.find(i=>i.itemTypeId===boostId(kind,true))?.qty,3);
    assert.equal(deliverNewYearGifts(db).delivered,0);
    const delayed=await addChar("a002");
    for(let i=3;i<=NEW_YEAR_LIMIT;i++){
      const id=`a${String(i).padStart(3,"0")}`;
      addAccount(id,i);await addChar(id);
    }
    const cap=deliverNewYearGifts(db);
    assert.deepEqual(cap,{eligible:100,delivered:98,total:100,remaining:0});
    assert.equal(gift(delayed).length,5);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM beta_new_year_gifts WHERE account_id='a100'").get()!.n,0);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM mail_messages WHERE delivery_id=?").get(NEW_YEAR_DELIVERY)!.n,100);
    assert.equal(db.prepare("SELECT SUM(includes_antlers) n FROM beta_new_year_gifts").get()!.n,99);
    // Receipt still reserves account after selected character is deleted and a new one is made.
    db.prepare("UPDATE players SET player_key='deleted.1.account.a002.main' WHERE player_id=?").run(delayed);
    await addChar("a002","extra");
    const reopened=new DatabaseSync(f.file);
    assert.equal(deliverNewYearGifts(reopened).delivered,0);
    reopened.close();
  } finally {
    accounts.close();
    await services.save.close();
  }
});
