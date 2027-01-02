// จุดเริ่มตัวเกมฝั่งผู้เล่น
// ?fake=1   โหมดจำลอง ไม่ต้องเปิดเซิร์ฟเวอร์ (เฉพาะตอนพัฒนา) เพิ่ม &lag=150 เพื่อลองเน็ตช้า
// ?slot=2   ใช้ตัวละครแยกในเบราว์เซอร์เดียวกัน ไว้ทดสอบสองคน
// ?name=... ตั้งชื่อบนหัว
// ?art=0   ใช้รูปทรงชั่วคราวแทนภาพจริง
import "./art/steady-canvas.ts"; // (G9.106) ต้องมาก่อนทุกไฟล์ที่สร้างผืนผ้าใบ
import "./ui/archer-ii.css";
import { initTouchUi } from "./ui/touch-ui.ts";
initTouchUi(); // (G15.51) จอสัมผัส: คลาสและตัวแปรของสไตล์มือถือ ก่อนวาดหน้าใด ๆ
import { requireAccount, accountStatus, accountPost, playingSlot, settingsPost } from "./logic/account.ts";
import { playerStorage, settingsSync, syncPlace } from "./logic/player-storage.ts";
import { gameExits, logoutHref } from "./logic/account-exit.ts";
// (G18.61) ขั้นก่อนเข้าเกมใช้ไฟล์เบา · ColyseusLink (ต่อ Colyseus ข้อมูลแมพ) มากับตัวเกม game-start.ts
import { defaultEndpoint, getPlayerKey, playerName, playerSlot } from "./net/endpoint.ts";
import type { GameLink } from "./net/link.ts";
import { runBetaGate, showBetaTag } from "./ui/beta-gate.ts";
import { betaUiEnabled, fetchBetaInfo, loadInviteCode } from "./logic/invite-code.ts";
import { hasClassChoice, needsClassPick, pickerHref } from "./logic/class-pick.ts";
import { failArrival } from "./ui/loading.ts";
import { checkPageBuild } from "./ui/update-notice.ts";
import { readStay, rememberStay, startGameEarly } from "./logic/boot-start.ts";
import { clientErrors } from "./logic/client-errors.ts";
import { LastVisit } from "./logic/last-visit.ts";
import { followLanguage, startLanguage } from "./logic/language.ts";
import { loadServerWords } from "./logic/server-words-load.ts";

startLanguage(); // (G15.79) ยังไม่เคยเลือกภาษา: ตามเบราว์เซอร์

clientErrors.watch(window); // (G9.124) หน้าเกมพัง → บันทึกเซิร์ฟเวอร์ · ไม่มีชื่อผู้เล่น รหัส ลิงก์ หรือแชต

// (G18.61 แชมป์ ทีม G) ตัวเกม (Phaser ฉาก ภาพ ~2.7 MB) เริ่มโหลดทันทีที่ไฟล์นี้รัน ระหว่างที่ boot() ถามบัญชี/อาชีพ/รหัสเชิญ
//   เดิมทุกอย่างอยู่ไฟล์เดียว: ต้องโหลดและอ่านครบก่อนถามเซิร์ฟเวอร์ครั้งแรก · โหลดไม่ได้ = boot() ล้ม ขึ้น "เข้าเกมไม่สำเร็จ" + ลองใหม่
//   ไปหน้าบัญชี/หน้าเลือกอาชีพก่อน = เบราว์เซอร์เลิกโหลดเอง (catch กันข้อความ error ค้างในคอนโซล)
// (G18.67) สคริปต์เกมเริ่มโหลดทันทีเฉพาะผู้เล่นที่น่าจะอยู่หน้านี้ต่อ (logic/boot-start.ts) ที่เหลือเริ่มเมื่อตรวจแล้วว่าอยู่ต่อ
let gameCode: Promise<typeof import("./game-start.ts")> | undefined;
function loadGame(): Promise<typeof import("./game-start.ts")> {
  if (!gameCode) {
    gameCode = import("./game-start.ts");
    gameCode.catch(() => undefined);
  }
  return gameCode;
}
if (startGameEarly(location.search, readStay(), import.meta.env.DEV)) void loadGame();
// (G18.67) จำผลเฉพาะการเปิดลิงก์ธรรมดา: ลิงก์ที่บอกเองว่าอยู่ต่อ (มาจากหน้าเลือกตัวละคร เลือกอาชีพมาแล้ว) ไม่ได้ตอบว่าลิงก์ธรรมดาครั้งหน้าจะอยู่ต่อไหม
const plainVisit = !startGameEarly(location.search, null, import.meta.env.DEV);
const remember = (stays: boolean) => { if (plainVisit) rememberStay(stays); };

async function createLink(): Promise<GameLink> {
  const params = new URLSearchParams(location.search);
  const slot = playerSlot();
  const playerKey = getPlayerKey(slot);
  const name = playerName(playerKey);
  if (import.meta.env.DEV && params.get("fake") === "1") {
    const { FakeLink } = await import("./fake/fake-link.ts");
    const lagMs = Math.min(1000, Math.max(0, Number(params.get("lag") ?? 80) || 0));
    return new FakeLink({ name, lagMs });
  }
  // (G17.2 แชมป์ ทีม F) เซิร์ฟเวอร์ที่ต้องใช้รหัสเชิญ: ขึ้นหน้าใส่รหัสก่อนเปิดเกม (ก่อนหน้าตั้งชื่อ) · ไม่ต้องใช้ = ข้ามไปทันที
  // ตอนพัฒนาไม่ถาม /beta (เซิร์ฟเวอร์ dev ไม่มี = 404 ในคอนโซล) ใช้รหัสที่จำไว้ถ้ามี เหมือนตอนถามเซิร์ฟเวอร์ไม่ได้ · ?beta=1 = ถามตามปกติ
  const signedIn = await accountStatus();
  const connectionSlot = (signedIn?.authenticated ? "account."+signedIn.username+"." : "")+slot;
  const inviteCode = betaUiEnabled(import.meta.env.PROD, location.search) ? await runBetaGate(defaultEndpoint()) : loadInviteCode() || undefined;
  // (G15.70) การตั้งค่าของบัญชีมาก่อนเริ่มเกม: ก่อนเสียงแรกและก่อนจอโหลดปิด · ถามพร้อมกับที่ตัวเกมกำลังโหลด
  const settings = signedIn?.authenticated && signedIn.settings
    ? settingsSync.start({ post: settingsPost, ...syncPlace(location.search, playingSlot(location.search)) }) : undefined;
  const { ColyseusLink } = await loadGame();
  await Promise.all([settings, loadServerWords()]); // (G15.81) หน้าอังกฤษ: ตารางแปลข้อความของเซิร์ฟเวอร์
  if (settings) followLanguage(playerStorage); // (G15.79) เครื่องใหม่: ภาษาที่บัญชีเลือกไว้
  return new ColyseusLink({ playerKey, name, slot: connectionSlot, inviteCode });
}

/**
 * (G18.29 แชมป์ ทีม H) เบต้าเปิดคลาสทดลอง (GET /beta บอก trialClasses): ลิงก์ที่ยังไม่เลือกอาชีพไปหน้าเลือก Warrior Mage Archer ก่อน
 * เฉพาะไฟล์ build จริง (ตอนพัฒนาใช้หน้าเลือกของโหมดทดลอง G18.18) · ปิดสวิตช์หรือถามไม่ได้ = เข้าเกมเป็น Warrior เหมือนเดิม
 */
async function goPickClass(): Promise<boolean> {
  const params = new URLSearchParams(location.search);
  if (params.get("fake")!=="1" && (await accountStatus())?.characterEntry) {
    if (params.get("entry") === "1" && ["main","extra","third"].includes(params.get("slot")??"")) return false;
    location.replace(pickerHref(location.search));
    return true;
  }
  if (hasClassChoice(location.search) || new URLSearchParams(location.search).get("fake")==="1") return false;
  const localClasses=import.meta.env.DEV && /^(1|true)$/i.test(import.meta.env.VITE_UPCLASS_CLASSES ?? "");
  if (!localClasses && (!import.meta.env.PROD || !needsClassPick(location.search, await fetchBetaInfo(defaultEndpoint())))) return false;
  location.replace(pickerHref(location.search));
  return true;
}

async function boot(): Promise<void> {
  settingsSync.watch(window, document); // (G15.70) ปิดหน้าหรือซ่อนหน้า = ส่งการตั้งค่าที่เพิ่งปรับ
  if (!(import.meta.env.DEV && new URLSearchParams(location.search).get("fake")==="1") && !(await requireAccount())) {
    remember(false);
    return;
  }
  if (await goPickClass()) {
    remember(false);
    return;
  }
  remember(true);
  void loadGame();
  // (G17.6 แชมป์ ทีม F) ไฟล์ build จริงบอกตรง ๆ ว่ายังเป็นเบต้า (ตอนพัฒนาดูได้ด้วย ?beta=1)
  if (betaUiEnabled(import.meta.env.PROD, location.search)) {
    showBetaTag();
  }
  const link = await createLink();
  new LastVisit().start(link); // (G18.117) ครั้งก่อนหลุดเพราะอะไร → บันทึกเซิร์ฟเวอร์
  // (G17.42) เซิร์ฟเวอร์เป็นรุ่นใหม่กว่าหน้านี้: แผงให้รีเฟรชบังจอ และออกจากห้อง (บันทึกตัวละคร) ไม่เล่นต่อด้วยโค้ดเก่า
  link.on("updateNotice", (e) => {
    if (checkPageBuild(e)) void link.leaveForPicker?.().catch(() => undefined);
  });
  // (G1.27 แชมป์ ทีม G) ปุ่มในหน้าตั้งค่า: กลับหน้าเลือกตัวละคร (คลาสทดลองหรือบัญชีที่มีหน้าแท่น) และออกจากระบบ (บัญชี)
  //   ตัดสินด้วย gameExits ตัวเดียวกับที่ใช้ซ่อนปุ่ม · กดได้ทีละอย่าง · ไม่สำเร็จ = แจ้งหน้าตั้งค่าให้กดใหม่ เกมยังเล่นต่อได้
  let leaving = false;
  const leaveGame = (kind: "select" | "logout") => {
    if (leaving) return;
    leaving = true;
    void (async () => {
      try {
        const exits = gameExits(await fetchBetaInfo(defaultEndpoint()), await accountStatus());
        await settingsSync.flush(); // (G15.70) ก่อนออกจากระบบ: หลังจากนั้นเซิร์ฟเวอร์ไม่รับแล้ว
        if (!exits[kind]) throw new Error(kind === "select" ? "Character selection unavailable" : "Not signed in");
        if (kind === "logout") {
          // ออกจากระบบที่เซิร์ฟเวอร์ก่อน: ไม่สำเร็จ = ยังอยู่ในห้องเล่นต่อได้ · สำเร็จแล้วออกจากห้อง (บันทึกตัวละคร) แล้วไปหน้าบัญชี
          await accountPost("logout");
          await link.leaveForPicker?.().catch(() => undefined);
          location.assign(logoutHref(location.search));
          return;
        }
        await link.leaveForPicker?.();
        location.assign(pickerHref(location.search));
      } catch {
        leaving = false;
        window.dispatchEvent(new Event(kind === "select" ? "upclass:select-character-failed" : "upclass:logout-failed"));
      }
    })();
  };
  window.addEventListener("upclass:select-character", () => leaveGame("select"));
  window.addEventListener("upclass:logout", () => leaveGame("logout"));
  // ค่า Phaser.Game และฉากเหมือนเดิม ย้ายไป game-start.ts (link ยังไม่ต่อเซิร์ฟเวอร์จนฉากเริ่ม: รอตรงนี้ไม่เสียข้อความ)
  const { startGame } = await loadGame();
  const game = startGame(link);
  // ตอนพัฒนาเท่านั้น: ให้สคริปต์ทดสอบในเบราว์เซอร์อ่านตำแหน่งในเกมได้ (ไม่มีในไฟล์ที่ build จริง)
  if (import.meta.env.DEV) Object.assign(window, { __upclassGame: game });
}

// (G18.57 แชมป์ ทีม G) เริ่มเกมพังก่อนฉากเกมรับจอ: ขึ้น "เข้าเกมไม่สำเร็จ" พร้อมปุ่มลองใหม่ ไม่ปล่อยจอค้างเงียบ
boot().catch((err: unknown) => {
  console.error("[boot] เริ่มเกมไม่สำเร็จ", err);
  clientErrors.report("boot", err);
  failArrival();
});
