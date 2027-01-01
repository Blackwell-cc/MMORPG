import type { DatabaseSync } from "node:sqlite";

/** Additive tables retain schema 14; accounts are set up separately after save migration. */
export function ensureAccountStorageSchema(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS account_storage_access (
    account_id TEXT PRIMARY KEY,
    quest INTEGER NOT NULL DEFAULT 0 CHECK(quest BETWEEN 0 AND 3),
    unlocked INTEGER NOT NULL DEFAULT 0 CHECK(unlocked IN (0,1)),
    revision INTEGER NOT NULL DEFAULT 0 CHECK(revision>=0)
  ) STRICT;
  CREATE TABLE IF NOT EXISTS account_storage_stacks (
    account_id TEXT NOT NULL REFERENCES account_storage_access(account_id),
    slot INTEGER NOT NULL CHECK(slot>=0),
    item_type_id TEXT NOT NULL,
    qty INTEGER NOT NULL CHECK(qty>0),
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    quality_json TEXT,
    forge_level INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(account_id,slot)
  ) STRICT;`);
}
