// ตัวเลือกสำหรับดูและวัดผลจากที่อยู่หน้าเว็บ (ใช้ได้ทั้งตอนพัฒนาและไฟล์ที่ build แล้ว ไม่มีผลกับกติกาเกม)
// ?debug=collide   วาดเส้นขอบชนของของกีดขวางทุกชิ้น (คั่นหลายค่าด้วยจุลภาค เช่น ?debug=collide,xxx)
// ?fps=1           กล่องเล็กมุมจอ แสดง FPS เฉลี่ยและเวลาเฟรมช้าสุด 5%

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
