// ตัวเลือกสำหรับดูและวัดผลจากที่อยู่หน้าเว็บ (ใช้ได้ทั้งตอนพัฒนาและไฟล์ที่ build แล้ว ไม่มีผลกับกติกาเกม)
// ?debug=collide   วาดเส้นขอบชนของของกีดขวางทุกชิ้น (คั่นหลายค่าด้วยจุลภาค เช่น ?debug=collide,xxx)
// ?fps=1           กล่องเล็กมุมจอ แสดง FPS เฉลี่ยและเวลาเฟรมช้าสุด 5%
// ?mute=1          เริ่มแบบปิดเสียงเกม (ใช้ตอนทีมทดสอบในเบราว์เซอร์ เจ้าของไม่ต้องได้ยิน · 13 ธ.ค.) ผู้เล่นปกติไม่ใส่ = เสียงเปิดตามเดิม · F7 ยังสลับได้

export interface DebugFlags {
  showColliders: boolean;
  showFps: boolean;
}

export function debugFlags(search: string): DebugFlags {
  const q = new URLSearchParams(search);
  const debug = (q.get("debug") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const fps = (q.get("fps") ?? "").trim().toLowerCase();
  return {
    showColliders: debug.includes("collide"),
    showFps: fps === "1" || fps === "true" || fps === "on",
  };
}

/** ?mute=1 (หรือ true/on) = เริ่มเกมแบบปิดเสียง · ไม่ใส่หรือค่าอื่น = เสียงเปิดตามปกติ */
export function startMuted(search: string): boolean {
  const v = (new URLSearchParams(search).get("mute") ?? "").trim().toLowerCase();
  return v === "1" || v === "true" || v === "on";
}
