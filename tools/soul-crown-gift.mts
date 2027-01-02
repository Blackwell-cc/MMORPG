/** Operator-only launch gift. Eligibility comes from the server's recorded room entry events. */
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { SOUL_CROWN } from "@upclass/shared/fashion.ts";
import { liveSql } from "../packages/server/src/persistence/deleted-character.ts";
import { insertMail, validateMailDelivery } from "../packages/server/src/persistence/mailbox-ledger.ts";

export const OPEN_AT = Date.parse("2027-01-02T21:00:00+07:00");
export const CLOSE_AT = Date.parse("2027-01-02T21:30:00+07:00");
export const CAMPAIGN = "soul-crown-launch-20270102";
const TITLE = "ของขวัญฉลองเปิดตัว Soul Binder";
const BODY = "ขอบคุณที่เข้ามาร่วมทดสอบ UPCLASS Online กับพวกเรานะครับ! ฉลองการเปิดตัวอาชีพ Soul Binder ทีมงานขอมอบมงกุฎราชันวิญญาณเป็นแฟชั่นที่ระลึกให้กับผู้ที่เข้าเกมในช่วง 21:00–21:30 น. ของวันที่ 2 มกราคม ขอบคุณทุกคำแนะนำและทุกการผจญภัยที่ช่วยให้เกมของเราดีขึ้น แล้วมาร่วมเติบโตไปด้วยกันนะครับ!\n\nทีม UPCLASS Online";

export interface Entry { name: string; at: number }
export function entriesFromLogs(logs: readonly string[], start=OPEN_AT, end=CLOSE_AT): Entry[] {
  const firstByName = new Map<string,number>();
  for (const log of logs) for (const line of log.split(/\r?\n/)) {
    let event: {t?:unknown;ev?:unknown;name?:unknown};
    try { event=JSON.parse(line); } catch { continue; }
    if (!event || (event.ev!=="join" && event.ev!=="reconnect") || typeof event.name!=="string" || !event.name) continue;
    const at=typeof event.t==="string"?Date.parse(event.t):NaN;
    if (!Number.isFinite(at) || at<start || at>=end) continue;
    firstByName.set(event.name,Math.min(firstByName.get(event.name)??at,at));
  }
  return [...firstByName].map(([name,at])=>({name,at})).sort((a,b)=>a.at-b.at || a.name.localeCompare(b.name));
}

export interface Recipient { accountId: string; playerId: string }
export function eligibleRecipients(db:DatabaseSync,entries:readonly Entry[]) {
  const find=db.prepare(`SELECT DISTINCT p.player_id,a.id account_id FROM players p JOIN login_accounts a ON (
    p.player_key IN ('account.'||a.id||'.main','account.'||a.id||'.extra','account.'||a.id||'.third')
    OR EXISTS (SELECT 1 FROM login_characters c WHERE c.account_id=a.id AND c.stored_key=p.player_key))
    WHERE p.name=? AND p.name_chosen=1 AND ${liveSql("p")}`);
  const byAccount=new Map<string,Recipient>();
  const unresolved:string[]=[];
  for (const {name} of entries) {
    const rows=find.all(name) as {player_id:string;account_id:string}[];
    if (rows.length!==1) { unresolved.push(name); continue; }
    const {player_id:playerId,account_id:accountId}=rows[0]!;
    if (!byAccount.has(accountId)) byAccount.set(accountId,{accountId,playerId});
  }
  return { recipients:[...byAccount.values()],unresolved };
}

export function deliverSoulCrowns(db:DatabaseSync,entries:readonly Entry[],commit=false,now=Date.now()) {
  if (commit && now<CLOSE_AT) throw Error("Eligibility window is still open");
  if (commit) db.exec("BEGIN IMMEDIATE");
  try {
    const {recipients,unresolved}=eligibleRecipients(db,entries);
    if (commit && unresolved.length) throw Error(`${unresolved.length} entry names have no unique account; resolve before mailing`);
    const prior=db.prepare("SELECT 1 FROM mail_messages WHERE kind='admin' AND delivery_id=? LIMIT 1");
    let delivered=0,alreadySent=0;
    for (const {accountId,playerId} of recipients) {
      // Account-scoped campaign key survives character switching and operator retries.
      const deliveryId=CAMPAIGN+":"+accountId;
      if (prior.get(deliveryId)) { alreadySent++; continue; }
      const mail=validateMailDelivery({playerId,deliveryId,kind:"admin",title:TITLE,body:BODY,items:[{itemTypeId:SOUL_CROWN,qty:1}],coins:0});
      if (!commit || insertMail(db,mail,now)) delivered++;
    }
    if (commit) db.exec("COMMIT");
    return {mode:commit?"sent":"preview",entryNames:entries.length,accounts:recipients.length,unresolved:unresolved.length,delivered,alreadySent};
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  }
}

if (process.argv[1] && /soul-crown-gift\.[mc]?[jt]s$/.test(process.argv[1]) && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const {values}=parseArgs({options:{save:{type:"string"},log:{type:"string",multiple:true},commit:{type:"boolean"}}});
  if (!values.save || !values.log?.length) throw Error("Specify --save <sqlite> --log <server log> [--commit]");
  const entries=entriesFromLogs(values.log.map(file=>readFileSync(file,"utf8")));
  const db=new DatabaseSync(values.save,{readOnly:!values.commit});
  try {
    db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
    console.log(JSON.stringify(deliverSoulCrowns(db,entries,!!values.commit)));
  } finally { db.close(); }
}
