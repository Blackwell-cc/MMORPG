// เทสต์ 2 หน้าต่างอัตโนมัติ (เกณฑ์ข้อ 5) · เจ้าของไฟล์: ลูกทีม ค (เพิ่ม 12 ธันวาคม 2026)
//
// เปิด Chrome ที่มีอยู่ในเครื่องแบบไม่มีหน้าจอ (headless) 2 ตัว แยกโปรไฟล์กัน = ผู้เล่น 2 คน
// คุมผ่าน DevTools protocol ด้วย fetch/WebSocket ของ Node 24 เท่านั้น · ไม่ติดตั้งแพ็กเกจ ไม่ดาวน์โหลด Chrome
// อ่านสถานะเกมจาก window.__upclass (มีเฉพาะตอนรันแบบพัฒนา npm run dev:client) แล้วตรวจ:
//   1. 2 คนเข้าแล้วเห็นกัน
//   2. คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน
//   3. ตีสไลม์โดน (มีดาเมจ) และคน 2 เห็นการโดนครั้งเดียวกัน
//   4. ฆ่าแล้วได้ EXP
//   5. ของตกและเก็บได้ (ของเข้ากระเป๋า)
//   6. คน 2 รีโหลดแล้วกลับเข้ามา ตัวเดิม ไม่ซ้ำตัว
//   7. กล้อง: ซูม 1 (1 พิกเซลโลก = 1 พิกเซล CSS) เห็นเท่าหน้าต่าง ตามตัวเรา หยุดที่ขอบแมพ
//   8. เดินสำรวจแมพใหญ่: คน 1 เดินจากจุดเกิดไปสะพานกลาง (4500, 2304) ข้ามไปฝั่งตะวันออกแล้วกลับ
//      ทางเดินหาด้วย A* (packages/client/src/logic/route.ts กติกาชนเดียวกับเกม) กดปุ่ม WASD จริง
//      ตลอดทาง: ทั้งสองหน้าต่างบันทึกตำแหน่งของคน 1 ทุกเฟรม แล้วเทียบว่าคน 2 ได้ตำแหน่งเดียวกับที่เซิร์ฟเวอร์ส่งให้คน 1
//      (ค่าเดียวกัน เวลาใกล้กัน) และวาดอยู่บนเส้นทางนั้น · ทุกจุดที่หยุดต้องตรงกัน
//      วัด FPS, หน่วยความจำ JS (performance.memory) และตัวเลขโหลดภาพแมพ (__upclassMapArt) ระหว่างเดิน
//   8b. คน 1 รีโหลดขณะยืนบนสะพาน: กลับมาตัวเดิม ไม่ซ้ำตัว อยู่ที่ว่าง (ไม่จมในน้ำ/ของกีดขวาง) คน 2 เห็นตรงกัน
//   9. แผนที่ใหญ่ (ปุ่ม M): เปิดได้ เห็นชื่อจุดสำคัญ ทางออกที่ยังไม่เปิด ตัวเรา ผู้เล่นอื่น · Esc ปิด
//  10–13. (ลูกทีม ง 13 ธ.ค.) คลิกขวาเดินอ้อมลำธารไปอีกฝั่ง · กด WASD แล้วเลิกเดินตามคลิกทันที
//      · Shift พุ่งบนพื้นโล่งได้ 180 px · กดซ้ำตอนคูลดาวน์ไม่ส่งอะไร · หน้าต่าง ข เห็นการพุ่ง · พุ่งเข้าน้ำแล้วหยุดที่ริมน้ำ
//      · พุ่งระหว่างเดินตามคลิกแล้วเลิกเดินตามคลิก (เซิร์ฟเวอร์ต้องมี Dash ของลูกทีม ก ไม่มี = ข้อพุ่งไม่ผ่าน)
//  14. (ลูกทีม ง รอบ 10) หยุดเดินแล้วไม่ไถลกลับ: ปล่อย WASD 6 ครั้ง + คลิกขวาเดิน 2 ครั้ง บนพื้นโล่ง (รอบ 13: สองรอบ = 16 ครั้งต่อชุด)
//      จุดที่ตัวเราหยุดบนจอ เทียบกับจุดที่เซิร์ฟเวอร์หยุดจริง (ค่ากลาง ไม่เกิน 6 px · ไม่เอียงไปข้างหน้า/หลังเกิน 4 px
//      · เกิน 16 px ได้ไม่เกิน 1 ครั้ง และครั้งนั้นไม่เกิน 27 px = 16 + เซิร์ฟเวอร์ 1 ก้าว)
//      (รอบ 13) ไม่นับครั้งที่เซิร์ฟเวอร์ค้างเอง (serverTime ห่าง > 100 ms รอบจุดหยุด) ต้องเหลืออย่างน้อย 12 ครั้ง
//      (G18.9) ช่วงดูเซิร์ฟเวอร์ค้างเริ่มตั้งแต่กดปุ่ม · นับได้ไม่ถึง 12 วัดต่อทีละ 8 ครั้งจนถึง (ไม่เกิน 48 ครั้ง)
//      · ชุดแรกไม่ผ่าน = วัดใหม่ทั้งชุดหนึ่งครั้ง รายงานทั้งสองชุด · ครั้งที่คลาดเกิน 8 px บอกว่าเราเดิน/ถูกแก้/เซิร์ฟเวอร์เดินเท่าไร
//      (จำลองด้วย tools/e2e/check14-sim.mts: บั๊กเดิมขนาดครึ่งหนึ่ง ค่ากลาง 7.2 px ไม่ผ่านทั้งสองชุดทุกรอบ)
//  15. (ลูกทีม ง รอบ 11) ภาพท่าพุ่ง V82 ของ Codex (เส้นลมและฝุ่นออกตัว) · ภาพเฟรมโลก <ชื่อ>-frame-a/b.png ที่อายุภาพ ~0.12 วินาที วางเทียบหลักฐานของ Codex ได้
//      15 ลานใบอ่อน ตัวเราเห็นภาพครบช่วง · 15b หน้าต่าง ข เห็นภาพของ ก ทางตรงที่เซิร์ฟเวอร์เห็น
//      15c พุ่งเข้าน้ำทั้งสองฝั่ง เส้นลมหยุดที่ริมน้ำไม่ทับน้ำ · 15d ลดเอฟเฟกต์ (ข ตั้ง prefers-reduced-motion)
//      15e (เซิร์ฟเวอร์เริ่มในเมือง --start-map town-01) หน้ากิลด์ใช้ฝุ่นในเมือง · 15f เวลาที่ชั้นท่าพุ่งใช้ต่อเฟรม 1 และ 10 ภาพ · 15g ซูม 150%
//  16. (ลูกทีม ง 14 ธ.ค. เจ้าของสั่ง) สกิล Q ล็อกมอนที่ใกล้ตัวที่สุด: ยืนข้างสไลม์ เมาส์ชี้ทางตรงข้าม 180 องศา กด Q
//      สไลม์ตัวนั้นโดน · ภาพรอยฟันของ ก หันหาสไลม์ · หน้าต่าง ข เห็นการโดนเดียวกันและภาพท่าของ ก หันทางเดียวกัน
//      (รันเต็มรอบ: ตรวจก่อนช่วงล่า · --only skill ตรวจข้อนี้ข้อเดียว)
//  17. (ลูกทีม ง 14 ธ.ค.) แสงจุดคลิกเดิน V96.4 ของ Codex: พื้น = direct ที่ปลายทางจริง จางหมดใน 0.42 วินาที · คลิกน้ำ = adjusted ที่ฝั่ง
//      · ติดจริง = กากบาทที่จุดหมาย · หาทางไม่ได้ = กากบาทที่จุดคลิก · คลิกถี่แสงไม่เกิน 3 · ลดเอฟเฟกต์ · หน้าเว็บค้างไม่มีกากบาท · หน้าต่าง ข ไม่วาดอะไร
//      (รันเต็มรอบ: ต่อจากข้อ 15 · --only marker ตรวจข้อนี้ข้อเดียว)
//  18. (ลูกทีม ง 14 ธ.ค. เฟส 2) แถบลัด 1–8 แบบ V48: กด 1 = ดาบกวาด · ลากด้วยเมาส์จริงไปช่อง 8 แล้วกด 8 · Q = สกิลช่อง 1
//      ยาทุกช่อง 1–8 (G2.12) · สลับ/ย้าย/ลากออก · ระหว่างลากไม่ตี · รีโหลดแล้วช่องเดิม (รันเต็มรอบ: ต่อจากข้อ 16 · --only hotbar ตรวจข้อนี้ข้อเดียว)
// พร้อมวัด FPS เฉลี่ยและเวลาเฟรมช้าสุด 5% (p95) ของทั้งสองหน้าต่าง
// ผลเป็นตาราง ผ่าน/ไม่ผ่าน บนจอ + results.md/results.json และภาพหน้าจอ ในโฟลเดอร์ชั่วคราว (ไม่ commit)
//
// ต้องมีเซิร์ฟเวอร์ที่รันอยู่ก่อน (ค่าเริ่มต้น เกม 2567 และหน้าเว็บ 5173):
//   npm run dev:server        (เทอร์มินัลที่ 1 · ws://localhost:2567)
//   npm run dev:client        (เทอร์มินัลที่ 2 · http://localhost:5173)
// แล้วรัน:
//   node tools/e2e/two-players.mjs
// ตัวเลือก:
//   --client http://localhost:5174   หน้าเว็บที่อื่น (ต้องเป็น vite dev ไม่ใช่ไฟล์ build เพราะต้องมี __upclass)
//   --port 2667                      ให้หน้าเว็บต่อเซิร์ฟเวอร์เกมพอร์ตอื่น (ใส่ ?port= ให้)
//   --out <โฟลเดอร์>                  ที่เก็บภาพและผล (ค่าเริ่มต้น โฟลเดอร์ชั่วคราวของระบบ/upclass-e2e-<เวลา>)
//   --chrome <path>                  Chrome ที่จะใช้ (ค่าเริ่มต้น หาใน Program Files / LOCALAPPDATA / CHROME_PATH)
//   --size 1366x768                  ขนาดหน้าต่าง (เจ้าของตรวจที่ 1366x768 และ 1920x1080)
//   --art 0                          ใช้ตัววาดชั่วคราวแทนภาพจริง
//   --minutes 3                      เวลาสูงสุดของช่วงล่า (ตี ฆ่า เก็บของ)
//   --gl d3d11 | swiftshader | auto  วิธีวาด WebGL ของ Chrome headless (ค่าเริ่มต้น Windows = d3d11 ใช้การ์ดจอจริง
//                                    อื่น ๆ = swiftshader วาดด้วย CPU ช้ามาก ทำให้ปิงและจังหวะเพี้ยน)
//   --keep                           ไม่ลบโปรไฟล์ Chrome ชั่วคราวหลังจบ
//   --debug-port 9341                พอร์ต DevTools ของ Chrome (ก ใช้พอร์ตนี้ ข ใช้ +1) ไม่ใส่ = เลือกพอร์ตว่างเอง
//   --only controls                  ตรวจเฉพาะข้อ 1 และ 10–15 (คลิกขวาเดิน พุ่ง หยุดเดิน ภาพท่าพุ่ง) ไม่เดินสำรวจ ไม่ล่า
//   --only dash                      ตรวจเฉพาะข้อ 1 และ 15 (ภาพท่าพุ่ง V82) · เซิร์ฟเวอร์เริ่มในเมือง = ตรวจหน้ากิลด์ (15e) และ 15f
//   --only skill                     ตรวจเฉพาะข้อ 1 และ 16 (สกิล Q ล็อกมอนที่ใกล้ตัวที่สุด)
//   --only marker                    ตรวจเฉพาะข้อ 1 และ 17 (แสงจุดคลิกเดิน V96.4)
//   --only hotbar                    ตรวจเฉพาะข้อ 1 และ 18 (แถบลัด 1–8 เฟส 2)
//   --only mapwalk                   (แชมป์ G2.11 19 ธ.ค.) ตรวจเฉพาะข้อ 1 และ 20 (กด M คลิกขวาบนแผนที่ใหญ่แล้วเดินไปเอง)
//   --only revive                    (แชมป์ G3.6 16 ธ.ค.) ตรวจเฉพาะข้อ 1 และ 19 (ล้มแล้วเลือก: แผงแบบ C ในทุ่งใบอ่อน แล้วกลับเมือง G3.7 G3.8)
//   --boot-timeout 120               วินาทีที่รอหน้าเว็บโหลดเสร็จ ก่อนเริ่มนับ 30 วินาทีของการเข้าห้องในข้อ 1 (ลูกทีม ก รอบ 19)
// หมายเหตุ FPS: headless ไม่ล็อกตามจอ (vsync) ค่าที่ได้จึงสูงกว่าจอจริงได้ ใช้ดูว่ามีเฟรมสะดุดหรือไม่ ไม่ใช่ค่าบนเครื่องเจ้าของ
// ผลออก: exit 0 = ผ่านทุกข้อ, 1 = มีข้อไม่ผ่าน, 2 = เตรียมไม่ได้ (ไม่มีเซิร์ฟเวอร์ ไม่มี Chrome)
import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
const path_join = path.join;

// ผังแมพ กติกาชน และตัวหาทางเดิน: ไฟล์ TypeScript ของเกมตัวจริง (Node 24 อ่าน .ts ได้เองโดยตัด type ทิ้ง)
const { MEADOW_01, TOWN_01 } = await import("@upclass/shared/data/maps.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { DEATH } = await import("@upclass/shared/data/death.ts");
const { compileCollision, isBlocked, moveBody } = await import("@upclass/shared/rules/collision.ts");
const { DASH } = await import("@upclass/shared/data/dash.ts");
const { ITEM } = await import("@upclass/shared/data/items.ts");
const { RouteGrid, RouteFollower, eightWay, findRoute, routeLength } = await import(new URL("../../packages/client/src/logic/route.ts", import.meta.url).href);
const { worldMapMarkers } = await import(new URL("../../packages/client/src/logic/world-map.ts", import.meta.url).href);

// ---------- ตัวเลือก ----------
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const flag = (name) => args.includes(`--${name}`);
const CLIENT = opt("client", "http://localhost:5173").replace(/\/+$/, "");
const GAME_PORT = Number(opt("port", "2567"));
const [W, H] = opt("size", "1366x768").split("x").map(Number);
const ART = opt("art", "1");
// (ลูกทีม ก 14 ธ.ค. รอบ 19 · แบบเดียวกับ town.mjs รอบ 18) เวลารอหน้าเว็บโหลดเสร็จ นับแยกจากเวลาเข้าห้องของข้อ 1
// Vite dev ส่งสคริปต์ไม่รวมไฟล์ ~28 MB + โปรไฟล์ Chrome ใหม่ไม่มีแคช: วัดได้ 11–60 วินาทีตามภาระเครื่อง (ครั้งแรกหลัง merge ช้าสุด)
const BOOT_MS = Number(opt("boot-timeout", "120")) * 1000;
const HUNT_MS = Number(opt("minutes", "3")) * 60_000;
const GL = opt("gl", process.platform === "win32" ? "d3d11" : "swiftshader");
const GL_FLAGS = {
  d3d11: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"],
  swiftshader: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  auto: [],
}[GL] ?? [];
const ONLY = opt("only", "");
const STAMP = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "").replace("T", "-");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-e2e-${STAMP}`)));
const RUN = String(Date.now()).slice(-4);
const NAMES = { a: `ทดสอบก-${RUN}`, b: `ทดสอบข-${RUN}` };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...m) => console.log(`[${((Date.now() - T0) / 1000).toFixed(1).padStart(5)}s]`, ...m);
const T0 = Date.now();

function findChrome() {
  const given = opt("chrome", process.env.CHROME_PATH);
  const candidates = [
    given,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google/Chrome/Application/chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean);
  return candidates.find((p) => fs.existsSync(p));
}

function portOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const s = net.connect({ port, host });
    s.once("connect", () => (s.destroy(), resolve(true)));
    s.once("error", () => resolve(false));
    s.setTimeout(1500, () => (s.destroy(), resolve(false)));
  });
}

// ---------- Chrome + DevTools protocol ----------
class Page {
  constructor(label, ws) {
    this.label = label;
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    /** (รอบ 19) การโหลดหน้าหลักแต่ละครั้ง (เวลา + ที่อยู่) · มากกว่า 1 = หน้ารีโหลดเอง เช่น Vite สั่งรีโหลด */
    this.navigations = [];
    ws.addEventListener("message", (m) => {
      const msg = JSON.parse(m.data);
      if (msg.method === "Page.frameNavigated" && !msg.params.frame.parentId) {
        this.navigations.push(`${((Date.now() - T0) / 1000).toFixed(1)}s ${msg.params.frame.url.replace(/\?.*$/, "")}`);
      }
      if (msg.method === "Runtime.exceptionThrown") {
        this.errors.push((msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text).slice(0, 300));
      }
      if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
        this.errors.push(msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
      }
      if (msg.id && this.pending.has(msg.id)) {
        this.pending.get(msg.id)(msg);
        this.pending.delete(msg.id);
      }
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id;
      const timer = setTimeout(() => (this.pending.delete(i), reject(new Error(`${this.label}: ${method} ไม่ตอบ`))), 20_000);
      this.pending.set(i, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${this.label}: ${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`${this.label}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result?.value;
  }

  /** สถานะเกมย่อ ๆ จาก __upclass.view() (undefined ถ้ายังโหลดไม่เสร็จ) */
  async view() {
    // อีกหน้าต่างกำลังรีโหลด/เพิ่งต่อใหม่ อาจอ่านไม่ได้ชั่วขณะ: ลองใหม่สูงสุด 5 ครั้ง ห่าง 100 ms ก่อนยอมคืน undefined
    for (let i = 0; i < 5; i++) {
      const v = await this.eval("globalThis.__upclass ? globalThis.__upclass.view() : undefined").catch(() => undefined);
      if (v) return v;
      await sleep(100);
    }
    return undefined;
  }

  async key(code, ms = 60) {
    await this.keyEvent("keyDown", code);
    await sleep(ms);
    await this.keyEvent("keyUp", code);
  }

  async hold(codes, ms) {
    for (const c of codes) await this.keyEvent("keyDown", c);
    await sleep(ms);
    for (const c of codes) await this.keyEvent("keyUp", c);
  }

  keyEvent(type, code) {
    // (ลูกทีม ง เฟส 2) เลข 1–8 ของแถบลัด: Digit1–Digit8 (keyCode 49–56)
    const VK = { KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, KeyQ: 81, KeyM: 77, Escape: 27, ShiftLeft: 16, Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53, Digit6: 54, Digit7: 55, Digit8: 56 };
    const key = code === "Escape" ? "Escape" : code === "ShiftLeft" ? "Shift" : code.startsWith("Digit") ? code.slice(5) : code.slice(3).toLowerCase();
    return this.send("Input.dispatchKeyEvent", { type, code, key, windowsVirtualKeyCode: VK[code] ?? 0 });
  }

  /** (ลูกทีม ง) คลิกขวาจริงที่จุดบนจอ */
  async rightClick(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "right", buttons: 2, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "right", buttons: 0, clickCount: 1 });
  }

  /** (ลูกทีม ง เฟส 2) ลากด้วยเมาส์จริง: กดซ้ายที่ from ขยับทีละขั้นไป to แล้วปล่อย (แบบเดียวกับ town.mjs) */
  async drag(from, to, steps = 8) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: from.x, y: from.y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x: from.x, y: from.y, button: "left", buttons: 1, clickCount: 1 });
    for (let i = 1; i <= steps; i++) {
      const x = from.x + ((to.x - from.x) * i) / steps;
      const y = from.y + ((to.y - from.y) * i) / steps;
      await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", buttons: 1 });
      await sleep(16);
    }
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: to.x, y: to.y, button: "left", buttons: 0, clickCount: 1 });
  }

  async click(x, y) {
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", buttons: 1, clickCount: 1 });
    await sleep(30);
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 });
  }

  move(x, y) {
    return this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  }

  async shot(name) {
    try {
      const r = await this.send("Page.captureScreenshot", { format: "png" });
      const file = path.join(OUT, `${name}-${this.label}.png`);
      fs.writeFileSync(file, Buffer.from(r.data, "base64"));
      return file;
    } catch (err) {
      log(`เก็บภาพ ${name}-${this.label} ไม่ได้: ${err.message}`);
      return undefined;
    }
  }
}

/** พอร์ต DevTools ของ Chrome: --debug-port N ใช้ N และ N+1 · ไม่ใส่ = ให้ระบบเลือกพอร์ตว่าง (หลายเซสชันรันพร้อมกันไม่คุมเบราว์เซอร์กันเอง) */
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}
async function debugPorts() {
  const fixed = Number(opt("debug-port", "0"));
  if (fixed > 0) return [fixed, fixed + 1];
  return [await freePort(), await freePort()];
}

async function launch(label, debugPort, chrome) {
  const profile = path.join(OUT, `profile-${label}`);
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${profile}`,
      `--window-size=${W},${H}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--mute-audio",
      "--hide-scrollbars",
      // วิธีวาด WebGL (ดู --gl) และไม่ให้หน้าที่ไม่ได้โฟกัสถูกลดความเร็ว
      ...GL_FLAGS,
      // performance.memory ค่าละเอียด (ไม่ปัดเป็นขั้น)
      "--enable-precise-memory-info",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
      target = list.find((t) => t.type === "page");
    } catch {
      /* Chrome ยังไม่พร้อม */
    }
  }
  if (!target) throw new Error(`เปิด Chrome (${label}) ไม่ได้`);
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  const page = new Page(label, ws);
  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await page.send("Page.addScriptToEvaluateOnNewDocument", { source: AUTO_NAME_JS });
  const exited = new Promise((resolve) => proc.once("exit", resolve));
  return { page, proc, profile, exited };
}

/**
 * (แชมป์ 18 ธ.ค.) หน้าตั้งชื่อ G1.2 (อยู่ใน main ตั้งแต่ 16 ธ.ค.) คลุมเกมให้ตัวละครใหม่ทุกตัวในเซิร์ฟเวอร์ที่มีเซฟ
 * รอบ r58 ก ติดหน้านี้ เดิน ตี พุ่ง ไม่ได้ทั้งรอบ · เทสต์นี้ไม่ได้ทดสอบหน้านั้น (ดู name-first-login.mjs)
 * จึงกดยืนยันชื่อที่เติมไว้ทันทีแบบ town.mjs และ social.mjs · ชื่อซ้ำ = เติมเลขท้ายแล้วกดใหม่ · ไม่มีหน้า = ไม่ทำอะไร
 */
const AUTO_NAME_JS = `(() => { globalThis.__e2eAutoNamed = 0; setInterval(() => { try {
  const n = globalThis.__upclass?.naming?.(); if (!n || n.flow.phase !== "editing") return;
  if (n.flow.error === "taken") n.flow.setText(n.flow.text + Math.floor(Math.random() * 10));
  n.submit(); globalThis.__e2eAutoNamed += 1; } catch {} }, 150); })()`;

/** GPU ที่หน้านี้ใช้วาดจริง (ใส่ในผล) */
const GPU_NAME = `(() => { const gl = document.createElement("canvas").getContext("webgl");
  const d = gl && gl.getExtension("WEBGL_debug_renderer_info"); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : "?"; })()`;

function gameUrl(slot, name) {
  const q = new URLSearchParams({ slot, name, fps: "1" });
  if (GAME_PORT !== 2567) q.set("port", String(GAME_PORT));
  if (ART === "0") q.set("art", "0");
  return `${CLIENT}/?${q}`;
}

async function waitFor(what, fn, timeoutMs = 20_000, every = 200) {
  const end = Date.now() + timeoutMs;
  let last;
  while (Date.now() < end) {
    last = await fn();
    if (last) return last;
    await sleep(every);
  }
  throw new Error(`รอ "${what}" เกิน ${timeoutMs / 1000} วินาที`);
}

/**
 * (ลูกทีม ก 14 ธ.ค. รอบ 19 · คัดจาก town.mjs รอบ 18) รอหน้าเว็บโหลดเสร็จ = ฉากสร้างแล้ว (__upclass.link มี) ยังไม่นับการเข้าห้อง
 * เดิมข้อ 1 ให้ 30 วินาทีรวมเวลาโหลดหน้า ซึ่งรอบแรกหลัง merge หรือเครื่องหนักโหลดเกิน 30 วินาทีเอง (การเข้าห้อง + 4310 ใช้ 1–4 วินาที)
 */
async function waitBoot(page, tag, since = Date.now()) {
  const booted = async () => ((await page.eval("!!globalThis.__upclass?.link").catch(() => false)) ? true : undefined);
  try {
    await waitFor(`${tag} หน้าเว็บโหลดเสร็จ`, booted, BOOT_MS, 250);
  } catch (err) {
    const res = await page.eval(RESOURCE_JS).catch(() => undefined);
    throw new Error(`${err.message} (ยังไม่ถึงขั้นเข้าห้อง · สคริปต์ ${JSON.stringify(res?.scripts)} · ภาพ ${JSON.stringify(res?.images)} · โหลดหน้า ${page.navigations.length} ครั้ง)`);
  }
  const ms = Date.now() - since;
  const res = await page.eval(RESOURCE_JS).catch(() => undefined);
  const reloads = page.navigations.length - 1;
  log(`${tag} หน้าเว็บโหลดเสร็จใน ${(ms / 1000).toFixed(1)} วินาที (นับจากสั่งเปิดหน้า · สคริปต์ ${res?.scripts?.n ?? "-"} ไฟล์ ช้าสุด ${res?.scripts?.slowest?.[0] ?? "-"} · ภาพ ${res?.images?.n ?? "-"} ไฟล์)${reloads > 0 ? ` · โหลดหน้าซ้ำ ${reloads} ครั้ง ${page.navigations.join(" / ")}` : ""} · เริ่มนับเวลาเข้าห้อง`);
  return ms;
}

/** สรุปเวลาโหลดไฟล์ของหน้า (Resource Timing) ไว้บอกว่าช้าตรงไหนตอนโหลดไม่ทัน */
const RESOURCE_JS = `(() => {
  const r = performance.getEntriesByType("resource");
  const sum = (a) => ({ n: a.length, endMs: Math.round(Math.max(0, ...a.map((x) => x.responseEnd))), slowest: [...a].sort((x, y) => y.duration - x.duration).slice(0, 2).map((x) => x.name.replace(location.origin, "").replace(/\\?.*$/, "") + " " + Math.round(x.duration) + "ms") });
  return { scripts: sum(r.filter((x) => /\\.(ts|js|mjs)(\\?|$)/.test(x.name))), images: sum(r.filter((x) => /\\.(webp|png|jpg)(\\?|$)/.test(x.name))) };
})()`;

const me = (v) => v?.players.find((p) => p.self);
const byName = (v, name) => v?.players.filter((p) => p.name === name) ?? [];
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- เดินตามทางด้วยปุ่มจริง ----------
const WORLD = compileCollision(MEADOW_01);
const GRID = new RouteGrid(WORLD, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 });
const DIR_KEYS = { x: { "-1": "KeyA", 1: "KeyD" }, y: { "-1": "KeyW", 1: "KeyS" } };
/** จุดกลางช่องว่างที่ใกล้ p ที่สุด (ทางที่หาได้จบที่กลางช่องเสมอ เป้าจึงควรเป็นจุดเดียวกัน) */
const snap = (p) => GRID.centerOf(GRID.nearestFree(p));
/** ตัวผู้เล่นตรงนี้ไม่ทับของกีดขวาง (กติกาเดียวกับเซิร์ฟเวอร์ เผื่อ 0.5 px สำหรับตัวที่ยืนชิดขอบพอดี) */
const isFree = (p) => !isBlocked(WORLD, p.x, p.y, PLAYER.bodyRadius - 0.5);

// ---------- บันทึกตำแหน่งทุกเฟรมในหน้าเว็บ (เทียบสองหน้าต่างตลอดทาง) ----------
/** เริ่มบันทึก: ทุกเฟรม เก็บตำแหน่งจากเซิร์ฟเวอร์ (x, y) และที่วาด (dx, dy) ของผู้เล่นชื่อ name เฉพาะตอนค่าเปลี่ยน · เวลาเป็น ms แบบนาฬิกาเครื่อง */
const trackStart = (page, name) =>
  page.eval(`(() => {
    const t = (globalThis.__e2eTrack = { samples: [], on: true });
    const loop = () => {
      if (!t.on) return;
      const p = globalThis.__upclass?.playerByName?.(${JSON.stringify(name)});
      if (p) {
        const last = t.samples[t.samples.length - 1];
        const dx = p.drawn ? p.drawn.x : null;
        const dy = p.drawn ? p.drawn.y : null;
        if (!last || last.x !== p.x || last.y !== p.y || last.dx !== dx || last.dy !== dy)
          t.samples.push({ t: performance.timeOrigin + performance.now(), x: p.x, y: p.y, dx, dy });
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return true;
  })()`);
const trackStop = (page) => page.eval("(() => { const t = globalThis.__e2eTrack; if (!t) return []; t.on = false; return t.samples; })()").catch(() => []);

const quantile = (list, q) => {
  if (!list.length) return undefined;
  const sorted = [...list].sort((p, q2) => p - q2);
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * q) - 1))];
};
const distToSegment = (p, a, b) => {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len2 = vx * vx + vy * vy;
  const u = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2)) : 0;
  return Math.hypot(p.x - (a.x + u * vx), p.y - (a.y + u * vy));
};

/**
 * เทียบสองหน้าต่างตลอดทาง (แต่ละช่วงคือ { a, b } จาก trackStop)
 * - server: ตำแหน่งของคน 1 ที่หน้าต่าง ข ได้รับ ต้องเป็นค่าเดียวกับที่หน้าต่าง ก ได้รับจากเซิร์ฟเวอร์ (ตรงกันถึง 0.001 px)
 *   และได้รับห่างกันไม่กี่มิลลิวินาที (dt = เวลา ข − เวลา ก)
 * - onPath: ที่ ข วาดคน 1 ห่างเส้นทางที่เซิร์ฟเวอร์ส่ง (เส้นต่อจุดของ ก) เท่าไร
 * - behind: ที่ ข วาด ห่างตำแหน่งเซิร์ฟเวอร์ล่าสุด ณ เวลาเดียวกันเท่าไร (การเลื่อนนุ่มตามหลังโดยตั้งใจ)
 * - blocked: จุดที่เซิร์ฟเวอร์ส่งให้คน 1 ที่ทับของกีดขวาง (ต้องเป็น 0) / จุดที่ ข วาดทับ (ข้อมูลประกอบ)
 */
function comparePaths(segments) {
  const key = (p) => `${p.x.toFixed(3)},${p.y.toFixed(3)}`;
  const distinct = (list) => list.filter((p, i) => i === 0 || p.x !== list[i - 1].x || p.y !== list[i - 1].y);
  let bValues = 0;
  let matched = 0;
  let betweenFrames = 0;
  let aroundStall = 0;
  const mismatched = [];
  let stallMs = 0;
  const dts = [];
  const onPath = [];
  const behind = [];
  let serverBlocked = 0;
  let drawnBlocked = 0;
  let serverPoints = 0;
  let travelled = 0;
  let worst;
  for (const seg of segments) {
    const aServer = distinct(seg.a);
    const bServer = distinct(seg.b);
    serverPoints += aServer.length;
    // ตำแหน่งเดิมซ้ำได้ (เดินไปแล้วกลับทางเดิม ยืนที่เดิม) จึงเก็บทุกเวลาที่ ก เห็นค่านั้น แล้วจับคู่กับเวลาที่ใกล้ที่สุด
    const timesByA = new Map();
    for (const p of aServer) {
      const list = timesByA.get(key(p));
      if (list) list.push(p.t);
      else timesByA.set(key(p), [p.t]);
    }
    for (let i = 1; i < aServer.length; i++) travelled += Math.hypot(aServer[i].x - aServer[i - 1].x, aServer[i].y - aServer[i - 1].y);
    // หน้าต่าง ก ค้าง (ไม่มีเฟรม) ระหว่างเดิน: ช่วงห่างระหว่างสองเฟรมที่บันทึก ที่เซิร์ฟเวอร์ขยับตัวไปเกิน 20 px ในช่วงนั้น
    for (let i = 1; i < seg.a.length; i++) {
      const gap = seg.a[i].t - seg.a[i - 1].t;
      if (gap > 100 && Math.hypot(seg.a[i].x - seg.a[i - 1].x, seg.a[i].y - seg.a[i - 1].y) > 20) stallMs = Math.max(stallMs, gap);
    }
    for (const p of aServer) if (!isFree(p)) serverBlocked++;
    for (const p of bServer) {
      bValues++;
      const times = timesByA.get(key(p));
      if (times) {
        matched++;
        const tA = times.reduce((best, t) => (Math.abs(t - p.t) < Math.abs(best - p.t) ? t : best), times[0]);
        dts.push(p.t - tA);
      } else {
        // หน้าต่าง ก ไม่ได้วาดเฟรมช่วงนั้น (ค้าง) จึงไม่ได้บันทึกค่านี้: ยอมรับถ้าอยู่บนเส้นตรงระหว่างสองค่าที่ ก บันทึกไว้ก่อนและหลัง
        let i = 0;
        while (i < aServer.length - 1 && aServer[i + 1].t <= p.t + 50) i++;
        const onLine = [i - 1, i].some((k) => k >= 0 && k + 1 < aServer.length && distToSegment(p, aServer[k], aServer[k + 1]) <= 0.01);
        // (G18.9) ช่วงที่ ก ค้างตรงทางเลี้ยว ค่านี้ไม่อยู่บนเส้นตรง: ยอมรับเมื่อ ก ไม่มีเฟรมเกิน 40 ms รอบเวลานั้น
        // และไปถึงได้ (ระยะ ก ก่อนค้าง → ค่านี้ → ก หลังค้าง ไม่เกินที่เซิร์ฟเวอร์เดินได้ในช่วงนั้น + 0.1 วินาที)
        // วัดจริงตอนเครื่องหนัก: ก ไม่มีเฟรม 86 ms ตรงมุมเลี้ยว ข ได้ค่ามุม (ห่างเส้นตรง 5.6 px) ซึ่งเซิร์ฟเวอร์ส่งจริง
        const raw = seg.a;
        let r = 0;
        while (r < raw.length - 1 && raw[r + 1].t <= p.t + 50) r++;
        const reachable = !onLine && [r - 1, r].some((k) => {
          if (k < 0 || k + 1 >= raw.length) return false;
          const gapMs = raw[k + 1].t - raw[k].t;
          return gapMs >= 40 && dist(raw[k], p) + dist(p, raw[k + 1]) <= (PLAYER.walkSpeed * (gapMs + 100)) / 1000;
        });
        if (onLine) betweenFrames++;
        else if (reachable) aroundStall++;
        else mismatched.push({ x: p.x, y: p.y, msFromSegmentStart: Math.round(p.t - (seg.b[0]?.t ?? p.t)) });
      }
    }
    // ที่ ข วาด เทียบเส้นทางของเซิร์ฟเวอร์ (จุดของ ก ช่วง 1 วินาทีก่อนถึง 0.2 วินาทีหลังเวลานั้น)
    let j = 0;
    for (const p of seg.b) {
      if (p.dx === null || p.dy === null) continue;
      const drawn = { x: p.dx, y: p.dy };
      if (!isBlocked(WORLD, drawn.x, drawn.y, PLAYER.bodyRadius - 2)) {
        /* ว่าง */
      } else drawnBlocked++;
      while (j < aServer.length - 1 && aServer[j + 1].t <= p.t) j++;
      const latest = aServer[j];
      if (latest && latest.t <= p.t) behind.push(dist(drawn, latest));
      // เส้นทางช่วง 1 วินาทีก่อนถึง 0.2 วินาทีหลังเวลานั้น รวมเส้นที่เริ่มก่อนช่วง (ก ยืนนิ่งนานแล้วเพิ่งออกเดิน)
      let k0 = j;
      while (k0 > 0 && aServer[k0].t > p.t - 1_000) k0--;
      let best = Infinity;
      for (let k = k0; k < aServer.length && aServer[k].t <= p.t + 200; k++) {
        best = Math.min(best, k + 1 < aServer.length ? distToSegment(drawn, aServer[k], aServer[k + 1]) : dist(drawn, aServer[k]));
      }
      if (best < Infinity) {
        onPath.push(best);
        if (!worst || best > worst.px) worst = { px: best, segment: segments.indexOf(seg), msFromSegmentStart: Math.round(p.t - (seg.b[0]?.t ?? p.t)), drawn: { x: +drawn.x.toFixed(1), y: +drawn.y.toFixed(1) }, latest: latest && { x: latest.x, y: latest.y } };
      }
    }
  }
  const absDt = dts.map(Math.abs);
  return {
    serverPoints,
    travelledPx: Math.round(travelled),
    bValues,
    matched,
    betweenFrames,
    aroundStall,
    mismatched,
    stallMs: Math.round(stallMs),
    dtMs: { median: quantile(dts, 0.5), p95Abs: quantile(absDt, 0.95), maxAbs: quantile(absDt, 1) },
    onPathPx: { median: quantile(onPath, 0.5), p95: quantile(onPath, 0.95), max: quantile(onPath, 1), samples: onPath.length },
    behindPx: { median: quantile(behind, 0.5), p95: quantile(behind, 0.95), max: quantile(behind, 1) },
    serverBlocked,
    drawnBlocked,
    worstOnPath: worst,
  };
}

/** กดค้างเฉพาะปุ่มที่ต้องการ ปล่อยปุ่มที่ไม่ใช้แล้ว (ส่งเฉพาะตอนเปลี่ยน เหมือนคนกด) */
async function setKeys(page, held, dir) {
  const want = new Set();
  if (dir.x) want.add(DIR_KEYS.x[dir.x]);
  if (dir.y) want.add(DIR_KEYS.y[dir.y]);
  for (const k of [...held]) if (!want.has(k)) (await page.keyEvent("keyUp", k), held.delete(k));
  for (const k of want) if (!held.has(k)) (await page.keyEvent("keyDown", k), held.add(k));
}

const predicted = (page) => page.eval("__upclass.predicted() ?? null").catch(() => null);

/**
 * เดินไปจุด goal ตามทางที่หาด้วย A* (อ้อมต้นไม้ หิน น้ำ) กด WASD จริงทุก ~30 มิลลิวินาที
 * stopAt = ถึงแล้วเมื่อห่างไม่เกินนี้ · ติด (ไม่ขยับ 1.2 วินาที) หาทางใหม่จากจุดปัจจุบัน ไม่เกิน 3 ครั้ง
 * onTick(pos) เรียกทุกรอบ (ใช้เก็บค่าระหว่างเดิน)
 */
/** การเดินครั้งล่าสุดของ walkTo (ไว้บอกสาเหตุตอนไม่ถึง) */
let lastWalk = {};
const walkText = (w) => `${w.why} · หาทางใหม่ ${w.replans} (ติด ${w.stuck} จบทาง ${w.done}) · อ่านตำแหน่ง ${w.polls} ครั้ง ช้าสุด ${w.pollMaxMs} ms · ห่างเป้า ${Number.isFinite(w.left) ? w.left.toFixed(0) : "?"} px · ${((w.ms ?? 0) / 1000).toFixed(1)} วินาที`;

async function walkTo(page, goal, stopAt = 70, timeoutMs = 15_000, onTick, grid = GRID) {
  const start = Date.now();
  // (G18.9) timeoutMs = เวลาที่ยอมให้ไม่เข้าใกล้ขึ้น · ยังเข้าใกล้อยู่เดินต่อได้ถึง 2 เท่า (เครื่องหนักเดินช้าลงแต่ยังไปถึง)
  const hardEnd = start + timeoutMs * 2;
  let progressAt = start;
  const held = new Set();
  let replans = 0;
  let follower;
  let lastMoveAt = Date.now();
  let lastPos;
  let pollsSinceMove = 0;
  let bestLeft = Infinity;
  const w = { why: "หมดเวลา", replans: 0, stuck: 0, done: 0, polls: 0, pollMaxMs: 0, left: Infinity };
  lastWalk = w;
  try {
    while (Date.now() < hardEnd && Date.now() - progressAt < timeoutMs) {
      const asked = Date.now();
      const pos = await predicted(page);
      w.polls++;
      w.pollMaxMs = Math.max(w.pollMaxMs, Date.now() - asked);
      if (!pos) {
        await sleep(100);
        continue;
      }
      if (onTick) await onTick(pos);
      w.left = Math.hypot(goal.x - pos.x, goal.y - pos.y);
      if (w.left <= stopAt) return (w.why = "ถึง", true);
      if (!lastPos || Math.hypot(pos.x - lastPos.x, pos.y - lastPos.y) > 3) {
        lastPos = pos;
        lastMoveAt = Date.now();
        pollsSinceMove = 0;
      } else pollsSinceMove++;
      // ติด = ไม่ขยับ 1.2 วินาที และอ่านตำแหน่งได้อย่างน้อย 8 ครั้งในช่วงนั้น (G18.9)
      // เดิมดูเวลาอย่างเดียว: หน้าเว็บค้างทั้งก้อน (อ่านตำแหน่งครั้งเดียวกินเวลาเกิน 1.2 วินาที) ก็นับเป็นติดแล้วหาทางใหม่จนหมดโควตา
      const stuck = Date.now() - lastMoveAt > 1_200 && pollsSinceMove >= 8;
      const left = Math.hypot(goal.x - pos.x, goal.y - pos.y);
      // เข้าใกล้เป้าขึ้นจริง (≥ 16 px จากที่ใกล้สุดเดิม): เริ่มนับโควตาหาทางใหม่ใหม่ · ให้หมดโควตาเฉพาะตอนวนไม่คืบหน้า
      if (left < bestLeft - 16) {
        bestLeft = left;
        replans = 0;
        progressAt = Date.now();
      }
      if (follower?.done && !stuck && left <= stopAt + 24) {
        // ปลายทางอยู่ในช่องเดียวกันแล้ว: เดินตรงเข้าหาเป้าระยะสั้น ๆ
        await setKeys(page, held, eightWay(goal.x - pos.x, goal.y - pos.y));
        await sleep(30);
        continue;
      }
      if (!follower || follower.done || stuck) {
        if (follower && (stuck || follower.done)) {
          replans++;
          w.replans++;
          if (stuck) w.stuck++;
          else w.done++;
        }
        if (replans > 3) return (w.why = `หาทางใหม่เกิน 3 ครั้งโดยไม่เข้าใกล้ขึ้น ห่าง ${left.toFixed(0)} px`, false);
        const route = findRoute(grid, pos, goal);
        if (!route) return (w.why = "หาทางไม่ได้", false);
        follower = new RouteFollower(route, 12);
        lastMoveAt = Date.now();
        pollsSinceMove = 0;
      }
      await setKeys(page, held, follower.steer(pos));
      await sleep(30);
    }
    w.why = Date.now() >= hardEnd ? "หมดเวลา (2 เท่า)" : "หมดเวลา (ไม่เข้าใกล้ขึ้น)";
    return false;
  } finally {
    w.ms = Date.now() - start;
    await setKeys(page, held, { x: 0, y: 0 });
  }
}

// ---------- ผลการตรวจ ----------
const results = [];
function record(no, name, pass, detail) {
  results.push({ no, name, pass, detail });
  log(`${pass ? "ผ่าน" : "ไม่ผ่าน"} · ${no}. ${name} · ${detail}`);
}

// ---------- 10–13. คลิกขวาเดิน และพุ่ง (ลูกทีม ง 13 ธ.ค.) ----------
const R = PLAYER.bodyRadius;
/** น้ำ (ลำธาร) อย่างเดียว ใช้ยืนยันว่าที่พุ่งไปหยุดคือริมน้ำ */
const WATER = (() => {
  try {
    return compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => /^stream/.test(p.id)) });
  } catch {
    return undefined;
  }
})();
/**
 * เส้นตรงจาก p ไป q ผ่านน้ำไหม (ทีละ 2 px) · ใช้แทน "x น้อยกว่าจุดน้ำ" เพราะริมฝั่งเอียง:
 * เครื่องหนัก เซิร์ฟเวอร์ไถลตัวไปตามริมฝั่งไกลขึ้น x เกินจุดน้ำที่คลิกได้ทั้งที่ยังอยู่บนบกฝั่งเดิม (G18.9)
 */
function crossesWater(p, q) {
  if (!WATER) return true;
  const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 2));
  for (let i = 0; i <= n; i++) if (isBlocked(WATER, p.x + ((q.x - p.x) * i) / n, p.y + ((q.y - p.y) * i) / n, 1)) return true;
  return false;
}
const CARDINAL = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const keyOf = (d) => (d.x > 0 ? "KeyD" : d.x < 0 ? "KeyA" : d.y > 0 ? "KeyS" : "KeyW");
const dirName = (d) => (d.x > 0 ? "ขวา" : d.x < 0 ? "ซ้าย" : d.y > 0 ? "ลง" : "ขึ้น");
const fmtP = (p) => (p ? `(${p.x.toFixed(1)}, ${p.y.toFixed(1)})` : "?");
const controls = (page) => page.eval("__upclass.controls()");
const serverSelf = async (page) => me(await page.view());

/** พุ่งแบบห้องจริงของลูกทีม ก (rooms/dash.ts): ตำแหน่งตามเวลา ทีละจังหวะ 50 ms ผ่าน moveBody · phase = เวลาจากเริ่มพุ่งถึงจังหวะแรก */
function serverDashEnd(world, from, d, phase) {
  let p = { ...from };
  let planned = 0;
  for (let t = phase; ; t += 50) {
    const want = DASH.distance * Math.min(1, t / DASH.durationMs);
    if (want > planned) {
      p = moveBody(world, p.x, p.y, d.x * (want - planned), d.y * (want - planned), R);
      planned = want;
    }
    if (t >= DASH.durationMs) return p;
  }
}

/**
 * หาจุดยืนพุ่งใกล้ from (ทิศหลัก 4 ทิศ):
 * open = ทางข้างหน้าว่าง 260 px เผื่อข้างละ 12 px · water = พุ่งแล้วชนน้ำตรง ๆ (ไม่ไถล) ทุกจังหวะห้องได้ที่เดียวกัน
 * ยอมให้ตัวขยับเข้าหาก่อนพุ่งได้ถึง 30 px (แตะปุ่มให้หันหน้า)
 * (เดินไปถึงคลาดข้างได้ถึง 8 px ริมน้ำโค้ง พุ่งจากจุดคลาดอาจไถลเล็กน้อย ข้อ 13 จึงเทียบกับทุกจังหวะห้อง)
 */
function findDashSpot(from, kind) {
  const found = [];
  for (let gx = Math.floor((from.x - 700) / 16); gx <= (from.x + 700) / 16; gx++) {
    for (let gy = Math.floor((from.y - 450) / 16); gy <= (from.y + 450) / 16; gy++) {
      const p = { x: gx * 16 + 8, y: gy * 16 + 8 };
      if (isBlocked(WORLD, p.x, p.y, R + 4)) continue;
      for (const d of CARDINAL) {
        if (kind === "open") {
          let clear = true;
          for (let s = 0; s <= 300 && clear; s += 8) clear = !isBlocked(WORLD, p.x + d.x * s, p.y + d.y * s, R + 12);
          if (clear) found.push({ p, d, score: dist(p, from) });
          continue;
        }
        if (!WATER) return undefined;
        // คัดเร็วก่อน (พุ่งครั้งเดียว) แล้วค่อยตรวจละเอียดทุกจังหวะห้อง
        const quick = moveBody(WORLD, p.x, p.y, d.x * DASH.distance, d.y * DASH.distance, R);
        const qt = dist(p, quick);
        if (qt < 70 || qt > 150 || Math.abs(d.x ? quick.y - p.y : quick.x - p.x) > 0.01) continue;
        if (!isBlocked(WATER, quick.x + d.x * 2, quick.y + d.y * 2, R)) continue;
        let ok = true;
        let end;
        for (const shift of [0, 10, 20, 30]) {
          const s = { x: p.x + d.x * shift, y: p.y + d.y * shift };
          if (isBlocked(WORLD, s.x, s.y, R)) ok = false;
          for (const phase of [1, 25, 50]) {
            const e = serverDashEnd(WORLD, s, d, phase);
            if (!end) end = e;
            if (!ok || dist(e, end) > 0.05) ok = false;
          }
          if (!ok) break;
        }
        if (!ok) continue;
        const travelled = dist(p, end);
        const drift = Math.abs(d.x ? end.y - p.y : end.x - p.x);
        const hitsWater = isBlocked(WATER, end.x + d.x * 2, end.y + d.y * 2, R);
        if (travelled >= 70 && travelled <= 150 && drift < 0.01 && hitsWater) found.push({ p, d, end, score: dist(p, from) });
      }
    }
  }
  found.sort((p, q) => p.score - q.score);
  return found.slice(0, 30).find((f) => findRoute(GRID, from, f.p));
}

/** ความเร็วสูงสุดบนจอเกินความเร็วพุ่ง (px ต่อเฟรมที่เกิน 1 px/ms) · ตัวกระตุก = ค่านี้สูง */
function jumpiness(samples) {
  let excess = 0;
  let maxStep = 0;
  for (let i = 1; i < samples.length; i++) {
    const p = samples[i];
    const q = samples[i - 1];
    if (p.dx === null || q.dx === null) continue;
    const step = Math.hypot(p.dx - q.dx, p.dy - q.dy);
    maxStep = Math.max(maxStep, step);
    excess = Math.max(excess, step - (p.t - q.t) * (DASH.distance / DASH.durationMs));
  }
  return { maxStep, excess };
}

/** ข้อ 10–14 · a = คนเดิน/พุ่ง · b = ดูจากอีกหน้าต่าง */
// ---------- 16. สกิล Q ล็อกมอนที่ใกล้ตัวที่สุด (ลูกทีม ง 14 ธ.ค. เจ้าของสั่ง) ----------
const DEG = 180 / Math.PI;
/** ต่างกันกี่องศา (0–180) */
const angleGap = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q))) * DEG;

/**
 * เดินไปยืนข้างสไลม์ที่ใกล้สุด ชี้เมาส์ไปทางตรงข้าม 180 องศา (ห่างตัว 150 px บนจอ) แล้วกด Q
 * ผ่านเมื่อ: สไลม์ตัวนั้นโดน (ดาเมจ > 0) · ภาพรอยฟันของ ก หันหาสไลม์ (≤ 20 องศา) · ข ได้ผลโดนเดียวกัน
 * และภาพท่าของ ก ในหน้าต่าง ข หันทางเดียวกับ ก (≤ 25 องศา) · ลองได้ 2 ครั้ง (สไลม์เดินหนีระหว่างกด)
 * หาของใหม่ในบันทึกด้วยเวลา ไม่ใช่จำนวน (บันทึกภาพรอยฟันเก็บ 40 รายการล่าสุด)
 */
/**
 * (แชมป์ G3.6 16 ธ.ค. · G3.7 G3.8 25 ธ.ค.) 19. ล้มแล้วเลือก: แผงแบบ C (ผู้รักษา) มีปุ่ม · เวลาและแถบจาก townAt ของเซิร์ฟเวอร์ (30 วินาที)
 * ยั่วสไลม์ (ตีครั้งเดียวแล้วยืนให้สไลม์ตีกลับ) จนตัวเราล้ม แล้วตรวจ
 * 19  ก เห็นแผง วินาทีนับลง (ปัดขึ้น) แถบลดลงตามเวลาที่เหลือ ตรงกับ downAt + DEATH.autoTownMs ของเซิร์ฟเวอร์ · ไม่มีหยาดรุ่งอรุณ = กดลุกตรงนี้ไม่ได้
 * 19b ข ไม่เห็นแผงตลอดเวลาที่ ก ล้ม (แผงเป็นของตัวเราเท่านั้น)
 * 19c กลับเข้าจอระหว่างล้ม: หน้า ก ไม่ได้วาด 1.2 วินาที (ค้างเธรดหลัก แทนการสลับแท็บ) แล้ววาดต่อ เวลาบนแผงต้องตรงเวลาจริง ไม่เริ่มนับใหม่
 *     (Chrome ของชุดนี้ปิดการพักแท็บเบื้องหลัง และ Page.setWebLifecycleState frozen ทำให้ Vite รีโหลดหน้า จึงใช้วิธีนี้)
 * 19d กด "กลับเมือง": ถึงเมือง HP เต็ม แผงหาย ของในกระเป๋าและ EXP เท่าก่อนล้ม (เลเวลต่ำกว่า 50 ไม่เสียอะไร)
 * ล้มครั้งเดียวตรวจครบทุกข้อ (เวลาเลือก 30 วินาทีพอ) · จบแล้ว ก อยู่ในเมือง ข้อนี้จึงใช้กับ --only revive เท่านั้น
 */
async function reviveCardCheck(a, b) {
  const card = (page) =>
    page.eval(`(() => { const el = document.querySelector(".frevive"); if (!el) return { exists: false, shown: false, title: "", barPct: 0 };
      const btn = (mode) => { const x = el.querySelector(".frevive-" + mode); const r = x?.getBoundingClientRect();
        return x && r.width > 0 ? { text: x.textContent, off: x.disabled, x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; };
      const bar = el.querySelector(".frevive-bar i"); return { exists: true, shown: !el.hidden && getComputedStyle(el).display !== "none",
      title: el.querySelector(".frevive-title")?.textContent?.trim() ?? "", barPct: parseFloat(bar?.style.width ?? "") || 0,
      here: btn("here"), town: btn("town") }; })()`).catch(() => ({ exists: false, shown: false, title: "", barPct: 0 }));
  const bagOf = () => a.eval("[...__upclass.scene.bag.values()].map((s) => s.itemTypeId + ':' + s.qty).sort().join(',')");
  const serverNow = () => a.eval("__upclass.serverNow()").catch(() => 0);
  const total = DEATH.autoTownMs;
  const secs = (t) => Number((String(t).match(/\d+/) ?? [])[0]);

  /** ยั่วสไลม์ (ตีเบา ๆ ทุก 5 วินาที ไม่รีบฆ่า) จนตัวเราล้ม · คืนของ/EXP ล่าสุดก่อนล้ม */
  async function knockDown(label) {
    let before;
    let lastPoke = 0;
    const end = Date.now() + 180_000;
    while (Date.now() < end) {
      const v = await a.view();
      const self = me(v);
      if (!self?.drawn || !self.screen) {
        await sleep(200);
        continue;
      }
      if (self.downAt > 0 || self.hp <= 0) return { before, at: Date.now() };
      if (v.pose.kind === "alive") before = { bag: await bagOf(), exp: self.exp, level: self.level };
      const m = v.monsters
        .filter((x) => x.mode !== "dead" && x.hp > 0 && x.drawn)
        .sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn))[0];
      if (!m) {
        await sleep(400);
        continue;
      }
      if (dist(m.drawn, self.drawn) > 90) {
        await walkTo(a, m.drawn, 70, 8_000);
        continue;
      }
      if (Date.now() - lastPoke > 5_000) {
        await a.click(self.screen.x + (m.drawn.x - self.drawn.x), self.screen.y + (m.drawn.y - self.drawn.y));
        lastPoke = Date.now();
      }
      await sleep(120);
    }
    log(`${label}: ตัวเราไม่ล้มภายใน 3 นาที`);
    return undefined;
  }
  const waitTown = () =>
    waitFor("ก ถึงเมือง", async () => {
      const v = await a.view();
      const self = me(v);
      return v?.mapId === "town-01" && v.status === "connected" && self && self.hp > 0 && !(self.downAt > 0) ? self : undefined;
    }, 30_000).catch(() => undefined);

  // ---------- 19 นับลงและปุ่ม · 19b ข ไม่เห็น ----------
  const first = await knockDown("ล้ม");
  if (!first) {
    for (const no of ["19", "19b", "19c", "19d"]) record(no, "แผงฟื้นอัตโนมัติแบบ C", false, "ตัวเราไม่ล้มภายใน 3 นาที (สไลม์ไม่ตีกลับพอ)");
    return;
  }
  const samples = [];
  const bSeen = [];
  let shot = false;
  for (let i = 0; i < 20; i++) {
    const [ca, cb, now, v] = await Promise.all([card(a), card(b), serverNow(), a.view()]);
    const self = me(v);
    const downAt = self?.downAt ?? 0;
    samples.push({ ca, left: downAt > 0 && now > 0 ? downAt + total - now : undefined });
    bSeen.push(cb.shown);
    // ภาพหน้าจอใช้เวลาราว 1 วินาที: ถ่ายครั้งเดียวหลังได้ค่าแรกสองสามครั้ง
    if (!shot && samples.length === 3) {
      shot = true;
      await Promise.all([a.shot("19-revive-a"), b.shot("19-revive-b")]);
    }
    if (downAt === 0 && (self?.hp ?? 0) > 0) break;
    await sleep(120);
  }
  const counting = samples.filter((x) => x.ca.shown && x.left !== undefined && x.left > 0);
  const consistent = counting.filter((x) => Math.abs(secs(x.ca.title) - Math.ceil(x.left / 1000)) <= 1 && Math.abs(x.ca.barPct - (x.left / total) * 100) <= 12);
  const bars = counting.map((x) => x.ca.barPct);
  const falling = bars.length >= 2 && bars.at(-1) < bars[0];
  const hasDrop = (first.before?.bag ?? "").includes(`${DEATH.item}:`);
  const last = counting.at(-1)?.ca;
  const buttons = !!last?.town && !last.town.off && !!last.here && last.here.off === !hasDrop;
  record(19, "แผงล้มแล้วเลือกของตัวเรา: วินาทีนับลงและแถบตรงเวลาที่เซิร์ฟเวอร์กำหนด ปุ่มครบ", counting.length >= 3 && consistent.length === counting.length && falling && buttons,
    `เห็นแผง ${counting.length} ครั้งระหว่างนับ · ตรงเวลาเซิร์ฟเวอร์ ${consistent.length}/${counting.length} · แถบ ${bars.map((x) => x.toFixed(0)).join("→")}% · ข้อความ ${[...new Set(counting.map((x) => x.ca.title))].map((t) => `"${t}"`).join(" → ")} · ปุ่ม "${last?.here?.text ?? "ไม่มี"}"${last?.here?.off ? " (กดไม่ได้)" : ""} "${last?.town?.text ?? "ไม่มี"}"`);
  record("19b", "หน้าต่าง ข ไม่เห็นแผงของ ก", bSeen.length > 0 && bSeen.every((x) => !x), `ตรวจ ${bSeen.length} ครั้ง ข เห็นแผง ${bSeen.filter(Boolean).length} ครั้ง`);

  // ---------- 19c แช่หน้าระหว่างล้มแล้วปลุก (ล้มครั้งเดียวกัน) ----------
  const origin0 = await a.eval("performance.timeOrigin");
  const t0 = Date.now();
  // ไม่วาด 1.2 วินาที แล้วรอให้วาดใหม่ 2 เฟรมก่อนอ่าน
  await a.eval("(() => { const t = performance.now(); while (performance.now() - t < 1200) {} return true; })()");
  await a.eval("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))");
  // อ่านทันทีและอ่านซ้ำทุก 100 ms จนฟื้น · timeOrigin เปลี่ยน = หน้าโหลดใหม่
  const reads = [];
  for (let i = 0; i < 30; i++) {
    const [ca, now, v] = await Promise.all([card(a), serverNow(), a.view()]);
    const d = me(v)?.downAt ?? 0;
    reads.push({ ms: Date.now() - t0, ca, left: d > 0 && now > 0 ? d + total - now : undefined, hp: me(v)?.hp });
    if (d === 0 && (me(v)?.hp ?? 0) > 0) break;
    await sleep(100);
  }
  const reloaded = (await a.eval("performance.timeOrigin").catch(() => origin0)) !== origin0;
  const whileDown = reads.filter((r) => r.left !== undefined && r.left > 250);
  const okReads = whileDown.filter((r) => r.ca.shown && Math.abs(secs(r.ca.title) - Math.ceil(r.left / 1000)) <= 1 && Math.abs(r.ca.barPct - (r.left / total) * 100) <= 15);
  const pass19c = !reloaded && whileDown.length > 0 && okReads.length === whileDown.length;
  record("19c", "กลับเข้าจอระหว่างล้ม: แผงต่อเวลาจริง ไม่เริ่มนับใหม่", pass19c,
    `ไม่วาด 1.2 วินาที${reloaded ? " · หน้าโหลดใหม่" : ""} · อ่านหลังปลุกระหว่างยังล้ม ${whileDown.length} ครั้ง ตรง ${okReads.length} · ` +
      whileDown.slice(0, 4).map((r) => `+${r.ms}ms เหลือ ${(r.left / 1000).toFixed(2)}s แผง "${r.ca.title}" ${r.ca.barPct.toFixed(0)}%${r.ca.exists ? "" : " (ไม่มีแผง)"}`).join(" · "));

  // ---------- 19d กดกลับเมือง ----------
  const { town } = await card(a);
  if (town) await a.click(town.x, town.y);
  const pressedAt = Date.now();
  const up = town ? await waitTown() : undefined;
  const tookMs = Date.now() - pressedAt;
  await sleep(700);
  const cardAfter = await card(a);
  const after = up ? { bag: await bagOf(), exp: up.exp, level: up.level } : undefined;
  await a.shot("19d-town");
  const before = first.before;
  const same = !!after && !!before && after.bag === before.bag && after.exp === before.exp && after.level === before.level;
  record("19d", "กดกลับเมือง: ถึงเมือง HP เต็ม แผงหาย ของและ EXP เท่าก่อนล้ม", !!up && up.hp === up.maxHp && !cardAfter.shown && same,
    `ปุ่ม ${town ? `"${town.text}"` : "ไม่มี"} · ${up ? `ถึงเมืองใน ${(tookMs / 1000).toFixed(1)} วินาที HP ${up.hp}/${up.maxHp}` : "ไม่ถึงเมืองใน 30 วินาที"} · แผง ${cardAfter.shown ? "ยังอยู่" : "หาย"} · ก่อนล้ม เลเวล ${before?.level} EXP ${before?.exp} ของ [${before?.bag}] · ในเมือง เลเวล ${after?.level} EXP ${after?.exp} ของ [${after?.bag}]`);
}

async function skillLockCheck(a, b) {
  const name = "สกิล Q ล็อกมอนที่ใกล้ตัวที่สุด (เมาส์ชี้ทางตรงข้าม)";
  const tries = [];
  const end = Date.now() + 120_000;
  while (Date.now() < end && tries.length < 2) {
    const v = await a.view();
    const self = me(v);
    if (!self?.drawn || !self.screen || self.hp <= 0 || v.pose.kind !== "alive") {
      await sleep(300);
      continue;
    }
    const alive = v.monsters
      .filter((m) => m.mode !== "dead" && m.hp > 0 && m.drawn)
      .sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn));
    const m = alive[0];
    if (!m) {
      await sleep(500);
      continue;
    }
    if (dist(m.drawn, self.drawn) > 85) {
      await walkTo(a, m.drawn, 70, 8_000);
      continue;
    }
    const toSlime = Math.atan2(m.drawn.y - self.drawn.y, m.drawn.x - self.drawn.x);
    const away = { x: self.screen.x - Math.cos(toSlime) * 150, y: self.screen.y - Math.sin(toSlime) * 150 };
    await a.move(away.x, away.y);
    await sleep(120);
    const ta = await a.eval("performance.now()");
    const tb = await b.eval("performance.now()");
    const hitsA0 = await a.eval("__upclass.hits.length");
    await a.key("Digit1", 40);
    await sleep(200); // กลางท่า (ดาบเริ่มเคลื่อน 197 โดน 258): ภาพรอยฟันบอกทิศ
    await Promise.all([a.shot(`16-swing-${tries.length + 1}`), b.shot(`16-swing-${tries.length + 1}`)]);
    await sleep(700);
    const own = (await a.eval(`__upclass.swings.filter((s) => s.at > ${ta} && s.own)`)).pop();
    const hits = await a.eval(`__upclass.hits.slice(${hitsA0})`);
    const hit = hits.find((h) => h.targetId === m.key && h.damage > 0);
    const bHit = hit
      ? await waitFor("ข เห็นการโดน", () =>
          b.eval(`__upclass.hits.some((h) => h.actionId === ${JSON.stringify(hit.actionId)} && h.targetId === ${JSON.stringify(m.key)})`), 3_000).catch(() => false)
      : false;
    const bSwing = hit
      ? (await b.eval(`__upclass.swings.filter((s) => s.at > ${tb} && s.actionId === ${JSON.stringify(hit.actionId)})`)).pop()
      : undefined;
    const bFacing = (await b.view()).players.find((p) => p.key === v.sessionId)?.facing;
    const mouseGap = angleGap(Math.atan2(away.y - self.screen.y, away.x - self.screen.x), toSlime);
    const ownGap = own ? angleGap(own.angle, toSlime) : undefined;
    const bGap = own && bSwing ? angleGap(bSwing.angle, own.angle) : undefined;
    const ok = !!hit && !!bHit && own?.targetId === m.key && ownGap !== undefined && ownGap <= 20 && bGap !== undefined && bGap <= 25 && mouseGap >= 150;
    tries.push({
      ok,
      note:
        `${m.key} ห่าง ${dist(m.drawn, self.drawn).toFixed(0)} px · เมาส์ห่างทิศสไลม์ ${mouseGap.toFixed(0)}° · ` +
        `ก ล็อก ${own?.targetId ?? "ไม่มี"} รอยฟันห่างทิศสไลม์ ${ownGap?.toFixed(1) ?? "?"}° · ` +
        `โดน ${hit ? `${hit.damage} (HP เหลือ ${hit.hpAfter})` : "ไม่โดน"} · ข เห็นการโดน ${bHit ? "ใช่" : "ไม่"} · ` +
        `ภาพท่าใน ข ห่างของ ก ${bGap?.toFixed(1) ?? "?"}° · ข เห็น ก หัน ${typeof bFacing === "number" ? (bFacing * DEG).toFixed(0) : "?"}°`,
    });
    if (ok) {
      await a.shot("16-skill-lock");
      await b.shot("16-skill-lock");
      break;
    }
    await sleep(1_400); // รอคูลดาวน์ 1.28 วินาทีก่อนลองอีกครั้ง
  }
  const pass = tries.some((t) => t.ok);
  record(16, name, pass, tries.length ? tries.map((t, i) => `ครั้ง ${i + 1}: ${t.note}`).join(" || ") : "ไม่ได้ยืนข้างสไลม์ภายใน 2 นาที");
}

/**
 * (ลูกทีม ง 14 ธ.ค. เฟส 2) 18. แถบลัด 1–8 แบบ V48 (หัวหน้าอนุมัติ) · ตัวเราในเครื่องเท่านั้น จำในเครื่องนี้
 * 18  ค่าเริ่มต้น ช่อง 1 = ดาบกวาด (G2.12 เลิกปุ่ม Q) · กด 1 ข้างสไลม์ = ดาบกวาดโดนสไลม์ และ ข เห็นการโดน
 *     (G2.12 เจ้าของสั่ง 25 ธ.ค.) ผู้เล่นใหม่ได้ฟันฉับช่อง 1 ยาฟื้นพลังขวดเล็กช่อง 7 ยาฟื้นมานาขวดเล็กช่อง 8 · เซิร์ฟเวอร์ทดสอบไม่เปิดโหมด Novice
 *     ตัวละครอยู่ผัง Warrior: ฟันฉับเปลี่ยนเป็นดาบกวาดเมื่อรู้ผัง · ตรวจแล้วเอายาช่อง 7 8 ออก ข้อ 18b–18d ใช้แถบเดิม (ช่อง 1 ดาบกวาด)
 * 18b ลากดาบกวาดด้วยเมาส์จริงไปช่อง 8 (hook armSkillDrag แทนหน้าต่างสกิลของทีม ค) ระหว่างลากไม่ตี · กด 8 = ดาบกวาดโดน
 *     กด Q ไม่ทำอะไร (ไม่ส่งสกิล ไม่มีข้อความ)
 * 18c กติกาช่องด้วยเมาส์จริง (G2.12): ยาลากไปช่อง 2 และ 8 ได้ · สกิล↔ยา สลับได้ทุกช่อง · ลากสกิลออกไม่ได้
 * 18d รีโหลดแล้วช่องเดิม (upclass.hotbar ในเครื่องนี้) · จบแล้วคืนค่าเริ่มต้น (ช่อง 1 = ดาบกวาด ไม่มียา)
 */
/** (G5.92) สกิลอาชีพเริ่ม 0 และแถบลัดว่าง: จดแถบเริ่มต้นไว้ให้ข้อ 18 แล้วลงแทงเปิดทาง 1 ดาบกวาด 1 (จาก 9 แต้มตั้งต้น) วางดาบกวาดช่อง 1 */
let startBar;
async function sweepOnSlot1(page) {
  const rank = () => page.eval('__upclass.hotbar.ranks()?.["warrior.skill1"]');
  await waitFor("รู้ระดับสกิล", async () => ((await rank()) != null ? true : undefined), 15_000);
  startBar ??= await page.eval("__upclass.hotbar.slots()");
  if (!((await rank()) > 0)) await page.eval('__upclass.growth().requestLearn({ "warrior.thrust": 1, "warrior.skill1": 1 })');
  await waitFor("เรียนดาบกวาด", async () => ((await rank()) > 0 ? true : undefined), 15_000);
  await page.eval('__upclass.hotbar.place("1", "warrior.skill1")');
}

async function hotbarCheck(a, b, ready) {
  const SWEEP = "warrior.skill1";
  const POTION = ITEM.hpPotionS;
  if (ART === "0") {
    for (const no of ["18", "18b", "18c", "18d"]) record(no, "แถบลัด 1–8", false, "ข้าม: ตัววาดชั่วคราว (--art 0) ไม่มีแถบลัด V34");
    return;
  }
  const layout = () => a.eval("__upclass.hotbar.slots()");
  const hudSlots = () => a.eval("__upclassHud.slots()");
  const slotCenter = async (key) => {
    const s = (await hudSlots()).find((x) => x.key === key);
    return { x: s.box.x + s.box.w / 2, y: s.box.y + s.box.h / 2 };
  };
  const noticesSince = async (before) => (await a.eval("__upclassHud.notices()")).filter((n) => !before.includes(n));
  const swingsSince = (t) => a.eval(`__upclass.swings.filter((s) => s.at > ${t} && s.own).map((s) => s.moveId)`);
  const show = (l) => Object.entries(l ?? {}).map(([k, e]) => `${k}=${e.kind === "skill" ? "สกิล" : "ยา"}`).join(" ") || "ว่าง";
  const barShot = async (name) => {
    const s = await hudSlots();
    const xs = s.map((x) => x.box.x);
    const ys = s.map((x) => x.box.y);
    const x0 = Math.min(...xs) - 16;
    const y0 = Math.min(...ys) - 24;
    const x1 = Math.max(...s.map((x) => x.box.x + x.box.w)) + 120;
    const y1 = Math.max(...s.map((x) => x.box.y + x.box.h)) + 14;
    try {
      const r = await a.send("Page.captureScreenshot", { format: "png", clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0, scale: 2 } });
      fs.writeFileSync(path.join(OUT, `${name}-a.png`), Buffer.from(r.data, "base64"));
    } catch (err) {
      log(`เก็บภาพ ${name} ไม่ได้: ${err.message}`);
    }
  };

  /** ยืนข้างสไลม์ที่ใกล้สุดแล้วกดปุ่มนี้ · ผ่าน = ท่าของเราเป็นดาบกวาด สไลม์ตัวนั้นโดน และ ข เห็นการโดน (ลองได้ 3 ครั้ง) */
  async function sweepBy(code, shot) {
    const notes = [];
    const end = Date.now() + 90_000;
    while (Date.now() < end && notes.length < 3) {
      const v = await a.view();
      const self = me(v);
      if (!self?.drawn || self.hp <= 0 || v.pose.kind !== "alive") {
        await sleep(300);
        continue;
      }
      const m = v.monsters.filter((x) => x.mode !== "dead" && x.hp > 0 && x.drawn).sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn))[0];
      if (!m) {
        await sleep(500);
        continue;
      }
      if (dist(m.drawn, self.drawn) > 85) {
        await walkTo(a, m.drawn, 70, 8_000);
        continue;
      }
      const ta = await a.eval("performance.now()");
      const hits0 = await a.eval("__upclass.hits.length");
      await a.key(code, 40);
      await sleep(200);
      if (shot) await a.shot(shot);
      await sleep(700);
      const moves = await swingsSince(ta);
      const hit = (await a.eval(`__upclass.hits.slice(${hits0})`)).find((h) => h.targetId === m.key && h.damage > 0);
      const bHit = hit
        ? await waitFor("ข เห็นการโดน", () => b.eval(`__upclass.hits.some((h) => h.actionId === ${JSON.stringify(hit.actionId)})`), 3_000).catch(() => false)
        : false;
      const ok = moves.includes(SWEEP) && !moves.includes("warrior.basic") && !!hit && !!bHit;
      notes.push(`กด ${code.replace("Digit", "")}: ท่า ${moves.join(",") || "ไม่มี"} · ${m.key} ${hit ? `โดน ${hit.damage}` : "ไม่โดน"} · ข เห็น ${bHit ? "ใช่" : "ไม่"}`);
      if (ok) return { ok, note: notes.join(" / ") };
      await sleep(1_400); // คูลดาวน์ดาบกวาด 1.28 วินาที
    }
    return { ok: false, note: notes.join(" / ") || "ไม่ได้ยืนข้างสไลม์ภายใน 90 วินาที" };
  }

  // ---------- 18. ค่าเริ่มต้น + กด 1 ----------
  try {
    const l0 = await layout();
    const s0 = await hudSlots();
    const keys = s0.map((s) => s.key).join(" ");
    const slot1 = s0.find((s) => s.key === "1");
    const slot7 = s0.find((s) => s.key === "7")?.item?.itemTypeId;
    const slot8 = s0.find((s) => s.key === "8")?.item?.itemTypeId;
    const r = await sweepBy("Digit1", "18-key1");
    await barShot("18-bar-default");
    // (G5.92) ก่อนเรียน แถบมีแค่ยา · หลังเรียนและวางเอง ช่อง 1 = ดาบกวาด
    const wantStart = { 7: { kind: "item", id: ITEM.hpPotionS }, 8: { kind: "item", id: ITEM.mpPotionS } };
    const want0 = { 1: { kind: "skill", id: SWEEP }, ...wantStart };
    // ข้อ 18b–18d เริ่มจากแถบที่มีแค่ดาบกวาดช่อง 1 (แบบเดิม)
    await a.eval(`(() => { const h = __upclass.potion().slots; h.clear("7"); h.clear("8"); return h.entries(); })()`);
    record(
      "18",
      "แถบลัด 1–8: เริ่มมีแค่ยา (G5.92) · เรียนและวางดาบกวาดช่อง 1 เอง · ช่อง 7 8 ยาขวดเล็ก (G2.12) · กด 1 ข้างสไลม์ = ดาบกวาดโดน (ข เห็น)",
      r.ok && keys === "Shift คลิก 1 2 3 4 5 6 7 8" && slot1?.skill?.skillId === SWEEP && slot7 === ITEM.hpPotionS && slot8 === ITEM.mpPotionS && JSON.stringify(l0) === JSON.stringify(want0) && JSON.stringify(startBar) === JSON.stringify(wantStart),
      `ช่องบนจอ ${keys} · ช่อง 1 ${slot1?.skill?.name ?? "ว่าง"} · ช่อง 7 ${slot7 ?? "ว่าง"} · ช่อง 8 ${slot8 ?? "ว่าง"} · ที่จำไว้ ${show(l0)} · ${r.note}`,
    );
  } catch (err) {
    await a.shot("18-fail");
    record("18", "แถบลัด 1–8: กด 1", false, err.message);
  }

  // ---------- 18b. ลากดาบกวาดไปช่อง 8 ด้วยเมาส์จริง · กด 8 · Q ตอนช่อง 1 ว่าง ----------
  try {
    await sleep(1_400);
    const self = me(await a.view());
    const from = { x: self.screen.x + 140, y: self.screen.y - 120 };
    const to = await slotCenter("8");
    const t0 = await a.eval("performance.now()");
    await a.eval(`__upclass.hotbar.armSkillDrag(${JSON.stringify(SWEEP)})`);
    await a.drag(from, to, 14);
    await sleep(300);
    const dragSwings = await swingsSince(t0);
    const l1 = await layout();
    const drop = (await a.eval("__upclass.hotbar.drops()")).at(-1);
    await barShot("18b-bar-slot8");
    // (G2.12 เจ้าของสั่ง 25 ธ.ค.) เลิกปุ่ม Q: กด Q ไม่ทำอะไรเลย ไม่ส่งสกิล ไม่มีข้อความ
    const n0 = await a.eval("__upclassHud.notices()");
    const tq = await a.eval("performance.now()");
    await a.key("KeyQ", 40);
    await sleep(600);
    const qSwings = await swingsSince(tq);
    const qNote = await noticesSince(n0);
    const r8 = await sweepBy("Digit8", "18b-key8");
    const ok =
      dragSwings.length === 0 && drop?.from === "skill" && drop?.to === "8" && drop?.ok === true &&
      JSON.stringify(l1) === JSON.stringify({ 8: { kind: "skill", id: SWEEP } }) &&
      qSwings.length === 0 && qNote.length === 0 && r8.ok;
    record(
      "18b",
      "ลากดาบกวาดด้วยเมาส์จริงไปช่อง 8 (ระหว่างลากไม่ตี) · กด 8 = ดาบกวาดโดน · กด Q ไม่ทำอะไร (เลิกปุ่ม Q)",
      ok,
      `ผลวาง ${JSON.stringify(drop)} · ท่าระหว่างลาก ${dragSwings.join(",") || "ไม่มี"} · ที่จำไว้ ${show(l1)} · Q: ท่า ${qSwings.join(",") || "ไม่มี"} ข้อความ "${qNote.join(" | ")}" · ${r8.note}`,
    );
  } catch (err) {
    await a.shot("18b-fail");
    record("18b", "ลากดาบกวาดไปช่อง 8", false, err.message);
  }

  // ---------- 18c. กติกาช่องด้วยเมาส์จริง ----------
  try {
    // วางยาที่ช่อง 4 ผ่านแถบเดียวกับที่กระเป๋าใช้ (ลากยาจากกระเป๋าจริงตรวจใน town.mjs ข้อ 7p) · ยาหมดก็ยังวาดในช่อง (จาง)
    const placed = await a.eval(`__upclass.potion().slots.assign("4", ${JSON.stringify(POTION)})`);
    const potionOn1 = await a.eval(`__upclass.potion().slots.assignBlock("1", ${JSON.stringify(POTION)}) ?? "ok"`);
    await sleep(200);
    const steps = [];
    const dragSlot = async (fromKey, toKey, want) => {
      const n0 = await a.eval("__upclassHud.notices()");
      const t0 = await a.eval("performance.now()");
      const p = await slotCenter(fromKey);
      const q = toKey === "out" ? { x: p.x, y: p.y - 260 } : await slotCenter(toKey);
      await a.drag(p, q, 10);
      await sleep(300);
      const got = await layout();
      const swings = await swingsSince(t0);
      const note = await noticesSince(n0);
      const ok = JSON.stringify(got) === JSON.stringify(want) && swings.length === 0;
      steps.push({ ok, text: `${fromKey}→${toKey}: ${show(got)}${note.length ? ` ("${note.join(" | ")}")` : ""}${swings.length ? ` ท่า ${swings.join(",")}` : ""}` });
    };
    const S = { kind: "skill", id: SWEEP };
    const P = { kind: "item", id: POTION };
    // (G2.12 เจ้าของสั่ง 25 ธ.ค.) ยาอยู่ได้ทุกช่อง 1–8
    await dragSlot("4", "2", { 2: P, 8: S }); // ยาไปช่อง 2 ได้
    await dragSlot("8", "2", { 2: S, 8: P }); // สกิล↔ยา สลับ ยาไปช่อง 8 ได้
    await dragSlot("2", "5", { 5: S, 8: P }); // สกิลไปช่องว่าง
    await dragSlot("5", "8", { 5: P, 8: S }); // สกิล↔ยา สลับได้
    await dragSlot("8", "1", { 1: S, 5: P });
    await dragSlot("1", "out", { 5: P }); // (G2.20) ลากสกิลออกได้ทุกอาชีพ
    await a.eval(`__upclass.hotbar.place("1", ${JSON.stringify(SWEEP)})`);
    await barShot("18c-bar-rules");
    const ok = placed === true && potionOn1 === "ok" && steps.every((s) => s.ok);
    record(
      "18c",
      "กติกาช่องด้วยเมาส์จริง (G2.12): ยาวางได้ทุกช่อง 1–8 · ย้าย/สลับได้ทุกช่อง · ลากสกิลออกได้",
      ok,
      `วางยาช่อง 4 ${placed} · ยาที่ช่อง 1 ${potionOn1} · ${steps.map((s) => `${s.ok ? "" : "✗ "}${s.text}`).join(" · ")}`,
    );
  } catch (err) {
    await a.shot("18c-fail");
    record("18c", "กติกาช่อง", false, err.message);
  }

  // ---------- 18d. รีโหลดแล้วช่องเดิม · คืนค่าเริ่มต้น ----------
  try {
    await a.eval(`__upclass.potion().slots.move("1", "2")`);
    const before = await layout();
    const stored = await a.eval(`localStorage.getItem("upclass.hotbar")`);
    await a.send("Page.reload", { ignoreCache: false });
    await sleep(500);
    await ready(a);
    await waitFor("HUD แถบลัดหลังรีโหลด", async () => ((await hudSlots().catch(() => [])).find((s) => s.key === "2")?.skill ? true : undefined), 10_000).catch(() => false);
    const after = await layout();
    const hud = await hudSlots();
    await barShot("18d-bar-reload");
    // คืนค่าเริ่มต้นให้ข้ออื่นและรอบถัดไป (โปรไฟล์ Chrome อาจใช้ซ้ำ)
    await a.eval(`(() => { const h = __upclass.potion().slots; h.move("2", "1"); h.clear("5"); return h.entries(); })()`);
    const reset = await layout();
    const ok =
      JSON.stringify(after) === JSON.stringify(before) &&
      hud.find((s) => s.key === "2")?.skill?.skillId === SWEEP && hud.find((s) => s.key === "5")?.item?.itemTypeId === POTION &&
      JSON.stringify(reset) === JSON.stringify({ 1: { kind: "skill", id: SWEEP } });
    record("18d", "รีโหลดแล้วช่องเดิม (จำในเครื่องนี้) · จบแล้วคืนค่าเริ่มต้น", ok, `ก่อน ${show(before)} · ที่เก็บ ${stored} · หลังรีโหลด ${show(after)} · คืนค่า ${show(reset)}`);
  } catch (err) {
    await a.shot("18d-fail");
    record("18d", "รีโหลดแล้วช่องเดิม", false, err.message);
  }
}

/**
 * (ลูกทีม ง 14 ธ.ค.) 17. แสงจุดคลิกเดิน V96.4 ของ Codex · ตัวเราในเครื่องเท่านั้น ภาพอย่างเดียว
 * 17 พื้น = direct ที่ปลายทางจริง จางหมดใน 0.42 วินาที · 17b คลิกน้ำ = adjusted ที่ฝั่ง (4456, 2072)
 * 17c ติดจริง = กากบาทที่จุดหมาย (ตารางหาทางในเครื่องแบบไม่มีของ ตัวทายและเซิร์ฟเวอร์ยังชนน้ำจริง)
 * 17d หาทางไม่ได้ = กากบาทที่จุดคลิก (ตารางหาทางในเครื่องเป็นกล่องรอบตัว) · 17e คลิกถี่ 4 ครั้ง แสงพร้อมกันไม่เกิน 3
 *   คำสั่งสุดท้ายเป็นจุดหมาย ไม่มีกากบาทตอนเปลี่ยนใจ · กด WASD ไม่มีกากบาท · 17f ลดเอฟเฟกต์ = วงนิ่ง · 17g หน้าต่าง ข ไม่วาดอะไร
 */
async function walkMarkerCheck(a, b) {
  const has = await a.eval("typeof __upclass.walkMarkers === 'function'").catch(() => false);
  if (!has) {
    record(17, "แสงจุดคลิกเดิน V96.4", false, "ไม่มี __upclass.walkMarkers() (หน้าเว็บยังไม่มีงานลูกทีม ง 14 ธ.ค.)");
    return;
  }
  const GAME_CANVAS = `(() => { const c = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (c && c.tagName === "CANVAS") return c;
    return [...document.querySelectorAll("canvas")].sort((p, q) => q.width * q.height - p.width * p.height)[0]; })()`;
  const worldToPage = (p) =>
    a.eval(`(() => { const s = __upclass.screenOf(${p.x}, ${p.y}); const r = ${GAME_CANVAS}.getBoundingClientRect(); return { x: Math.round(r.left + s.x), y: Math.round(r.top + s.y) }; })()`);
  const wm = (page, reset = false) => page.eval(`__upclass.walkMarkers(${reset})`);
  const nowA = () => a.eval("performance.now()");
  const since = (r, t0) => r.log.filter((e) => e.at > t0);
  const layerOf = (r, id) => r.layer?.markers?.find((m) => m.id === id);
  const recSince = async (t0) => (await controls(a)).clickLog.filter((x) => x.at > t0);
  const clickWorld = async (p) => {
    const at = await worldToPage(p);
    await a.rightClick(at.x, at.y);
  };
  const waitIdle = (ms) => waitFor("เดินตามคลิกจบ", async () => ((await controls(a)).clickActive ? undefined : true), ms, 100).catch(() => false);
  const same = (p, q, tol = 0.01) => !!p && !!q && Math.abs(p.x - q.x) <= tol && Math.abs(p.y - q.y) <= tol;
  const fmtL = (l) => (l ? `วาด ${l.frames} เฟรม t ${l.firstT.toFixed(3)}–${l.lastT.toFixed(3)} วินาที` : "ไม่ได้วาด");
  const BANK_FROM = { x: 4216, y: 2072 };
  const WATER = { x: 4500, y: 2110 };
  const BANK = { x: 4456, y: 2072 };
  const DUR = 0.42;

  await a.eval("__upclass.walkPlanner('map')");
  await wm(a, true);
  await wm(b, true);
  await walkTo(a, BANK_FROM, 8, 40_000);
  await sleep(500);

  // ---------- 17. คลิกขวาพื้น: direct ที่ปลายทางจริง · จางหมดใน 0.42 วินาที ----------
  // ภาพหน้าจอแยกจากช่วงวัด: Chrome headless ค้างได้ 1–2 วินาทีตอนถ่ายภาพหรือโหลดพื้นส่วนใหม่ (แสงหมดอายุระหว่างค้าง ไม่ใช่บั๊ก)
  // วัดได้ 3 ครั้ง: ทุกครั้งต้องไม่วาดเกิน 0.42 วินาทีและหายจากรายการ · อย่างน้อยหนึ่งครั้งวาดครบช่วง (เริ่ม ≤ 0.1 จบ ≥ 0.3)
  {
    const tries = [];
    for (let i = 0; i < 3 && !tries.some((x) => x.full); i++) {
      const here = await predicted(a);
      let ground;
      for (const d of [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }]) {
        const p = snap({ x: here.x + d.x * 220, y: here.y + d.y * 170 });
        if (isFree(p) && dist(p, here) > 120 && findRoute(GRID, here, p)) {
          ground = p;
          break;
        }
      }
      if (!ground) break;
      const target = { x: ground.x + 3, y: ground.y + 2 };
      await a.eval("__upclass.resetFrames()");
      const t0 = await nowA();
      await clickWorld(target);
      await sleep(700);
      const r = await wm(a);
      const worstMs = (await a.eval("__upclass.stats()"))?.frames?.worstMs;
      const e = since(r, t0)[0];
      const rec = (await recSince(t0)).pop();
      const end = rec?.route?.[rec.route.length - 1];
      const lay = e && layerOf(r, e.id);
      const placed = !!e && e.result === "direct" && same(e, end) && GRID.cellOf(e) === GRID.cellOf(rec.clicked);
      const fades = !!lay && lay.frames >= 1 && lay.lastT < DUR && !r.live.some((m) => m.id === e.id);
      const full = placed && fades && lay.frames >= 10 && lay.firstT <= 0.1 && lay.lastT >= 0.3;
      tries.push({ target, e, end, lay, placed, fades, full, worstMs, readS: e ? (r.now - e.at) / 1000 : undefined });
      await waitIdle(8_000);
      await walkTo(a, BANK_FROM, 8, 20_000);
      await sleep(300);
    }
    const ok = tries.length > 0 && tries.every((x) => x.placed && x.fades) && tries.some((x) => x.full);
    record(17, "แสงจุดคลิกเดิน V96.4: คลิกขวาพื้น = แสงที่ปลายทางจริง (direct) จางหมดใน 0.42 วินาที", ok,
      tries.map((x, i) => `ครั้งที่ ${i + 1}: คลิก ${fmtP(x.target)} · ผล ${x.e?.result ?? "ไม่มีแสง"} ที่ ${fmtP(x.e)} · ปลายทางของทาง ${fmtP(x.end)} · ${fmtL(x.lay)} (เฟรมช้าสุดช่วงนี้ ${x.worstMs?.toFixed(0) ?? "?"} ms) · อ่านตอน ${x.readS?.toFixed(2) ?? "?"} วินาที หายจากรายการแล้ว ${x.fades ? "ใช่" : "ไม่"}`).join(" · "));
    // ภาพหน้าจอ (ไม่นับเวลา): คลิกพื้นอีกครั้งแล้วถ่ายทั้งสองหน้าต่าง · ทางหินฝั่งตะวันตก (ทางเหนือมีพุ่มต้นไม้ใหญ่บังแสง ซึ่งเป็นไปตามชั้นวาด)
    const here = await predicted(a);
    const shotAt = snap({ x: here.x - 180, y: here.y });
    await clickWorld({ x: shotAt.x + 3, y: shotAt.y + 2 });
    await sleep(110);
    await a.shot("17-marker-direct");
    await b.shot("17-marker-direct");
    await waitIdle(8_000);
  }

  // ---------- 17b. คลิกน้ำ: adjusted ที่จุดริมฝั่ง ----------
  {
    await walkTo(a, BANK_FROM, 8, 20_000);
    await sleep(400);
    const t0 = await nowA();
    await clickWorld(WATER);
    await sleep(110);
    await a.shot("17b-marker-adjusted");
    const done = await waitIdle(10_000);
    await sleep(300);
    const r = await wm(a);
    const list = since(r, t0);
    const e = list[0];
    const rec = (await recSince(t0)).pop();
    const end = rec?.route?.[rec.route.length - 1];
    const lay = e && layerOf(r, e.id);
    const ok = !!e && e.result === "adjusted" && same(e, BANK) && same(e, end) && GRID.cellOf(e) !== GRID.cellOf(rec.clicked) && isFree(e) && !!lay && lay.frames >= 3 && rec?.stop === "arrived" && !list.some((x) => x.result === "blocked") && done;
    record("17b", "คลิกน้ำ = แสงแบบปรับจุด (adjusted) ที่ริมฝั่งที่เดินถึงจริง", ok,
      `จาก ${fmtP(BANK_FROM)} คลิกน้ำ ${fmtP(rec?.clicked)} · ผล ${e?.result ?? "ไม่มีแสง"} ที่ ${fmtP(e)} (handoff ${fmtP(BANK)}) · ปลายทางของทาง ${fmtP(end)} · ${fmtL(lay)} · จบ ${rec?.stop ?? "?"} · กากบาท ${list.filter((x) => x.result === "blocked").length}`);
  }

  // ---------- 17c. ติดจริง: กากบาทครั้งเดียวที่จุดหมาย ----------
  {
    const here = await predicted(a);
    await a.eval("__upclass.walkPlanner('open')");
    const goal = snap({ x: here.x + 240, y: here.y });
    const t0 = await nowA();
    await clickWorld(goal);
    let cross;
    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline && !cross) {
      cross = since(await wm(a), t0).find((x) => x.result === "blocked");
      if (!cross) await sleep(40);
    }
    if (cross) await a.shot("17c-marker-blocked");
    await sleep(600);
    const r = await wm(a);
    const list = since(r, t0);
    const first = list[0];
    const rec = (await recSince(t0)).pop();
    const lay = cross && layerOf(r, cross.id);
    const server = await serverSelf(a);
    await a.eval("__upclass.walkPlanner('map')");
    // ยังฝั่งตะวันตก = เส้นจากจุดเริ่มถึงที่เซิร์ฟเวอร์หยุดไม่ผ่านน้ำ (ริมฝั่งเอียง x อย่างเดียวบอกไม่ได้)
    const westBank = !!server && !crossesWater(here, server);
    const ok = !!first && !!cross && list.length === 2 && first.result === "direct" && same(cross, first) && rec?.stop === "blocked" && cross.at - first.at >= 600 && !!lay && lay.frames >= 3 && lay.lastT < DUR && westBank && isFree(server) && r.destination === null;
    record("17c", "ติดจริงระหว่างเดิน = กากบาทครั้งเดียวที่จุดหมาย (เซิร์ฟเวอร์ยังกันน้ำ)", ok,
      `ตารางหาทางในเครื่องไม่มีของ คลิกข้ามน้ำ ${fmtP(goal)} · แสงแรก ${first?.result ?? "-"} ที่ ${fmtP(first)} · ${cross ? `กากบาทหลังคลิก ${((cross.at - first.at) / 1000).toFixed(2)} วินาที ที่ ${fmtP(cross)}` : "ไม่มีกากบาท"} · แสงทั้งหมด ${list.length} · จบ ${rec?.stop ?? "?"} · ${fmtL(lay)} · เซิร์ฟเวอร์ให้ ก อยู่ ${fmtP(server)} (ยังฝั่งตะวันตก ${westBank ? "ใช่" : "ไม่"} ไม่ทับน้ำ ${server && isFree(server) ? "ใช่" : "ไม่"})`);
  }

  // ---------- 17d. หาทางไม่ได้: กากบาทที่จุดคลิก ----------
  {
    await a.eval("__upclass.walkPlanner('boxed')");
    const here = await predicted(a);
    const target = { x: here.x - 560, y: here.y };
    const t0 = await nowA();
    await clickWorld(target);
    await sleep(110);
    await a.shot("17d-marker-no-route");
    await sleep(500);
    const r = await wm(a);
    const list = since(r, t0);
    const e = list[0];
    const rec = (await recSince(t0)).pop();
    const after = await predicted(a);
    const lay = e && layerOf(r, e.id);
    await a.eval("__upclass.walkPlanner('map')");
    const ok = !!e && list.length === 1 && e.result === "no-route" && same(e, rec?.clicked) && dist(e, target) <= 3 && rec?.stop === "no-route" && dist(after, here) < 2 && !!lay && lay.frames >= 3;
    record("17d", "หาทางไม่ได้ = กากบาทที่จุดคลิก ตัวไม่เดิน", ok,
      `ตารางหาทางในเครื่องเป็นกล่องรอบตัว คลิก ${fmtP(target)} · ผล ${e?.result ?? "ไม่มีแสง"} ที่ ${fmtP(e)} (จุดคลิกที่เกมได้ ${fmtP(rec?.clicked)}) · จบ ${rec?.stop ?? "?"} · ตัวขยับ ${dist(after, here).toFixed(1)} px · ${fmtL(lay)}`);
  }

  // ---------- 17e. คลิกถี่ 4 ครั้ง · เปลี่ยนใจไม่มีกากบาท · กด WASD ไม่มีกากบาท ----------
  // คลิกทั้ง 4 ครั้งภายในราว 0.4 วินาที (คำนวณจุดบนจอไว้ก่อน) · แสงพร้อมกันนับจากช่วงเวลาที่ชั้นวาดวาดจริง
  {
    await walkTo(a, BANK_FROM, 8, 20_000);
    await sleep(400);
    const here = await predicted(a);
    const pts = [{ x: -160, y: -120 }, { x: -260, y: 0 }, { x: -160, y: 120 }, { x: -420, y: 40 }].map((d) => snap({ x: here.x + d.x, y: here.y + d.y }));
    const pages = [];
    for (const p of pts) pages.push(await worldToPage(p));
    const t0 = await nowA();
    for (const at of pages) {
      await a.rightClick(at.x, at.y);
      await sleep(45);
    }
    const r1 = await wm(a);
    const list1 = since(r1, t0);
    const lastE = list1[list1.length - 1];
    const destOk = same(r1.destination, lastE);
    const recs1 = await recSince(t0);
    const replaced = recs1.length === 4 && recs1.slice(0, -1).every((x) => x.stop === "replaced");
    await a.shot("17e-marker-rapid");
    await waitIdle(8_000);
    await sleep(300);
    const r2 = await wm(a);
    const list2 = since(r2, t0);
    // ช่วงที่แต่ละแสงถูกวาด (ms ของหน้าเว็บ) → นับแสงที่วาดพร้อมกันมากสุด
    const spans = list1.map((e) => {
      const l = layerOf(r2, e.id);
      return l ? [e.at + l.firstT * 1000, e.at + l.lastT * 1000] : undefined;
    });
    let overlap = 0;
    for (const sp of spans) if (sp) overlap = Math.max(overlap, spans.filter((q) => q && q[0] <= sp[0] && q[1] >= sp[0]).length);
    const spanMs = list1.length === 4 ? list1[3].at - list1[0].at : Infinity;
    const firstCut = spans[0] && list1[3] ? spans[0][1] <= list1[3].at + 1 : false;
    const lastRec1 = (await recSince(t0)).pop();
    // เปลี่ยนใจด้วยปุ่ม: คลิกไกลแล้วกด D ระหว่างเดิน
    // จากที่ยืนตอนนี้ (ปลายทางของคลิกที่ 4) ไปทางตะวันออก ~400 px ให้ยังเดินอยู่ตอนกด D
    const nowAt = await predicted(a);
    const t1 = await nowA();
    const far = snap({ x: nowAt.x + 400, y: nowAt.y - 40 });
    await clickWorld(far);
    await sleep(350);
    await a.key("KeyD", 120);
    await sleep(900);
    const r3 = await wm(a);
    const keysRec = (await recSince(t1)).pop();
    const crosses = [...list2, ...since(r3, t1)].filter((x) => x.result === "blocked" || x.result === "no-route").length;
    const ok = list1.length === 4 && list1.every((x) => x.result === "direct" || x.result === "adjusted") && overlap <= 3 && (spanMs >= DUR * 1000 || firstCut) && destOk && replaced && lastRec1?.stop === "arrived" && keysRec?.stop === "keys" && crosses === 0 && r3.destination === null;
    record("17e", "คลิกถี่ 4 ครั้ง: แสงพร้อมกันไม่เกิน 3 คำสั่งสุดท้ายเป็นจุดหมาย · เปลี่ยนใจหรือกด WASD ไม่มีกากบาท", ok,
      `คลิก 4 ครั้งใน ${spanMs.toFixed(0)} ms · แสง ${list1.map((x) => x.result).join(", ")} · วาดพร้อมกันมากสุด ${overlap} · แสงแรกหยุดวาดเมื่อแสงที่ 4 มา ${firstCut ? "ใช่" : "ไม่"} · จุดหมาย = แสงสุดท้าย ${destOk ? "ใช่" : "ไม่"} · 3 คำสั่งแรกจบด้วย replaced ${replaced ? "ครบ" : "ไม่ครบ"} · คำสั่งสุดท้ายจบ ${lastRec1?.stop ?? "?"} · คลิกไกลแล้วกด D จบ ${keysRec?.stop ?? "?"} · กากบาท ${crosses}`);
    await sleep(500);
  }

  // ---------- 17f. ลดเอฟเฟกต์: วงนิ่งแล้วจาง ----------
  {
    await a.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await sleep(200);
    const here = await predicted(a);
    // ไปทางข้าง (ไม่ใช่ทางเหนือ) ภาพตัวละครสูงจะไม่บังวงในภาพหน้าจอ
    const p = snap({ x: here.x - 200, y: here.y });
    const t0 = await nowA();
    await clickWorld(isFree(p) ? p : snap({ x: here.x + 200, y: here.y }));
    await sleep(110);
    await a.shot("17f-marker-calm");
    await sleep(500);
    const r = await wm(a);
    const e = since(r, t0)[0];
    const lay = e && layerOf(r, e.id);
    await a.send("Emulation.setEmulatedMedia", { features: [] });
    const ok = !!lay && lay.frames >= 3 && lay.calmFrames === lay.frames && r.layer.calm === true;
    record("17f", "ลดเอฟเฟกต์ (prefers-reduced-motion): วงนิ่งแล้วจางทุกเฟรม", ok, `ผล ${e?.result ?? "ไม่มีแสง"} · ${fmtL(lay)} · แบบเบา ${lay?.calmFrames ?? 0}/${lay?.frames ?? 0} เฟรม`);
    await waitIdle(6_000);
  }

  // ---------- 17h. หน้าเว็บค้างกลางทาง: ไม่มีกากบาท ----------
  // ClickMover ถือว่าติดเมื่อตัวไม่ขยับ 3 px นาน 600 ms: หน้าเว็บค้างเกินนั้นแล้วเฟรมแรกหลังค้างอาจรายงาน blocked (ขึ้นกับจังหวะเฟรม)
  // การเดินแบบนี้เป็นของเดิม (ไม่ได้แก้ในงานนี้) · แสงจุดคลิกต้องไม่วาดกากบาท เพราะไม่ได้ติดจริง
  {
    const tries = [];
    for (let i = 0; i < 3; i++) {
      await walkTo(a, BANK_FROM, 8, 20_000);
      await sleep(300);
      const here = await predicted(a);
      const far = snap({ x: here.x - 420, y: here.y - 40 });
      const s0 = (await wm(a)).stalledBlocked ?? 0;
      const t0 = await nowA();
      await clickWorld(far);
      await sleep(300);
      await a.eval("(() => { const t = performance.now(); while (performance.now() - t < 900) {} return true; })()");
      await sleep(400);
      const r = await wm(a);
      const rec = (await recSince(t0)).pop();
      const crosses = since(r, t0).filter((x) => x.result === "blocked").length;
      tries.push({ stop: rec?.stop ?? "เดินต่อ", crosses, counted: (r.stalledBlocked ?? 0) - s0 });
      await waitIdle(8_000);
    }
    const ok = tries.every((x) => x.crosses === 0 && x.counted === (x.stop === "blocked" ? 1 : 0));
    record("17h", "หน้าเว็บค้าง 0.9 วินาทีกลางทาง: ไม่มีกากบาท (ไม่ใช่ติดจริง)", ok,
      tries.map((x, i) => `ครั้งที่ ${i + 1}: หลังค้าง ${x.stop === "blocked" ? "ClickMover หยุดเดิน (blocked แบบเดิม)" : x.stop === "เดินต่อ" ? "เดินต่อ" : `จบ ${x.stop}`} · กากบาท ${x.crosses} · นับเป็นค้าง ${x.counted}`).join(" · "));
  }

  // ---------- 17g. หน้าต่าง ข ไม่วาดแสงของ ก ----------
  {
    const rb = await wm(b);
    const ra = await wm(a);
    record("17g", "หน้าต่าง ข ไม่มีแสงจุดคลิกของ ก (ภาพเฉพาะเครื่องคนคลิก)", rb.log.length === 0 && (rb.layer?.markers?.length ?? 0) === 0 && rb.live.length === 0,
      `ก มีแสง ${ra.log.length} ครั้ง วาด ${ra.layer?.markers?.length ?? 0} จุด · ข มีแสง ${rb.log.length} ครั้ง วาด ${rb.layer?.markers?.length ?? 0} จุด`);
  }
}

/**
 * (แชมป์ G2.11 19 ธ.ค.) 20. กด M แล้วคลิกขวาบนแผนที่ใหญ่ = ปักหมุดและเดินไปเอง (ทางเดียวกับคลิกขวาที่พื้น)
 * 20a คลิกขวาฝั่งตะวันออกบนแผนที่: คำสั่งเดินมี 1 อัน (คลิกไม่ทะลุไปถึงพื้นหลังแผนที่) หมุดอยู่ที่ปลายทาง แผนที่ยังเปิด
 *     ถึงภายใน 45 วินาที ไม่เหยียบที่เดินไม่ได้ หมุดหายตอนถึง และหน้าต่าง ข เห็น ก ตรงตำแหน่งที่เซิร์ฟเวอร์ส่ง
 * 20b คลิกขวาบนแผนที่แล้วกด Esc ปิด: ยังเดินต่อจนถึง
 * 20c คลิกขวาบนแผนที่แล้วกด S: เลิกเดินทันที หมุดหาย
 */
async function mapWalkCheck(a, b) {
  const readMap = () => a.eval("__upclass.worldMap.read()").catch(() => undefined);
  const openMap = async () => {
    if (!(await readMap())?.open) await a.key("KeyM", 80);
    return waitFor("แผนที่เปิด", async () => {
      const r = await readMap();
      return r?.open && r.size.width > 0 ? r : undefined;
    }, 3_000).catch(() => undefined);
  };
  // จุดบนแผนที่ (หน้าจอ) ของจุดในโลก · ใช้ขนาดช่องจริงที่หน้าเว็บรายงาน
  const pageOf = (m, p) => ({ x: Math.round(m.port.x + (p.x / MEADOW_01.width) * m.size.width), y: Math.round(m.port.y + (p.y / MEADOW_01.height) * m.size.height) });
  const waitDone = (ms) => waitFor("เดินจากแผนที่จบ", async () => {
    const c = await controls(a);
    return c.clickActive ? undefined : c;
  }, ms, 100);
  const pick = (here, dxs, dy = 0) => {
    for (const dx of dxs) {
      const p = snap({ x: Math.min(MEADOW_01.width - 120, Math.max(120, here.x + dx)), y: Math.min(MEADOW_01.height - 120, Math.max(120, here.y + dy)) });
      const r = dist(p, here) > Math.abs(dx) * 0.6 && findRoute(GRID, here, p);
      if (r) return p;
    }
    return undefined;
  };

  // ---------- 20a ----------
  {
    const here = await predicted(a);
    const goal = here && pick(here, [1500, 1300, 1100, 900, 700]);
    const map = goal && (await openMap());
    if (!goal || !map?.port) {
      record("20a", "กด M คลิกขวาบนแผนที่ใหญ่ แล้วเดินไปเอง", false, !goal ? `หาจุดเดินได้ฝั่งตะวันออกของ ${fmtP(here)} ไม่ได้` : "แผนที่ใหญ่ไม่เปิด หรือไม่มี port ใน read() (หน้าเว็บยังไม่มีงาน G2.11)");
      return;
    }
    const menu = await a.eval(`(() => { const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true }); document.querySelector(".wmap-port")?.dispatchEvent(e); return e.defaultPrevented; })()`);
    const before = (await controls(a)).clickLog.length;
    const from = await serverSelf(a);
    await trackStart(a, NAMES.a);
    await trackStart(b, NAMES.a);
    const at = pageOf(map, goal);
    const t0 = Date.now();
    await a.rightClick(at.x, at.y);
    await sleep(600);
    const mid = await readMap();
    const ctlMid = await controls(a);
    await a.shot("20-map-walk");
    const done = await waitDone(45_000).catch(() => undefined);
    const walkMs = Date.now() - t0;
    await sleep(700);
    const segA = await trackStop(a);
    await trackStop(b);
    const after = await readMap();
    await a.shot("20-map-walk-end");
    const fresh = (done ?? ctlMid).clickLog.slice(before);
    const rec = fresh.at(-1);
    const end = await serverSelf(a);
    const seenB = byName(await b.view(), NAMES.a)[0];
    const routeEnd = rec?.route?.at(-1);
    const clickOff = rec ? dist(rec.clicked, goal) : Infinity;
    const pinOff = mid?.pin && routeEnd ? dist(mid.pin, routeEnd) : Infinity;
    const blocked = segA.filter((p) => !isFree(p)).length;
    const gap = end && routeEnd ? dist(end, routeEnd) : Infinity;
    const bGap = seenB?.drawn && end ? dist(seenB.drawn, end) : Infinity;
    const ok = menu && fresh.length === 1 && rec?.kind === "ground" && clickOff <= 16 && ctlMid.clickActive && mid?.open && pinOff < 1 &&
      rec?.stop === "arrived" && gap <= 40 && blocked === 0 && !after?.pin && after?.open && bGap < 2;
    record("20a", "กด M คลิกขวาฝั่งตะวันออกบนแผนที่ใหญ่: ปักหมุด เดินไปเองถึงภายในเวลา ข เห็นตรงเซิร์ฟเวอร์", ok,
      `จาก ${fmtP(from)} คลิกบนแผนที่ที่จอ (${at.x}, ${at.y}) = ${fmtP(rec?.clicked)} (ตั้งใจ ${fmtP(goal)} ห่าง ${clickOff.toFixed(1)} px) · คำสั่งเดินใหม่ ${fresh.length} อัน (ต้อง 1 = ไม่ทะลุถึงพื้น) ชนิด ${rec?.kind ?? "?"}` +
      ` · เมนูคลิกขวาบนแผนที่ปิด ${menu ? "ใช่" : "**ไม่**"} · 0.6 วิหลังคลิก แผนที่ ${mid?.open ? "ยังเปิด" : "**ปิด**"} หมุด ${fmtP(mid?.pin)} ห่างปลายทาง ${pinOff.toFixed(1)} px` +
      ` · จบ ${rec?.stop ?? "ไม่จบใน 45 วินาที"} ใน ${(walkMs / 1000).toFixed(1)} วินาที ที่ ${fmtP(end)} ห่างปลายทาง ${gap.toFixed(1)} px · เหยียบที่เดินไม่ได้ ${blocked} จุด` +
      ` · จบแล้วหมุด${after?.pin ? "**ยังอยู่**" : "หาย"} แผนที่${after?.open ? "ยังเปิด" : "**ปิด**"} · ข เห็น ก ห่างจากเซิร์ฟเวอร์ ${bGap.toFixed(1)} px`);
  }

  // ---------- 20b ----------
  {
    const here = await predicted(a);
    const goal = here && pick(here, [-700, -600, -500, -400]);
    const map = goal && (await openMap());
    if (!goal || !map?.port) {
      record("20b", "คลิกขวาบนแผนที่แล้วกด Esc ปิด: ยังเดินต่อ", false, "หาจุดหรือเปิดแผนที่ไม่ได้");
    } else {
      const at = pageOf(map, goal);
      await a.rightClick(at.x, at.y);
      await sleep(400);
      await a.key("Escape", 80);
      await sleep(300);
      const closed = (await readMap())?.open === false;
      const walking = (await controls(a)).clickActive;
      const done = await waitDone(30_000).catch(() => undefined);
      const rec = done?.clickLog.at(-1);
      const end = await serverSelf(a);
      const gap = end && rec?.route?.at(-1) ? dist(end, rec.route.at(-1)) : Infinity;
      record("20b", "คลิกขวาบนแผนที่แล้วกด Esc ปิด: ยังเดินต่อจนถึง", closed && walking && rec?.stop === "arrived" && gap <= 40,
        `Esc แล้วแผนที่${closed ? "ปิด" : "**ยังเปิด**"} · ยังเดินอยู่ ${walking ? "ใช่" : "**ไม่**"} · จบ ${rec?.stop ?? "ไม่จบใน 30 วินาที"} ห่างปลายทาง ${gap.toFixed(1)} px`);
    }
  }

  // ---------- 20c ----------
  {
    const here = await predicted(a);
    const goal = here && pick(here, [900, 700, 500, -900, -700, -500]);
    const map = goal && (await openMap());
    if (!goal || !map?.port) {
      record("20c", "คลิกขวาบนแผนที่แล้วกด S: เลิกเดิน", false, "หาจุดหรือเปิดแผนที่ไม่ได้");
    } else {
      const at = pageOf(map, goal);
      await a.rightClick(at.x, at.y);
      await sleep(500);
      const pinned = !!(await readMap())?.pin;
      await a.hold(["KeyS"], 150);
      await sleep(200);
      const c = await controls(a);
      const after = await readMap();
      const rec = c.clickLog.at(-1);
      record("20c", "คลิกขวาบนแผนที่แล้วกด S: เลิกเดินทันที หมุดหาย", pinned && !c.clickActive && rec?.stop === "keys" && !after?.pin,
        `ก่อนกด หมุด${pinned ? "มี" : "**ไม่มี**"} · กด S แล้วเดินตามคลิก ${c.clickActive ? "**ยังเดิน**" : "หยุด"} เหตุ ${rec?.stop ?? "?"} · หมุด${after?.pin ? "**ยังอยู่**" : "หาย"}`);
      await a.key("Escape", 80);
    }
  }
}

async function controlsChecks(a, b) {
  const ctl0 = await controls(a).catch(() => undefined);
  if (!ctl0) {
    record(10, "คลิกขวาเดิน/พุ่ง", false, "ไม่มี __upclass.controls() (หน้าเว็บยังไม่มีงานลูกทีม ง)");
    return;
  }
  // ผืนเกม = สิ่งที่อยู่ใต้เมาส์กลางจอ (หน้าเว็บมีผืนวาดอื่นด้วย เช่นแผนที่ใหญ่) ไม่ใช่ = ผืนวาดที่ใหญ่สุด
  const GAME_CANVAS = `(() => { const c = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (c && c.tagName === "CANVAS") return c;
    return [...document.querySelectorAll("canvas")].sort((p, q) => q.width * q.height - p.width * p.height)[0]; })()`;
  const worldToPage = (page, p) =>
    page.eval(`(() => { const s = __upclass.screenOf(${p.x}, ${p.y}); const r = ${GAME_CANVAS}.getBoundingClientRect(); return { x: Math.round(r.left + s.x), y: Math.round(r.top + s.y) }; })()`);
  const waitClickDone = (timeoutMs) => waitFor("เดินตามคลิกจบ", async () => {
    const c = await controls(a);
    return c.clickActive ? undefined : c;
  }, timeoutMs, 100);

  // ---------- 10. คลิกขวาเดินอ้อมลำธาร (ข้ามทางสะพาน) ----------
  const bridge = MEADOW_01.landmarks.find((l) => l.id === "bridge");
  const west = snap({ x: bridge.x - 170, y: bridge.y - 230 });
  const east = snap({ x: bridge.x + 260, y: bridge.y - 230 });
  {
    let straightBlocked = false;
    for (let s = 0; s <= 1; s += 0.01) if (isBlocked(WORLD, west.x + (east.x - west.x) * s, west.y + (east.y - west.y) * s, R)) straightBlocked = true;
    await walkTo(a, west, 10, 30_000);
    await sleep(600);
    const menu = await a.eval(`(() => {
      const fire = (el) => { const e = new MouseEvent("contextmenu", { bubbles: true, cancelable: true }); el.dispatchEvent(e); return e.defaultPrevented; };
      return { canvas: fire(${GAME_CANVAS}), page: fire(document.body) };
    })()`);
    const from = await serverSelf(a);
    await trackStart(a, NAMES.a);
    await trackStart(b, NAMES.a);
    const at = await worldToPage(a, east);
    await a.rightClick(at.x, at.y);
    await sleep(1_300);
    await a.shot("11-rightclick-route");
    await b.shot("11-rightclick-route");
    const done = await waitClickDone(20_000).catch(() => undefined);
    await sleep(700);
    const segA = await trackStop(a);
    const segB = await trackStop(b);
    const rec = done?.clickLog?.[done.clickLog.length - 1];
    const end = await serverSelf(a);
    const seenB = byName(await b.view(), NAMES.a)[0];
    let walked = 0;
    for (let i = 1; i < segA.length; i++) walked += Math.hypot(segA[i].x - segA[i - 1].x, segA[i].y - segA[i - 1].y);
    const blocked = segA.filter((p) => !isFree(p)).length;
    const crossed = end && end.x > bridge.x + 120;
    const gap = end ? dist(end, east) : Infinity;
    const bGap = seenB?.drawn && end ? dist(seenB.drawn, end) : Infinity;
    const ok = straightBlocked && rec?.stop === "arrived" && gap <= 40 && crossed && blocked === 0 && walked > dist(west, east) * 1.15 && bGap < 2 && menu.canvas && !menu.page;
    record(10, "คลิกขวาเดินอ้อมลำธารไปอีกฝั่ง (ทางสะพาน) · เมนูคลิกขวาปิดเฉพาะบนเกม", ok,
      `จาก ${fmtP(from)} คลิกขวาที่ ${fmtP(east)} (เส้นตรงข้ามน้ำ ${straightBlocked ? "ใช่" : "ไม่"}) · จบ ${rec?.stop ?? "ไม่จบใน 20 วินาที"} · ทางที่หา ${rec?.routePx?.toFixed(0) ?? "?"} px ใน ${rec?.planMs?.toFixed(1) ?? "?"} ms · เดินจริง ${walked.toFixed(0)} px (เส้นตรง ${dist(west, east).toFixed(0)}) · หยุดที่ ${fmtP(end)} ห่างจุดคลิก ${gap.toFixed(1)} px · ข้ามฝั่ง ${crossed ? "ใช่" : "ไม่"} · จุดเซิร์ฟเวอร์ทับน้ำ/ของ ${blocked} · ข เห็น ก ห่างตำแหน่งจริง ${bGap.toFixed(1)} px (ข ได้ ${segB.length} ค่า) · เมนูคลิกขวา: บนเกมปิด ${menu.canvas ? "ใช่" : "ไม่"} · นอกเกมยังเปิด ${menu.page ? "ไม่" : "ใช่"}`);
  }

  // ---------- 11. กด WASD ระหว่างเดินตามคลิก: เลิกเดินตามคลิกทันที ----------
  {
    const here = await predicted(a);
    let far;
    for (const d of [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }, { x: -1, y: 0 }]) {
      const p = snap({ x: here.x + d.x * 320, y: here.y + d.y * 260 });
      if (dist(p, here) > 200 && findRoute(GRID, here, p)) {
        far = p;
        break;
      }
    }
    const at = await worldToPage(a, far);
    await a.rightClick(at.x, at.y);
    await sleep(500);
    const mid = await controls(a);
    const before = await predicted(a);
    await a.hold(["KeyS"], 150);
    const after = await controls(a);
    await sleep(700);
    const p1 = await predicted(a);
    await sleep(700);
    const p2 = await predicted(a);
    const rec = after.clickLog[after.clickLog.length - 1];
    const still = dist(p1, p2);
    const ok = mid.clickActive && !after.clickActive && rec?.stop === "keys" && still < 1 && dist(p2, far) > 100;
    record(11, "กด WASD ระหว่างเดินตามคลิก เลิกเดินตามคลิกทันที", ok,
      `คลิกขวาไป ${fmtP(far)} · ครึ่งวินาทีต่อมายังเดิน ${mid.clickActive ? "ใช่" : "ไม่"} ที่ ${fmtP(before)} · กด S 0.15 วินาที → เดินตามคลิก ${after.clickActive ? "ยังอยู่" : "หยุด"} (เหตุ ${rec?.stop ?? "?"}) · ปล่อยปุ่มแล้วขยับอีก ${still.toFixed(2)} px ใน 0.7 วินาที · ยังห่างจุดคลิก ${dist(p2, far).toFixed(0)} px`);
  }

  // ---------- 14. หยุดเดินแล้วไม่ไถลกลับ (ลูกทีม ง รอบ 10) ----------
  // ตัวเราเดินก่อนเซิร์ฟเวอร์ (ไม่รอ) · เดิมเทียบผิดจังหวะ ตัวเราหยุดเลยไป 10–20 px แล้วไถลกลับ
  // วัด: จุดที่ตัวเราหยุดบนจอ (__upclass.controls().stops) กับจุดที่เซิร์ฟเวอร์หยุดจริง 1.1 วินาทีต่อมา
  // ที่ยังเหลือได้: ปุ่มหยุดไปถึงตรงไหนของจังหวะเซิร์ฟเวอร์ เครื่องเรารู้ไม่ได้ (ราวครึ่งจังหวะ 5.5 px · Windows จังหวะหยาบกว่า)
  // รอบ 13 (วัดจริง 6 รอบ ทุกครั้งที่คลาดมากมีที่มาชัด): เซิร์ฟเวอร์เดินทีละก้าว 50 ms = 11 px ตามจังหวะของมันเอง
  //   ปุ่ม 450 ms เซิร์ฟเวอร์เดิน 88 / 99 / 110 px · ตัวเราเดินตามเวลากดจริง 98–99 px → คลาด 0 หรือ 11 px บวกส่วนแก้ไม่กี่ px
  //   และเซิร์ฟเวอร์ค้าง (serverTime กระโดด 169 ms) เดินก้าวที่ค้างด้วยปุ่มเก่า → คลาด 28 px · ไม่ใช่ตัวเราไถลกลับ
  //   จึงวัด 16 ครั้ง (ค่ากลาง/เอียงนิ่งขึ้น เกณฑ์เดิม) ยอมเกิน 16 px ได้ 1 ครั้งไม่เกิน 1 ก้าว และไม่นับครั้งที่เซิร์ฟเวอร์ค้างเอง
  //   ตัวเราเฟรมค้าง: เกมเดินด้วยเวลาจริงแล้ว (logic/server-delay.ts ownStepMs / releaseCreditMs)
  {
    const spot = findDashSpot(await predicted(a), "open");
    if (!spot) record(14, "หยุดเดินแล้วไม่ไถลกลับ", false, "หาที่โล่ง 300 px ใกล้ ๆ ไม่ได้");
    else {
      await walkTo(a, spot.p, 8, 20_000);
      await sleep(800);
      let stops = [];
      const measure = async (what, dir, act) => {
        // หาจุดหยุดใหม่จากเวลา ไม่ใช่จากจำนวน: เกมเก็บจุดหยุดล่าสุด 30 จุด ชุดที่สอง (16 + 16 ครั้ง) เกินแล้วจำนวนไม่เพิ่ม (แก้รอบ 14)
        const lastAt = (await controls(a)).stops?.at(-1)?.at ?? Number.NEGATIVE_INFINITY;
        const srv0 = await serverSelf(a);
        // (G18.9) บันทึกเวลาทุกเฟรมของหน้าต่าง ก: แยก "เซิร์ฟเวอร์ค้าง" กับ "เฟรมเราค้าง" ซึ่ง serverTime กระโดดเหมือนกัน (เกมอ่าน serverTime ทีละเฟรม)
        const actAt = await armFrames(a);
        await act();
        await sleep(1_100);
        const c = await controls(a);
        const stop = (c.stops ?? []).filter((s) => s.at > lastAt).pop();
        const srv = await serverSelf(a);
        const drawn = await predicted(a);
        if (!stop || !srv || !drawn) return stops.push({ what, gap: Infinity, along: 0, slide: Infinity });
        // serverTime ห่างกันมากสุดตั้งแต่เริ่มกดจนหลังหยุด 0.6 วินาที (ตามเวลาที่เครื่องเราอ่านได้)
        // เดิมดูแค่ 0.4 วินาทีก่อนหยุด: ปุ่ม 450/700 ms เซิร์ฟเวอร์ค้างตอนเริ่มกดหลุดช่วงนี้ เซิร์ฟเวอร์เดินน้อยแล้วนับเป็นตัวเราผิด (G18.9)
        const ticks = (c.reconcile?.ticks ?? []).filter((t) => t.at >= Math.min(actAt, stop.at - 400) - 100 && t.at <= stop.at + 600);
        let tickGap = 0;
        for (let i = 1; i < ticks.length; i++) tickGap = Math.max(tickGap, ticks[i].serverTime - ticks[i - 1].serverTime);
        const from = Math.min(actAt, stop.at - 400) - 100;
        const frameGap = await frameGapIn(a, from, stop.at + 600);
        stops.push({
          what,
          gap: dist(stop, srv),
          along: (stop.x - srv.x) * dir.x + (stop.y - srv.y) * dir.y, // + = ตัวเราหยุดเลยหน้าเซิร์ฟเวอร์
          slide: dist(stop, drawn),
          hidden: c.reconcile?.hiddenMs,
          lag: c.reconcile?.lagMs,
          frameMs: stop.frameMs,
          creditMs: stop.creditMs,
          tickGap,
          frameGap,
          // (ไว้ตรวจ) ตามทิศเดิน: ตัวเราไปเท่าไร (เดินเอง + ส่วนแก้) · ส่วนแก้ค้างตอนหยุด · เซิร์ฟเวอร์ไปเท่าไร · ค่าเทียบตอนหยุด
          walkC: stop.from ? (stop.x - stop.from.x) * dir.x + (stop.y - stop.from.y) * dir.y : NaN,
          corrC: stop.corrected ? stop.corrected.x * dir.x + stop.corrected.y * dir.y : NaN,
          pendC: stop.pending ? stop.pending.x * dir.x + stop.pending.y * dir.y : NaN,
          walkS: srv0 ? (srv.x - srv0.x) * dir.x + (srv.y - srv0.y) * dir.y : NaN,
          stopLag: stop.lagMs,
          stopLead: stop.leadMs,
        });
      };
      const stall = (x) => (x.frameMs ?? 0) > 50 || x.tickGap > 100;
      const f1 = (v) => (Number.isFinite(v) ? `${v >= 0 ? "+" : ""}${v.toFixed(1)}` : "?");
      // คลาดเกิน 8 px: บอกที่มา (ตัวเราไป = เดินเอง + ส่วนแก้ระหว่างเดิน · ส่วนแก้ที่ยังค้าง · เซิร์ฟเวอร์ไป)
      const why = (x) =>
        x.gap > 8
          ? ` [${x.along < 0 ? "สั้น" : "เลย"} · เรา ${f1(x.walkC)} (แก้ ${f1(x.corrC)} ค้าง ${f1(x.pendC)}) เซิร์ฟเวอร์ ${f1(x.walkS)} · ย้อน ${x.stopLag?.toFixed?.(0) ?? "?"} นำ ${x.stopLead?.toFixed?.(0) ?? "?"} ms]`
          : "";
      const stopText = (x) => `${x.what} ${x.gap.toFixed(1)}${why(x)}${stall(x) ? ` (ค้าง: เฟรมปล่อย ${(x.frameMs ?? 0).toFixed(0)} ms ชดเชย ${(x.creditMs ?? 0).toFixed(0)} · จังหวะห่าง ${x.tickGap.toFixed(0)} ms)` : ""}`;
      const sets = [];
      const STEP_PX = 12.1; // เซิร์ฟเวอร์เดินทีละ 50 ms × 242 px/วินาที
      const serverStalled = (x) => x.tickGap > 100;
      // ในช่วงนั้นหน้าต่าง ก มีเฟรมห่างเกิน 100 ms (serverTime กระโดดเพราะเฟรมเราช้า ไม่ใช่เซิร์ฟเวอร์ค้าง) · ไว้รายงาน ไม่เปลี่ยนเกณฑ์
      const clientSlow = (x) => (x.frameGap ?? 0) > 100;
      const judge = (list) => {
        const counted = list.filter((x) => !serverStalled(x));
        const gaps = counted.map((x) => x.gap).sort((p, q) => p - q);
        const n = gaps.length;
        const median = n ? gaps[Math.floor((n - 1) / 2)] : Infinity;
        const worst = n ? gaps[n - 1] : Infinity;
        const second = n > 1 ? gaps[n - 2] : Infinity;
        const lean = n ? counted.reduce((sum, x) => sum + x.along, 0) / n : 0;
        const ok = list.length >= 16 && n >= 12 && median <= 6 && second <= 16 && worst <= 16 + STEP_PX && Math.abs(lean) <= 4;
        const last = list[list.length - 1];
        const slow = list.filter(clientSlow).map((x) => x.gap).sort((p, q) => p - q);
        const skipped = list.filter(serverStalled);
        const slowText = slow.length ? ` · ช่วงเฟรมเราช้า (เฟรมห่าง > 100 ms) ${slow.length} ครั้ง ห่างค่ากลาง ${slow[Math.floor((slow.length - 1) / 2)].toFixed(1)} มากสุด ${slow[slow.length - 1].toFixed(1)} px` : "";
        const text = `${n < 12 ? "**วัดไม่พอ**: เซิร์ฟเวอร์ทดสอบค้างแทบทุกครั้ง (เครื่องหนักเกินจะตัดสินตำแหน่งหยุด ไม่ใช่หยุดผิดที่) · " : ""}ห่างจากจุดที่เซิร์ฟเวอร์หยุด: ${list.map(stopText).join(" · ")} px · นับ ${n}/${list.length} ครั้ง (ไม่นับ serverTime กระโดด ${list.length - n}: เฟรมเราช้าด้วย ${skipped.filter(clientSlow).length} · เซิร์ฟเวอร์ค้างอย่างเดียว ${skipped.filter((x) => !clientSlow(x)).length} · ต้อง ≥ 12) · ค่ากลาง ${median.toFixed(1)} (เกณฑ์ ≤ 6) · มากสุดอันดับสอง ${second.toFixed(1)} (≤ 16) มากสุด ${worst.toFixed(1)} (≤ ${16 + STEP_PX} = 16 + 1 ก้าวเซิร์ฟเวอร์) · เอียงเฉลี่ย ${lean >= 0 ? "+" : ""}${lean.toFixed(1)} px (+ = หยุดเลยหน้า · เกณฑ์ ±4) · เทียบย้อน ${last?.lag?.toFixed?.(0) ?? "?"} ms (ส่วนคงที่ ${last?.hidden?.toFixed?.(0) ?? "?"} ms) · ค้าง ${list.filter(stall).length}/${list.length} ครั้ง${slowText}`;
        return { ok, text };
      };
      // วัดรอบละ 8 ครั้ง อย่างน้อย 2 รอบ (16) แล้ววัดต่อจนนับได้ ≥ 12 ครั้งที่เซิร์ฟเวอร์ไม่ค้าง ไม่เกิน 6 รอบ (48)
      // เดิมวัดแค่ 16 ครั้ง: เครื่องหนักเซิร์ฟเวอร์ค้างเกินครึ่ง เหลือนับไม่ถึง 12 ไม่ผ่านทั้งที่จุดหยุดตรง (G18.9)
      const enough = () => stops.length >= 16 && stops.filter((x) => !serverStalled(x)).length >= 12;
      const runSet = async () => {
        for (let round = 0; round < 6 && !(round >= 2 && enough()); round++) {
          const d = spot.d;
          const back = { x: -d.x, y: -d.y };
          for (const [dir, ms] of [[d, 450], [back, 450], [d, 700], [back, 700], [d, 250], [back, 250]]) {
            await measure(`${keyOf(dir).slice(3)} ${ms}ms`, dir, () => a.hold([keyOf(dir)], ms));
            await sleep(300);
          }
          for (const goal of [snap({ x: spot.p.x + d.x * 200, y: spot.p.y + d.y * 200 }), snap(spot.p)]) {
            const from = await predicted(a);
            const len = Math.max(1, dist(from, goal));
            const dir = { x: (goal.x - from.x) / len, y: (goal.y - from.y) / len };
            await measure(`คลิก ${len.toFixed(0)}px`, dir, async () => {
              const at = await worldToPage(a, goal);
              await a.rightClick(at.x, at.y);
              await sleep(200);
              await waitClickDone(8_000).catch(() => undefined);
            });
            await sleep(300);
          }
        }
        const set = stops;
        stops = [];
        sets.push(set);
        fs.writeFileSync(path.join(OUT, "14-stops.json"), JSON.stringify(sets, null, 1));
        return set;
      };
      const first = judge(await runSet());
      await a.shot("14-stop");
      let detail = `ที่ ${fmtP(spot.p)} ทาง${dirName(spot.d)} · ${first.text}`;
      let ok = first.ok;
      if (!first.ok) {
        // ชุดแรกไม่ผ่าน: วัดใหม่ทั้งชุดหนึ่งครั้ง เกณฑ์เดิม (บั๊กจริงไม่ผ่านทั้งสองชุด · เครื่องหนักชั่วคราวผ่านชุดที่สองได้)
        await walkTo(a, spot.p, 8, 20_000);
        await sleep(800);
        const second = judge(await runSet());
        ok = second.ok;
        detail += ` || ชุดแรกไม่ผ่าน วัดใหม่ทั้งชุด: ${second.text} → ${second.ok ? "ชุดที่สองผ่าน" : "**ไม่ผ่านทั้งสองชุด**"}`;
      }
      record(14, "หยุดเดินแล้วไม่ไถลกลับ (จุดหยุดบนจอตรงกับเซิร์ฟเวอร์)", ok, detail);
    }
  }

  // ---------- 12. Shift พุ่งบนพื้นโล่ง · 12b กดซ้ำตอนคูลดาวน์ · 12c หน้าต่าง ข เห็น ----------
  const supported = (await controls(a)).dash.supported;
  if (!supported) {
    record(12, "Shift พุ่ง", false, "เซิร์ฟเวอร์นี้ไม่มี Dash (PlayerView ไม่มี dashReadyAt) ต้องรวมงานลูกทีม ก ก่อน");
    return;
  }
  {
    const spot = findDashSpot(await predicted(a), "open");
    if (!spot) {
      record(12, "Shift พุ่งบนพื้นโล่ง", false, "หาที่โล่ง 300 px ใกล้ ๆ ไม่ได้");
      return;
    }
    await walkTo(a, spot.p, 8, 20_000);
    await a.key(keyOf(spot.d), 70); // แตะปุ่มให้หันไปทางนั้น ยืนนิ่งแล้วพุ่งไปทางที่หัน
    await sleep(800);
    const s0 = await serverSelf(a);
    const log0 = (await controls(a)).dash.log.length;
    await trackStart(a, NAMES.a);
    await trackStart(b, NAMES.a);
    const pressAt = Date.now();
    await a.key("ShiftLeft", 50);
    await sleep(900);
    const s1 = await serverSelf(a);
    // 12b: กดซ้ำตอนยังคูลดาวน์ (ราว 1 วินาทีหลังกดครั้งแรก) · ภาพหน้าจอถ่ายทีหลัง (ถ่ายภาพใหญ่ช้า เกินคูลดาวน์ได้)
    const sinceFirst = Date.now() - pressAt;
    await a.key("ShiftLeft", 50);
    await sleep(700);
    const s2 = await serverSelf(a);
    const segA = await trackStop(a);
    const segB = await trackStop(b);
    await a.shot("12-dash-after");
    await b.shot("12-dash-after");
    const ctl = await controls(a);
    const entries = ctl.dash.log.slice(log0);
    const sent = entries.filter((e) => e.sent);
    const second = entries[entries.length - 1];
    const moved = dist(s0, s1);
    const along = (s1.x - s0.x) * spot.d.x + (s1.y - s0.y) * spot.d.y;
    const selfJ = jumpiness(segA);
    const lastA = segA[segA.length - 1];
    const selfGap = lastA && lastA.dx !== null ? Math.hypot(lastA.dx - s2.x, lastA.dy - s2.y) : Infinity;
    const cooldownMs = ctl.dash.readyAt !== null && sent[0] ? ctl.dash.readyAt - sent[0].at : undefined;
    record(12, "Shift พุ่งบนพื้นโล่ง ได้ระยะตามกติกา ภาพตัวเราไม่กระตุก", sent.length === 1 && !sent[0].rejected && Math.abs(moved - DASH.distance) <= 2 && along >= DASH.distance - 2 && selfJ.excess <= 16 && selfGap < 2,
      `ยืนที่ ${fmtP(s0)} หัน${dirName(spot.d)} กด Shift → เซิร์ฟเวอร์ ${fmtP(s1)} ไป ${moved.toFixed(1)} px (ตามทิศ ${along.toFixed(1)} · กติกา ${DASH.distance}) · ส่งคำขอ ${sent.length} ครั้ง${sent[0]?.rejected ? ` ถูกปฏิเสธ ${sent[0].rejected}` : ""} · ภาพตัวเรา: ก้าวต่อเฟรมมากสุด ${selfJ.maxStep.toFixed(1)} px · เกินความเร็วพุ่งมากสุด ${selfJ.excess.toFixed(1)} px · จบห่างเซิร์ฟเวอร์ ${selfGap.toFixed(2)} px`);
    record("12b", "กด Shift ซ้ำตอนคูลดาวน์ ไม่ส่งอะไร ตัวไม่ขยับ", sent.length === 1 && second && !second.sent && second.block === "cooldown" && dist(s1, s2) < 1 && cooldownMs !== undefined && Math.abs(cooldownMs - DASH.cooldownMs) < 150,
      `กดซ้ำหลังครั้งแรก ${(sinceFirst / 1000).toFixed(1)} วินาที → ${second ? (second.sent ? "ส่งคำขอ (ผิด)" : `ไม่ส่ง (${second.block})`) : "ไม่มีบันทึก"} · ตัวขยับ ${dist(s1, s2).toFixed(2)} px · คูลดาวน์ที่ฝั่งเกมใช้ ${cooldownMs !== undefined ? (cooldownMs / 1000).toFixed(2) : "?"} วินาที (กติกา ${DASH.cooldownMs / 1000})`);
    const bServer = segB.filter((p, i) => i === 0 || p.x !== segB[i - 1].x || p.y !== segB[i - 1].y);
    const bLast = segB[segB.length - 1];
    const bFinal = bLast ? dist(bLast, s2) : Infinity;
    const bDrawnGap = bLast && bLast.dx !== null ? Math.hypot(bLast.dx - s2.x, bLast.dy - s2.y) : Infinity;
    const bJ = jumpiness(segB);
    const startMove = segB.find((p) => p.dx !== null && Math.hypot(p.dx - s0.x, p.dy - s0.y) > 3);
    const arrive = segB.find((p) => p.dx !== null && Math.hypot(p.dx - s1.x, p.dy - s1.y) < 3);
    const glideMs = startMove && arrive ? arrive.t - startMove.t : undefined;
    const blockedB = segB.filter((p) => p.dx !== null && isBlocked(WORLD, p.dx, p.dy, R - 2)).length;
    record("12c", "หน้าต่าง ข เห็น ก พุ่ง (ลื่น ไม่วาร์ป) และจบที่เดียวกัน", bFinal < 0.5 && bDrawnGap < 2 && glideMs !== undefined && glideMs >= 100 && glideMs <= 600 && bJ.excess <= 16 && blockedB === 0,
      `ข ได้ตำแหน่ง ก ${bServer.length} ค่า · ค่าสุดท้ายห่างเซิร์ฟเวอร์ ${bFinal.toFixed(2)} px · ที่ ข วาดห่าง ${bDrawnGap.toFixed(2)} px · เลื่อนจากจุดเริ่มถึงจุดจบในจอ ข ${glideMs !== undefined ? glideMs.toFixed(0) : "?"} ms · ก้าวต่อเฟรมมากสุด ${bJ.maxStep.toFixed(1)} px · เกินความเร็วพุ่งมากสุด ${bJ.excess.toFixed(1)} px · เฟรมที่วาดทับของ ${blockedB}`);
  }

  // ---------- 13. พุ่งเข้าน้ำ หยุดที่ริมน้ำ · 13b พุ่งระหว่างเดินตามคลิก เลิกเดินตามคลิก ----------
  {
    const spot = findDashSpot(await predicted(a), "water");
    if (!spot) {
      record(13, "พุ่งเข้าน้ำ หยุดที่ริมน้ำ", false, "หาที่ริมน้ำที่ชนตรง ๆ ใกล้ ๆ ไม่ได้");
    } else {
      await walkTo(a, spot.p, 8, 25_000);
      await a.key(keyOf(spot.d), 70);
      await sleep(800);
      await waitFor("คูลดาวน์พุ่งหมด", async () => ((await controls(a)).dash.ready ? true : undefined), 5_000, 100).catch(() => undefined);
      const s0 = await serverSelf(a);
      // จังหวะห้องเทียบกับตอนเริ่มพุ่งไม่รู้ล่วงหน้า และยืนคลาดจุดที่เลือกได้ (ไถลตามริมน้ำโค้ง ผลขึ้นกับจังหวะ)
      // เทียบกับจุดจบตามกติกาชนที่ใกล้ที่สุดจากทุกจังหวะ 1–50 ms
      const wants = Array.from({ length: 50 }, (_, i) => serverDashEnd(WORLD, s0, spot.d, i + 1));
      const log0 = (await controls(a)).dash.log.length;
      await trackStart(a, NAMES.a);
      await a.key("ShiftLeft", 50);
      await sleep(60);
      await a.shot("13-dash-mid");
      await b.shot("13-dash-mid");
      await sleep(600);
      const s1 = await serverSelf(a);
      const segA = await trackStop(a);
      await a.shot("13-dash-water");
      await b.shot("13-dash-water");
      const sent = (await controls(a)).dash.log.slice(log0).filter((e) => e.sent);
      const inWater = segA.filter((p) => p.dx !== null && isBlocked(WORLD, p.dx, p.dy, R - 1)).length;
      const travelled = dist(s0, s1);
      const want = wants.reduce((best, w) => (dist(s1, w) < dist(s1, best) ? w : best));
      const ok = sent.length === 1 && !sent[0].rejected && dist(s1, want) < 1 && travelled < DASH.distance - 20 && isFree(s1) && inWater === 0;
      record(13, "พุ่งเข้าน้ำ หยุดที่ริมน้ำ ไม่ทะลุ", ok,
        `ยืนที่ ${fmtP(s0)} พุ่ง${dirName(spot.d)} → เซิร์ฟเวอร์ ${fmtP(s1)} ไป ${travelled.toFixed(1)} px (ไม่ถึง ${DASH.distance} เพราะน้ำ) · ที่คาดตามกติกาชน ${fmtP(want)} ห่าง ${dist(s1, want).toFixed(2)} px · ภาพตัวเราทับน้ำ ${inWater} เฟรม`);
    }
    // 13b
    await waitFor("คูลดาวน์พุ่งหมด", async () => ((await controls(a)).dash.ready ? true : undefined), 5_000, 100).catch(() => undefined);
    const here = await predicted(a);
    let far;
    for (const d of [{ x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }]) {
      const p = snap({ x: here.x + d.x * 320, y: here.y + d.y * 260 });
      if (dist(p, here) > 200 && findRoute(GRID, here, p)) {
        far = p;
        break;
      }
    }
    const at = await worldToPage(a, far);
    await a.rightClick(at.x, at.y);
    await sleep(450);
    const log0 = (await controls(a)).dash.log.length;
    await a.key("ShiftLeft", 50);
    await sleep(900);
    const ctl = await controls(a);
    const rec = ctl.clickLog[ctl.clickLog.length - 1];
    const sent = ctl.dash.log.slice(log0).filter((e) => e.sent);
    const p1 = await predicted(a);
    await sleep(600);
    const p2 = await predicted(a);
    record("13b", "พุ่งระหว่างเดินตามคลิก พุ่งไปทางที่เดิน แล้วเลิกเดินตามคลิก", sent.length === 1 && !ctl.clickActive && rec?.stop === "dash" && dist(p1, p2) < 1,
      `คลิกขวาไป ${fmtP(far)} แล้วกด Shift ระหว่างเดิน · ส่งคำขอพุ่ง ${sent.length} ครั้ง ทิศ ${sent[0]?.dir ? `(${sent[0].dir.x.toFixed(2)}, ${sent[0].dir.y.toFixed(2)})` : "?"} · เดินตามคลิก ${ctl.clickActive ? "ยังอยู่" : "หยุด"} (เหตุ ${rec?.stop ?? "?"}) · หลังพุ่งขยับอีก ${dist(p1, p2).toFixed(2)} px`);
  }
}

// ---------- 15. ภาพท่าพุ่ง V82 ของ Codex (ลูกทีม ง รอบ 11) ----------
// อ่านจาก __upclass.dashFx(): ชั้นท่าพุ่งในตัววาดบันทึกทุกภาพที่วาด (ต่อผู้เล่น: จำนวนเฟรม t แรก/สุดท้าย ทางล่าสุด ลดเอฟเฟกต์ ในเมือง)
// และเวลาที่ชั้นนี้ใช้ต่อเฟรม แยกตามจำนวนภาพในเฟรม · ทางที่ตรวจคือทางที่ส่งให้ตัววาดจริง
const dashFx = (page, reset = false) => page.eval(`__upclass.dashFx(${reset ? "true" : "false"})`);
const TOWN_WORLD = (() => {
  try {
    return compileCollision(TOWN_01);
  } catch {
    return undefined;
  }
})();
const TOWN_GRID = TOWN_WORLD ? new RouteGrid(TOWN_WORLD, { radius: PLAYER.bodyRadius, cell: 16, margin: 4 }) : undefined;

/**
 * ทางทับน้ำกี่จุด และห่างน้ำน้อยสุด (เท้า) · เกณฑ์เดียวกับ test/dash-trail.test.ts:
 * จุดกลางทาง (ตำแหน่งจริง) ห่างน้ำเท่าตัวคน (R − 1) · จุดแรก/สุดท้ายและเส้นระหว่างจุดห่างน้ำอย่างน้อยครึ่งตัว (R / 2)
 */
function waterHits(path) {
  if (!WATER || !path) return { hits: Infinity, clearance: 0 };
  let hits = 0;
  let clearance = Infinity;
  const near = (x, y) => {
    let lo = 0;
    let hi = 40;
    for (let i = 0; i < 16; i++) {
      const r = (lo + hi) / 2;
      if (isBlocked(WATER, x, y, r)) hi = r;
      else lo = r;
    }
    return lo;
  };
  for (let i = 0; i < path.length; i++) {
    const a = path[i];
    const inner = i > 0 && i < path.length - 1;
    if (isBlocked(WATER, a.x, a.y, inner ? R - 1 : R / 2)) hits++;
    clearance = Math.min(clearance, near(a.x, a.y));
    const b = path[i + 1];
    if (!b) continue;
    const n = Math.ceil(dist(a, b) * 2);
    for (let k = 1; k < n; k++) {
      const x = a.x + ((b.x - a.x) * k) / n;
      const y = a.y + ((b.y - a.y) * k) / n;
      if (isBlocked(WATER, x, y, R / 2)) hits++;
      if (k % 4 === 0) clearance = Math.min(clearance, near(x, y));
    }
  }
  return { hits, clearance };
}

/** ทางที่ตัววาดได้ สรุปสั้น ๆ */
const fxText = (e) =>
  e ? `${e.frames} เฟรม t ${e.firstT.toFixed(3)}–${e.lastT.toFixed(3)} วินาที · ทาง ${e.path.length} จุด ${fmtP(e.path[0])}→${fmtP(e.path[e.path.length - 1])}${e.calmFrames ? ` · ลดเอฟเฟกต์ ${e.calmFrames} เฟรม` : ""}${e.town ? " · ในเมือง" : ""}` : "ไม่มีภาพ";

/**
 * ก ยืนที่ to หันไปทาง d แล้วกด Shift · ถ่ายภาพ ก กลางท่า แล้วรอจน ข เห็นภาพของ ก ราว 80 ms ค่อยถ่ายภาพ ข
 * คืนตำแหน่งเซิร์ฟเวอร์ก่อน/หลัง และสิ่งที่ชั้นท่าพุ่งของทั้งสองหน้าต่างวาด
 */
/** อายุภาพท่าพุ่งตอนเก็บภาพเฟรม (ภาพของ Codex ใช้ราว 0.13–0.16 วินาที) */
const FRAME_AGE_MS = 120;

/**
 * เตรียมเก็บภาพเฟรมโลก (แคนวาส art-world: พื้น ภาพท่าพุ่ง ตัวละคร · ไม่มี HUD) เฟรมแรกที่ภาพพุ่งของ key อายุถึง minAgeMs
 * คัดลอกทันทีหลังโลกวาดเสร็จ (postrender ต่อจากตัววาดโลก) แล้วค่อยแปลงเป็น PNG หลังพุ่งจบ
 * จึงไม่ขึ้นกับความช้าของการถ่ายหน้าจอ (ภาพพุ่งอยู่แค่ 0.36 วินาที) และไม่ทำให้หน้าต่างสะดุดระหว่างพุ่ง
 */
const armFrame = (key, minAgeMs) => `(() => { const s = __upclass.scene; const ev = s.game.events; const t0 = performance.now();
  globalThis.__dashFrame = null;
  const fn = () => {
    let age = null;
    try { age = s.dashTrails.ageOf(${JSON.stringify(key)}, performance.now()) ?? null; } catch { ev.off("postrender", fn); return; }
    if (age !== null && age >= ${minAgeMs}) {
      const src = document.querySelector("canvas.art-world");
      if (src) { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; c.getContext("2d").drawImage(src, 0, 0); globalThis.__dashFrame = { ageMs: age, canvas: c }; }
      ev.off("postrender", fn);
      return;
    }
    if (performance.now() - t0 > 2500) ev.off("postrender", fn);
  };
  ev.on("postrender", fn);
  return true; })()`;

/** ชื่อไฟล์ภาพเฟรมและอายุภาพตอนเก็บ (ไว้วางคู่ภาพของ Codex) */
const frameText = (fr) => (fr ? `ภาพเฟรม ${fr.file} อายุ ${fr.ageMs} ms` : "ไม่ได้ภาพเฟรม");

async function saveFrame(w, name) {
  const r = await w.eval(`(() => { const f = globalThis.__dashFrame; return f ? { ageMs: f.ageMs, src: f.canvas.toDataURL("image/png") } : null; })()`).catch(() => null);
  const head = "data:image/png;base64,";
  if (!r || typeof r.src !== "string" || !r.src.startsWith(head)) {
    log(`เก็บภาพเฟรม ${name}-${w.label} ไม่ได้`);
    return undefined;
  }
  const file = path.join(OUT, `${name}-frame-${w.label}.png`);
  fs.writeFileSync(file, Buffer.from(r.src.slice(head.length), "base64"));
  return { file: path.basename(file), ageMs: Math.round(r.ageMs) };
}

/**
 * หน้าต่าง ข ช่วงพุ่ง (จากบันทึกทุกเฟรม): เฟรมห่างสุด · ไม่ได้สถานะใหม่นานสุด · เฟรมแรกที่ตัว ก บนจอ ข เริ่มขยับ (วินาทีของภาพพุ่ง)
 * เครื่องหน่วง (ทีมอื่นรัน e2e พร้อมกัน) หน้าต่าง ข ได้สถานะช้า ตัว ก บนจอ ข ขยับช้า ภาพพุ่งก็เริ่มช้าตาม (แสดงตามอายุจริง ตามสเปก)
 */
function seenTiming(series, s0) {
  if (!Array.isArray(series) || series.length < 2) return undefined;
  let frameGap = 0;
  let patchGap = 0;
  let lastPatchAt = series[0].now;
  let lastServerTime = series[0].serverTime;
  let startAt;
  let moveT;
  for (let i = 1; i < series.length; i++) {
    const f = series[i];
    frameGap = Math.max(frameGap, f.now - series[i - 1].now);
    if (f.serverTime !== lastServerTime) {
      patchGap = Math.max(patchGap, f.now - lastPatchAt);
      lastPatchAt = f.now;
      lastServerTime = f.serverTime;
    }
    if (startAt === undefined && f.tr && Number.isFinite(f.tr.startAt)) startAt = f.tr.startAt;
    if (startAt !== undefined && moveT === undefined && typeof f.rx === "number" && Math.hypot(f.rx - s0.x, (f.ry ?? s0.y) - s0.y) > 0.5) moveT = (f.now - startAt) / 1000;
  }
  patchGap = Math.max(patchGap, series[series.length - 1].now - lastPatchAt);
  return { frameGap, patchGap, moveT };
}

/** ให้ ข ไปยืนข้างทางพุ่ง (ไม่ขวางทาง) ภาพเฟรมของ ข จะเห็นภาพพุ่งกลางจอ · ผู้เล่นไม่ชนกัน */
async function walkBeside(b, spot) {
  const d = spot.d;
  const side = [
    { x: spot.p.x - d.x * 150, y: spot.p.y - d.y * 150 },
    { x: spot.p.x - d.y * 110, y: spot.p.y + d.x * 110 },
    { x: spot.p.x + d.y * 110, y: spot.p.y - d.x * 110 },
  ].find((q) => !isBlocked(WORLD, q.x, q.y, R + 4));
  if (side) await walkTo(b, snap(side), 24, 30_000).catch(() => undefined);
}

/** ข ไม่ได้สถานะนานเกินนี้ระหว่างพุ่ง = เครื่องหน่วงจนตรวจไม่ได้ ลองพุ่งใหม่หนึ่งครั้ง */
const STALL_PATCH_MS = 250;

/** ภาพครบช่วงของ ข: เริ่มไม่ช้ากว่า 0.12 วินาที หรือไม่ช้ากว่าเฟรมที่ตัว ก บนจอ ข เริ่มขยับ (+ หนึ่งเฟรม) */
const seenFirstMax = (r) => Math.max(0.12, (r.timing?.moveT ?? 0) + 0.04);

/** พุ่งหนึ่งครั้ง ถ้าหน้าต่าง ข ไม่ได้สถานะนานเกิน STALL_PATCH_MS ระหว่างพุ่ง ลองใหม่หนึ่งครั้ง (บอกในรายงาน) */
async function fxDashRetry(a, b, to, d, shot, grid = GRID) {
  const first = await fxDash(a, b, to, d, shot, grid);
  if (!(first.timing && first.timing.patchGap > STALL_PATCH_MS)) return first;
  log(`${shot}: ข ไม่ได้สถานะ ${first.timing.patchGap.toFixed(0)} ms ระหว่างพุ่ง (เครื่องหน่วง) ลองใหม่`);
  const again = await fxDash(a, b, to, d, shot, grid);
  return { ...again, retried: first.timing.patchGap };
}

/** ข้อความสั้น ๆ ว่าหน้าต่าง ข ลื่นแค่ไหนช่วงพุ่ง */
const seenTimingText = (r) =>
  r.timing ? `ข ช่วงพุ่ง: เฟรมห่างสุด ${r.timing.frameGap.toFixed(0)} ms ไม่ได้สถานะนานสุด ${r.timing.patchGap.toFixed(0)} ms${r.timing.moveT !== undefined ? ` ตัว ก บนจอ ข เริ่มขยับที่ t ${r.timing.moveT.toFixed(3)}` : ""}${r.retried ? ` · ลองซ้ำ (ครั้งแรก ข ไม่ได้สถานะ ${r.retried.toFixed(0)} ms)` : ""}` : "";

/** (G18.9) เริ่มบันทึกเวลาทุกเฟรมของหน้าต่าง (เก็บ 900 เฟรมล่าสุด) · คืนเวลาหน้าเว็บตอนนี้ */
async function armFrames(page) {
  return page.eval("(() => { const g = (globalThis.__e2eFrames ??= { t: [], on: false }); if (!g.on) { g.on = true; const loop = () => { g.t.push(performance.now()); if (g.t.length > 900) g.t.shift(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); } return performance.now(); })()");
}

/** เฟรมห่างกันมากสุด (ms) ในช่วงเวลาหน้าเว็บ from–to */
async function frameGapIn(page, from, to) {
  return page.eval(`(() => { const t = (globalThis.__e2eFrames?.t ?? []).filter((x) => x >= ${from} && x <= ${to}); let m = 0; for (let i = 1; i < t.length; i++) m = Math.max(m, t[i] - t[i - 1]); return m; })()`).catch(() => 0);
}

async function fxDash(a, b, to, d, shot, grid = GRID) {
  // (G2.10 แชมป์ 19 ธ.ค.) เดินด้วย WASD ของสคริปต์บางครั้งค้างหัวสะพาน (15c ฝั่งขวาไปจบที่ (4293, 2213) แล้วพุ่งกลางทุ่ง):
  // ไม่ถึงจุดยืน = เดินใหม่อีกครั้งก่อนพุ่ง และบอกเหตุในผล (ไม่ใช่ภาพท่าพุ่งผิด)
  let arrived = await walkTo(a, to, 8, 40_000, undefined, grid);
  let walkWhy = arrived ? undefined : lastWalk.why;
  if (!arrived) {
    log(`${shot}: เดินไม่ถึงจุดยืน (${walkWhy}) เดินใหม่`);
    arrived = await walkTo(a, to, 8, 40_000, undefined, grid);
    walkWhy = arrived ? `ถึงในรอบสอง (รอบแรก ${walkWhy})` : `ไม่ถึงสองรอบ (${lastWalk.why})`;
  }
  await a.key(keyOf(d), 70);
  await sleep(700);
  await waitFor("คูลดาวน์พุ่งหมด", async () => ((await controls(a)).dash.ready ? true : undefined), 5_000, 100).catch(() => undefined);
  const s0 = await serverSelf(a);
  const sid = (await dashFx(a, true)).self;
  await dashFx(b, true);
  // (ไว้หาสาเหตุเมื่อไม่ผ่าน) ข บันทึกทุกเฟรม: เวลาเครื่อง ค่าในบัฟเฟอร์ของ ก และช่วงเก็บทาง
  await b.eval(`(() => { const s = __upclass.scene; const key = ${JSON.stringify(sid)}; const out = []; globalThis.__dashSeries = out; const t0 = performance.now();
    const tick = () => { try { const r = s.others.get(key); const tr = s.dashTrails.debugOf(key); const st = s.link.state;
      out.push({ now: performance.now(), serverTime: st && st.serverTime, dashUntil: st && st.players.get(key) && st.players.get(key).dashUntil,
        last: r && r.buffer.samples.length ? r.buffer.samples[r.buffer.samples.length - 1] : null, rx: r && r.rx, ry: r && r.ry, tr: tr || null, offset: s.dashClock.offsetMs() });
      } catch { return; }
      if (performance.now() - t0 < 1200) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); return true; })()`);
  await a.eval(armFrame(sid, FRAME_AGE_MS));
  await b.eval(armFrame(sid, FRAME_AGE_MS));
  const at = { a: await armFrames(a), b: await armFrames(b) };
  // ไม่ถ่ายหน้าจอและไม่ถามหน้าเว็บระหว่างพุ่ง (ทำให้หน้าต่างสะดุดตอนเครื่องหน่วง) · ภาพเก็บในหน้าเว็บเอง (armFrame)
  await a.key("ShiftLeft", 50);
  await sleep(1_300);
  // เฟรมห่างสุดช่วงพุ่ง (กด Shift ถึงหลังภาพจาง) ของแต่ละหน้าต่าง: เครื่องหนักไม่มีเฟรมช่วงท้าย ภาพช่วงจางก็ไม่ได้วาด
  const gaps = { a: await frameGapIn(a, at.a, at.a + 1_000), b: await frameGapIn(b, at.b, at.b + 1_000) };
  const frames = { a: await saveFrame(a, shot), b: await saveFrame(b, shot) };
  const s1 = await serverSelf(a);
  const ra = await dashFx(a);
  const rb = await dashFx(b);
  const series = await b.eval("globalThis.__dashSeries || null").catch(() => null);
  const timing = seenTiming(series, s0);
  fs.writeFileSync(path.join(OUT, `${shot}-fx.json`), JSON.stringify({ s0, s1, sid, timing, gaps, ra, rb, series }, null, 1));
  return { arrived, walkWhy, s0, s1, sid, own: ra.layer?.players?.[sid], seen: rb.layer?.players?.[sid], ra, rb, frames, timing, gaps };
}

/**
 * ภาพครบช่วง: เริ่มต้นท่า ไปจนถึงช่วงจาง (t สุดท้ายเลย 0.3 วินาที จากทั้งหมด 0.36)
 * (G18.9) gapMs = เฟรมห่างสุดของหน้าต่างนั้นช่วงพุ่ง: เครื่องหนักหน้าต่างไม่วาดเฟรมเลยนานกว่าช่วงที่ขาด
 * (เช่น วาดล่าสุดที่ t 0.251 แล้วเฟรมถัดไปมาหลังภาพหมด 0.36) ภาพช่วงนั้นไม่มีเฟรมให้วาด ไม่ใช่ภาพหาย
 */
const fullFx = (e, firstMax, gapMs = 0) =>
  !!e && e.frames >= 8 && e.firstT <= firstMax + gapMs / 1000 && (e.lastT >= 0.3 || e.lastT + gapMs / 1000 >= 0.355) && e.lastT < 0.36 && e.path.length >= 2;
/** บอกว่ายอมรับภาพขาดช่วงเพราะหน้าต่างไม่มีเฟรม */
const gapNote = (e, firstMax, gapMs) => (e && ((e.lastT < 0.3 && e.lastT + gapMs / 1000 >= 0.355) || (e.firstT > firstMax && e.firstT <= firstMax + gapMs / 1000)) ? ` (ช่วงนั้นหน้าต่างไม่มีเฟรม ${gapMs.toFixed(0)} ms)` : "");

async function dashFxChecks(a, b) {
  const probe = await dashFx(a).catch(() => undefined);
  if (!probe || !probe.layer) {
    record(15, "ภาพท่าพุ่ง V82", false, "ไม่มี __upclass.dashFx() หรือชั้นท่าพุ่งในตัววาด (หน้าเว็บยังไม่มีงานลูกทีม ง รอบ 11 หรือใช้ ?art=0)");
    return;
  }
  const inTown = probe.town;
  const costs = {};
  if (inTown) {
    // ---------- 15e. หน้ากิลด์ (เมือง): ฝุ่นสีพื้นหิน ไม่มีใบไม้ · ที่เดียวกับภาพของ Codex (guild-1920) ----------
    const to = { x: 3790, y: 1380 };
    const clear = TOWN_WORLD && [...Array(33).keys()].every((k) => !isBlocked(TOWN_WORLD, to.x + k * 8, to.y, R + 4));
    const r = await fxDashRetry(a, b, to, { x: 1, y: 0 }, "15e-guild", TOWN_GRID);
    const moved = dist(r.s0, r.s1);
    record("15e", "ภาพท่าพุ่งในเมือง (หน้ากิลด์): ใช้ฝุ่นในเมือง ทั้งตัวเราและหน้าต่าง ข", r.arrived && fullFx(r.own, 0.06, r.gaps.a) && fullFx(r.seen, seenFirstMax(r), r.gaps.b) && r.own.town && r.seen.town && !r.own.calmFrames && !r.seen.calmFrames,
      `ทางข้างหน้า${clear ? "โล่ง" : "มีของกีดขวาง"} · ยืน ${fmtP(r.s0)} พุ่งขวา → ${fmtP(r.s1)} (${moved.toFixed(1)} px) · ก: ${fxText(r.own)} · ข เห็น ก: ${fxText(r.seen)} · ${seenTimingText(r)} · ${frameText(r.frames.a)} · ${frameText(r.frames.b)}`);
    costs.real = r.ra.layer.cost;
  } else {
    // ---------- 15. ลานใบอ่อน: ตัวเราเห็นภาพทันทีที่กด หน้าต่าง ข เห็นภาพของ ก (ทางเริ่ม-จบตรงที่เซิร์ฟเวอร์เห็น) ----------
    const codexSpot = { x: 3750, y: 2160 };
    let spot = { p: codexSpot, d: { x: 1, y: 0 } };
    const open = [...Array(38).keys()].every((k) => !isBlocked(WORLD, codexSpot.x + k * 8, codexSpot.y, R + 12));
    if (!open) spot = findDashSpot(await predicted(a), "open") ?? spot;
    const r = await fxDashRetry(a, b, spot.p, spot.d, "15-meadow");
    const moved = dist(r.s0, r.s1);
    const ownOk = fullFx(r.own, 0.06, r.gaps.a) && dist(r.own.path[0], r.s0) < 3 && dist(r.own.path[r.own.path.length - 1], r.s1) < 2 && !r.own.town && !r.own.calmFrames;
    record(15, "ภาพท่าพุ่ง: ตัวเราเห็นเส้นลมและฝุ่นตั้งแต่กด จนจาง ทางตรงกับที่ไปจริง", r.arrived && ownOk && Math.abs(moved - DASH.distance) <= 2,
      `${open ? "ที่เดียวกับภาพ meadow-1366 ของ Codex" : "ที่โล่งใกล้ ๆ"} ${fmtP(r.s0)} พุ่ง${dirName(spot.d)} ${moved.toFixed(1)} px · ${fxText(r.own)} · ${frameText(r.frames.a)}`);
    const seenOk = fullFx(r.seen, seenFirstMax(r), r.gaps.b) && dist(r.seen.path[0], r.s0) < 12 && dist(r.seen.path[r.seen.path.length - 1], r.s1) < 1 && !r.seen.calmFrames;
    record("15b", "หน้าต่าง ข เห็นภาพท่าพุ่งของ ก ครบช่วง ทางเริ่มและจบตรงที่เซิร์ฟเวอร์เห็น", seenOk,
      `${fxText(r.seen)} · จุดเริ่มห่างจุดยืนจริง ${r.seen ? dist(r.seen.path[0], r.s0).toFixed(1) : "?"} px · จุดจบห่างเซิร์ฟเวอร์ ${r.seen ? dist(r.seen.path[r.seen.path.length - 1], r.s1).toFixed(2) : "?"} px · ${seenTimingText(r)} · ${frameText(r.frames.b)}`);
    costs.real = r.ra.layer.cost;

    // ---------- 15c. ริมธารทั้งสองฝั่ง (ที่เดียวกับ bank-right / bank-left ของ Codex): ทางหยุดที่ริมน้ำ ไม่ทับน้ำ ----------
    const banks = [
      { name: "ฝั่งซ้ายพุ่งขวา", to: { x: 4380, y: 2070 }, d: { x: 1, y: 0 }, shot: "15c-bank-right" },
      { name: "ฝั่งขวาพุ่งซ้าย", to: { x: 4798, y: 2070 }, d: { x: -1, y: 0 }, shot: "15c-bank-left" },
    ];
    const lines = [];
    let ok = true;
    for (const bank of banks) {
      const rr = await fxDashRetry(a, b, bank.to, bank.d, bank.shot);
      const travelled = dist(rr.s0, rr.s1);
      const wa = waterHits(rr.own?.path);
      const wb = waterHits(rr.seen?.path);
      const atBank = WATER ? isBlocked(WATER, rr.s1.x + bank.d.x * 3, rr.s1.y, R) : false;
      const pass = rr.arrived && fullFx(rr.own, 0.06, rr.gaps.a) && fullFx(rr.seen, seenFirstMax(rr), rr.gaps.b) && wa.hits === 0 && wb.hits === 0 && atBank && travelled < DASH.distance - 20 &&
        dist(rr.own.path[rr.own.path.length - 1], rr.s1) < 2 && dist(rr.seen.path[rr.seen.path.length - 1], rr.s1) < 1;
      ok &&= pass;
      lines.push(`${bank.name}${rr.walkWhy ? ` (เดินไปจุดยืน: ${rr.walkWhy})` : ""} ${fmtP(rr.s0)}→${fmtP(rr.s1)} ไป ${travelled.toFixed(1)} px ${atBank ? "ติดริมน้ำ" : "**ไม่ติดน้ำ**"} · ก: ${fxText(rr.own)}${gapNote(rr.own, 0.06, rr.gaps.a)} ทับน้ำ ${wa.hits} ห่างน้ำน้อยสุด ${wa.clearance.toFixed(1)} px · ข: ${fxText(rr.seen)}${gapNote(rr.seen, seenFirstMax(rr), rr.gaps.b)} ทับน้ำ ${wb.hits} ห่างน้อยสุด ${wb.clearance.toFixed(1)} px · ${seenTimingText(rr)} · ${frameText(rr.frames.a)} · ${frameText(rr.frames.b)}`);
    }
    record("15c", "พุ่งเข้าน้ำทั้งสองฝั่ง: เส้นลมหยุดที่ริมน้ำ ไม่ลากข้ามน้ำ (ตัวเราและหน้าต่าง ข)", ok, lines.join(" · "));

    // ---------- 15d. ลดเอฟเฟกต์: หน้าต่าง ข ตั้งเครื่องเป็นลดการเคลื่อนไหว (prefers-reduced-motion) เห็นภาพแบบเบา ----------
    await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    try {
      // ที่โล่งใกล้ตัว ก ตอนนี้ (ริมธารฝั่งตะวันออก) ไกลจาก ข ที่ยืนแถวจุดเกิด ไม่เดินชน ข
      const calmSpot = findDashSpot(await predicted(a), "open") ?? spot;
      await walkBeside(b, calmSpot);
      const rc = await fxDashRetry(a, b, calmSpot.p, calmSpot.d, "15d-calm");
      const calmB = rc.seen && rc.seen.calmFrames === rc.seen.frames;
      record("15d", "ลดเอฟเฟกต์: หน้าต่างที่ตั้งลดการเคลื่อนไหววาดแบบเบาทุกเฟรม หน้าต่างอื่นยังวาดปกติ", fullFx(rc.seen, seenFirstMax(rc), rc.gaps.b) && calmB && rc.rb.layer.calm === true && rc.own && !rc.own.calmFrames,
        `${rc.arrived ? "" : "เดินไม่ถึงจุด · "}${fmtP(rc.s0)} พุ่ง${dirName(calmSpot.d)} ${dist(rc.s0, rc.s1).toFixed(1)} px · ข (ลดการเคลื่อนไหว) เห็น ก: ${fxText(rc.seen)} · ก (ปกติ): ${fxText(rc.own)} · ${seenTimingText(rc)} · ${frameText(rc.frames.a)} · ${frameText(rc.frames.b)}`);
    } finally {
      await b.send("Emulation.setEmulatedMedia", { features: [] });
    }

    // ---------- 15g. ซูม 150% (กล้อง V80): ภาพท่าพุ่งวาดในพิกัดโลกตามกล้อง ทั้งสองหน้าต่าง ----------
    try {
      await a.eval("__upclass.zoom.set(150)");
      await b.eval("__upclass.zoom.set(150)");
      await sleep(500);
      const zoomSpot = findDashSpot(await predicted(a), "open") ?? spot;
      await walkBeside(b, zoomSpot);
      const rz = await fxDashRetry(a, b, zoomSpot.p, zoomSpot.d, "15g-zoom150");
      const za = await a.eval("__upclass.zoom.read()").catch(() => undefined);
      const zb = await b.eval("__upclass.zoom.read()").catch(() => undefined);
      const atZoom = za?.percent === 150 && zb?.percent === 150;
      const ok = atZoom && rz.arrived && fullFx(rz.own, 0.06, rz.gaps.a) && fullFx(rz.seen, seenFirstMax(rz), rz.gaps.b) &&
        dist(rz.own.path[rz.own.path.length - 1], rz.s1) < 2 && dist(rz.seen.path[rz.seen.path.length - 1], rz.s1) < 1;
      record("15g", "ซูม 150%: ภาพท่าพุ่งวาดตามกล้อง ทั้งตัวเราและหน้าต่าง ข", ok,
        `ซูม ก ${za?.percent ?? "?"}% (กล้อง ${za?.scale?.toFixed?.(3) ?? "?"}) ข ${zb?.percent ?? "?"}% · ${fmtP(rz.s0)} พุ่ง${dirName(zoomSpot.d)} ${dist(rz.s0, rz.s1).toFixed(1)} px · ก: ${fxText(rz.own)} · ข เห็น ก: ${fxText(rz.seen)} · ${seenTimingText(rz)} · ${frameText(rz.frames.a)} · ${frameText(rz.frames.b)}`);
    } finally {
      await a.eval("__upclass.zoom.reset()").catch(() => undefined);
      await b.eval("__upclass.zoom.reset()").catch(() => undefined);
    }
  }

  // ---------- 15f. เวลาที่ชั้นท่าพุ่งใช้ต่อเฟรม: 1 ภาพ (พุ่งจริง) และ 1 / 10 ภาพพร้อมกัน (ภาพปลอมรอบตัว ทางเต็มระยะ) ----------
  const frameSummary = async () => (await a.eval("__upclass.stats()")).frames;
  await a.eval("__upclass.resetFrames()");
  await sleep(2_000);
  const idle = await frameSummary();
  const stress = async (n) => {
    await dashFx(a, true);
    await a.eval("__upclass.resetFrames()");
    for (let i = 0; i < 8; i++) {
      await a.eval(`__upclass.dashFxStress(${n})`);
      await sleep(380);
    }
    await a.eval("__upclass.dashFxStress(0)");
    return { layer: (await dashFx(a)).layer.cost[String(n)], frames: await frameSummary() };
  };
  const one = await stress(1);
  const ten = await stress(10);
  if (!inTown) await a.shot("15f-stress");
  const f = (c) => (c ? `เฉลี่ย ${c.meanMs.toFixed(3)} ms · p95 ${c.p95Ms.toFixed(3)} ms · มากสุด ${c.maxMs.toFixed(2)} ms (${c.frames} เฟรม)` : "ไม่มีข้อมูล");
  const fr = (s) => (s ? `ทั้งเฟรม ${s.avgFps.toFixed(0)} FPS p95 ${s.p95Ms.toFixed(1)} ms` : "?");
  record("15f", "เวลาที่ภาพท่าพุ่งใช้ต่อเฟรม (ชั้นท่าพุ่งในตัววาด)", !!ten.layer && ten.layer.p95Ms < 4,
    `พุ่งจริง 1 ภาพ: ${f(costs.real?.["1"])} · ภาพปลอม 1: ${f(one.layer)} · ภาพปลอม 10 พร้อมกัน: ${f(ten.layer)} · ${fr(idle)} ตอนไม่มีภาพ / ${fr(one.frames)} ตอน 1 ภาพ / ${fr(ten.frames)} ตอน 10 ภาพ`);
  results.dashCost = { real: costs.real, one, ten, idle };
}

/** --only controls / dash: เขียนผลเฉพาะข้อที่ตรวจ */
async function finishOnly(a, b) {
  const errors = [...a.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
  const gpu = await a.eval(GPU_NAME).catch(() => "?");
  const md = [
    `# ผลเทสต์ 2 หน้าต่าง (เฉพาะคลิกขวาเดิน และพุ่ง) · ${new Date().toLocaleString("th-TH")}`,
    "",
    `หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ${W}×${H} · ภาพ ${ART === "0" ? "ชั่วคราว (?art=0)" : "จริง"} · Chrome headless (ไม่ใช่เครื่องเจ้าของ) · WebGL: ${gpu}`,
    "",
    "| ข้อ | ตรวจ | ผล | รายละเอียด |",
    "|---|---|---|---|",
    ...results.map((r) => `| ${r.no} | ${r.name} | ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} | ${r.detail} |`),
    "",
    errors.length ? `ข้อผิดพลาดในหน้าเว็บ ${errors.length} รายการ:\n${errors.slice(0, 10).map((e) => `- ${e}`).join("\n")}` : "ไม่มีข้อผิดพลาดในหน้าเว็บ",
    "",
    `ภาพหน้าจอ: ${OUT}`,
  ].join("\n");
  fs.writeFileSync(path.join(OUT, "results.md"), md);
  fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ client: CLIENT, gamePort: GAME_PORT, size: [W, H], only: ONLY, results, errors }, null, 2));
  console.log(`\n${md}\n`);
  return results.every((r) => r.pass) && errors.length === 0 ? 0 : 1;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const chrome = findChrome();
  if (!chrome) {
    console.error("ไม่พบ Chrome ในเครื่อง ใส่ --chrome <path> หรือ CHROME_PATH");
    return 2;
  }
  const clientUp = await fetch(CLIENT).then((r) => r.ok).catch(() => false);
  const serverUp = await portOpen(GAME_PORT);
  if (!clientUp || !serverUp) {
    console.error(`ต้องรันเซิร์ฟเวอร์ก่อน: หน้าเว็บ ${CLIENT} ${clientUp ? "พร้อม" : "ไม่ตอบ"} · เกม พอร์ต ${GAME_PORT} ${serverUp ? "พร้อม" : "ไม่ตอบ"}`);
    console.error("  npm run dev:server   แล้ว   npm run dev:client   (ดูหัวไฟล์นี้)");
    return 2;
  }
  log(`Chrome: ${chrome}`);
  log(`หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ขนาด ${W}×${H} · ผลอยู่ที่ ${OUT}`);

  const [portA, portB] = await debugPorts();
  log(`พอร์ต DevTools ของ Chrome: ก ${portA} · ข ${portB}`);
  const A = await launch("a", portA, chrome);
  const B = await launch("b", portB, chrome);
  const browsers = [A, B];
  const a = A.page;
  const b = B.page;
  const explore = {};
  try {
    // ---------- 1. เข้าแล้วเห็นกัน ----------
    const navAt = Date.now();
    await a.send("Page.navigate", { url: gameUrl("e2e-a", NAMES.a) });
    await b.send("Page.navigate", { url: gameUrl("e2e-b", NAMES.b) });
    // (รอบ 19) รอหน้าเว็บโหลดเสร็จก่อน (สูงสุด --boot-timeout 120 วินาที) แล้วค่อยนับ 30 วินาทีของการเข้าห้อง
    // ไม่ผ่านตรงนี้ = หน้าโหลดไม่เสร็จ ไม่ใช่การเข้าห้องค้าง
    try {
      await Promise.all([waitBoot(a, "ก", navAt), waitBoot(b, "ข", navAt)]);
    } catch (err) {
      await a.shot("01-boot-fail");
      await b.shot("01-boot-fail");
      record(1, "2 คนเข้าแล้วเห็นกัน", false, `หน้าเว็บโหลดไม่เสร็จ: ${err.message}`);
      throw err;
    }
    const ready = async (p) => {
      let last = "ยังไม่มี __upclass";
      try {
        return await waitFor(`${p.label} เข้าห้อง`, async () => {
          const v = await p.view();
          if (v) last = `สถานะ ${v.status} · ผู้เล่นในห้อง ${v.players.length} · ตัวเรา ${me(v) ? "มี" : "ไม่มี"}`;
          if (!(v?.status === "connected" && me(v)?.drawn)) return undefined;
          // หน้าตั้งชื่อ (G1.2) ต้องปิดก่อน ระหว่างนั้นหน้าคลุมเกม กดอะไรไม่ได้
          const phase = await p.eval("globalThis.__upclass?.naming?.()?.flow.phase ?? 'hidden'").catch(() => "hidden");
          if (phase !== "hidden" && phase !== "done") { last = `หน้าตั้งชื่อยังเปิด (${phase})`; return undefined; }
          return v;
        }, 30_000);
      } catch (err) {
        const url = await p.eval("location.href").catch(() => "?");
        throw new Error(`${err.message} หลังหน้าโหลดเสร็จ (${last} · ${url} · โหลดหน้า ${p.navigations.join(" / ")} · ข้อผิดพลาดในหน้า: ${p.errors.slice(0, 3).join(" | ") || "ไม่มี"})`);
      }
    };
    await ready(a);
    await ready(b);
    await sweepOnSlot1(a);
    let seen = await waitFor("เห็นกัน", async () => {
      const va = await a.view();
      const vb = await b.view();
      const bInA = byName(va, NAMES.b).find((p) => p.drawn);
      const aInB = byName(vb, NAMES.a).find((p) => p.drawn);
      return bInA && aInB ? { va, vb, bInA, aInB } : undefined;
    }, 15_000).catch(() => undefined);
    await a.shot("01-joined");
    await b.shot("01-joined");
    record(1, "2 คนเข้าแล้วเห็นกัน", !!seen, seen
      ? `ก เห็น ${NAMES.b} ที่ (${seen.bInA.drawn.x.toFixed(0)}, ${seen.bInA.drawn.y.toFixed(0)}) · ข เห็น ${NAMES.a} · ผู้เล่นในห้อง ${seen.va.players.length} คน`
      : "ไม่เห็นกันภายใน 15 วินาที");

    // (ลูกทีม ง) --only controls: ตรวจเฉพาะคลิกขวาเดิน และพุ่ง
    if (ONLY === "controls") {
      await controlsChecks(a, b);
      await dashFxChecks(a, b);
      return await finishOnly(a, b);
    }
    // (ลูกทีม ง 14 ธ.ค.) --only marker: ตรวจเฉพาะแสงจุดคลิกเดิน V96.4
    if (ONLY === "marker") {
      await walkMarkerCheck(a, b);
      return await finishOnly(a, b);
    }
    // (ลูกทีม ง 14 ธ.ค.) --only skill: ตรวจเฉพาะสกิล Q ล็อกมอนที่ใกล้ตัวที่สุด
    if (ONLY === "skill") {
      await skillLockCheck(a, b);
      return await finishOnly(a, b);
    }
    // (ลูกทีม ง 14 ธ.ค. เฟส 2) --only hotbar: ตรวจเฉพาะแถบลัด 1–8
    if (ONLY === "hotbar") {
      await hotbarCheck(a, b, ready);
      return await finishOnly(a, b);
    }
    // (แชมป์ G3.6) --only revive: ตรวจเฉพาะแผงฟื้นอัตโนมัติแบบ C
    if (ONLY === "mapwalk") {
      await mapWalkCheck(a, b);
      return await finishOnly(a, b);
    }
    if (ONLY === "revive") {
      await reviveCardCheck(a, b);
      return await finishOnly(a, b);
    }
    // (ลูกทีม ง รอบ 11) --only dash: ตรวจเฉพาะภาพท่าพุ่ง V82 (เซิร์ฟเวอร์เริ่มในเมือง = ตรวจหน้ากิลด์)
    if (ONLY === "dash") {
      await dashFxChecks(a, b);
      return await finishOnly(a, b);
    }

    // ---------- 2. คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน ----------
    {
      const before = byName(await b.view(), NAMES.a)[0]?.drawn;
      const startA = me(await a.view())?.drawn;
      let moved;
      for (const code of ["KeyD", "KeyA", "KeyS", "KeyW"]) {
        await a.hold([code], 700);
        const now = me(await a.view())?.drawn;
        if (startA && now && dist(now, startA) > 60) {
          moved = { code, now };
          break;
        }
      }
      await sleep(500); // ให้สถานะไปถึงอีกหน้าต่างและเลื่อนนุ่มจนถึงที่
      const va = await a.view();
      const after = byName(await b.view(), NAMES.a)[0]?.drawn;
      const serverA = me(va);
      await b.shot("02-walk");
      const shift = before && after ? dist(before, after) : 0;
      const gap = after && serverA ? dist(after, serverA) : Infinity;
      record(2, "คน 1 เดิน คน 2 เห็นตำแหน่งเปลี่ยน", !!moved && shift > 40 && gap < 60,
        moved
          ? `ก กด ${moved.code.slice(3)} · ข เห็น ก ขยับ ${shift.toFixed(0)} px · ห่างจากตำแหน่งที่เซิร์ฟเวอร์ยืนยัน ${gap.toFixed(1)} px`
          : "ก เดินไม่ออกทั้ง 4 ทิศ");
    }

    // ---------- 7. กล้อง ----------
    {
      await sleep(800); // ยืนนิ่งให้กล้องตามทันก่อนวัด
      const probes = { a: await a.eval("__upclass.cameraProbe()"), b: await b.eval("__upclass.cameraProbe()") };
      const problems = [];
      for (const [who, p] of Object.entries(probes)) {
        const tag = who === "a" ? "ก" : "ข";
        // กล้อง V80 (รอบ 9 ลูกทีม ก): สเกล = 0.805 × ระดับ/100 (เริ่ม 100% = 0.805) · เห็นโลก = หน้าต่าง / สเกล · ขอบที่บีบเป็นขอบที่เห็น
        const wantZoom = (0.805 * (p.zoomLevel ?? 100)) / 100;
        if (Math.abs(p.zoom - wantZoom) > 1e-9) problems.push(`${tag} ซูม ${p.zoom} (ควร ${wantZoom})`);
        if (Math.abs(p.view.width - W / p.zoom) > 0.5 || Math.abs(p.view.height - H / p.zoom) > 0.5) problems.push(`${tag} เห็นโลก ${p.view.width}×${p.view.height} ไม่เท่าหน้าต่าง/ซูม ${(W / p.zoom).toFixed(1)}×${(H / p.zoom).toFixed(1)}`);
        if (p.canvasCss.width !== W || p.canvasCss.height !== H) problems.push(`${tag} ผืนเกม ${p.canvasCss.width}×${p.canvasCss.height}`);
        if (!p.centerOffset || Math.hypot(p.centerOffset.x, p.centerOffset.y) > 2) problems.push(`${tag} กล้องไม่อยู่กลางตัว (${JSON.stringify(p.centerOffset)})`);
        if (Math.abs(p.clampTopLeft.x) > 0.01 || Math.abs(p.clampTopLeft.y) > 0.01) problems.push(`${tag} มุมซ้ายบนบีบไป ${JSON.stringify(p.clampTopLeft)}`);
        if (Math.abs(p.clampBottomRight.x - p.expectBottomRight.x) > 0.01 || Math.abs(p.clampBottomRight.y - p.expectBottomRight.y) > 0.01) problems.push(`${tag} มุมขวาล่างบีบไป ${JSON.stringify(p.clampBottomRight)} (ควร ${JSON.stringify(p.expectBottomRight)})`);
      }
      const p = probes.a;
      record(7, "กล้อง V80 (100% = 0.805) ตามตัว หยุดที่ขอบแมพ", problems.length === 0,
        problems.length
          ? problems.join(" · ")
          : `ซูม ${p.zoom} (${p.zoomLevel ?? 100}%) · เห็นโลก ${p.view.width.toFixed(1)}×${p.view.height.toFixed(1)} = หน้าต่าง/ซูม · กลางจอตรงตัวเรา · แมพ ${p.map.width}×${p.map.height} ขอบที่เห็นเลื่อนได้ x 0–${p.clampBottomRight.x} y 0–${p.clampBottomRight.y}`);
      explore.camera = probes;
    }

    // ---------- 8. เดินสำรวจ: จุดเกิด → สะพานกลาง (8b รีโหลดบนสะพาน) → ฝั่งตะวันออก → สะพาน → จุดเกิด ----------
    {
      const spawn = snap(MEADOW_01.spawn);
      const landmark = MEADOW_01.landmarks.find((l) => l.id === "bridge");
      const bridge = snap(landmark); // (4500, 2304) → กลางช่อง 16 px ที่ใกล้สุด ยังอยู่บนพื้นสะพาน
      const east = snap({ x: landmark.x + 400, y: landmark.y });
      // พื้นสะพานกลางที่เดินได้ (ระหว่างราวสองข้าง) ตัวเลขเดียวกับ packages/client/test/prediction.test.ts
      const DECK = { x0: 4320, x1: 4680, y0: 2226, y1: 2382 };
      const onDeck = (p) => p.x >= DECK.x0 && p.x <= DECK.x1 && p.y >= DECK.y0 && p.y <= DECK.y1;
      const legs = [
        { name: "สะพานกลาง", to: bridge, shot: "08-bridge", deck: true, reload: true },
        { name: "ฝั่งตะวันออก", to: east, shot: "09-east" },
        { name: "สะพานกลาง (ขากลับ)", to: bridge, deck: true },
        { name: "จุดเกิด", to: spawn, shot: "10-back" },
      ];
      // ปล่อยปุ่มเมื่อห่างเป้า 10 px แต่ตัวไถลต่ออีกเล็กน้อย (รอบส่งคำสั่ง + 1 จังหวะเซิร์ฟเวอร์) จึงยอมให้หยุดห่างได้ถึง 40 px
      const ARRIVE = 40;
      // เริ่มที่จุดเกิด (ข้อ 2 ขยับไปนิดหน่อย)
      await walkTo(a, spawn, 24, 15_000);
      await sleep(600);
      await a.shot("07-spawn");
      await b.shot("07-spawn");
      await a.eval("__upclass.resetFrames()");
      await b.eval("__upclass.resetFrames()");
      const memory = { a: [], b: [] };
      const mapArt = [];
      let lastSample = 0;
      let crossedEast = false;
      let crossedBack = false;
      const riverX = 4_540;
      const walkStart = Date.now();
      let reloadMs = 0;
      const stops = [];
      const segments = [];
      let planned = 0;
      const startTracks = async () => {
        await trackStart(a, NAMES.a);
        await trackStart(b, NAMES.a);
      };
      const stopTracks = async () => segments.push({ a: await trackStop(a), b: await trackStop(b) });
      await startTracks();
      for (const leg of legs) {
        const from = await predicted(a);
        const route = findRoute(GRID, from, leg.to);
        planned += route ? routeLength(route) : 0;
        const reached = await walkTo(a, leg.to, 10, 40_000, async (pos) => {
          if (pos.x > riverX + 60) crossedEast = true;
          if (crossedEast && pos.x < riverX - 60) crossedBack = true;
          if (Date.now() - lastSample < 250) return;
          lastSample = Date.now();
          const [sa, sb, art] = await Promise.all([
            a.eval("__upclass.stats().jsHeapMB").catch(() => undefined),
            b.eval("__upclass.stats().jsHeapMB").catch(() => undefined),
            a.eval("globalThis.__upclassMapArt?.() ?? null").catch(() => null),
          ]);
          if (sa !== undefined) memory.a.push(sa);
          if (sb !== undefined) memory.b.push(sb);
          if (art) mapArt.push(art);
        });
        // ยืนนิ่งให้สถานะถึงอีกหน้าต่างและเลื่อนจนถึงที่ แล้วเทียบกับตำแหน่งที่เซิร์ฟเวอร์ยืนยัน
        await sleep(700);
        const va = await a.view();
        const vb = await b.view();
        const server = me(va);
        const seen = byName(vb, NAMES.a)[0];
        const walked = walkText(lastWalk);
        const stop = {
          name: leg.name,
          reached,
          walked,
          at: server ? { x: Math.round(server.x), y: Math.round(server.y) } : undefined,
          toGoal: server ? dist(server, leg.to) : Infinity,
          onDeck: leg.deck ? !!server && onDeck(server) : undefined,
          drawnGap: seen?.drawn && server ? dist(seen.drawn, server) : Infinity,
          stateGap: seen && server ? dist(seen, server) : Infinity,
        };
        stops.push(stop);
        log(`เดินถึง ${leg.name}: ${reached ? "ถึง" : "ไม่ถึง"} · เซิร์ฟเวอร์ (${stop.at?.x}, ${stop.at?.y}) ห่างเป้า ${stop.toGoal.toFixed(0)} px${leg.deck ? ` · บนพื้นสะพาน ${stop.onDeck ? "ใช่" : "ไม่"}` : ""} · ข เห็นห่างจากเซิร์ฟเวอร์ ${stop.drawnGap.toFixed(1)} px · เดิน: ${walked}`);
        if (leg.shot) {
          await a.shot(leg.shot);
          if (leg.shot === "08-bridge") await b.shot(leg.shot);
        }

        // ---------- 8b. คน 1 รีโหลดขณะยืนบนสะพาน ----------
        if (leg.reload) {
          await stopTracks();
          const t0 = Date.now();
          const s0 = me(await a.view());
          await a.send("Page.reload", { ignoreCache: false });
          await sleep(500);
          await ready(a);
          // 2 วินาที: ข เห็น ก ไม่เกิน 1 ตัว (ไม่นับตัวผีรอบอื่น เพราะนับตามชื่อรอบนี้) และ ก เห็นตัวเองตัวเดียว
          let maxInB = 0;
          let maxSelf = 0;
          for (let i = 0; i < 10; i++) {
            const va1 = await a.view();
            const vb1 = await b.view();
            maxInB = Math.max(maxInB, byName(vb1, NAMES.a).length);
            maxSelf = Math.max(maxSelf, (va1?.players ?? []).filter((p) => p.id === s0?.id).length);
            await sleep(200);
          }
          const s1 = me(await a.view());
          const seen1 = byName(await b.view(), NAMES.a)[0];
          await a.shot("08b-reload-bridge");
          await b.shot("08b-reload-bridge");
          const same = !!s0 && !!s1 && s1.id === s0.id && s1.level === s0.level && s1.exp === s0.exp;
          const free = !!s1 && isFree(s1);
          const gap = s1 && seen1?.drawn ? dist(seen1.drawn, s1) : Infinity;
          const moved = s0 && s1 ? dist(s0, s1) : Infinity;
          explore.reloadOnBridge = { before: s0 && { x: s0.x, y: s0.y }, after: s1 && { x: s1.x, y: s1.y }, moved, free, onDeck: !!s1 && onDeck(s1), gap, maxInB, maxSelf, same };
          reloadMs = Date.now() - t0;
          record("8b", "คน 1 รีโหลดบนสะพาน กลับมาตัวเดิม อยู่ที่ว่าง คน 2 เห็นตรงกัน", same && free && gap <= 3 && maxInB === 1 && maxSelf === 1,
            `ตัวเดิม ${same ? "ใช่" : "ไม่ใช่"} · ก่อน (${s0?.x.toFixed(0)}, ${s0?.y.toFixed(0)}) หลัง (${s1?.x.toFixed(0)}, ${s1?.y.toFixed(0)}) ห่าง ${moved.toFixed(0)} px · ที่ว่าง ${free ? "ใช่" : "ไม่"} · ยังบนพื้นสะพาน ${explore.reloadOnBridge.onDeck ? "ใช่" : "ไม่"} · ข เห็นห่างจากเซิร์ฟเวอร์ ${gap.toFixed(1)} px · ข เห็น ก มากสุด ${maxInB} ตัว · ก เห็นตัวเองมากสุด ${maxSelf} ตัว · รีโหลดจนกลับมา ${(reloadMs / 1000).toFixed(1)} วินาที`);
          await startTracks();
        }
      }
      await stopTracks();
      const walkMs = Date.now() - walkStart - reloadMs;
      const frames = { a: await a.eval("__upclass.stats().frames"), b: await b.eval("__upclass.stats().frames") };
      const path = comparePaths(segments);
      fs.writeFileSync(path_join(OUT, "tracks.json"), JSON.stringify(segments));
      // หลังเดินจบ สั่งเก็บขยะแล้ววัดอีกครั้ง: ค่าที่เหลือคือของที่ยังใช้อยู่จริง (ค่าระหว่างเดินรวมขยะที่ยังไม่ได้เก็บ)
      const afterGc = {};
      for (const [who, page] of [["a", a], ["b", b]]) {
        await page.send("HeapProfiler.collectGarbage").catch(() => undefined);
        afterGc[who] = await page.eval("__upclass.stats().jsHeapMB").catch(() => undefined);
      }
      const mem = (list) => (list.length ? { first: list[0], min: Math.min(...list), max: Math.max(...list), last: list[list.length - 1], samples: list.length } : undefined);
      const art = mapArt.length
        ? {
            decodedMBMax: Math.max(...mapArt.map((m) => m.decodedMB)),
            decodedMBLast: mapArt[mapArt.length - 1].decodedMB,
            tilesPendingMax: Math.max(...mapArt.map((m) => m.tilesPending)),
            tilesFallbackMax: Math.max(...mapArt.map((m) => m.tilesFallback)),
            loads: mapArt[mapArt.length - 1].loads,
            releases: mapArt[mapArt.length - 1].releases,
            failures: mapArt[mapArt.length - 1].failures,
            samples: mapArt.length,
          }
        : undefined;
      explore.walk = { stops, walkMs, plannedPx: Math.round(planned), frames, memory: { a: mem(memory.a), b: mem(memory.b), afterGc }, mapArt: art, path, crossedEast, crossedBack };
      const allReached = stops.every((x) => x.reached && x.toGoal <= ARRIVE && x.onDeck !== false);
      const inSync = stops.every((x) => x.drawnGap <= 3 && x.stateGap <= 1);
      // ตลอดทาง: ทุกค่าที่ ข ได้ ต้องเป็นค่าที่เซิร์ฟเวอร์ส่งให้ ก (ตรงกัน หรืออยู่บนเส้นทางช่วงที่หน้าต่าง ก ค้างจนไม่ได้บันทึก) ไม่มีค่าแปลกปลอมเลย
      // ได้รับห่างกันไม่เกิน 100 ms (p95) · ที่ ข วาดอยู่บนเส้นทางนั้น (p95 ≤ 3 px) · เซิร์ฟเวอร์ไม่เคยวาง ก ทับของกีดขวาง
      const alongPath = path.bValues > 0 && path.mismatched.length === 0 && (path.dtMs.p95Abs ?? Infinity) <= 100 && (path.onPathPx.p95 ?? Infinity) <= 3 && path.serverBlocked === 0;
      record(8, "เดินจากจุดเกิดข้ามสะพานกลางไปตะวันออกแล้วกลับ คน 2 เห็นตรงเซิร์ฟเวอร์ตลอดทาง", allReached && inSync && alongPath && crossedEast && crossedBack,
        `${stops.map((x) => `${x.name} ${x.reached && x.toGoal <= ARRIVE ? "ถึง" : "ไม่ถึง"} (ห่างเป้า ${x.toGoal.toFixed(0)} px${x.onDeck === undefined ? "" : x.onDeck ? " บนสะพาน" : " ไม่อยู่บนสะพาน"} · ข ห่าง ${x.drawnGap.toFixed(1)} px${x.reached ? "" : ` · ${x.walked}`})`).join(" · ")} · ข้ามน้ำไป ${crossedEast ? "ใช่" : "ไม่"} กลับ ${crossedBack ? "ใช่" : "ไม่"}` +
          ` · ตลอดทาง: ตำแหน่งที่ ข ได้ ${path.bValues} ค่า ตรงกับที่เซิร์ฟเวอร์ส่งให้ ก ${path.matched} · อยู่บนเส้นทางช่วงที่ ก ค้าง ${path.betweenFrames} · ไปถึงได้ช่วงที่ ก ค้างตรงทางเลี้ยว ${path.aroundStall} · ไม่ตรง ${path.mismatched.length} · ได้รับห่างกัน p95 ${path.dtMs.p95Abs?.toFixed(0)} ms · ที่ ข วาดห่างเส้นทางเซิร์ฟเวอร์ p95 ${path.onPathPx.p95?.toFixed(1)} px มากสุด ${path.onPathPx.max?.toFixed(1)} px · จุดเซิร์ฟเวอร์ทับของกีดขวาง ${path.serverBlocked}/${path.serverPoints}` +
          ` · เดิน ${(walkMs / 1000).toFixed(1)} วินาที (ไม่รวมรีโหลด) ทาง ${Math.round(planned)} px`);
    }

    // ---------- 9. แผนที่ใหญ่ (M เปิด · Esc ปิด) ----------
    {
      await a.key("KeyM", 80);
      const opened = await waitFor("แผนที่เปิด", async () => {
        const r = await a.eval("__upclass.worldMap.read()");
        return r?.open && r.others >= 1 && r.self ? r : undefined;
      }, 3_000).catch(() => undefined);
      await sleep(400); // ให้ภาพแผนที่โหลดเสร็จก่อนถ่าย
      await a.shot("11-map");
      const self = me(await a.view());
      const read = opened ?? (await a.eval("__upclass.worldMap.read()"));
      const expect = self ? { left: (self.x / MEADOW_01.width) * 100, top: (self.y / MEADOW_01.height) * 100 } : undefined;
      const selfOff = read?.self && expect ? Math.hypot(read.self.left - expect.left, read.self.top - expect.top) : Infinity;
      await a.key("Escape", 80);
      const closed = await waitFor("แผนที่ปิด", async () => ((await a.eval("__upclass.worldMap.read()"))?.open === false ? true : undefined), 3_000).catch(() => false);
      // Esc ที่ keyup หาย (13 ธ.ค.): ปุ่ม ESC ของ Phaser ค้างสถานะ "กดอยู่" แล้ว Esc ครั้งถัดไปต้องยังปิดแผนที่ได้
      await a.keyEvent("keyDown", "Escape");
      await sleep(200);
      await a.key("KeyM", 80);
      const reopened = await waitFor("แผนที่เปิดอีกครั้ง", async () => ((await a.eval("__upclass.worldMap.read()"))?.open ? true : undefined), 3_000).catch(() => false);
      await a.key("Escape", 80);
      const stuckClosed = reopened && (await waitFor("แผนที่ปิดตอน Esc ค้าง", async () => ((await a.eval("__upclass.worldMap.read()"))?.open === false ? true : undefined), 3_000).catch(() => false));
      if (!stuckClosed) await a.eval("__upclass.worldMap.close?.()");
      const ratio = read?.size ? read.size.width / read.size.height : 0;
      // (แชมป์ 18 ธ.ค.) ชื่อบนแผนที่ = จุดสำคัญ + ทางออกที่ไม่ตรงกับจุดสำคัญ (worldMapMarkers) · Codex G9.29–G9.47 เพิ่มทางออก
      // ถ้ำผลึก ป่าโพรงไม้ ฯลฯ ที่ไม่มีจุดสำคัญคู่ ทุ่งจึงมี 14 ชื่อจากจุดสำคัญ 11 · นับแบบเดิมจึงตกทุกรอบตั้งแต่ 17 ธ.ค.
      const landmarks = worldMapMarkers(MEADOW_01).length;
      // ยืนใกล้จุดสำคัญ (เช่นจุดเกิด "ลานใบอ่อน"): ป้ายนั้นต้องหลบลูกศรตัวเรา (12 ธ.ค. รอบ 2)
      const nearLabel = self ? MEADOW_01.landmarks.find((l) => Math.hypot(l.x - self.x, l.y - self.y) < 150) : undefined;
      const dodgeOk = !nearLabel || (read?.dodged ?? []).includes(nearLabel.name);
      // ทางออกตามผังจริง: จุดเชื่อมที่มีปลายทาง (ประตูเมือง) ไม่มีป้าย "ยังไม่เปิด" · ที่ไม่มีปลายทาง (ถ้ำ) ยังมีป้าย
      const exitMarks = worldMapMarkers(MEADOW_01).filter((m) => m.exit);
      const wantOpen = exitMarks.filter((m) => m.exit.open).map((m) => m.name).sort();
      const wantClosed = exitMarks.filter((m) => !m.exit.open).map((m) => m.name).sort();
      const gotClosed = [...(read?.closedExits ?? [])].sort();
      const gotOpen = (read?.exits ?? []).filter((n) => !gotClosed.includes(n)).sort();
      const exitsOk = JSON.stringify(gotOpen) === JSON.stringify(wantOpen) && JSON.stringify(gotClosed) === JSON.stringify(wantClosed);
      const ok = !!opened && read.labels.length === landmarks && read.exits.length === exitMarks.length && exitsOk && read.others >= 1 && selfOff < 0.6 && Math.abs(ratio - 16 / 9) < 0.02 && closed && stuckClosed && dodgeOk;
      explore.map = { read, selfOff, closed, stuckClosed };
      record(9, "แผนที่ใหญ่ M: ทั้งแมพ จุดสำคัญ ทางออกเปิด/ยังไม่เปิดตามผัง ตัวเรา ผู้เล่นอื่น · Esc ปิด", ok,
        read
          ? `เปิด ${opened ? "ได้" : "ไม่ได้"} · ขนาด ${read.size.width}×${read.size.height} (16:9 ${Math.abs(ratio - 16 / 9) < 0.02 ? "ใช่" : "ไม่"}) · ชื่อ ${read.labels.length}/${landmarks} · ทางออกเปิด ${gotOpen.join(", ") || "-"} (ผัง ${wantOpen.join(", ") || "-"}) · ยังไม่เปิด ${gotClosed.join(", ") || "-"} (ผัง ${wantClosed.join(", ") || "-"}) · ผู้เล่นอื่น ${read.others} · ลูกศรตัวเราคลาด ${selfOff.toFixed(2)}% · ยืนใกล้ป้าย ${nearLabel?.name ?? "-"} · ป้ายที่หลบ ${JSON.stringify(read.dodged ?? [])} · Esc ปิด ${closed ? "ได้" : "ไม่ได้"} · Esc ตอนปุ่มค้าง (keyup หาย) ปิด ${stuckClosed ? "ได้" : "ไม่ได้"}`
          : "อ่านแผนที่ไม่ได้");
    }

    // ---------- 10–13. คลิกขวาเดิน และพุ่ง (ลูกทีม ง) · 15. ภาพท่าพุ่ง V82 ----------
    await controlsChecks(a, b);
    await dashFxChecks(a, b);
    // ---------- 17. แสงจุดคลิกเดิน V96.4 (ลูกทีม ง 14 ธ.ค.) ----------
    await walkMarkerCheck(a, b);

    // ---------- 3–5. ตี ฆ่า เก็บของ ----------
    await a.eval("__upclass.resetFrames()");
    await b.eval("__upclass.resetFrames()");
    const start = me(await a.view());
    const startExp = { level: start.level, exp: start.exp };
    const bagCount = (v) => (v?.bag ?? []).reduce((n, s) => n + s.qty, 0);
    const bag0 = bagCount(await a.view());
    let firstHit; // { actionId, hitIndex, targetId, damage }
    let killed; // { targetId, exp } ตัวล่าสุดที่ยังรอเก็บของ
    let expAfterKill; // EXP หลังฆ่าตัวแรก
    let picked; // { itemTypeId, qty }
    let bSawHit = false;
    const pickTries = [];
    let kills = 0;
    await skillLockCheck(a, b);
    // ---------- 18. แถบลัด 1–8 (ลูกทีม ง เฟส 2) ----------
    await hotbarCheck(a, b, ready);
    const huntEnd = Date.now() + HUNT_MS;
    let target;
    while (Date.now() < huntEnd && !(firstHit && expAfterKill && picked)) {
      const v = await a.view();
      const self = me(v);
      if (!self?.drawn) {
        await sleep(300);
        continue;
      }
      if (self.hp <= 0 || v.pose.kind !== "alive") {
        await sleep(400);
        continue;
      }
      // ของตกของเรา: เดินไปเก็บก่อน
      if (killed && !picked) {
        const mine = v.drops
          .filter((d) => !d.owner || d.owner === self.id)
          .sort((p, q) => dist(p, self.drawn) - dist(q, self.drawn))[0];
        if (mine) {
          const answered = await a.eval("__upclass.pickups.length");
          const before = bagCount(v);
          const reached = await walkTo(a, mine, 24, 8_000);
          const answers = await waitFor("คำตอบการเก็บของ", async () => {
            const list = await a.eval(`__upclass.pickups.slice(${answered})`);
            return list.length ? list : undefined;
          }, 3_000).catch(() => undefined);
          const after = bagCount(await a.view());
          const note = `${mine.itemTypeId} ×${mine.qty} · เดินถึง ${reached ? "ใช่" : "ไม่"} · เดินเก็บอัตโนมัติ · เซิร์ฟเวอร์ตอบ ${answers ? answers.map((r) => (r.ok ? "สำเร็จ" : r.reason)).join(",") : "ไม่ตอบ"} · กระเป๋า ${before}→${after}`;
          pickTries.push(note);
          log(`เก็บของ: ${note}`);
          if (after > before) {
            picked = { itemTypeId: mine.itemTypeId, qty: after - before };
            await a.shot("05-pickup");
          } else if (pickTries.length >= 6) {
            killed = undefined; // ลองชิ้นนี้หลายครั้งไม่ได้ ล่าตัวใหม่
          }
          continue;
        }
      }
      if (killed && !picked && !v.drops.some((d) => !d.owner || d.owner === self.id)) {
        // ไม่มีของตก (ตามโอกาสดรอป) ล่าตัวต่อไป
        log("ฆ่าแล้วไม่มีของตกของเรา ล่าตัวต่อไป");
        killed = undefined;
      }
      // เลือกสไลม์ที่ยังอยู่ ใกล้สุด
      const alive = v.monsters.filter((m) => m.mode !== "dead" && m.hp > 0 && m.drawn);
      if (!target || !alive.find((m) => m.key === target)) {
        target = alive.sort((p, q) => dist(p.drawn, self.drawn) - dist(q.drawn, self.drawn))[0]?.key;
        if (!target) {
          await sleep(500);
          continue;
        }
      }
      const m = alive.find((x) => x.key === target);
      if (dist(m.drawn, self.drawn) > 85) {
        await walkTo(a, m.drawn, 70, 6_000);
        continue;
      }
      const hitsBefore = await a.eval("__upclass.hits.length");
      await a.move(m.screen.x, m.screen.y - 12);
      await a.key("Digit1", 40);
      for (let i = 0; i < 4; i++) {
        await a.click(m.screen.x, m.screen.y - 12);
        await sleep(220);
      }
      const hits = await a.eval(`__upclass.hits.slice(${hitsBefore})`);
      const onMonsters = hits.filter((h) => h.targetId && h.damage > 0 && v.monsters.some((x) => x.key === h.targetId));
      if (!firstHit && onMonsters.length > 0) {
        firstHit = onMonsters[0];
        await a.shot("03-hit");
        // คน 2 เห็นการโดนครั้งเดียวกัน (รหัสท่า จังหวะ เป้า เดียวกัน)
        bSawHit = !!(await waitFor("ข เห็นการโดน", () =>
          b.eval(`__upclass.hits.some(h => h.actionId === ${JSON.stringify(firstHit.actionId)} && h.hitIndex === ${firstHit.hitIndex} && h.targetId === ${JSON.stringify(firstHit.targetId)})`), 3_000).catch(() => false));
      }
      const kill = hits.find((h) => h.killed && v.monsters.some((x) => x.key === h.targetId));
      if (kill && !killed) {
        kills++;
        const after = await waitFor("EXP เพิ่ม", async () => {
          const s = me(await a.view());
          return s && (s.level > startExp.level || s.exp > startExp.exp) ? s : undefined;
        }, 4_000).catch(() => undefined);
        killed = { targetId: kill.targetId, exp: after ? { level: after.level, exp: after.exp } : undefined };
        if (!expAfterKill && killed.exp) expAfterKill = killed.exp;
        await sleep(400); // ให้ของตกขึ้นจอ
        await a.shot("04-kill");
        const drops = (await a.view()).drops;
        log(`ฆ่า ${kill.targetId} · EXP ${after ? `Lv.${after.level} ${after.exp}` : "ไม่เพิ่ม"} · ของบนพื้น ${drops.length} ชิ้น (${drops.map((d) => `${d.itemTypeId}×${d.qty}`).join(", ")})`);
      }
    }
    record(3, "ตีสไลม์โดน (มีดาเมจ)", !!firstHit,
      firstHit ? `ดาเมจ ${firstHit.damage}${firstHit.critical ? " (คริ)" : ""} ใส่ ${firstHit.targetId} · HP เหลือ ${firstHit.hpAfter}` : "ไม่มีการโดนจากเซิร์ฟเวอร์");
    record("3b", "คน 2 เห็นการโดนครั้งเดียวกัน", bSawHit, bSawHit ? `รหัสท่า ${firstHit.actionId} จังหวะ ${firstHit.hitIndex}` : "ข ไม่ได้รับผลโดนเดียวกัน");
    record(4, "ฆ่าแล้วได้ EXP", !!expAfterKill,
      expAfterKill ? `Lv.${startExp.level} EXP ${startExp.exp} → Lv.${expAfterKill.level} EXP ${expAfterKill.exp} (ฆ่าทั้งหมด ${kills} ตัว)` : kills ? "ฆ่าได้ แต่ EXP ไม่เพิ่ม" : "ฆ่าไม่สำเร็จในเวลาที่ให้");
    record(5, "ของตกและเก็บได้", !!picked,
      picked
        ? `เก็บ ${picked.itemTypeId} ×${picked.qty} · ของในกระเป๋า ${bag0} → ${bagCount(await a.view())} · ลองเก็บ ${pickTries.length} ครั้ง`
        : `ไม่ได้ของเข้ากระเป๋า · ลองเก็บ ${pickTries.length} ครั้ง${pickTries.length ? `: ${pickTries.slice(-3).join(" / ")}` : ""}`);

    // ---------- วัดความลื่น: ช่วงล่า (มีถ่ายภาพแทรก) และช่วงเงียบ 5 วินาที ----------
    const huntFps = { a: await a.eval("__upclass.stats().frames"), b: await b.eval("__upclass.stats().frames") };
    await a.eval("__upclass.resetFrames()");
    await b.eval("__upclass.resetFrames()");
    await sleep(5_000);
    const quietFps = { a: await a.eval("__upclass.stats().frames"), b: await b.eval("__upclass.stats().frames") };
    const gpu = await a.eval(GPU_NAME);
    const fps = { hunt: huntFps, quiet: quietFps, gpu, gl: GL };

    // ---------- 6. คน 2 รีโหลด กลับมาตัวเดิม ไม่ซ้ำตัว ----------
    {
      const vb0 = await b.view();
      const self0 = me(vb0);
      await b.send("Page.reload", { ignoreCache: false });
      await sleep(500);
      const vb1 = await ready(b);
      // ดูจากหน้าต่าง ก ต่อเนื่อง 3 วินาที: ต้องเห็น ข ไม่เกิน 1 ตัวทุกครั้ง
      let maxInA = 0;
      let maxInB = 0;
      for (let i = 0; i < 15; i++) {
        const va = await a.view();
        const vb = await b.view();
        maxInA = Math.max(maxInA, byName(va, NAMES.b).length, (va?.players ?? []).filter((p) => p.id === self0.id).length);
        maxInB = Math.max(maxInB, (vb?.players ?? []).filter((p) => p.id === self0.id).length);
        await sleep(200);
      }
      const self1 = me(await b.view());
      const inA = byName(await a.view(), NAMES.b);
      await a.shot("06-reload");
      await b.shot("06-reload");
      const same = self1 && self1.id === self0.id && self1.level === self0.level && self1.exp === self0.exp;
      const free = !!self1 && isFree(self1);
      record(6, "คน 2 รีโหลดแล้วกลับเข้ามาไม่ซ้ำตัว อยู่ที่ว่าง", !!same && free && maxInA === 1 && maxInB === 1 && inA.length === 1,
        `ตัวเดิม ${same ? "ใช่" : "ไม่ใช่"} (${self0.id}${vb1 ? "" : ""}) · กลับมาที่ (${self1 ? `${self1.x.toFixed(0)}, ${self1.y.toFixed(0)}` : "?"}) ห่างที่เดิม ${self1 ? dist(self0, self1).toFixed(0) : "?"} px · ที่ว่าง ${free ? "ใช่" : "ไม่"} · ก เห็น ข มากสุด ${maxInA} ตัว · ข เห็นตัวเอง มากสุด ${maxInB} ตัว ใน 3 วินาที`);
    }

    // ---------- สรุป ----------
    const fmtMem = (m) => (m ? `เริ่ม ${m.first} · ต่ำสุด ${m.min} · สูงสุด ${m.max} · จบ ${m.last} (${m.samples} ครั้ง)` : "ไม่มีข้อมูล");
    const fmt = (f) => (f && f.frames ? `${f.avgFps.toFixed(1)} FPS · p95 ${f.p95Ms.toFixed(1)} ms · ช้าสุด ${f.worstMs.toFixed(0)} ms (${f.frames} เฟรม)` : "ไม่มีข้อมูล");
    const errors = [...a.errors.map((e) => `ก: ${e}`), ...b.errors.map((e) => `ข: ${e}`)];
    const lines = [
      `# ผลเทสต์ 2 หน้าต่าง · ${new Date().toLocaleString("th-TH")}`,
      "",
      `หน้าเว็บ ${CLIENT} · เกม พอร์ต ${GAME_PORT} · ${W}×${H} · ภาพ ${ART === "0" ? "ชั่วคราว (?art=0)" : "จริง"} · Chrome headless (ไม่ใช่เครื่องเจ้าของ) · WebGL: ${gpu}`,
      "",
      "| ข้อ | ตรวจ | ผล | รายละเอียด |",
      "|---|---|---|---|",
      ...[...results].sort((p, q) => parseFloat(p.no) - parseFloat(q.no) || String(p.no).localeCompare(String(q.no))).map((r) => `| ${r.no} | ${r.name} | ${r.pass ? "ผ่าน" : "**ไม่ผ่าน**"} | ${r.detail} |`),
      "",
      `ความลื่น (headless ไม่ล็อกตามจอ ใช้ดูเฟรมสะดุด ไม่ใช่ค่าบนเครื่องเจ้าของ):`,
      `- ช่วงล่า 10 วินาทีล่าสุด (มีถ่ายภาพแทรก): ก ${fmt(huntFps.a)} · ข ${fmt(huntFps.b)}`,
      `- ช่วงเงียบ 5 วินาที (สองหน้าต่างยืนเฉย): ก ${fmt(quietFps.a)} · ข ${fmt(quietFps.b)}`,
      ...(explore.walk
        ? [
            `- ช่วงเดินสำรวจ ${(explore.walk.walkMs / 1000).toFixed(1)} วินาที (ข้อ 8, 10 วินาทีล่าสุด, มีถ่ายภาพแทรกตอนหยุด): ก ${fmt(explore.walk.frames.a)} · ข ${fmt(explore.walk.frames.b)}`,
            "",
            `หน่วยความจำ JS (performance.memory.usedJSHeapSize, MB) ระหว่างเดิน: ก ${fmtMem(explore.walk.memory.a)} · ข ${fmtMem(explore.walk.memory.b)}`,
            `หลังเดินจบและสั่งเก็บขยะ: ก ${explore.walk.memory.afterGc.a ?? "?"} MB · ข ${explore.walk.memory.afterGc.b ?? "?"} MB (ค่าระหว่างเดินรวมขยะที่ยังไม่ได้เก็บ)`,
            `(ไม่รวมภาพในการ์ดจอและผืนผ้าใบ canvas ซึ่งอยู่นอก JS heap)`,
            "",
            `ตลอดทาง (บันทึกทุกเฟรมทั้งสองหน้าต่าง · จุดเซิร์ฟเวอร์ ${explore.walk.path.serverPoints} จุด ระยะ ${explore.walk.path.travelledPx} px):`,
            `- ตำแหน่ง ก ที่ ข ได้รับ ${explore.walk.path.bValues} ค่า: ตรงกับที่เซิร์ฟเวอร์ส่งให้ ก ${explore.walk.path.matched} · อยู่บนเส้นทางช่วงที่หน้าต่าง ก ค้าง ${explore.walk.path.betweenFrames} · ไปถึงได้ช่วงที่ ก ค้างตรงทางเลี้ยว ${explore.walk.path.aroundStall} · ไม่ตรง ${explore.walk.path.mismatched.length} · เวลาได้รับ ข − ก: กลาง ${explore.walk.path.dtMs.median?.toFixed(1)} ms · p95 ${explore.walk.path.dtMs.p95Abs?.toFixed(1)} ms · มากสุด ${explore.walk.path.dtMs.maxAbs?.toFixed(1)} ms`,
            `- ที่ ข วาด ก ห่างเส้นทางที่เซิร์ฟเวอร์ส่ง: กลาง ${explore.walk.path.onPathPx.median?.toFixed(2)} px · p95 ${explore.walk.path.onPathPx.p95?.toFixed(2)} px · มากสุด ${explore.walk.path.onPathPx.max?.toFixed(2)} px (${explore.walk.path.onPathPx.samples} เฟรม)`,
            `- ที่ ข วาด ตามหลังตำแหน่งเซิร์ฟเวอร์ล่าสุด: กลาง ${explore.walk.path.behindPx.median?.toFixed(0)} px · p95 ${explore.walk.path.behindPx.p95?.toFixed(0)} px · มากสุด ${explore.walk.path.behindPx.max?.toFixed(0)} px (การเลื่อนนุ่มตามหลังโดยตั้งใจ หยุดแล้วต้องตรง)`,
            `- จุดที่เซิร์ฟเวอร์ส่งให้ ก ทับของกีดขวาง ${explore.walk.path.serverBlocked} · เฟรมที่ ข วาด ก ทับของกีดขวาง ${explore.walk.path.drawnBlocked}`,
            `- หน้าต่าง ก ค้างนานสุดระหว่างเดิน (ไม่มีเฟรม) ${explore.walk.path.stallMs} ms`,
            explore.walk.mapArt
              ? `ภาพแมพ (__upclassMapArt ของ ก ระหว่างเดิน): ถอดภาพแล้วมากสุด ${explore.walk.mapArt.decodedMBMax} MB (จบ ${explore.walk.mapArt.decodedMBLast} MB) · ชิ้นรอโหลดมากสุด ${explore.walk.mapArt.tilesPendingMax} · ชิ้นที่ใช้ภาพสำรองมากสุด ${explore.walk.mapArt.tilesFallbackMax} · โหลด ${explore.walk.mapArt.loads} ปล่อย ${explore.walk.mapArt.releases} พลาด ${explore.walk.mapArt.failures}`
              : "ภาพแมพ: ไม่มี (__upclassMapArt ไม่มีในโหมดนี้)",
          ]
        : []),
      "",
      errors.length ? `ข้อผิดพลาดในหน้าเว็บ ${errors.length} รายการ:\n${errors.slice(0, 10).map((e) => `- ${e}`).join("\n")}` : "ไม่มีข้อผิดพลาดในหน้าเว็บ",
      "",
      `ภาพหน้าจอ: ${OUT}`,
    ];
    const md = lines.join("\n");
    fs.writeFileSync(path.join(OUT, "results.md"), md);
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify({ client: CLIENT, gamePort: GAME_PORT, size: [W, H], results, fps, explore, errors }, null, 2));
    console.log(`\n${md}\n`);
    return results.every((r) => r.pass) ? 0 : 1;
  } finally {
    // ปิด Chrome ให้เรียบร้อย (ไฟล์โปรไฟล์จะได้ลบได้) ไม่ปิดเองภายใน 5 วินาทีค่อยสั่งจบ
    for (const br of browsers) {
      try {
        br.page.ws.send(JSON.stringify({ id: 999_999, method: "Browser.close" }));
      } catch {}
    }
    await Promise.race([Promise.all(browsers.map((br) => br.exited)), sleep(5_000)]);
    for (const br of browsers) if (br.proc.exitCode === null) br.proc.kill();
    if (!flag("keep")) {
      await sleep(500);
      for (const br of browsers) {
        try {
          fs.rmSync(br.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
        } catch (err) {
          log(`ลบโปรไฟล์ชั่วคราวไม่ได้ (${br.profile}): ${err.message}`);
        }
      }
    }
  }
}

main().then(
  (code) => process.exit(code),
  (err) => {
    console.error("เทสต์หยุดกลางทาง:", err?.stack ?? err);
    process.exit(2);
  },
);
