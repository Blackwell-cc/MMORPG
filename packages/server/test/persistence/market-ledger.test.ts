import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MARKET_DEFAULT_FILTER, MARKET_PAGE_SIZE, marketTax } from "@upclass/shared/market.ts";
import { tempSaves, memorySaves } from "./temp-save.ts";
import type { DurableServices } from "../../src/persistence/durable-services.ts";

let sequence = 0;
async function give(s:DurableServices,playerId:string,itemTypeId:string,qty:number) {
  await s.save.commitBuy({requestId:`seed-${++sequence}`,npcId:"smith",playerId,itemTypeId,qty,unitPrice:0,bagRules:{stackable:false,maxStackQty:99,maxBagStacks:200}});
  return (await s.save.getInventory(playerId)).filter(x=>x.itemTypeId===itemTypeId).at(-1)!;
}
const act = (s:DurableServices,id:string,raw:Record<string,unknown>) => s.market.act(id,{filter:MARKET_DEFAULT_FILTER,...raw})!;
const list = (s:DurableServices,id:string) => act(s,id,{action:"list"});
const wallet = async(s:DurableServices,id:string) => (await s.save.getInventory(id)).find(i=>i.itemTypeId===ITEM.coin)?.qty ?? 0;

test("market search returns a scrollable 20-listing page and stable remaining results", async t => {
  const services = memorySaves(t);
  const buyer = (await services.save.loadOrCreatePlayer("page-buyer", "Buyer")).playerId;
  for (let sellerIndex = 0; sellerIndex < 5; sellerIndex++) {
    const seller = (await services.save.loadOrCreatePlayer(`page-seller-${sellerIndex}`, `Seller${sellerIndex}`)).playerId;
    for (let slot = 0; slot < 5; slot++) {
      const stack = await give(services, seller, ITEM.hpPotionM, 1);
      assert.equal(act(services, seller, {action: "sell", requestId: `page-${slot}`, stackId: stack.stackId, qty: 1, unitPrice: 1 + sellerIndex * 5 + slot}).result!.status, "listed");
    }
  }
  const filter = {...MARKET_DEFAULT_FILTER, category: "use" as const};
  const first = act(services, buyer, {action: "list", filter});
  assert.equal(MARKET_PAGE_SIZE, 20);
  assert.equal(first.total, 25);
  assert.equal(first.pages, 2);
  assert.equal(first.listings.length, 20);
  const second = act(services, buyer, {action: "list", filter: {...filter, page: 2}});
  assert.equal(second.listings.length, 5);
  assert.deepEqual([...first.listings, ...second.listings].map(item => item.unitPrice), Array.from({length: 25}, (_, index) => index + 1));
  assert.equal(new Set([...first.listings, ...second.listings].map(item => item.id)).size, 25);
});

test("escrow, partial sale, tax and mail are durable and retries cannot duplicate items or coins",async t=>{
  const fixture=tempSaves(t);let s=fixture.open({sqlite:{checkpointWorker:false}});
  const seller=(await s.save.loadOrCreatePlayer("seller","Seller")).playerId,buyer=(await s.save.loadOrCreatePlayer("buyer","Buyer")).playerId;
  const stack=await give(s,seller,ITEM.hpPotionM,10);
  await s.save.refundCoins!(buyer,"seed-coins",1000);
  const sell={action:"sell",requestId:"sell1",stackId:stack.stackId,qty:10,unitPrice:101};
  const listed=act(s,seller,sell);assert.equal(listed.result!.status,"listed");assert.equal(listed.bag.length,0);assert.equal(listed.activeCount,1);
  assert.equal(act(s,seller,sell).own.length,1);
  const id=listed.own[0]!.id;
  assert.equal(act(s,seller,{action:"buy",requestId:"self",id,qty:1,unitPrice:101}).result!.status,"own-listing");
  const buy={action:"buy",requestId:"buy1",id,qty:3,unitPrice:101};
  assert.equal(act(s,buyer,{...buy,unitPrice:100}).result!.status,"stale");
  assert.equal(act(s,buyer,buy).result!.status,"bought");assert.equal(act(s,buyer,buy).result!.status,"bought");
  assert.equal(await wallet(s,buyer),697);assert.equal(await wallet(s,seller),0);
  assert.equal(list(s,seller).own[0]!.qty,7);assert.equal(list(s,buyer).history.length,1);
  const mail=s.mailbox.act(seller,{action:"list",filter:"market"})!.page!.messages;
  assert.equal(mail.length,1);assert.equal(mail[0]!.coins,303-marketTax(303));assert.equal(mail[0]!.coins,288);
  await s.save.close();s=fixture.open({sqlite:{checkpointWorker:false}});
  assert.equal(list(s,seller).own[0]!.qty,7);assert.equal(list(s,buyer).bag[0]!.qty,3);
  assert.equal(act(s,buyer,buy).result!.status,"bought");assert.equal(await wallet(s,buyer),697);
  assert.equal(s.mailbox.act(seller,{action:"claim",id:mail[0]!.id})!.result!.status,"claimed");
  assert.equal(s.mailbox.act(seller,{action:"claim",id:mail[0]!.id})!.result!.status,"already-claimed");
  assert.equal(await wallet(s,seller),288);
  assert.equal(act(s,seller,{action:"cancel",requestId:"cancel",id}).result!.status,"cancelled");
  assert.equal(list(s,seller).bag[0]!.qty,7);assert.equal(list(s,seller).own.length,0);
});

test("account limit, bound and locked items, tier/level/category search, and gear identity",async t=>{
  const fixture=tempSaves(t),s=fixture.open({sqlite:{checkpointWorker:false}});
  const a=(await s.save.loadOrCreatePlayer("account.test.0","First")).playerId,b=(await s.save.loadOrCreatePlayer("account.test.1","Second")).playerId,c=(await s.save.loadOrCreatePlayer("outside","Buyer")).playerId;
  await s.save.refundCoins!(c,"seed-coins",5000);
  const gear=await give(s,a,ITEM.travelerSword,1);
  const db=new DatabaseSync(fixture.file);
  const quality={version:1,instanceId:"quality-id",grade:"rare",options:[]};
  try {db.prepare("UPDATE item_stacks SET quality_json=? WHERE stack_id=?").run(JSON.stringify(quality),gear.stackId);db.prepare("INSERT INTO forge_levels(stack_id,level) VALUES(?,?)").run(gear.stackId,7);}finally{db.close();}
  const bound=await give(s,a,ITEM.renameCard,1);
  assert.equal(act(s,a,{action:"sell",requestId:"bound",stackId:bound.stackId,qty:1,unitPrice:100}).result!.status,"invalid-item");
  await s.save.setLocked(a,gear.stackId,true);
  assert.equal(act(s,a,{action:"sell",requestId:"locked",stackId:gear.stackId,qty:1,unitPrice:100}).result!.status,"invalid-item");
  await s.save.setLocked(a,gear.stackId,false);
  const listed=act(s,a,{action:"sell",requestId:"gear",stackId:gear.stackId,qty:1,unitPrice:2000});assert.equal(listed.result!.status,"listed");
  const id=listed.own[0]!.id;assert.equal(listed.own[0]!.quality!.instanceId,"quality-id");assert.equal(listed.own[0]!.forgeLevel,7);
  const search=act(s,c,{action:"list",filter:{...MARKET_DEFAULT_FILTER,category:"weapon",tier:"rare",minLevel:1,maxLevel:1}});assert.equal(search.listings[0]!.id,id);
  assert.equal(act(s,c,{action:"list",filter:{...MARKET_DEFAULT_FILTER,query:"traveler-sword"}}).listings[0]!.id,id);
  assert.equal(act(s,c,{action:"list",filter:{...MARKET_DEFAULT_FILTER,category:"gear"}}).total,0);
  for(let i=0;i<4;i++){const stack=await give(s,a,ITEM.hpPotionM,1);assert.equal(act(s,a,{action:"sell",requestId:`slot${i}`,stackId:stack.stackId,qty:1,unitPrice:100}).result!.status,"listed");}
  const sixth=await give(s,b,ITEM.mpPotionM,1);assert.equal(list(s,b).activeCount,5);
  assert.equal(act(s,b,{action:"sell",requestId:"sixth",stackId:sixth.stackId,qty:1,unitPrice:100}).result!.status,"limit");
  assert.equal(act(s,c,{action:"buy",requestId:"gear-buy",id,qty:1,unitPrice:2000}).result!.status,"bought");
  const delivered=list(s,c).bag.find(x=>x.stackId===gear.stackId)!;assert.equal(delivered.forgeLevel,7);assert.deepEqual(delivered.quality,quality);
  assert.equal(list(s,b).activeCount,4);
});

test("stackable purchases fill multiple partial stacks even when the bag has no empty slots",async t=>{
  const s=memorySaves(t,{loot:{maxBagStacks:2,maxBagWeight:10_000}});
  const seller=(await s.save.loadOrCreatePlayer("stack-seller","Seller")).playerId,buyer=(await s.save.loadOrCreatePlayer("stack-buyer","Buyer")).playerId;
  const sold=await give(s,seller,ITEM.hpPotionM,60);
  await give(s,buyer,ITEM.hpPotionM,50);await give(s,buyer,ITEM.hpPotionM,50);
  await s.save.refundCoins!(buyer,"seed-coins",1000);
  const listing=act(s,seller,{action:"sell",requestId:"sell-stack",stackId:sold.stackId,qty:60,unitPrice:5}).own[0]!;
  assert.equal(act(s,buyer,{action:"buy",requestId:"buy-stack",id:listing.id,qty:60,unitPrice:5}).result!.status,"bought");
  const bag=list(s,buyer).bag;assert.equal(bag.length,2);assert.equal(bag.reduce((sum,i)=>sum+i.qty,0),160);
});

test("when the recipient bag is full the sale rolls back and a second buyer can buy the same listing only once",async t=>{
  const s=memorySaves(t,{loot:{maxBagStacks:1}});
  const seller=(await s.save.loadOrCreatePlayer("seller","Seller")).playerId, first=(await s.save.loadOrCreatePlayer("first","First")).playerId, second=(await s.save.loadOrCreatePlayer("second","Second")).playerId;
  await s.save.refundCoins!(first,"seed-coins",500);await s.save.refundCoins!(second,"seed-coins",500);
  const stock=await give(s,seller,ITEM.hpPotionM,1);await give(s,first,ITEM.mpPotionM,1);
  const id=act(s,seller,{action:"sell",requestId:"s",stackId:stock.stackId,qty:1,unitPrice:100}).own[0]!.id;
  assert.equal(act(s,first,{action:"buy",requestId:"one",id,qty:1,unitPrice:100}).result!.status,"bag-full");
  assert.equal(await wallet(s,first),500);assert.equal(s.mailbox.summary(seller).pending,0);
  assert.equal(act(s,second,{action:"buy",requestId:"two",id,qty:1,unitPrice:100}).result!.status,"bought");
  assert.equal(act(s,first,{action:"buy",requestId:"three",id,qty:1,unitPrice:100}).result!.status,"not-found");
  assert.equal(s.mailbox.summary(seller).pending,1);assert.equal(await wallet(s,second),400);
});
