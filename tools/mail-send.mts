/** Run on the game machine as an operator, not exposed over the game connection. Preview by default. */
import { existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { parseArgs } from "node:util";
import { liveSql } from "../packages/server/src/persistence/deleted-character.ts";
import { insertMail, validateMailDelivery, type MailDelivery } from "../packages/server/src/persistence/mailbox-ledger.ts";

const { values } = parseArgs({ options: {
  save: { type: "string" }, id: { type: "string" }, name: { type: "string" }, "player-id": { type: "string" }, all: { type: "boolean" },
  title: { type: "string" }, body: { type: "string" }, item: { type: "string", multiple: true }, coins: { type: "string" }, commit: { type: "boolean" }, help: { type: "boolean" },
} });
if (values.help) {
  console.log('node --import tsx tools/mail-send.mts --save <sqlite> --id <campaign> (--name <character>|--player-id <id>|--all) --title <title> [--body <message>] [--item <item-id>:<qty>] [--coins <qty>] [--commit]');
  process.exit(0);
}
if (!values.save || !existsSync(values.save) || !values.id || !values.title || [values.name, values["player-id"], values.all].filter(Boolean).length !== 1) throw new Error("Specify an existing save, unique delivery ID, title and exactly one recipient selector; --help for syntax");
const payload = {
  kind: "admin" as const, deliveryId: values.id, title: values.title, body: values.body ?? "",
  coins: Number(values.coins ?? 0), items: (values.item ?? []).map(value => {
    const [itemTypeId, qty, ...extra] = value.split(":");
    if (!itemTypeId || qty === undefined || extra.length) throw new Error("Item must be item-id:quantity");
    return { itemTypeId, qty: Number(qty) };
  }),
};
const db = new DatabaseSync(values.save, { readOnly: !values.commit });
try {
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000");
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='mail_messages'").get()) throw new Error("Mailbox schema not installed; start a mailbox-enabled release first");
  if(values.commit) db.exec("BEGIN IMMEDIATE");
  try {
    const rows = values.all ? db.prepare(`SELECT player_id,name FROM players WHERE ${liveSql()} ORDER BY name,player_id`).all()
      : values.name ? db.prepare(`SELECT player_id,name FROM players WHERE name=? COLLATE NOCASE AND ${liveSql()}`).all(values.name)
      : db.prepare(`SELECT player_id,name FROM players WHERE player_id=? AND ${liveSql()}`).all(values["player-id"]!);
    if (!rows.length || (!values.all && rows.length !== 1)) throw new Error("Recipient missing or ambiguous; select exact player ID");
    const deliveries = rows.map(row => validateMailDelivery({ ...payload, playerId: String(row.player_id) } satisfies MailDelivery));
    let created=0, existing=0;
    for (const input of deliveries) {
      if (values.commit) { if (insertMail(db,input)) created++; else existing++; continue; }
      const prior=db.prepare("SELECT title,body,items_json,coins FROM mail_messages WHERE player_id=? AND kind='admin' AND delivery_id=?").get(input.playerId,input.deliveryId);
      if (prior) {
        if (prior.title !== input.title || prior.body !== input.body || prior.items_json !== JSON.stringify(input.items) || prior.coins !== input.coins) throw new Error("Delivery ID already used with different content");
        existing++;
      } else created++;
    }
    if(values.commit) db.exec("COMMIT");
    console.log(JSON.stringify({ mode: values.commit ? "sent" : "preview", deliveryId: payload.deliveryId, recipients: rows.length, newMessages: created, alreadySent: existing, attachments: deliveries[0]!.items, coinsPerCharacter: deliveries[0]!.coins },null,2));
  } catch (err) {
    if(db.isTransaction) db.exec("ROLLBACK");
    throw err;
  }
} finally { db.close(); }
