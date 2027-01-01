// (G1.46 G1.48) บัญชี เซฟจริง และคำขอ HTTP ชั่วคราวสำหรับเทสต์ตัวกรองชื่อ
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry, type CharacterEntryOptions } from "../../src/auth/character-entry.ts";
import { cookieName } from "../../src/auth/cookie.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

export const ORIGIN = "https://game.example.test";
export const LOOK = "F05:9:2";
const derive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();

export async function nameWorld(t: { after: (fn: () => unknown) => void }, options: CharacterEntryOptions = {}) {
  const dir = mkdtempSync(join(tmpdir(), "name-guard-"));
  const file = join(dir, "game.sqlite");
  const durable = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  const accounts = new Accounts(file, Date.now, { derive });
  const entry = new CharacterEntry(accounts, durable.save, options);
  t.after(async () => {
    accounts.close();
    await durable.save.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const db = accounts.db;
  const account = async (user: string) => {
    const { token } = await accounts.register(user, "Test12345");
    return { token, id: accounts.session(token)!.id, cookie: `${cookieName}=${token}` };
  };
  const row = (accountId: string, slot = "main") => db.prepare("SELECT * FROM players WHERE player_key=?").get(accounts.slotKey(accountId, slot)) as Record<string, string | number | null>;
  /** ชื่อที่ตั้งก่อนมีกติกา */
  const oldName = (accountId: string, name: string, slot = "main") =>
    void db.prepare("UPDATE players SET name=?,name_key=? WHERE player_key=?").run(name, playerNameKey(name), accounts.slotKey(accountId, slot));
  const tries = () => db.prepare("SELECT account_id,name,result FROM name_tries WHERE result<>'seen' ORDER BY at,rowid").all().map((r) => ({ ...r })) as { account_id: string; name: string; result: string }[];
  return { dir, file, durable, accounts, entry, db, account, row, oldName, tries };
}

export async function httpOf(t: { after: (fn: () => unknown) => void }, accounts: Accounts, entry: CharacterEntry) {
  let middleware: any;
  accountSetup({}, accounts, ORIGIN, false, entry).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>((done) => server.close(() => done())));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}/account-api/`;
  return async (path: string, body: unknown, cookie = "") => {
    const res = await fetch(base + path, { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify(body) });
    return { status: res.status, body: (await res.json()) as any };
  };
}
