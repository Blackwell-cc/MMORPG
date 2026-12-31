import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { execFileSync } from "node:child_process";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MAIL_PAGE_SIZE } from "@upclass/shared/mailbox.ts";
import { insertMarketSaleMail } from "../../src/persistence/mailbox-ledger.ts";
import { tempSaves } from "./temp-save.ts";

function delivery(playerId: string, deliveryId = "event") {
  return { playerId, deliveryId, kind: "admin" as const, title: "ของขวัญจากทีมงาน", body: "ขอบคุณนักผจญภัย", items: [{ itemTypeId: ITEM.hpPotionS, qty: 2 }], coins: 400 };
}

test("mail delivery is per character, idempotent, persistent and rewards can be claimed once", async t => {
  const fixture = tempSaves(t);
  let services = fixture.open();
  const a = await services.save.loadOrCreatePlayer("mail-a", "Aster");
  const b = await services.save.loadOrCreatePlayer("mail-b", "Mira");
  const input = delivery(a.playerId);
  assert.equal(services.mailbox.enqueue(input), true);
  assert.equal(services.mailbox.enqueue(input), false);
  assert.throws(() => services.mailbox.enqueue({...input, coins: 401}), /already used/);
  assert.throws(() => services.mailbox.enqueue({...input, deliveryId: "invalid",items:[{itemTypeId:"not-a-real-item",qty:1}]}), /Invalid mail item/);
  const first = services.mailbox.act(a.playerId,{action:"list"})!;
  assert.deepEqual([first.unread,first.pending,first.page!.messages.length],[1,1,1]);
  const id=first.page!.messages[0]!.id;
  assert.equal(services.mailbox.act(b.playerId,{action:"read",id})!.unread,0);
  assert.equal(services.mailbox.act(b.playerId,{action:"claim",id})!.result!.status,"not-found");
  assert.deepEqual(await services.save.getInventory(b.playerId),[]);
  assert.equal(services.mailbox.act(a.playerId,{action:"read",id})!.unread,0);
  assert.equal(services.mailbox.summary(a.playerId).pending,1);
  assert.equal(services.mailbox.act(a.playerId,{action:"claim",id},false)!.result!.status,"unavailable");
  const done=services.mailbox.act(a.playerId,{action:"claim",id})!;
  assert.equal(done.result!.status,"claimed");assert.equal(done.pending,0);
  assert.equal(services.mailbox.act(a.playerId,{action:"claim",id})!.result!.status,"already-claimed");
  const bag=await services.save.getInventory(a.playerId);
  assert.equal(bag.find(x=>x.itemTypeId===ITEM.coin)?.qty,400);
  assert.equal(bag.find(x=>x.itemTypeId===ITEM.hpPotionS)?.qty,2);
  await services.save.close();services=fixture.open();
  assert.equal(services.mailbox.act(a.playerId,{action:"claim",id})!.result!.status,"already-claimed");
  assert.deepEqual(await services.save.getInventory(a.playerId),bag);
});

test("bag full aborts all mail attachments and money; a later claim succeeds",async t=>{
  const fixture=tempSaves(t);const s=fixture.open({loot:{maxBagStacks:1}});
  const a=await s.save.loadOrCreatePlayer("mail-full","Aster");
  s.mailbox.enqueue({...delivery(a.playerId),items:[{itemTypeId:ITEM.hpPotionS,qty:2},{itemTypeId:ITEM.mpPotionS,qty:1}]});
  const id=s.mailbox.act(a.playerId,{action:"list"})!.page!.messages[0]!.id;
  assert.equal(s.mailbox.act(a.playerId,{action:"claim",id})!.result!.status,"bag-full");
  assert.deepEqual(await s.save.getInventory(a.playerId),[]);
  assert.equal(s.mailbox.summary(a.playerId).pending,1);
  await s.save.close();const reopened=fixture.open({loot:{maxBagStacks:2}});
  assert.equal(reopened.mailbox.act(a.playerId,{action:"claim",id})!.result!.status,"claimed");
  const bag=await reopened.save.getInventory(a.playerId);
  assert.equal(bag.find(x=>x.itemTypeId===ITEM.coin)?.qty,400);
  assert.equal(bag.find(x=>x.itemTypeId===ITEM.hpPotionS)?.qty,2);
  assert.equal(bag.find(x=>x.itemTypeId===ITEM.mpPotionS)?.qty,1);
});

test("market sale inserts one seller mail in settlement transaction, pays only on claim, and history pages are stable", async t=>{
  const fixture=tempSaves(t);const s=fixture.open();const a=await s.save.loadOrCreatePlayer("market-seller","Aster");
  const db=new DatabaseSync(fixture.file);db.exec("PRAGMA foreign_keys=ON");
  try {
    const sale={saleId:"listing-1",sellerId:a.playerId,itemTypeId:ITEM.hpPotionS,qty:2,proceeds:179};
    db.exec("BEGIN IMMEDIATE");assert.equal(insertMarketSaleMail(db,sale),true);db.exec("ROLLBACK");
    assert.equal(s.mailbox.summary(a.playerId).unread,0);
    db.exec("BEGIN IMMEDIATE");assert.equal(insertMarketSaleMail(db,sale),true);assert.equal(insertMarketSaleMail(db,sale),false);db.exec("COMMIT");
    assert.deepEqual(await s.save.getInventory(a.playerId),[]);
    const market=s.mailbox.act(a.playerId,{action:"list",filter:"market"})!.page!.messages[0]!;
    assert.equal(market.coins,179);assert.match(market.body,/×2/);
    assert.equal(s.mailbox.act(a.playerId,{action:"claim",id:market.id,filter:"market"})!.result!.status,"claimed");
    assert.equal((await s.save.getInventory(a.playerId)).find(x=>x.itemTypeId===ITEM.coin)?.qty,179);
    for(let i=0;i<MAIL_PAGE_SIZE+2;i++)s.mailbox.enqueue({...delivery(a.playerId,"news-"+i),items:[],coins:0});
    const page=s.mailbox.act(a.playerId,{action:"list",filter:"admin"})!.page!;
    assert.equal(page.messages.length,MAIL_PAGE_SIZE);
    const older=s.mailbox.act(a.playerId,{action:"list",filter:"admin",before:page.nextBefore})!.page!;
    assert.equal(older.messages.length,2);assert.equal(new Set([...page.messages,...older.messages].map(m=>m.id)).size,MAIL_PAGE_SIZE+2);
    assert.equal(s.mailbox.act(a.playerId,{action:"claim",id:older.messages[0]!.id})!.result!.status,"no-reward");
  } finally {db.close();}
});

test("operator CLI previews without sending, exact recipient commit and repeated campaign are safe",async t=>{
  const fixture=tempSaves(t);const s=fixture.open();
  const a=await s.save.loadOrCreatePlayer("cli-a","Aster");const b=await s.save.loadOrCreatePlayer("cli-b","Mira");
  const args=["--import","tsx","tools/mail-send.mts","--save",fixture.file,"--id","beta-thanks","--player-id",a.playerId,"--title","ขอบคุณ","--item",`${ITEM.hpPotionS}:3`,"--coins","10"];
  // Resolve from the project root even if the test runner was started in a workspace.
  const run=(commit=false)=>JSON.parse(execFileSync(process.execPath,[...args,...(commit?["--commit"]:[])],{cwd:new URL("../../../../",import.meta.url),encoding:"utf8"}));
  assert.equal(run().mode,"preview");assert.equal(s.mailbox.summary(a.playerId).unread,0);
  assert.equal(run(true).newMessages,1);assert.equal(run(true).alreadySent,1);
  assert.equal(s.mailbox.summary(a.playerId).unread,1);assert.equal(s.mailbox.summary(b.playerId).unread,0);
});

test("launch distribution sends exactly fifty medium HP and MP potions per live character, not tombstones, once",async t=>{
  const fixture=tempSaves(t);const s=fixture.open();
  const a=await s.save.loadOrCreatePlayer("all-a","Aster");
  const b=await s.save.loadOrCreatePlayer("all-b","Mira");
  const deleted=await s.save.loadOrCreatePlayer("all-deleted","Old");
  assert.equal(await s.save.deleteCharacter({playerId:deleted.playerId,playerKey:"all-deleted",now:Date.now()}),true);
  const args=["--import","tsx","tools/mail-send.mts","--save",fixture.file,"--id","mailbox-launch-2026-12-31","--all","--title","ของขวัญเปิดระบบจดหมาย","--item",`${ITEM.hpPotionM}:50`,"--item",`${ITEM.mpPotionM}:50`];
  const run=(commit=false)=>JSON.parse(execFileSync(process.execPath,[...args,...(commit?["--commit"]:[])],{cwd:new URL("../../../../",import.meta.url),encoding:"utf8"}));
  const preview=run();assert.deepEqual([preview.recipients,preview.newMessages,preview.alreadySent],[2,2,0]);
  assert.equal(s.mailbox.summary(a.playerId).unread,0);
  assert.equal(run(true).newMessages,2);
  assert.equal(run(true).alreadySent,2);
  const mail=s.mailbox.act(a.playerId,{action:"list"})!.page!.messages[0]!;
  assert.deepEqual(mail.items,[{itemTypeId:ITEM.hpPotionM,qty:50},{itemTypeId:ITEM.mpPotionM,qty:50}]);
  assert.equal(s.mailbox.act(a.playerId,{action:"claim",id:mail.id})!.result!.status,"claimed");
  const bag=await s.save.getInventory(a.playerId);
  assert.equal(bag.find(item=>item.itemTypeId===ITEM.hpPotionM)?.qty,50);
  assert.equal(bag.find(item=>item.itemTypeId===ITEM.mpPotionM)?.qty,50);
  assert.equal(s.mailbox.summary(b.playerId).pending,1);
  assert.equal(s.mailbox.summary(deleted.playerId).pending,0);
});
