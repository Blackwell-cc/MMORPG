// NPC ของเซิร์ฟเวอร์ในเมือง v69 · เจ้าของไฟล์: ลูกทีม ค (13 ธันวาคม 2026 · แทน npc-art.ts ของลานกิลด์ v68)
//
// ตัวคนทั้งหมดในเมือง (45 ตำแหน่ง รวมเจ้าหน้าที่กิลด์และยาม) วาดเป็นฉากโดย MapArt จาก manifest.actors ของ Codex
// ส่วนนี้จึงไม่วาดตัว เก็บแค่ว่า NPC อยู่ตรงไหนและผู้เล่นอยู่ในระยะกดหรือไม่ ป้ายวาดรวมที่ ArtWorld (town-tags.ts)
import type { NpcInit, NpcSprite } from "../../view/renderer.ts";

export class NpcArtView implements NpcSprite {
  inRange = false;
  private gone = false;

  constructor(
    readonly init: NpcInit,
    private readonly onDestroy: () => void,
  ) {}

  get x(): number {
    return this.init.x;
  }

  get y(): number {
    return this.init.y;
  }

  setInRange(inRange: boolean): void {
    this.inRange = inRange;
  }

  destroy(): void {
    if (this.gone) return;
    this.gone = true;
    this.onDestroy();
  }
}
