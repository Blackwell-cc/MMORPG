// เปิดเซิร์ฟเวอร์ในเครื่อง เจ้าของไฟล์: หัวหน้า
// ใช้ระบบบันทึกจริงของลูกทีม ข (SQLite ไฟล์ packages/server/data/upclass.sqlite หรือ UPCLASS_SAVE_FILE)
import { Accounts } from "./auth/accounts.ts";
import { accountSetup } from "./auth/setup.ts";
import { FileMailer } from "./auth/mailer.ts";
import { AccountRecovery } from "./auth/recovery.ts";
import { CharacterEntry } from "./auth/character-entry.ts";
import { PlayerSettings } from "./auth/player-settings.ts";
import { startRedeemCodes } from "./auth/redeem-start.ts";
import { startNewYearGifts } from "./auth/new-year-gifts.ts";
import { startThanksGift } from "./mail/thanks-gift.ts";
import { GAME_PORT } from "@upclass/shared";
import { createServer } from "./app.ts";
import { createDurableServices, resolveSaveFile } from "./persistence/index.ts";
import { DEFAULT_SAVE_FILE } from "./persistence/durable-services.ts";
import { acquireSaveLock, SaveLockedError } from "./persistence/save-lock.ts";
import { playtestFromEnv, resolvePlaytestSaveFile, setPlaytest, withPlaytestStart } from "./playtest.ts";
import { configureEntry, GAME_NEW_CHARACTER_MAP } from "./world/entry.ts";
import { huntingGround } from "./guild/guild-offers.ts";
import { guardSaveOrExit, loadBetaConfigOrExit, startBetaRuntime } from "./beta/runtime.ts";
import { betaServerSetup } from "./beta/setup.ts";
import { FileGate, setFileGate } from "./beta/file-gate.ts";
import { GRAND_NEWS } from "@upclass/shared/update-news.ts";
import { MOVED_AT, movedSiteFrom, setMovedSite } from "./beta/moved-site.ts";
import { armCrashGuard } from "./beta/crash-guard.ts";
import { applyServerSwitches, serverSwitchesFromEnv } from "./server-switches.ts";
import { setTrialClasses, trialClassesFromEnv } from "./trial-classes.ts";
import { tutorialFromEnv, tutorialServices } from "./tutorial/tutorial-switch.ts";
import { startRewardSweeper } from "./persistence/reward-sweeper.ts";
import { startPickupSweeper } from "./persistence/pickup-sweeper.ts";

// (G17.7 แชมป์ ทีม F 16 ธ.ค.) โหมดจริงเปิดด้วย UPCLASS_ENV=production (npm run beta) · ค่าตั้งผิดกติกา = ไม่เปิด
// ไม่ตั้ง = โหมดพัฒนาเหมือนเดิม (พอร์ต 2567 เซฟเดิม) ยกเว้นตั้งรหัสเชิญไว้: เปิดประตูรหัสเชิญให้ลองในเครื่องได้
const beta = loadBetaConfigOrExit();
const betaOn = beta.production || beta.inviteCodes.size > 0;
// (G7.104 แชมป์ 22 ธ.ค.) สวิตช์เกมจาก env (Novice บัญชี ค่าพลัง ผลอุปกรณ์ งบคลาส) อ่านและตั้งที่ server-switches.ts
// ไฟล์เดียวกับเซิร์ฟเวอร์ e2e และ playtest จึงตั้งเหมือนกันเสมอ · Novice ต้องมีบัญชี ไม่งั้นไม่เปิด
const switches = serverSwitchesFromEnv();
const noviceEntry = switches.noviceEntry;
applyServerSwitches(switches);

// (G10.44 ทีม G) UPCLASS_TUTORIAL=1: บทสอนล่าครั้งแรกของมีนา (G10.2) และเควสหลัก · ตัวละครใหม่เริ่มในเมืองหน้ากิลด์
// ไม่ตั้ง = ปิด (ค่าเริ่ม เจ้าของตัดสินสำหรับเบต้า): ไม่มีบริการบทสอน ตัวละครใหม่เริ่มแมพเดิม ภารกิจ first-steps เหมือนเดิม
const tutorial = noviceEntry || tutorialFromEnv();
if (tutorial) configureEntry({ newCharacterMap: GAME_NEW_CHARACTER_MAP });

// (G18.10 แชมป์ 15 ธ.ค.) npm run playtest ตั้ง UPCLASS_PLAYTEST=1: เซฟแยกไฟล์ ตัวละครใหม่ได้ของตั้งต้น เปิดโล่ BREAK · โหมดปกติไม่เปลี่ยน
// โหมดจริงไม่มีทางเปิดโหมดทดลอง (readBetaConfig ไม่ยอมตั้งแต่ต้น)
const playtest = !noviceEntry && !beta.production && playtestFromEnv();
setPlaytest(playtest);
// (G4.20 ทีม H) UPCLASS_COMBAT_STATS=1: ค่าพลัง Warrior (ATK DEF HP จากเลเวล สเตตัส อาชีพ) มีผลจริง · ไม่ตั้ง = เท่าเกมวันนี้
// ตั้งแล้วใน applyServerSwitches (ผลอุปกรณ์เปิดเมื่อไม่ตั้ง UPCLASS_COMBAT_STATS หรือตั้งเป็นค่าเปิด)
const combatStats = switches.combatStats;
// (G18.29 ทีม H) UPCLASS_TRIAL_CLASSES=1: รับ Mage และ Archer ทดลองบนเซิร์ฟเวอร์จริงด้วย (ไม่ให้ของโหมดทดลอง) · ไม่ตั้ง = Warrior อย่างเดียว
const trialClasses = !noviceEntry && trialClassesFromEnv();
setTrialClasses(trialClasses);
const saveFile = beta.production ? beta.saveFile : playtest ? resolvePlaytestSaveFile(process.env, DEFAULT_SAVE_FILE) : resolveSaveFile();
// (G17.12 แชมป์ 17 ธ.ค.) โหมดจริง: เซฟหายแต่มีไฟล์ค้างจากการกู้คืน = ไม่เปิด (ไม่สร้างเซฟว่างทับ)
if (beta.production) guardSaveOrExit(saveFile);
// (G17.13) ล็อกไฟล์เซฟ: เซิร์ฟเวอร์ตัวที่สองบนไฟล์เดียวกันไม่ยอมเปิด · รอ 4 วิให้ตัวเก่าที่กำลังปิด (tsx watch) ปล่อยก่อน
let saveLock: ReturnType<typeof acquireSaveLock>;
try {
  saveLock = acquireSaveLock(saveFile, { waitMs: 4000 });
} catch (err) {
  if (!(err instanceof SaveLockedError)) throw err;
  console.error(err.message);
  process.exit(1);
}
process.on("exit", () => saveLock.release());
// (G7.98 Codex) Novice clothes are a render fallback, including on hosts with the old kit switch.
const durable = createDurableServices(saveFile);
// (G18.25 ทีม H) ใบรับรางวัลมอนของห้องที่ปิดแล้วถูกลบทีละชุดเล็ก ไฟล์เซฟจึงไม่โตตามจำนวนมอนที่ตาย
const rewardSweeper = startRewardSweeper(durable.save);
const pickupSweeper = startPickupSweeper(durable.save);
const services = tutorialServices(playtest ? withPlaytestStart(durable) : durable, tutorial);
const authOn = switches.accounts;
const accountOrigin = switches.accountOrigin;
const accounts = authOn ? new Accounts(saveFile) : undefined;
// (G17.49) โหมดจริงที่มีบัญชี: สคริปต์ ภาพ และเสียงของเกมส่งให้คนที่เข้าสู่ระบบแล้วเท่านั้น
if (accounts && beta.fileGate) setFileGate(new FileGate({ account: (token) => accounts.session(token)?.id }));
// (G17.72) ลิงก์เดิมของเกมพาไปชื่อใหม่ (UPCLASS_MOVED_FROM)
const moved = accounts ? movedSiteFrom(process.env, accountOrigin) : undefined;
setMovedSite(moved);
const baseOptions = betaOn ? betaServerSetup(beta) : {};
const entry = noviceEntry && accounts ? new CharacterEntry(accounts, durable.save) : undefined;
// (G1.42–45) อีเมลและลืมรหัสผ่าน · ค่าผู้ส่งอยู่ในไฟล์ UPCLASS_MAIL_FILE (ไม่มี = ส่งเมลไม่ได้ ส่วนอื่นใช้ได้)
const recovery = accounts ? new AccountRecovery(accounts, new FileMailer(process.env.UPCLASS_MAIL_FILE)) : undefined;
// (G11.103 G11.104) กรอกโค้ดและชวนเพื่อน
const codes = accounts ? startRedeemCodes(accounts) : undefined;
const stopNewYearGifts = accounts && beta.production && !playtest ? startNewYearGifts(accounts.db) : () => {};
// (G7.204) จดหมายขอบคุณพร้อมหีบของขวัญ ครั้งเดียวต่อตัวละคร
if (accounts && beta.production && !playtest) startThanksGift(accounts.db);
// (G15.70) การตั้งค่าของผู้เล่นอยู่กับบัญชี
const settings = accounts ? new PlayerSettings(accounts) : undefined;
// (G17.75) ประกาศใหญ่ขึ้นครั้งเดียวต่อบัญชี: คนที่เข้าผ่านชื่อใหม่มาแล้วไม่เห็นซ้ำ
if (moved) settings?.signSeenSince(GRAND_NEWS, MOVED_AT);
const server = createServer(services, accounts ? accountSetup(baseOptions, accounts, accountOrigin!, beta.production, entry, recovery, codes, settings, moved) : baseOptions);
const stopBeta = beta.production ? startBetaRuntime(beta, saveFile) : async () => {};
// ปิดเซิร์ฟเวอร์ (Ctrl+C) แล้วปิดไฟล์บันทึกให้เรียบร้อย (โหมดจริงรอไฟล์บันทึกเหตุการณ์นานสุด 2 วินาที)
server.onShutdown(async () => {
  rewardSweeper.stop();
  pickupSweeper.stop();
  await stopBeta();
  stopNewYearGifts();
  accounts?.close();
  await services.save.close();
  saveLock.release();
});
// (G18.99) คิดผังมอนของทุกแมพที่เปิดก่อนรับคน (ราว 60 ms ครั้งเดียว): เดิมทำตอนคนแรกเปิดห้อง · พลาด = ทำตอนนั้นเหมือนเดิม
try {
  huntingGround();
} catch (err) {
  console.error("[guild] hunting maps", err);
}
const port = beta.production ? beta.port : GAME_PORT;
await server.listen(port, beta.host);
if (beta.production) armCrashGuard();
// กวาดใบรับของรอบก่อนรีสตาร์ต (ห้องเหล่านั้นปิดไปแล้วทั้งหมด)
rewardSweeper.request();
console.log(`UPCLASS server: ws://${beta.host ?? "localhost"}:${port}`);
console.log(`บันทึกข้อมูลที่: ${saveFile}`);
if (combatStats) console.log("ค่าพลัง G4.20 เปิด: ดาเมจตาม ATK · DEF ลดดาเมจที่รับ · HP ตามสูตร (ข้อเสนอ รอเจ้าของ)");
if (tutorial) console.log("บทสอนล่าครั้งแรก G10.2 เปิด (UPCLASS_TUTORIAL): ตัวละครใหม่เริ่มในเมือง รับเควสจากมีนา 7 ขั้น · เควสหลักเปิดด้วย");
// (G18.10 แชมป์) โหมดทดลองเล่นให้ Job Lv และของตั้งต้นทุกอาชีพ ข้อความคลาสทดลองต้องไม่บอกว่า "ไม่มีของ" ตอนเปิดคู่กัน
if (trialClasses) console.log(`คลาสทดลอง G18.29 เปิด: เลือก Warrior Mage Archer (ทดลอง) ได้ · ${playtest ? "ตัวละครใหม่ได้ของโหมดทดลองเล่น (ดูบรรทัดถัดไป)" : "ตัวละครใหม่เริ่มเลเวล 1 ไม่มีของโหมดทดลอง"}`);
if (playtest) console.log("โหมดทดลองเล่น: เซฟแยก ตัวละครใหม่ได้ Job Lv สูงสุด ยาและเหรียญ เปิดโล่ BREAK (ค่าทดลอง)");
if (beta.production) console.log(`โหมดจริง (เบต้า): เปิดเกมที่ http://localhost:${port}/ · รหัสเชิญ ${beta.inviteCodes.size} รหัส · สถานะ /health`);
else if (betaOn) console.log(`เปิดประตูรหัสเชิญ ${beta.inviteCodes.size} รหัส (โหมดพัฒนา) · เปิดหน้าเกมด้วย ?beta=1 เพื่อขึ้นหน้าใส่รหัส`);
