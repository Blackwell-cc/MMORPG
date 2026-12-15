// ชนิดข้อมูลของตัววาดท่ามอนที่คัดไบต์ตรง (tools/sync-visual-youngleaf.mjs) · แชมป์เขียนเอง · เครื่องมือคัดไม่เขียนทับ
/**
 * วาดมอน 1 ตัวในช่อง 512 × 512 ของแผ่นภาพ concepts.png (พิกัดช่อง) · key = รหัส Codex เช่น "puffcap"
 * state = ท่า · t = ความคืบหน้าในท่า 0–1
 */
export function draw(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  key: string,
  state: "idle" | "move" | "windup" | "attack" | "recover" | "hurt" | "death",
  t: number,
): void;
