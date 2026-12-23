// (G7.104 แชมป์ 22 ธ.ค. 2026) สวิตช์เกมจาก env ชุดเดียวของเซิร์ฟเวอร์จริง e2e และ playtest
// เดิมเซิร์ฟเวอร์ทดสอบตั้งแค่ setCombatStats: ผลอุปกรณ์ปิดเสมอ (npm run dev เปิด) และไม่ได้ทดสอบทางออนไลน์ (=0 + Novice)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applyServerSwitches, describeServerSwitches, serverSwitchesFromEnv } from "../src/server-switches.ts";
import { classTrialOn, combatStatsOn, gearEffectsOn, setClassTrial, setCombatStats, setGearEffects } from "../src/growth/combat-stats.ts";
import { noviceModeOn, setNoviceMode } from "../src/growth/novice-mode.ts";

const ONLINE = { UPCLASS_COMBAT_STATS: "0", UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_ACCOUNT_ORIGIN: "http://localhost:5173" };

test("G7.104 UPCLASS_COMBAT_STATS: unset = gear effects on (npm run dev) · 0 = off (online) · 1/true = gear effects and G4.20 stats", () => {
  const read = (v?: string) => {
    const sw = serverSwitchesFromEnv(v === undefined ? {} : { UPCLASS_COMBAT_STATS: v });
    return [sw.gearEffects, sw.combatStats];
  };
  assert.deepEqual(read(undefined), [true, false]);
  assert.deepEqual(read("0"), [false, false]);
  assert.deepEqual(read("1"), [true, true]);
  assert.deepEqual(read("true"), [true, true]);
  assert.deepEqual(read(" TRUE "), [true, true]);
  assert.deepEqual(read("off"), [false, false]);
  assert.equal(serverSwitchesFromEnv({ UPCLASS_CLASS_BALANCE: "1" }).classBalance, true);
  assert.equal(serverSwitchesFromEnv({}).classBalance, false);
});

test("G7.104 the online settings read as: gear off, G4.20 off, accounts and Novice on", () => {
  assert.deepEqual(serverSwitchesFromEnv(ONLINE), {
    noviceEntry: true, accounts: true, accountOrigin: "http://localhost:5173", combatStats: false, gearEffects: false, classBalance: false,
    messageLimit: { perSecond: 200, burst: 1000 }, // (G18.74) ไม่ตั้ง UPCLASS_MESSAGE_LIMIT = ค่าเริ่ม
  });
  assert.equal(describeServerSwitches(serverSwitchesFromEnv(ONLINE)), "ผลอุปกรณ์ ปิด · ค่าพลัง G4.20 ปิด · งบคลาส ปิด · บัญชี เปิด · Novice เปิด");
});

test("G7.104 contradicting switches refuse to start: Novice without accounts, accounts without an origin", () => {
  assert.throws(() => serverSwitchesFromEnv({ UPCLASS_NOVICE_ENTRY: "1" }), /Novice entry requires accounts/);
  assert.throws(() => serverSwitchesFromEnv({ UPCLASS_ACCOUNTS: "1" }), /UPCLASS_ACCOUNT_ORIGIN is required/);
  // An origin without accounts is ignored, as index.ts did before.
  assert.equal(serverSwitchesFromEnv({ UPCLASS_ACCOUNT_ORIGIN: "http://x" }).accountOrigin, undefined);
});

test("G7.104 applyServerSwitches sets every game switch, Novice mode included", () => {
  const saved = { ...process.env };
  const prior = { gear: gearEffectsOn(), combat: combatStatsOn(), novice: noviceModeOn() };
  try {
    applyServerSwitches(serverSwitchesFromEnv({ UPCLASS_COMBAT_STATS: "1", UPCLASS_CLASS_BALANCE: "1" }));
    assert.deepEqual([gearEffectsOn(), combatStatsOn(), classTrialOn(), noviceModeOn()], [true, true, true, prior.novice]);

    // enableAccountNoviceMode checks process.env again, so the online env is set for real here.
    delete process.env.UPCLASS_ENV;
    Object.assign(process.env, ONLINE);
    applyServerSwitches(serverSwitchesFromEnv(process.env));
    assert.deepEqual([gearEffectsOn(), combatStatsOn(), classTrialOn(), noviceModeOn()], [false, false, false, true]);
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
    setGearEffects(prior.gear);
    setCombatStats(prior.combat);
    setClassTrial(false);
    setNoviceMode(prior.novice);
  }
});

// Drift guard: each server reads and applies the switches through the helper, and none sets a game switch on its own.
const SERVERS = ["packages/server/src/index.ts", "tools/e2e/test-server.mts", "tools/archer-playtest.mts", "tools/oak-playtest.mts"];
const OWN_SWITCH = /^(?!\s*(?:import\b|\/\/)).*\b(setGearEffects|setCombatStats|setClassTrial|enableAccountNoviceMode)\s*\(/m;

test("G7.104 the live, e2e and playtest servers all use server-switches.ts and set no game switch themselves", () => {
  for (const file of SERVERS) {
    const source = readFileSync(new URL("../../../" + file, import.meta.url), "utf8");
    assert.match(source, /^(?!\s*import\b).*\bserverSwitchesFromEnv\s*\(/m, `${file}: reads the switches with serverSwitchesFromEnv`);
    assert.match(source, /^(?!\s*import\b).*\bapplyServerSwitches\s*\(/m, `${file}: applies them with applyServerSwitches`);
    assert.doesNotMatch(source, OWN_SWITCH, `${file}: sets a game switch itself (use server-switches.ts)`);
  }
  // The guard itself catches a server that goes back to setting the gear switch alone.
  assert.match('setCombatStats(combatStatsFromEnv());', OWN_SWITCH);
  assert.doesNotMatch('// setGearEffects(x) in a comment', OWN_SWITCH);
});
