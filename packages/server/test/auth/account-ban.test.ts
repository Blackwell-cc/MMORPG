// (G1.51) แบนบัญชี: ล็อกอินไม่ได้ เซสชันเดิมใช้ไม่ได้ กู้รหัสทางเมลไม่ได้ บัญชีอื่นไม่กระทบ ปลดแล้วกลับมาครบ
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Accounts } from "../../src/auth/accounts.ts";
import { FileMailer } from "../../src/auth/mailer.ts";
import { AccountRecovery } from "../../src/auth/recovery.ts";
import { banAccount, liftBan } from "../../../../tools/server/account-ban.mts";

const derive = async (password: string, salt: string) => createHash("sha512").update(salt + password).digest();

test("แบนแล้วเข้าไม่ได้ ปลดแล้วรหัสผ่านเดิมใช้ได้", async () => {
  const dir = mkdtempSync(join(tmpdir(), "ban-"));
  const accounts = new Accounts(join(dir, "game.sqlite"), Date.now, { derive });
  try {
    new AccountRecovery(accounts, new FileMailer(undefined));
    const { token } = await accounts.register("rudename", "first password"), other = await accounts.register("neighbour", "other password");
    const id = accounts.session(token)!.id;
    accounts.db.prepare("INSERT INTO login_emails(account_id,email,verified_at) VALUES(?,?,1)").run(id, "someone@example.test");
    assert.equal(banAccount(accounts.db, id, "ชื่อไม่เหมาะสม"), true);
    assert.equal(banAccount(accounts.db, id), false, "แบนซ้ำไม่ทับรหัสผ่านที่เก็บไว้");
    assert.equal(accounts.session(token), undefined);
    await assert.rejects(accounts.login("rudename", "first password"), { status: 401 });
    assert.equal(accounts.db.prepare("SELECT 1 FROM login_emails WHERE account_id=?").get(id), undefined);
    assert.ok(accounts.session(other.token));
    assert.ok((await accounts.login("neighbour", "other password")).token);
    assert.equal(liftBan(accounts.db, id), true);
    assert.equal(liftBan(accounts.db, id), false);
    assert.ok((await accounts.login("rudename", "first password")).token);
    assert.equal(accounts.db.prepare("SELECT email FROM login_emails WHERE account_id=?").get(id)!.email, "someone@example.test");
  } finally {
    accounts.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
