// ท่าพัก NPC v71 และภาพผู้พูด v72 · เจ้าของไฟล์: ลูกทีม ค (13 ธ.ค. 2026)
// เขียนใหม่เป็น TS ตามสเปกของ Codex (art/final/npc-motion-v71/paint-npc.mjs, art/final/npc-portraits-v72/paint-portrait.mjs)
// ไม่ได้คัดไฟล์ .mjs มาตรง ๆ · ทุกฟังก์ชันในไฟล์นี้ไม่แตะ DOM จึงทดสอบด้วย node ได้

/** ข้อมูลแผ่นท่าพัก 1 แบบจาก public/art/v71/npc/manifest.json */
export interface IdleSheet {
  id: string;
  file: string;
  /** ขนาดช่อง 1 เฟรม (ภาพนิ่ง v70 + ขอบใส ซ้ายขวาข้างละ 10 บน 20) */
  cell: readonly [number, number];
  anchor: readonly [number, number];
  worldWidth: number;
  /** ความสูงทั้งช่องบนโลก (คนที่มองเห็นยังสูง ~125 เพราะช่องมีขอบใส) */
  worldHeight: number;
  columns: number;
  frames: number;
  frameMs: readonly number[];
  durationS: number;
}

/** ขอบใสที่ v71 เพิ่มรอบภาพนิ่ง v70 (พิกเซลต้นฉบับ) */
export const IDLE_PAD = { side: 10, top: 20 } as const;

/** จังหวะเริ่มของแต่ละจุดวาง (0–1) จากพิกัดตั้งต้น ให้คนข้าง ๆ กันไม่ขยับพร้อมกัน · เท่ากับ npcPhase ของ Codex */
export function npcPhase(x: number, y: number): number {
  let n = Math.imul(Math.round(x), 73856093) ^ Math.imul(Math.round(y), 19349663);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

/** เฟรมที่ควรแสดงที่เวลา t (วินาที นับต่อเนื่อง) · เท่ากับ frameAt ของ Codex */
export function idleFrameAt(t: number, s: Pick<IdleSheet, "frames" | "frameMs" | "durationS">, phase = 0): number {
  const ms = s.durationS * 1000;
  if (!(ms > 0)) return 0;
  let local = (((t * 1000 + phase * ms) % ms) + ms) % ms;
  for (let i = 0; i < s.frames; i++) {
    const f = s.frameMs[i] ?? 0;
    if (local < f) return i;
    local -= f;
  }
  return 0;
}

/** กรอบของเฟรมในแผ่น (พิกเซลต้นฉบับ อ่านซ้ายไปขวา บนลงล่าง) */
export function idleFrameRect(s: Pick<IdleSheet, "cell" | "columns">, frame: number): { sx: number; sy: number; sw: number; sh: number } {
  const [w, h] = s.cell;
  return { sx: (frame % s.columns) * w, sy: Math.floor(frame / s.columns) * h, sw: w, sh: h };
}

/** ส่วนของเฟรม 0 ที่เป็นภาพนิ่ง v70 (หักขอบใส) ใช้ทำภาพผู้พูด */
export function stillRect(s: Pick<IdleSheet, "cell">): { sx: number; sy: number; sw: number; sh: number } {
  return { sx: IDLE_PAD.side, sy: IDLE_PAD.top, sw: s.cell[0] - IDLE_PAD.side * 2, sh: s.cell[1] - IDLE_PAD.top };
}

/** ผืนภาพผู้พูด 254 × 292 (แสดง 127 × 146) ตามสเปก v72 */
export const PORTRAIT_CANVAS = { width: 254, height: 292 } as const;

/**
 * วางภาพนิ่ง (หัวถึงเอว) ลงผืนผู้พูด: กว้าง 250 สูง 280 ชิดกลางล่าง (ที่ผืน 254 × 292)
 * ตัดจากบนของภาพนิ่งสูง = กว้างภาพ × 280/250 · เท่ากับ paintPortrait ของ Codex
 */
export function portraitPlacement(stillW: number, canvasW: number = PORTRAIT_CANVAS.width, canvasH: number = PORTRAIT_CANVAS.height): {
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
} {
  const scale = Math.min(canvasW / PORTRAIT_CANVAS.width, canvasH / PORTRAIT_CANVAS.height);
  const dw = 250 * scale;
  const dh = 280 * scale;
  return { sw: stillW, sh: (dh * stillW) / dw, dx: canvasW / 2 - dw / 2, dy: canvasH - dh, dw, dh };
}

export interface ActorSpot {
  sprite: string;
  x: number;
  y: number;
  flip: boolean;
}

/** ระยะที่ถือว่าคนประกอบฉากยืนตรงจุด NPC (ข้อมูล v69 ห่างกันไม่เกิน 4 พิกเซล) */
export const SPEAKER_MATCH = 4;

/**
 * คนในฉากที่ยืนตรงจุดของ NPC ที่เซิร์ฟเวอร์ยืนยันว่ากำลังคุย (ใช้ sprite + flip ของตัวนั้นทำภาพผู้พูด)
 * ไม่ใช้ชื่อหรืออาชีพเดา · ไม่มีใครยืนตรงจุด = ไม่มีภาพ (ไม่ใช้ภาพเจ้าหน้าที่แทนทุกคน)
 */
export function speakerAt(npc: { x: number; y: number }, actors: readonly ActorSpot[]): ActorSpot | undefined {
  let best: ActorSpot | undefined;
  let bestD = SPEAKER_MATCH;
  for (const a of actors) {
    const d = Math.hypot(a.x - npc.x, a.y - npc.y);
    if (d <= bestD) {
      bestD = d;
      best = a;
    }
  }
  return best;
}
