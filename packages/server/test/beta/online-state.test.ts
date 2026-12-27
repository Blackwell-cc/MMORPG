// (G17.34 แชมป์ ทีม E 24 ธ.ค. 2026) ไฟล์รุ่นล่าสุดของดับเบิลคลิกเปิดเกม: ไม่มีรหัสเชิญ รหัสลับ หรือลิงก์ · อยู่นอก AppData
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkState, defaultStateFile, ORIGIN_SETTINGS, readState, rollbackSets, stateFrom, writeState } from "../../../../tools/online-state.mjs";

const base = { version: "abc12345", folder: "D:/release", env: "D:/conf/account.env", tmp: "D:/tmp-release", port: 8097, tunnelMetrics: "127.0.0.1:20249", by: "beta-update start", at: new Date("2026-12-24T15:00:00Z") };

test("links are kept as names only; plain switches are kept", () => {
  const { state, problem } = stateFrom({ ...base, sets: { UPCLASS_TUTORIAL: "1", UPCLASS_PUBLIC_ORIGIN: "https://a-b.trycloudflare.com", UPCLASS_ACCOUNT_ORIGIN: "https://a-b.trycloudflare.com" } });
  assert.equal(problem, undefined);
  assert.ok(state);
  assert.deepEqual(state.sets, { UPCLASS_TUTORIAL: "1" });
  assert.deepEqual(state.origins, ["UPCLASS_ACCOUNT_ORIGIN", "UPCLASS_PUBLIC_ORIGIN"]);
  assert.ok(!JSON.stringify(state).includes("trycloudflare"), "no link in the file");
  assert.deepEqual(ORIGIN_SETTINGS, ["UPCLASS_PUBLIC_ORIGIN", "UPCLASS_ACCOUNT_ORIGIN"]);
  assert.equal(checkState(state).problem, undefined);
});

test("G17.38 going back opens the old version with its own switches and today's link", () => {
  const link = "https://new-link.trycloudflare.com";
  const { state } = stateFrom({ ...base, sets: { UPCLASS_PLUM_RIDGE: "1", UPCLASS_ACCOUNT_ORIGIN: "https://old-link.trycloudflare.com" } });
  const next = { UPCLASS_PLUM_RIDGE: "1", UPCLASS_NEW_SWITCH: "1", UPCLASS_ACCOUNT_ORIGIN: link, UPCLASS_PUBLIC_ORIGIN: link };
  assert.deepEqual(rollbackSets({ state }, base.version, next), { UPCLASS_PLUM_RIDGE: "1", UPCLASS_ACCOUNT_ORIGIN: link, UPCLASS_PUBLIC_ORIGIN: link }, "a switch only the new version has stays out");
  assert.deepEqual(rollbackSets({ state }, "ffff0000", next), next, "the file is about another version: use this round's switches");
  assert.deepEqual(rollbackSets({ problem: "no file", missing: true }, base.version, next), next);
  assert.deepEqual(rollbackSets(undefined, base.version, {}), {});
});

test("refuse to write a secret-looking name, any other link, or a version that is not a clean commit", () => {
  assert.match(stateFrom({ ...base, sets: { UPCLASS_INVITE_CODES: "abc" } }).problem ?? "", /รหัสลับ/);
  assert.match(stateFrom({ ...base, sets: { UPCLASS_ADMIN_TOKEN: "x" } }).problem ?? "", /รหัสลับ/);
  assert.match(stateFrom({ ...base, sets: { UPCLASS_FEEDBACK_URL: "https://x.example" } }).problem ?? "", /ลิงก์/);
  assert.match(stateFrom({ ...base, version: "dev" }).problem ?? "", /ไม่ใช่รุ่น/);
  assert.match(stateFrom({ ...base, version: "abc12345-dirty" }).problem ?? "", /ไม่ใช่รุ่น/);
});

test("checkState rejects files that are not ours or carry odd values", () => {
  const good = stateFrom({ ...base, sets: {} }).state;
  assert.ok(good);
  assert.equal(checkState(good).problem, undefined);
  for (const bad of [null, {}, { ...good, kind: "x" }, { ...good, v: 2 }, { ...good, port: "8097" }, { ...good, tunnelMetrics: "0.0.0.0:20249" }, { ...good, sets: { UPCLASS_X: "https://link" } }, { ...good, sets: { BAD: "1" } }, { ...good, origins: ["UPCLASS_OTHER"] }, { ...good, folder: "" }]) {
    assert.ok(checkState(bad).problem, JSON.stringify(bad));
  }
});

test("write then read gives the same state; missing and broken files say so", () => {
  const dir = mkdtempSync(join(tmpdir(), "online-state-"));
  try {
    const file = join(dir, "nested", "online-state.json");
    assert.equal(readState(file).missing, true);
    const { state } = stateFrom({ ...base, sets: { UPCLASS_TUTORIAL: "1" } });
    assert.ok(state);
    writeState(file, state);
    assert.deepEqual(readState(file).state, state);
    assert.ok(readFileSync(file, "utf8").endsWith("}\n"));
    writeFileSync(file, "{ not json");
    assert.match(readState(file).problem ?? "", /อ่านไฟล์/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("default place: UPCLASS_ONLINE_STATE, else the home folder, never AppData", () => {
  assert.equal(defaultStateFile({ UPCLASS_ONLINE_STATE: "D:/x/state.json" }), "D:/x/state.json");
  const def = defaultStateFile({});
  assert.match(def, /[\\/]\.upclass[\\/]online-state\.json$/);
  assert.ok(!/appdata/i.test(def));
});

test("Winterstorm Pass switch can be remembered as a public boolean only",()=>{
  const {state}=stateFrom({...base,sets:{UPCLASS_WINTERSTORM_PASS:"1"}});
  assert.equal(state?.sets.UPCLASS_WINTERSTORM_PASS,"1");
  assert.equal(stateFrom({...base,sets:{UPCLASS_WINTERSTORM_PASS:"0"}}).state?.sets.UPCLASS_WINTERSTORM_PASS,"0");
  assert.match(stateFrom({...base,sets:{UPCLASS_WINTERSTORM_PASS:"secret-value"}}).problem??"",/รหัสลับ/);
  assert.match(stateFrom({...base,sets:{UPCLASS_ACCOUNT_PASSWORD:"1"}}).problem??"",/รหัสลับ/);
});
