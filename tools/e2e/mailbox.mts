import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ColyseusTestServer } from "@colyseus/testing";
import { ITEM } from "@upclass/shared/data/items.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { createServer } from "../../packages/server/src/app.ts";
import { createDurableServices } from "../../packages/server/src/persistence/index.ts";
import { insertMail, insertMarketSaleMail } from "../../packages/server/src/persistence/mailbox-ledger.ts";
import { freePort } from "../../packages/server/test/rooms/boot-free-port.ts";
import { makeRoom } from "../../packages/server/test/rooms/helpers.ts";
const { chromium } = createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT_MODULE ?? "playwright");
const temp=mkdtempSync(join(tmpdir(),"mailbox-e2e-"));
const file=join(temp,"save.sqlite");const out=join(tmpdir(),"upclass-mailbox-browser");mkdirSync(out,{recursive:true});
const services=createDurableServices(file);const port=await freePort();const server=createServer(services);await server.listen(port);
const testServer=new ColyseusTestServer(server);const browser=await chromium.launch({channel:"chrome",args:["--mute-audio","--disable-gpu"],ignoreDefaultArgs:["--hide-scrollbars"]});
let tick:ReturnType<typeof setInterval>|undefined;
try {
 const {room}=await makeRoom(testServer,{slimes:[],spawn:{x:1500,y:900},arrivalGuardMs:0});room.autoDispose=false;tick=setInterval(()=>room.advance(50),50);
 async function seed(name:string){const key=randomUUID();const saved=await services.save.loadOrCreatePlayer(key,name);const pos=NPC_BY_ID.get("potion-seller")!;await services.save.setLastMap(saved.playerId,"town-01",{x:pos.x,y:pos.y+60});return {name,key,playerId:saved.playerId};}
 const a=await seed("MailAster"),b=await seed("MailMira");
 services.mailbox.enqueue({playerId:a.playerId,deliveryId:"beta-reward-preview",kind:"admin",title:"ของขวัญขอบคุณนักผจญภัย",body:"ขอบคุณที่มาร่วมทดสอบ UPCLASS Online กับทีมงาน ขอให้การผจญภัยครั้งต่อไปเต็มไปด้วยความสนุก!",items:[{itemTypeId:ITEM.hpPotionS,qty:10},{itemTypeId:ITEM.mpPotionS,qty:5},{itemTypeId:ITEM.statResetCard,qty:1}],coins:1000});
 const db=new DatabaseSync(file);db.exec("PRAGMA foreign_keys=ON");
 try {db.exec("BEGIN IMMEDIATE");insertMarketSaleMail(db,{sellerId:a.playerId,saleId:"test-sale-1",itemTypeId:ITEM.hpPotionS,qty:2,proceeds:160});db.exec("COMMIT");}finally{db.close();}
 async function joinPlayer(seed:{name:string;key:string},mobile=false){
  const page=await browser.newPage({viewport:mobile?{width:393,height:676}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});page.setDefaultTimeout(35000);
  page.on("pageerror",(e:Error)=>console.log("Browser error", e.message));
  await page.addInitScript(({name,key})=>localStorage.setItem("upclass.playerKey."+name,key),seed);
  await page.addInitScript(()=>setInterval(()=>{const n=(window as any).__upclass?.naming?.();if(n?.flow.phase==="editing") n.submit();},180));
  await page.goto(`http://127.0.0.1:${process.env.MAILBOX_VITE_PORT??55840}/?port=${port}&slot=${seed.name}&name=${seed.name}&mute=1`,{timeout:90000});
  await page.waitForFunction(()=>(window as any).__upclass?.view?.().status==="connected"&&(window as any).__upclass.view().players.some((p:any)=>p.self)&&!(window as any).__upclass.naming?.()?.open,null,{timeout:90000});
  await page.locator("#arrival,.map-cover:not([hidden])").first().waitFor({state:"hidden",timeout:60000});
  const notice=page.locator(".un-window .un-go");if(await notice.isVisible())await notice.click();return page;
 }
 const desktop=await joinPlayer(a);
 const badge=desktop.locator("[data-mailbox] .ahud-mail-badge");await badge.waitFor({state:"visible"});assert.equal(await badge.innerText(),"2");
 await desktop.locator("[data-mailbox]").click();const dialog=desktop.locator("dialog.mailbox-window[open]");
 await dialog.locator(".mb-row").first().waitFor();assert.equal(await dialog.locator(".mb-row").count(),2);
 await dialog.getByRole("button",{name:/ของขวัญขอบคุณนักผจญภัย/}).click();
 await dialog.getByRole("heading",{name:"ของขวัญขอบคุณนักผจญภัย"}).waitFor();
 assert.equal(await dialog.locator(".mb-item").count(),3);await dialog.locator(".mb-item").first().hover();await desktop.waitForTimeout(400);await desktop.mouse.move(30,30);
 await desktop.screenshot({path:join(out,"mail-admin-desktop.png")});
 await dialog.getByRole("button",{name:"รับของแนบทั้งหมด"}).click();await dialog.getByRole("button",{name:"✓ รับของแล้ว"}).waitFor();
 assert.equal((await services.save.getInventory(a.playerId)).find(s=>s.itemTypeId===ITEM.coin)?.qty,1000);
 await dialog.getByRole("button",{name:"ตลาดโลก",exact:true}).click();await dialog.locator(".mb-row").first().waitFor();
 await dialog.getByRole("button",{name:/ขายไอเทมสำเร็จ/}).click();await dialog.getByRole("heading",{name:"ขายไอเทมสำเร็จ"}).waitFor();
 await desktop.screenshot({path:join(out,"mail-market-desktop.png")});await dialog.getByRole("button",{name:"รับของแนบทั้งหมด"}).click();await dialog.getByRole("button",{name:"✓ รับของแล้ว"}).waitFor();
 assert.equal((await services.save.getInventory(a.playerId)).find(s=>s.itemTypeId===ITEM.coin)?.qty,1160);
 await dialog.getByRole("button",{name:"ปิดจดหมาย"}).click();assert.equal(await badge.isVisible(),false);
 const mobile=await joinPlayer(b,true);
 await mobile.locator(".tch-menu").tap();await mobile.locator(".tch-mail").tap();const mobileDialog=mobile.locator("dialog.mailbox-window[open]");await mobileDialog.getByText("ยังไม่มีจดหมาย",{exact:true}).waitFor();
 await mobile.screenshot({path:join(out,"mail-empty-mobile.png")});await mobileDialog.getByRole("button",{name:"ปิดจดหมาย"}).tap();
 // External operator process writes to the same store while another player is online.
 const ext=new DatabaseSync(file);try {ext.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");insertMail(ext,{playerId:b.playerId,deliveryId:"online-gift",kind:"admin",title:"รางวัลพิเศษสำหรับนักผจญภัย",body:"รับของขวัญจากทีมงานได้เลย",items:[{itemTypeId:ITEM.hpPotionS,qty:5}],coins:50});ext.exec("COMMIT");}finally{ext.close();}
 await mobile.waitForFunction(()=>document.querySelector(".tch-menu .tch-badge")?.textContent==="1",null,{timeout:25000});
 await mobile.locator(".tch-menu").tap();await mobile.screenshot({path:join(out,"mail-mobile-menu.png")});await mobile.locator(".tch-mail").tap();await mobileDialog.getByRole("button",{name:/รางวัลพิเศษสำหรับนักผจญภัย/}).tap();await mobileDialog.getByRole("heading",{name:"รางวัลพิเศษสำหรับนักผจญภัย"}).waitFor();
 await mobile.screenshot({path:join(out,"mail-admin-mobile.png")});await mobileDialog.getByRole("button",{name:"รับของแนบทั้งหมด"}).tap();await mobileDialog.getByRole("button",{name:"✓ รับของแล้ว"}).waitFor();
 assert.equal((await services.save.getInventory(b.playerId)).find(s=>s.itemTypeId===ITEM.coin)?.qty,50);
 assert.equal((await services.save.getInventory(b.playerId)).find(s=>s.itemTypeId===ITEM.hpPotionS)?.qty,5);
 assert.equal(services.mailbox.summary(a.playerId).pending,0);
 console.log("PASS: real desktop/mobile mail, private delivery, read/claim, market payout, external online gift badge and inventory synchronization",out);
} finally {clearInterval(tick);await browser.close();await testServer.shutdown();await services.save.close();rmSync(temp,{recursive:true,force:true,maxRetries:5});}
