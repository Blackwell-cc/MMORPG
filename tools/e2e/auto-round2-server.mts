// (G12.21 G12.22 G12.23 · แชมป์ ทีม G 26 ธ.ค. 2026) test-server.mts + คำสั่งจัดฉากสำหรับ auto-round2.mjs เท่านั้น
// เซิร์ฟเวอร์ทดสอบในเครื่อง ไฟล์บันทึกทิ้งได้ · ห้ามใช้กับเกมจริง · ตัวเลือกอื่นเหมือน test-server.mts
//   node --import tsx tools/e2e/auto-round2-server.mts --port 2667 --control 2677 --save <ไฟล์ทิ้งได้.sqlite> --playtest --job-level-for Rnd=40
// คำสั่ง (127.0.0.1 เท่านั้น · ผู้เล่นคนแรกในห้องทุ่งล่าสุด):
//   /tp?x=&y=        วางผู้เล่นที่จุดนี้
//   /pile?at=x,y;x,y วางของบนพื้นจุดละ 1 ชิ้น (ของผู้เล่นคนนี้)
//   /hp?percent=     ตั้งเลือดผู้เล่น (ดูว่า AUTO ใช้สกิลฟื้นเลือด)
//   /state           ตำแหน่ง พื้นที่ล่าที่ห้องรับไว้จริง จำนวนคำขอเก็บของและชิ้นที่ได้
import http from "node:http";
import { ITEM } from "@upclass/shared/data/items.ts";
import { FieldRoom } from "../../packages/server/src/rooms/FieldRoom.ts";
import { getServices } from "../../packages/server/src/services.ts";

type Rt = { playerId: string; sessionId?: string; state: { x: number; y: number; hp: number; maxHp: number } };
type Room = { runtimes: Map<string, Rt>; spawnedDrops: Set<string>; syncDrops(): void; now: number; near?: { seats: Map<string, { auto?: unknown }> }; fieldLayout: { id: string } };
const args = process.argv.slice(2);
const control = Number(args[args.indexOf("--control") + 1]);
if (!args.includes("--control") || !(control > 1024) || [2567, 5173, 8080, 8096, 8097].includes(control)) throw new Error("--control <port>");

const rooms: Room[] = [];
let asks: string[] = [];
const proto = FieldRoom.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
const create = proto.onCreate!, dispose = proto.onDispose, pick = proto.handlePickup!, hit = proto.hitPlayer!;
if (!create || !pick || !hit) throw new Error("FieldRoom changed: onCreate / handlePickup / hitPlayer");
proto.onCreate = function (this: Room, ...a: unknown[]) { rooms.unshift(this); return create.apply(this, a); };
proto.onDispose = function (this: Room, ...a: unknown[]) { rooms.splice(rooms.indexOf(this), 1); return dispose?.apply(this, a); };
proto.handlePickup = function (this: Room, ...a: unknown[]) { asks.push(String((a[1] as { dropId?: string })?.dropId)); return pick.apply(this, a); };
// ผู้เล่นไม่ตายระหว่างวัด: เติมเลือดก่อนโดนตีครั้งที่จะล้ม (ดาเมจและแถบเลือดเหมือนเดิม)
proto.hitPlayer = function (this: Room, ...a: unknown[]) {
  const p = (a[1] as Rt).state;
  if (p.hp > 0 && p.hp <= Math.max((Number(a[3]) || 0) * 3, p.maxHp * 0.4)) p.hp = p.maxHp;
  return hit.apply(this, a);
};

let piles = 0;
http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const room = rooms.find((r) => r.runtimes.size > 0);
  const [sessionId, rt] = room ? [...room.runtimes.entries()].at(-1)! : [];
  const say = (v: unknown, code = 200) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(v)); };
  if (!room || !rt || !sessionId) return say({ error: "no player" }, 404);
  if (url.pathname === "/tp") {
    rt.state.x = Number(url.searchParams.get("x"));
    rt.state.y = Number(url.searchParams.get("y"));
    return say({ ok: true });
  }
  if (url.pathname === "/hp") {
    rt.state.hp = Math.round((rt.state.maxHp * Number(url.searchParams.get("percent"))) / 100);
    return say({ hp: rt.state.hp, maxHp: rt.state.maxHp });
  }
  if (url.pathname === "/pile") {
    asks = [];
    piles += 1;
    const at = (url.searchParams.get("at") ?? "").split(";").map((p) => p.split(",").map(Number));
    const made = getServices().loot.spawnDrops({ monsterId: `pile-${piles}`, x: rt.state.x, y: rt.state.y, topDamagePlayerId: rt.playerId, now: room.now,
      drops: at.map(([x, y]) => ({ itemTypeId: ITEM.slimeJelly, qty: 1, x, y })) });
    for (const d of made) room.spawnedDrops.add(d.dropId);
    room.syncDrops();
    return say({ ids: made.map((d) => d.dropId) });
  }
  return say({ map: room.fieldLayout.id, x: rt.state.x, y: rt.state.y, area: room.near?.seats.get(sessionId)?.auto ?? null, near: !!room.near, asks });
}).listen(control, "127.0.0.1");
console.log(`จัดฉาก http://127.0.0.1:${control}`);
await import("./test-server.mts");
