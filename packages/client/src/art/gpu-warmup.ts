// เตรียม shader ของการ์ดจอตอนโหลดเกม · เจ้าของไฟล์: ลูกทีม ก (รอบ 10 · 13 ธ.ค. 2026)
//
// Chrome (Graphite บน D3D11) สร้าง shader ใหม่ครั้งแรกที่เจอการวาด "แบบใหม่" ครั้งละ ~60–250 ms (เครื่องที่ยังไม่มีแคช shader)
// เข้าเมืองครั้งแรกเจอ 2 แบบที่ทุ่งไม่มี (วัดด้วย tools/e2e/town-entry.mjs + trace):
//   1) gradient ใต้ globalAlpha < 1 — ช่องลัดที่จางในเมือง (art-hud.ts drawHotbar) · แถบเลือดคนที่หลุด (world.ts)
//      → การ์ดจอค้าง ~170–240 ms หลังถึงเมือง
//   2) จอเปลี่ยนแมพ: พื้นทึบ + เบลอฉากหลัง + เงาการ์ด (ui/town-panels.ts .tswitch) → ค้าง ~190–250 ms ตอนเหยียบประตู
// ที่นี่วาดแบบเดียวกันครั้งหนึ่งตอนโหลดเกม (ผู้เล่นรออยู่แล้ว) บนของที่มองไม่เห็น ให้ shader พร้อมก่อนถึงเมือง
// หน้าตาเกมไม่เปลี่ยน: แคนวาสไม่ได้แสดง · กล่องจอเปลี่ยนแมพทึบ 1% มุมซ้ายบน 0.5 วินาทีแล้วเอาออก
// ?gpuwarm=0 = ไม่เตรียม (ไว้วัดเทียบ)

/** ผลการเตรียม (อ่านผ่าน __upclassGpuWarm ตอนพัฒนา) */
/** gradientMs = เวลาบนเธรดหลัก · gradientReadyMs = เวลาจนการ์ดจอวาดเสร็จ (ไม่ได้รอบนเธรดหลัก) */
export const gpuWarmStat = { gradientMs: -1, gradientReadyMs: -1, transferShown: false, skipped: "" };

let started = false;

/**
 * เตรียม shader ครั้งเดียวต่อหน้า (เรียกซ้ำได้ ไม่ทำซ้ำ) · พังเองไม่ทำให้เกมพัง
 * ensurePanelStyle = ตัวใส่ CSS ของจอเปลี่ยนแมพ (ui/town-panels.ts · ส่งเข้ามาจากตัวเรียก ไฟล์นี้จึงไม่ต้องโหลดโค้ด UI)
 */
export function warmGpuShaders(ensurePanelStyle?: () => void): void {
  if (started) return;
  started = true;
  if (typeof document === "undefined" || typeof location === "undefined") {
    gpuWarmStat.skipped = "no-dom";
    return;
  }
  if (new URLSearchParams(location.search).get("gpuwarm") === "0") {
    gpuWarmStat.skipped = "off";
    return;
  }
  try {
    warmGradientUnderAlpha();
  } catch (err) {
    console.warn("[gpu-warmup] เตรียม gradient ไม่ได้", err);
  }
  try {
    if (ensurePanelStyle) warmTransferScreen(ensurePanelStyle);
  } catch (err) {
    console.warn("[gpu-warmup] เตรียมจอเปลี่ยนแมพไม่ได้", err);
  }
  if (import.meta.env?.DEV) Object.assign(globalThis, { __upclassGpuWarm: gpuWarmStat });
}

/**
 * รูปนูน (roundRect) เติม gradient เส้นตรงใต้ globalAlpha < 1 บนแคนวาสที่ไม่แสดง
 * createImageBitmap(แคนวาส) ส่งงานวาดไปการ์ดจอทันทีโดยเธรดหลักไม่ต้องรอ (shader ครั้งแรก 200–700 ms ไปค้างที่การ์ดจอระหว่างโหลดแทน)
 * ไม่มี createImageBitmap = อ่านพิกเซล 1 จุด (รอบนเธรดหลัก) · แคนวาสต้องใหญ่พอให้ Chrome ใช้การ์ดจอ: 512 × 512
 */
function warmGradientUnderAlpha(): void {
  const t0 = performance.now();
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 512;
  const c = cv.getContext("2d");
  if (!c) return;
  const g = c.createLinearGradient(0, 8, 0, 72);
  g.addColorStop(0, "#247482");
  g.addColorStop(1, "#201e27");
  c.globalAlpha = 0.45;
  c.beginPath();
  c.roundRect(8, 8, 64, 64, 13);
  c.fillStyle = g;
  c.fill();
  const ms = () => Math.round((performance.now() - t0) * 10) / 10;
  if (typeof createImageBitmap === "function") {
    createImageBitmap(cv).then(
      (bitmap) => {
        bitmap.close();
        gpuWarmStat.gradientReadyMs = ms();
      },
      () => c.getImageData(0, 0, 1, 1),
    );
  } else {
    c.getImageData(0, 0, 1, 1);
  }
  gpuWarmStat.gradientMs = ms();
}

/** กล่องเล็กใช้คลาสจริงของจอเปลี่ยนแมพ (แก้ CSS ที่นั่นแล้วที่นี่ตามเอง) ทึบ 1% แสดง 0.5 วินาที */
function warmTransferScreen(ensurePanelStyle: () => void): void {
  if (!document.body) return;
  ensurePanelStyle();
  const box = document.createElement("div");
  box.className = "tswitch";
  box.setAttribute("aria-hidden", "true");
  box.style.cssText = "position:fixed;inset:auto;left:0;top:0;width:96px;height:96px;opacity:.01;transition:none;pointer-events:none;z-index:2147483647";
  const card = document.createElement("div");
  card.className = "tswitch-card";
  // การ์ดจริงมีภาพพื้นหลัง: ที่นี่ใช้สีทึบแทน เงาจึงมีของให้วาด
  card.style.cssText = "width:64px;background-color:#fff2cf";
  box.append(card);
  document.body.append(box);
  gpuWarmStat.transferShown = true;
  setTimeout(() => box.remove(), 500);
}
