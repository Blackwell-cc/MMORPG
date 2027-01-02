/** Run on the game host only. Replaying today's log covers joins during startup and restarts. */
import { readFileSync } from "node:fs";
import { backup, DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { SOUL_CROWN } from "@upclass/shared/fashion.ts";
import { insertMail } from "../packages/server/src/persistence/mailbox-ledger.ts";
import { EXTENSION, EXPIRES_AT } from "../packages/server/src/mail/soul-crown-window.ts";
import { CAMPAIGN, CLOSE_AT, entriesFromLogs, eligibleRecipients, type Entry } from "./soul-crown-gift.mts";

export function extend(db: DatabaseSync, entries: Entry[], commit=false, clock=Date.now) {
  const now=clock();
  if (now<CLOSE_AT || now>=EXPIRES_AT) throw Error("Outside extension window");
  const valid=entries.filter(e=>e.at>=CLOSE_AT && e.at<=now && e.at<EXPIRES_AT);
  if (commit) db.exec("BEGIN IMMEDIATE");
  try {
    const {recipients,unresolved}=eligibleRecipients(db,valid);
    const prior=db.prepare("SELECT 1 FROM mail_messages WHERE kind='admin' AND delivery_id IN (?,?) LIMIT 1");
    let sent=0;
    for (const {accountId,playerId} of recipients) {
      const deliveryId=EXTENSION+accountId;
      if (prior.get(CAMPAIGN+":"+accountId,deliveryId)) continue;
      const at=clock();
      if (at>=EXPIRES_AT) break;
      if (!commit || insertMail(db,{playerId,deliveryId,kind:"admin",
        title:"มงกุฎราชันวิญญาณ • รับก่อน 22:00 น.",
        body:"ขอบคุณที่เข้ามาทดสอบ UPCLASS Online และร่วมฉลองเปิดตัวอาชีพ Soul Binder กับเราครับ!\n\nกดรับมงกุฎราชันวิญญาณก่อน 22:00 น. วันนี้ (2 ม.ค. 2027 เวลาไทย) เมื่อหมดเวลา จดหมายฉบับนี้จะหายไป มงกุฎที่กดรับแล้วสวมได้ถาวรทุกอาชีพ\n\nทีม UPCLASS Online",
        items:[{itemTypeId:SOUL_CROWN,qty:1}],coins:0},at)) sent++;
    }
    if (commit) db.exec("COMMIT");
    return {accounts:recipients.length,unresolved:unresolved.length,sent};
  } catch (err) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw err;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, ,file,log,mode]=process.argv;
  if (!file || !log || !["--preview","--watch"].includes(mode!)) throw Error("save.sqlite server.log --preview|--watch");
  const commit=mode==="--watch";
  const db=new DatabaseSync(file,{readOnly:!commit});
  try {
    db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000");
    if (Date.now()<CLOSE_AT || Date.now()>=EXPIRES_AT) throw Error("Outside extension window");
    if (commit) await backup(db,"/srv/upclass/backups/game-before-crown-extension-"+Date.now()+".sqlite");
    let last="";
    do {
      const entries=entriesFromLogs([readFileSync(log,"utf8")],CLOSE_AT,EXPIRES_AT);
      if (Date.now()>=EXPIRES_AT) break;
      const key=JSON.stringify(entries);
      if (key!==last) {
        const result=extend(db,entries,commit);
        console.log(new Date().toISOString(),JSON.stringify(result));
        if (!result.unresolved && entries.every(e=>e.at<=Date.now())) last=key;
      }
      if (!commit) break;
      await sleep(Math.min(1500,Math.max(0,EXPIRES_AT-Date.now())));
    } while (Date.now()<EXPIRES_AT);
  } finally { db.close(); }
}
