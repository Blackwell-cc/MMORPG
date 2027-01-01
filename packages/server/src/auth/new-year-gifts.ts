import type { DatabaseSync } from "node:sqlite";
import { BOOST_KINDS, boostId } from "@upclass/shared/boosts.ts";
import { NEW_YEAR_ANTLERS } from "@upclass/shared/fashion.ts";
import { liveSql } from "../persistence/deleted-character.ts";
import { insertMail } from "../persistence/mailbox-ledger.ts";

export const NEW_YEAR_LIMIT = 100;
export const NEW_YEAR_DELIVERY = "beta-new-year-2027";
const TEST_DELIVERY = "new-year-antlers-cc-20270101";
const TITLE = "ของขวัญปีใหม่จากทีม UPCLASS Online";
const BODY = "สุขสันต์ปีใหม่! ขอบคุณที่เป็นหนึ่งใน 100 เบต้าเทสเตอร์แรก และช่วยให้โลกของ UPCLASS Online ดีขึ้น ขอให้ปีนี้เต็มไปด้วยความสุขและการผจญภัยสนุก ๆ มาพัฒนาเกมและเติบโตไปด้วยกันนะ!";
const BOOST_GIFTS = BOOST_KINDS.map(kind => ({ itemTypeId: boostId(kind, true), qty: 3 }));

/** Account receipts survive switching or deleting a character. Mail and receipt commit together. */
export function deliverNewYearGifts(db: DatabaseSync, now = Date.now()) {
  db.exec(`CREATE TABLE IF NOT EXISTS beta_new_year_gifts (
    account_id TEXT PRIMARY KEY,
    player_id TEXT NOT NULL,
    sent_at INTEGER NOT NULL,
    includes_antlers INTEGER NOT NULL CHECK(includes_antlers IN (0,1))
  ) STRICT`);
  db.exec("BEGIN IMMEDIATE");
  try {
    const eligible = db.prepare("SELECT id FROM login_accounts ORDER BY created_at, id LIMIT ?").all(NEW_YEAR_LIMIT) as {id:string}[];
    const receipt = db.prepare("SELECT 1 FROM beta_new_year_gifts WHERE account_id=?");
    const characters = db.prepare(`SELECT p.player_id FROM players p
      WHERE p.name_chosen=1 AND ${liveSql("p")} AND (
        p.player_key IN ('account.'||?||'.main','account.'||?||'.extra','account.'||?||'.third')
        OR p.player_key IN (SELECT stored_key FROM login_characters WHERE account_id=?)
      ) ORDER BY p.created_at,p.player_id`);
    const trial = db.prepare("SELECT 1 FROM mail_messages WHERE player_id=? AND kind='admin' AND delivery_id=?");
    const save = db.prepare("INSERT INTO beta_new_year_gifts(account_id,player_id,sent_at,includes_antlers) VALUES(?,?,?,?)");
    let delivered = 0;
    for (const {id} of eligible) {
      if (receipt.get(id)) continue;
      const players = characters.all(id,id,id,id) as {player_id:string}[];
      if (!players.length) continue;
      const tested = players.find(player => trial.get(player.player_id,TEST_DELIVERY));
      const recipient = (tested ?? players[0]!).player_id;
      const items = tested ? BOOST_GIFTS : [{itemTypeId:NEW_YEAR_ANTLERS,qty:1},...BOOST_GIFTS];
      insertMail(db,{playerId:recipient,deliveryId:NEW_YEAR_DELIVERY,kind:"admin",title:TITLE,
        body:tested ? BODY+" เขากวางของคุณได้รับแล้วจากรอบทดลองก่อนหน้านี้ นี่คือชุดคัมภีร์ของขวัญเพิ่มเติมครับ" : BODY,
        items,coins:0},now);
      save.run(id,recipient,now,Number(!tested));
      delivered++;
    }
    const total = Number(db.prepare("SELECT COUNT(*) n FROM beta_new_year_gifts").get()!.n);
    db.exec("COMMIT");
    return {eligible:eligible.length, delivered, total, remaining:NEW_YEAR_LIMIT-total};
  } catch(error) {
    if(db.isTransaction)db.exec("ROLLBACK");
    throw error;
  }
}

/** Production server fills current and future slots; once the campaign is full the timer stops. */
export function startNewYearGifts(db:DatabaseSync):()=>void {
  let timer:ReturnType<typeof setInterval>|undefined;
  const stop=()=>{if(timer)clearInterval(timer);timer=undefined;};
  const run=()=>{
    try {
      const result=deliverNewYearGifts(db);
      if(result.delivered)console.log("[new-year-gifts]", JSON.stringify(result));
      if(result.remaining<=0)stop();
    } catch(error) {console.error("[new-year-gifts]",error);}
  };
  timer=setInterval(run,30_000);
  timer.unref();
  run();
  return stop;
}
