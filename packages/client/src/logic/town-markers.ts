// ป้ายลอยในเมือง: เลือกว่าป้ายไหนแสดง (ฟังก์ชันล้วน ทดสอบได้) · เจ้าของไฟล์: ลูกทีม ค (13 ธันวาคม 2026)
//
// manifest ภาพเมือง v69 ของ Codex มีป้าย 11 ป้าย (markers) แต่เซิร์ฟเวอร์มี NPC ที่คุย/เปิดได้แค่ เจ้าหน้าที่กิลด์ กับ กระดาน
// ป้ายที่ขึ้นต้องตรงกับสิ่งที่ทำได้จริงเท่านั้น:
// - talk / interact: เฉพาะจุดที่มี NPC ของเซิร์ฟเวอร์ role talk หรือ board ยืนอยู่ (จับคู่ด้วยจุดเท้า) ชื่อใช้ชื่อ NPC ของเซิร์ฟเวอร์
// - exit: เฉพาะทางออกที่เปิดแล้ว (จุดเชื่อมในผังที่มีปลายทาง) และป้ายอยู่ในวงของจุดเชื่อมนั้น
// คนประกอบฉากอื่น (ช่างตีเหล็ก แม่ค้า ...) ยังไม่มีบทในเซิร์ฟเวอร์ จึงไม่มีป้าย
import type { MapLink } from "@upclass/shared/data/maps.ts";
import type { NpcDef } from "@upclass/shared/data/npcs.ts";
import type { NpcInit } from "../view/renderer.ts";

/** ป้าย 1 ป้ายใน manifest (x, y = จุดเท้าหรือจุดของสิ่งนั้น · offsetY = ป้ายลอยสูงกว่าจุดนั้นเท่านี้) */
export interface MarkerSpec {
  kind: string;
  id: string;
  label: string;
  x: number;
  y: number;
  offsetY: number;
}

export type MarkerKind = "talk" | "interact" | "exit";

/** ป้ายที่จะวาด: (x, y) = กลางป้ายในพิกัดโลก */
export interface ShownMarker {
  kind: MarkerKind;
  label: string;
  x: number;
  y: number;
  /** NPC ของเซิร์ฟเวอร์ที่ป้ายนี้เป็นของ (talk/interact) */
  npcId?: string;
  /** จุดเชื่อมที่ป้ายนี้บอก (exit) */
  linkId?: string;
}

/** จุดเท้าในข้อมูลภาพกับในเซิร์ฟเวอร์คลาดกันได้เท่านี้ (พิกเซลโลก) */
const SAME_SPOT = 4;

/** (G10.64) ความสูงป้ายของคนที่ manifest ไม่มีป้ายให้ (ไค ลูน่า) · เท่าป้ายคนทุกป้ายในเมือง v69 */
export const PERSON_PLATE_LIFT = 167;
/** (G10.64) ป้ายสองคนที่ยืนชิดกัน (มีนา 4055 ลูน่า 4225) กว้างรวมกันเกินระยะห่าง: ป้ายสำรองยกขึ้นหนึ่งแถว ไม่ทับกัน */
const PLATE_NEAR = { x: 210, y: 44 };

/** (G10.64) สิ่งที่ฉากส่งให้ตัววาดต่อ NPC หนึ่งคน · รวม ownPlate ไม่งั้นไคกับลูน่าไม่มีป้ายในเกม (เจอตอนเล่นจริง) */
export function npcInit(n: NpcDef): NpcInit {
  return { id: n.id, name: n.name, role: n.role, x: n.x, y: n.y, ...(n.ownPlate ? { ownPlate: true as const } : {}) };
}

export function shownMarkers(
  markers: readonly MarkerSpec[],
  npcs: readonly (Pick<NpcDef, "id" | "name" | "role" | "x" | "y"> & { ownPlate?: true })[],
  links: readonly MapLink[],
): ShownMarker[] {
  const out: ShownMarker[] = [];
  for (const m of markers) {
    const y = m.y - m.offsetY;
    if (m.kind === "exit") {
      const link = links.find((l) => l.to && Math.hypot(l.x - m.x, l.y - m.y) <= l.radius);
      if (link) out.push({ kind: "exit", label: m.label, x: m.x, y, linkId: link.id });
      continue;
    }
    const npc = npcs.find((n) => n.role !== "ambient" && Math.abs(n.x - m.x) <= SAME_SPOT && Math.abs(n.y - m.y) <= SAME_SPOT);
    if (!npc) continue;
    out.push({ kind: npc.role === "board" ? "interact" : "talk", label: npc.name, x: m.x, y, npcId: npc.id });
  }
  // (G10.64 แชมป์) คนที่ข้อมูลบอกว่าภาพเมืองไม่มีป้ายให้ (ownPlate: ไค ลูน่า): ป้ายชื่อแบบเดียวกับคนอื่น
  // คนอื่นยังต้องตรงป้ายใน manifest (ตรวจภาพกับข้อมูลคลาดกัน) ไม่ได้ป้ายสำรอง
  for (const npc of npcs) {
    if (!npc.ownPlate || npc.role !== "talk" || out.some((t) => t.npcId === npc.id)) continue;
    const y = npc.y - PERSON_PLATE_LIFT;
    const beside = out.find((t) => t.npcId && Math.abs(t.x - npc.x) < PLATE_NEAR.x && Math.abs(t.y - y) < PLATE_NEAR.y);
    out.push({ kind: "talk", label: npc.name, x: npc.x, y: beside ? beside.y - PLATE_NEAR.y : y, npcId: npc.id });
  }
  return out;
}
