// จุดเริ่มตัวเกมฝั่งผู้เล่น
// ?fake=1   โหมดจำลอง ไม่ต้องเปิดเซิร์ฟเวอร์ (เฉพาะตอนพัฒนา) เพิ่ม &lag=150 เพื่อลองเน็ตช้า
// ?slot=2   ใช้ตัวละครแยกในเบราว์เซอร์เดียวกัน ไว้ทดสอบสองคน
// ?name=... ตั้งชื่อบนหัว
// ?art=0   ใช้รูปทรงชั่วคราวแทนภาพจริง
import { requireAccount, accountStatus, accountPost } from "./logic/account.ts";
import { gameExits, logoutHref } from "./logic/account-exit.ts";
import Phaser from "phaser";
import { FieldScene } from "./scenes/FieldScene.ts";
import { createPlaceholderRenderer } from "./placeholder/index.ts";
import { createArtRenderer, preloadArt } from "./art/index.ts";
import { ColyseusLink, defaultEndpoint, getPlayerKey, playerName, playerSlot } from "./net/connection.ts";
import type { GameLink } from "./net/link.ts";
import { runBetaGate, showBetaTag } from "./ui/beta-gate.ts";
import { betaUiEnabled, fetchBetaInfo, loadInviteCode } from "./logic/invite-code.ts";
import { hasClassChoice, needsClassPick, pickerHref } from "./logic/class-pick.ts";
import { failArrival } from "./ui/loading.ts";

// ภาพจริงที่เจ้าของอนุมัติอยู่ใน src/art/ · ?art=0 กลับไปใช้รูปทรงชั่วคราว (เทียบภาพ หรือเครื่องที่โหลดภาพใหญ่ไม่ไหว)
const useArt = new URLSearchParams(location.search).get("art") !== "0";
const createRenderer = useArt ? createArtRenderer : createPlaceholderRenderer;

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
  if (!(import.meta.env.DEV && new URLSearchParams(location.search).get("fake")==="1") && !(await requireAccount())) return;
  if (await goPickClass()) return;
  // (G17.6 แชมป์ ทีม F) ไฟล์ build จริงบอกตรง ๆ ว่ายังเป็นเบต้า (ตอนพัฒนาดูได้ด้วย ?beta=1)
  if (betaUiEnabled(import.meta.env.PROD, location.search)) {
    showBetaTag();
    document.title = "UPCLASS Online · BETA";
  }
  const link = await createLink();
  // (G1.27 แชมป์ ทีม G) ปุ่มในหน้าตั้งค่า: กลับหน้าเลือกตัวละคร (คลาสทดลองหรือบัญชีที่มีหน้าแท่น) และออกจากระบบ (บัญชี)
  //   ตัดสินด้วย gameExits ตัวเดียวกับที่ใช้ซ่อนปุ่ม · กดได้ทีละอย่าง · ไม่สำเร็จ = แจ้งหน้าตั้งค่าให้กดใหม่ เกมยังเล่นต่อได้
  let leaving = false;
  const leaveGame = (kind: "select" | "logout") => {
    if (leaving) return;
    leaving = true;
    void (async () => {
      try {
        const exits = gameExits(await fetchBetaInfo(defaultEndpoint()), await accountStatus());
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
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "game",
    // ภาพจริง: โลกวาดบนผืนผ้าใบชั้นล่าง Phaser โปร่งใสวางทับ (ของที่ Phaser วาด เช่น HUD ชั่วคราว อยู่บนสุด)
    ...(useArt ? { transparent: true } : { backgroundColor: "#1d2a1f" }),
    scale: { mode: Phaser.Scale.RESIZE, width: 1280, height: 720 },
    // คลิกในเกมแล้วหน้าเว็บไม่เลื่อนหรือเลือกข้อความ
    // ล้อเมาส์: Phaser ไม่ยกเลิกเอง (ค่าเดิมยกเลิกทุกครั้ง Ctrl+ล้อจึงซูมเบราว์เซอร์ไม่ได้) ตัวซูมกล้องยกเลิกเฉพาะล้อที่ใช้ซูม · ลูกทีม ก รอบ 9
    input: { mouse: { preventDefaultDown: true, preventDefaultWheel: false } },
    scene: [new FieldScene(useArt ? { link, createRenderer, preloadRenderer: preloadArt } : { link, createRenderer })],
  });
  // ตอนพัฒนาเท่านั้น: ให้สคริปต์ทดสอบในเบราว์เซอร์อ่านตำแหน่งในเกมได้ (ไม่มีในไฟล์ที่ build จริง)
  if (import.meta.env.DEV) Object.assign(window, { __upclassGame: game });
}

// (G18.57 แชมป์ ทีม G) เริ่มเกมพังก่อนฉากเกมรับจอ: ขึ้น "เข้าเกมไม่สำเร็จ" พร้อมปุ่มลองใหม่ ไม่ปล่อยจอค้างเงียบ
boot().catch((err: unknown) => {
  console.error("[boot] เริ่มเกมไม่สำเร็จ", err);
  failArrival();
});
