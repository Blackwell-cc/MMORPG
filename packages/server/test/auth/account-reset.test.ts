// (G1.45) เครื่องมือออกรหัสกู้: หาบัญชีจากชื่อบัญชีหรือชื่อตัวละคร ไม่ใส่ --go = ไม่แก้อะไร
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { Accounts } from "../../src/auth/accounts.ts";
import { AccountRecovery } from "../../src/auth/recovery.ts";
import { FileMailer } from "../../src/auth/mailer.ts";
import { findAccounts } from "../../../../tools/server/account-reset.mts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const derive = async (password: string, salt: string) => createHash("sha512").update(salt + password).digest();

test("ออกรหัสกู้ด้วยชื่อตัวละคร แล้วผู้เล่นตั้งรหัสผ่านใหม่ได้ขณะเกมเปิดอยู่", async () => {
  const dir = mkdtempSync(join(tmpdir(), "reset-"));
  const file = join(dir, "game.sqlite");
  const accounts = new Accounts(file, Date.now, { derive });
  try {
    const { token } = await accounts.register("hunter", "first password");
    const id = accounts.session(token)!.id;
    accounts.db.exec("CREATE TABLE IF NOT EXISTS players(player_key TEXT PRIMARY KEY,name TEXT,name_key TEXT,level INTEGER,name_chosen INTEGER)");
    accounts.db.prepare("INSERT INTO players(player_key,name,name_key,level,name_chosen) VALUES(?,?,?,?,1)").run(`account.${id}.extra`, "นักล่า", "นักล่า", 12);
    const recovery = new AccountRecovery(accounts, new FileMailer(undefined));
    const run = (...args: string[]) => spawnSync(process.execPath, ["--import", "tsx", "tools/server/account-reset.mts", ...args, "--save", file], { cwd: ROOT, encoding: "utf8" });

    const look = run("นักล่า");
    assert.equal(look.status, 0, look.stderr);
    assert.match(look.stdout, /บัญชี hunter · นักล่า Lv\.12/);
    assert.equal(accounts.db.prepare("SELECT count(*) n FROM login_codes").get()!.n, 0, "ดูอย่างเดียว");
    assert.equal(run("ไม่มีคนนี้").status, 1);

    const code = /([2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4})/.exec(run("hunter", "--go").stdout)![1]!;
    await recovery.reset("hunter", code, "second password");
    await accounts.login("hunter", "second password");
  } finally {
    accounts.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ชื่อที่ตรงกับหลายบัญชีคืนทุกบัญชี ให้คนรันเลือกเอง", async () => {
  const accounts = new Accounts(":memory:", Date.now, { derive });
  const ids: string[] = [];
  for (const name of ["first_one", "second_one"]) ids.push(accounts.session((await accounts.register(name, "first password")).token)!.id);
  accounts.db.exec("CREATE TABLE IF NOT EXISTS players(player_key TEXT PRIMARY KEY,name TEXT,name_key TEXT,level INTEGER,name_chosen INTEGER)");
  accounts.db.prepare("INSERT INTO players VALUES(?,?,?,?,1)").run(`account.${ids[1]}.main`, "first_one", "first_one", 3);
  assert.equal(findAccounts(accounts.db as unknown as DatabaseSync, "first_one").length, 2);
  accounts.close();
});
