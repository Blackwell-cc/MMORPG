// ป้ายชื่อผู้เล่นไม่ทับกันเมื่อยืนใกล้กัน · เจ้าของไฟล์: ลูกทีม ค (13 ธ.ค. 2026)
// ตัวเราอยู่ที่เดิมเสมอ คนที่อยู่หน้ากว่า (เท้าต่ำกว่าบนจอ) ได้ที่ก่อน คนข้างหลังที่ป้ายชนกันถูกยกขึ้นไปเหนือป้ายที่ชน
// ไม่แตะ DOM ทดสอบด้วย node ได้

export interface PlateBounds { left: number; right: number; top: number; bottom: number }

export interface Plate {
  id: string;
  /** กลางป้ายตามแนวนอน */
  x: number;
  /** ขอบบนของป้ายที่ตำแหน่งปกติ */
  top: number;
  width: number;
  height: number;
  self?: boolean;
  /** ใช้เรียงหน้า-หลัง: ค่ามาก = อยู่หน้า (เท้าต่ำกว่า) */
  depth: number;
}

/** ระยะยกของแต่ละป้าย (0 = ที่เดิม) · gap = ช่องว่างขั้นต่ำระหว่างป้าย */
export function stackPlates(plates: readonly Plate[], gap = 2, fixed: readonly PlateBounds[] = []): Map<string, number> {
  const order = [...plates].sort((a, b) => (a.self === b.self ? b.depth - a.depth || a.id.localeCompare(b.id) : a.self ? -1 : 1));
  const placed: PlateBounds[] = [...fixed];
  const lift = new Map<string, number>();
  for (const p of order) {
    const left = p.x - p.width / 2;
    const right = p.x + p.width / 2;
    let top = p.top;
    // ยกขึ้นจนไม่ชนป้ายที่วางแล้ว (วนซ้ำเพราะยกแล้วอาจไปชนป้ายที่อยู่สูงกว่า)
    for (let moved = true, guard = 0; moved && guard <= placed.length; guard++) {
      moved = false;
      for (const q of placed) {
        if (right <= q.left || left >= q.right) continue;
        if (top + p.height + gap <= q.top || top >= q.bottom + gap) continue;
        top = q.top - gap - p.height;
        moved = true;
      }
    }
    placed.push({ left, right, top, bottom: top + p.height });
    lift.set(p.id, p.top - top);
  }
  return lift;
}
