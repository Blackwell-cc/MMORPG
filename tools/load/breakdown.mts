// (G18.73 แชมป์ E 23 ธ.ค. 2026) ข้อมูลที่บอทได้รับแยกตามส่วน
// 1) frameKind: ชนิดของแต่ละเฟรมจากไบต์แรก (Colyseus 0.18: 5 บิตล่าง = รหัส) · ข้อความ ROOM_DATA แยกตามชื่อชนิด → นับไบต์จริง
// 2) PatchProbe: บอทหนึ่งตัวเทียบสถานะที่ถอดแล้วก่อนและหลังแต่ละ patch แล้วประมาณไบต์ของตัวเอง ผู้เล่นอื่น มอน ของดรอป
//    ตามกติกาเข้ารหัสของ @colyseus/schema (ไบต์ช่อง 1 + ขนาดค่า · ตัวที่เปลี่ยนในรอบนั้น +3 ไบต์สลับโครงสร้าง · ตัวใหม่ +4)
//    เทียบกับไบต์ patch จริงของบอทตัวเดียวกันได้ (probeActual) เพื่อดูว่าประมาณใกล้แค่ไหน

const PATCH = 15;
const STATE = 14;
const DATA = 13;
const utf8 = new TextDecoder();

/** ชนิดของเฟรม: "patch" "state" "msg:<ชนิด>" หรือ "code<n>" · ข้อความไม่ใช่ไบนารี = "text" */
export function frameKind(data: unknown): string {
  const u8 = data instanceof ArrayBuffer ? new Uint8Array(data) : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : null;
  if (!u8 || u8.length === 0) return "text";
  const code = u8[0]! & 31;
  if (code === PATCH) return "patch";
  if (code === STATE) return "state";
  if (code !== DATA) return `code${code}`;
  const p = u8[1] ?? 0;
  let start = 2;
  let len = -1;
  if (p >= 0xa0 && p <= 0xbf) len = p & 31;
  else if (p === 0xd9) {
    len = u8[2] ?? 0;
    start = 3;
  }
  if (len < 0 || start + len > u8.length) return "msg:?";
  return `msg:${utf8.decode(u8.subarray(start, start + len))}`;
}

/** ขนาดที่ @colyseus/schema ใช้เข้ารหัสค่านี้ (ไม่รวมไบต์ช่อง) */
export function valueSize(v: unknown): number {
  if (typeof v === "boolean") return 1;
  if (typeof v === "string") {
    const n = Buffer.byteLength(v);
    return n + (n < 32 ? 1 : n < 256 ? 2 : n < 65536 ? 3 : 5);
  }
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return 9;
    if (v !== (v | 0)) return Math.abs(Math.fround(v) - v) < 1e-4 ? 5 : 9;
    if (v >= 0) return v < 0x80 ? 1 : v < 0x100 ? 2 : v < 0x10000 ? 3 : v < 0x100000000 ? 5 : 9;
    return v >= -32 ? 1 : v >= -128 ? 2 : v >= -32768 ? 3 : v >= -2147483648 ? 5 : 9;
  }
  if (v && typeof v === "object") return Buffer.byteLength(JSON.stringify(v));
  return 1;
}

type Entity = { toJSON(): Record<string, unknown> };
type MapLike = { forEach(fn: (e: Entity, id: string) => void): void };
export type ProbeBucket = "self" | "players" | "monsters" | "drops";

/** ประมาณไบต์ patch ต่อส่วน จากสถานะที่ถอดแล้วของบอทหนึ่งตัว */
export class PatchProbe {
  readonly bytes: Record<ProbeBucket, number> = { self: 0, players: 0, monsters: 0, drops: 0 };
  private readonly prev = new Map<string, Record<string, string>>();

  see(state: { players?: MapLike; monsters?: MapLike; drops?: MapLike } | undefined, selfId: string): void {
    if (!state) return;
    const seen = new Set<string>();
    const walk = (kind: "players" | "monsters" | "drops", map: MapLike | undefined) =>
      map?.forEach((e, id) => {
        const key = `${kind}:${id}`;
        seen.add(key);
        const now = e.toJSON();
        const flat: Record<string, string> = {};
        for (const [k, v] of Object.entries(now)) flat[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
        const old = this.prev.get(key);
        let b = 0;
        if (!old) {
          for (const v of Object.values(now)) b += 1 + valueSize(v);
          b += 4;
        } else {
          let changed = 0;
          for (const [k, v] of Object.entries(now)) {
            if (flat[k] === old[k]) continue;
            b += 1 + valueSize(v);
            changed++;
          }
          if (changed) b += 3;
        }
        this.prev.set(key, flat);
        this.bytes[kind === "players" ? (id === selfId ? "self" : "players") : kind] += b;
      });
    walk("players", state.players);
    walk("monsters", state.monsters);
    walk("drops", state.drops);
    for (const key of [...this.prev.keys()]) {
      if (seen.has(key)) continue;
      this.prev.delete(key);
      const kind = key.slice(0, key.indexOf(":")) as "players" | "monsters" | "drops";
      this.bytes[kind === "players" ? "players" : kind] += 2;
    }
  }
}
