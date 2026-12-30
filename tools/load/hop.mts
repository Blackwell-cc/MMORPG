// (G9.123 แชมป์ 31 ธ.ค. 2026) ข้ามแมพซ้ำ ๆ แล้วจับเวลาจนห้องใหม่ส่งตัวเรามา: จอโหลดค้างที่ 15% = เข้าห้องแล้วแต่ไม่มีตัวเรา
// เซิร์ฟเวอร์กับไฟล์บันทึกทิ้งได้ของตัวเอง ห้ามใช้กับเกมจริง · ใช้ลิงก์แบบเดียวกับไคลเอนต์: ได้ตั๋ว → ออกห้อง → เข้าห้องใหม่
//   node --import tsx tools/load/hop.mts --bots 12 --seconds 60 --port 2914 --save <ไฟล์ทิ้งได้>
// ตั้งสวิตช์ UPCLASS_* ก่อนเรียกให้เหมือนเกมจริง (ส่งต่อให้เซิร์ฟเวอร์)
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Client, type Room } from "@colyseus/sdk";
import { C2S, S2C, ROOM_FIELD, readJoinRedirect, type TransferEvent } from "@upclass/shared";
import { MAP_ROOMS, roomForMap } from "@upclass/shared/data/world.ts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] ?? fallback : fallback; };
const port = Number(opt("port", "2914"));
if ([2567, 5173, 8097].includes(port)) throw new Error("พอร์ตนี้ห้ามใช้");
const save = opt("save", "");
if (!save) throw new Error("ต้องบอก --save (ไฟล์บันทึกทิ้งได้)");
const invite = "UPC-LOAD-TEST";
const maps = Object.keys(MAP_ROOMS).filter((m) => roomForMap(m));

if (args.includes("--serve")) {
  const { createServer } = await import("../../packages/server/src/app.ts");
  const { readBetaConfig } = await import("../../packages/server/src/beta/config.ts");
  const { betaServerSetup } = await import("../../packages/server/src/beta/setup.ts");
  const { createDurableServices } = await import("../../packages/server/src/persistence/index.ts");
  const cfg = readBetaConfig({ UPCLASS_ENV: "production", UPCLASS_PORT: String(port), UPCLASS_INVITE_CODES: invite, UPCLASS_MAX_PLAYERS: "0", UPCLASS_SAVE_FILE: save, UPCLASS_VERSION: "hop-test" });
  const durable = createDurableServices(save);
  const base = durable.world;
  const world: typeof base = {
    setLastMap: (p, m, s) => base.setLastMap(p, m, s), saveSpots: (m, s) => base.saveSpots(m, s), getLastSpot: (p) => base.getLastSpot(p),
    getLastVitals: (p) => base.getLastVitals(p), getLastMap: (p) => base.getLastMap(p), getQuests: (p) => base.getQuests(p), advanceQuest: (i) => base.advanceQuest(i),
    visitedMaps: async () => [...maps],
  };
  const server = createServer({ ...durable, world, warp: { chargeCoins: async () => true } }, betaServerSetup(cfg));
  await server.listen(port, "127.0.0.1");
  console.log(JSON.stringify({ ev: "hop-server", maps: maps.length }));
} else {
  const bots = Number(opt("bots", "12")), seconds = Number(opt("seconds", "60")), stuckMs = Number(opt("stuck-ms", "5000")), dropShare = Number(opt("drops", "0"));
  const child = spawn(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), "--serve", "--port", String(port), "--save", save], { stdio: ["ignore", "pipe", "pipe"] });
  const noise = new Map<string, number>();
  const note = (d: unknown) => { for (const l of String(d).split("\n")) if (/error|overflow|refId|ไม่สำเร็จ/i.test(l)) { const k = l.replace(/[0-9a-f-]{8,}/gi, "#").slice(0, 160); noise.set(k, (noise.get(k) ?? 0) + 1); } };
  await new Promise<void>((ok, no) => { child.stdout!.on("data", (d) => { note(d); if (String(d).includes("hop-server")) ok(); }); child.stderr!.on("data", note); child.once("exit", (c) => no(new Error(`server exit ${c}`))); });
  const warn = console.warn; console.warn = (...a: unknown[]) => { const k = "client: " + a.map(String).join(" ").replace(/\d+/g, "#").slice(0, 160); noise.set(k, (noise.get(k) ?? 0) + 1); };
  const joins: number[] = [], selfs: number[] = [], stuck: object[] = [], drops: object[] = [], backs: number[] = [], fails = new Map<string, number>();
  const end = Date.now() + seconds * 1000;
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  type Me = { x?: number; y?: number; hp?: number };
  async function bot(i: number) {
    const client = new Client(`http://127.0.0.1:${port}`);
    const who = { playerKey: `hop-${process.pid}-${i}-${"k".repeat(16)}`, name: `hop${i}`, inviteCode: invite };
    let roomName: string = ROOM_FIELD, ticket: string | undefined, want: string | undefined;
    while (Date.now() < end) {
      const t0 = performance.now();
      let room: Room;
      try { room = await client.joinOrCreate(roomName, { ...who, ...(ticket ? { transferTicket: ticket } : {}) }); }
      catch (err) {
        const r = readJoinRedirect(err);
        ticket = undefined;
        if (r) { roomName = r.roomName; continue; }
        const k = String((err as Error)?.message ?? err).slice(0, 90); fails.set(k, (fails.get(k) ?? 0) + 1); await sleep(300); continue;
      }
      ticket = undefined;
      const t1 = performance.now(); joins.push(t1 - t0);
      let next: TransferEvent | undefined, refused = "";
      room.onMessage("*", () => {});
      room.onMessage(S2C.transfer, (e: TransferEvent) => { next = e; });
      room.onMessage(S2C.warpResult, (e: { ok: boolean; reason?: string }) => { if (!e.ok) refused = e.reason ?? "?"; });
      const me = () => (room.state as { players?: { get(id: string): Me | undefined } })?.players?.get(room.sessionId);
      while (!me() && performance.now() - t1 < stuckMs) await sleep(5);
      const s = room.state as { mapId?: string; players?: { size: number } };
      if (!me()) { stuck.push({ roomName, want, mapId: s?.mapId, players: s?.players?.size }); await room.leave(true).catch(() => {}); continue; }
      selfs.push(performance.now() - t1);
      // (G9.123) สายหลุดแบบ 4010 (เหตุ offline ของเบราว์เซอร์) ระหว่างจอโหลด แล้วต่อกลับที่นั่งเดิม: ต้องมีตัวเราและโลกยังอัปเดต
      if (Math.random() < dropShare) {
        Object.assign(room.reconnection, { minUptime: 300, delay: 200, minDelay: 100, maxDelay: 400 });
        await sleep(300 + Math.random() * 1500);
        let back = false, left: number | undefined;
        room.onReconnect(() => { back = true; });
        room.onLeave((c: number) => { left = c; });
        (room as unknown as { connection: { close(c: number, r: string): void } }).connection.close(4010, "hop drop");
        const d0 = performance.now();
        while (!back && left === undefined && performance.now() - d0 < 12_000) await sleep(5);
        if (!back) { drops.push({ roomName, after: "no-reconnect", left }); await room.leave(true).catch(() => {}); continue; }
        backs.push(performance.now() - d0);
        await sleep(400);
        const live = room.state as { mapId?: string; tick?: number; players?: { size: number; get(id: string): Me | undefined }; monsters?: { size: number } };
        const x0 = me()?.x, y0 = me()?.y;
        if (!me() || typeof x0 !== "number") drops.push({ roomName, after: "no-self", mapId: live?.mapId, players: live?.players?.size });
        else {
          let moved = false;
          for (let k = 0; k < 40 && !moved; k++) { room.send(C2S.input, { seq: 1000 + k, moveX: k < 20 ? 1 : -1, moveY: k % 2 ? 0.4 : -0.4 }); await sleep(50); moved = me()?.x !== x0 || me()?.y !== y0; }
          if (!moved && !next) drops.push({ roomName, after: "frozen", mapId: live.mapId, hp: me()?.hp });
        }
      }
      for (let tries = 0; !next && tries < 40 && Date.now() < end; tries++) {
        refused = "";
        const others = maps.filter((m) => m !== s.mapId);
        want = others[Math.floor(Math.random() * others.length)]!;
        room.send(C2S.input, { seq: tries + 1, moveX: Math.random() < 0.5 ? 1 : -1, moveY: 0 });
        await sleep(Math.random() * 400);
        room.send(C2S.warp, { requestId: `h-${i}-${Math.random()}`, toMapId: want });
        for (let w = 0; w < 100 && !next && !refused; w++) await sleep(10);
        if (refused) { const k = `warp ${refused}`; fails.set(k, (fails.get(k) ?? 0) + 1); await sleep(refused === "in-combat" ? 800 : 200); }
      }
      if (next) { roomName = next.roomName; ticket = next.ticket; }
      await room.leave(true).catch(() => {});
    }
  }
  await Promise.all(Array.from({ length: bots }, (_, i) => bot(i)));
  console.warn = warn;
  const q = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s.length ? Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))]! * 10) / 10 : 0; };
  console.log(JSON.stringify({ hops: selfs.length, maps: maps.length, joinMs: [q(joins, 0.5), q(joins, 0.95), q(joins, 1)], selfMs: [q(selfs, 0.5), q(selfs, 0.95), q(selfs, 1)], stuck: stuck.length, reconnects: backs.length, backMs: [q(backs, 0.5), q(backs, 0.95), q(backs, 1)], dropBad: drops.length }));
  for (const s of drops.slice(0, 12)) console.log("drop", JSON.stringify(s));
  for (const s of stuck.slice(0, 12)) console.log("stuck", JSON.stringify(s));
  console.log("refused", JSON.stringify([...fails]));
  for (const [k, n] of [...noise].sort((a, b) => b[1] - a[1]).slice(0, 12)) console.log(n, k);
  child.removeAllListeners("exit"); child.kill("SIGTERM");
  setTimeout(() => process.exit(stuck.length || drops.length ? 1 : 0), 500);
}
