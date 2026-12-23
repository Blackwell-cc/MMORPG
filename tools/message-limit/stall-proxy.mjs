// (G18.74 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวกลาง TCP ในเครื่องที่ทำเน็ตค้างได้ (แทนการลองผ่าน tunnel จริง)
// หน้าเกมต่อ ?port=<พอร์ตตัวกลาง> · ตัวกลางส่งต่อไปเซิร์ฟเวอร์ทดสอบ · stall(mode, ms):
//   both = กองข้อมูลทั้งสองทาง (เน็ตหลุดทั้งหมด) · up = กองเฉพาะขาขึ้น (เบราว์เซอร์ → เซิร์ฟเวอร์) ขาลงยังมา
//   ครบเวลาแล้วปล่อยที่กองไว้พร้อมกัน (= ก้อนที่เซิร์ฟเวอร์ได้รับทีเดียว) · เซิร์ฟเวอร์ปิดซ็อกเก็ตระหว่างค้าง = ของที่กองหาย
// นับเฟรม WebSocket ทั้งสองทาง: data (ที่ Colyseus นับในตัวจำกัด รวม ping ระดับเกม) ping pong close (เฟรมควบคุม)
// ขาขึ้นแยกชนิดข้อความด้วย (input attack ping …) จากหัวข้อความ Colyseus · ไม่อ่านเนื้อข้อความ
// ต่างจากเน็ตจริง: TCP ฝั่งเซิร์ฟเวอร์ไม่อั้น (ตัวกลางรับไว้ให้) · เวลาค้างตรงเป๊ะ
import net from "node:net";

const ROOM_DATA = 13;
const PING = 18;
const zero = () => ({ data: 0, ping: 0, pong: 0, close: 0 });
const minus = (a, b) => ({ data: a.data - b.data, ping: a.ping - b.ping, pong: a.pong - b.pong, close: a.close - b.close });
const plus = (a, b) => ({ data: a.data + b.data, ping: a.ping + b.ping, pong: a.pong + b.pong, close: a.close + b.close });
function typesMinus(a, b) {
  const out = {};
  for (const [k, v] of Object.entries(a)) if (v - (b[k] ?? 0) > 0) out[k] = v - (b[k] ?? 0);
  return out;
}
function typesPlus(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = (out[k] ?? 0) + v;
  return out;
}

/** ชนิดข้อความจากหัวข้อความ Colyseus (ไบต์แรก = โปรโตคอล · ROOM_DATA ตามด้วยชื่อชนิดแบบ msgpack) */
export function messageType(b) {
  if (b.length === 0) return "empty";
  if (b[0] === PING) return "ping";
  if (b[0] !== ROOM_DATA) return `protocol${b[0]}`;
  const h = b[1];
  if (h === undefined) return "room?";
  if ((h & 0xe0) === 0xa0) return Buffer.from(b.slice(2, 2 + (h & 0x1f))).toString("utf8");
  if (h === 0xd9 && b[2] !== undefined) return Buffer.from(b.slice(3, 3 + b[2])).toString("utf8");
  if (h < 0x80) return `#${h}`;
  return "room?";
}

/** นับเฟรม WebSocket ในสายข้อมูลทางเดียว (หลังหัว HTTP ของการ upgrade) · ไม่ใช่ WebSocket = ไม่นับ */
export class FrameCounter {
  counts = zero();
  /** ชนิดข้อความของเฟรม data (เฉพาะ withTypes) */
  types = {};
  #withTypes;
  #head = Buffer.alloc(0);
  #ws = false;
  #off = false;
  #hdr = null;
  #skip = 0;
  /** ไบต์แรกของเนื้อเฟรมที่กำลังอ่าน (ถอดหน้ากากแล้ว) */
  #cap = null;

  constructor(withTypes = false) {
    this.#withTypes = withTypes;
  }

  feed(chunk) {
    if (this.#off) return;
    let buf = chunk;
    if (!this.#ws) {
      this.#head = Buffer.concat([this.#head, buf]);
      const end = this.#head.indexOf("\r\n\r\n");
      if (end < 0) {
        if (this.#head.length > 32_768) this.#off = true;
        return;
      }
      const head = this.#head.subarray(0, end).toString("latin1").toLowerCase();
      if (!/upgrade:\s*websocket/.test(head) && !/^http\/1\.1 101/.test(head)) {
        this.#off = true;
        return;
      }
      this.#ws = true;
      buf = this.#head.subarray(end + 4);
      this.#head = Buffer.alloc(0);
    }
    while (buf.length) {
      if (this.#skip > 0) {
        const n = Math.min(this.#skip, buf.length);
        if (this.#cap) this.#capture(buf.subarray(0, n));
        this.#skip -= n;
        buf = buf.subarray(n);
        if (this.#skip === 0) this.#endFrame();
        continue;
      }
      const h = this.#hdr ? Buffer.concat([this.#hdr, buf]) : buf;
      if (h.length < 2) {
        this.#hdr = Buffer.from(h);
        return;
      }
      let len = h[1] & 0x7f;
      const masked = (h[1] & 0x80) !== 0;
      const lenBytes = len === 126 ? 2 : len === 127 ? 8 : 0;
      const need = 2 + lenBytes + (masked ? 4 : 0);
      if (h.length < need) {
        this.#hdr = Buffer.from(h);
        return;
      }
      if (len === 126) len = h.readUInt16BE(2);
      else if (len === 127) len = Number(h.readBigUInt64BE(2));
      const op = h[0] & 0x0f;
      const fin = (h[0] & 0x80) !== 0;
      if (op === 8) this.counts.close++;
      else if (op === 9) this.counts.ping++;
      else if (op === 10) this.counts.pong++;
      else if (fin && op <= 2) this.counts.data++;
      this.#hdr = null;
      this.#skip = len;
      this.#cap = this.#withTypes && fin && op >= 1 && op <= 2 ? { mask: masked ? Buffer.from(h.subarray(2 + lenBytes, need)) : null, bytes: [], want: Math.min(len, 40) } : null;
      buf = h.subarray(need);
      if (len === 0) this.#endFrame();
    }
  }

  #capture(part) {
    const c = this.#cap;
    for (let i = 0; i < part.length && c.bytes.length < c.want; i++) {
      const at = c.bytes.length;
      c.bytes.push(c.mask ? part[i] ^ c.mask[at % 4] : part[i]);
    }
  }

  #endFrame() {
    if (!this.#cap) return;
    const t = messageType(this.#cap.bytes);
    this.types[t] = (this.types[t] ?? 0) + 1;
    this.#cap = null;
  }
}

/** เปิดตัวกลางบนพอร์ต listenPort (127.0.0.1 และ ::1 ถ้ามี) ส่งต่อไป 127.0.0.1:targetPort */
export async function startProxy(targetPort, listenPort) {
  const conns = new Set();
  let stall = null;
  /** เฟรม data ขาขึ้นของการเชื่อมต่อที่ปิดและลืมไปแล้ว */
  let retiredUp = 0;
  const retire = (k) => {
    if (conns.delete(k)) retiredUp += k.upCount.counts.data;
  };
  const onConn = (c) => {
    const up = net.connect(targetPort, "127.0.0.1");
    const k = { c, up, upCount: new FrameCounter(true), downCount: new FrameCounter(), heldUp: [], heldDown: [], upClosedAt: null, cClosed: false, endClient: false, endUp: false };
    conns.add(k);
    c.setNoDelay(true);
    up.setNoDelay(true);
    const forget = () => {
      if (!stall && k.cClosed && k.upClosedAt !== null) retire(k);
    };
    c.on("data", (d) => {
      k.upCount.feed(d);
      if (stall) k.heldUp.push(d);
      else if (k.upClosedAt === null) up.write(d);
    });
    up.on("data", (d) => {
      k.downCount.feed(d);
      if (stall?.mode === "both") k.heldDown.push(d);
      else if (!k.cClosed) c.write(d);
    });
    up.on("close", () => {
      k.upClosedAt = performance.now();
      if (stall?.mode === "both") k.endClient = true;
      else c.destroy();
      forget();
    });
    c.on("close", () => {
      k.cClosed = true;
      if (stall) k.endUp = true;
      else up.destroy();
      forget();
    });
    c.on("error", () => {});
    up.on("error", () => {});
  };
  const servers = [];
  for (const host of ["127.0.0.1", "::1"]) {
    const srv = net.createServer(onConn);
    const ok = await new Promise((resolve) => {
      srv.once("error", () => resolve(false));
      srv.listen(listenPort, host, () => resolve(true));
    });
    if (ok) servers.push(srv);
    else if (host === "127.0.0.1") throw new Error(`ตัวกลางเปิดพอร์ต ${listenPort} ไม่ได้`);
  }

  return {
    port: listenPort,
    /** ค้าง ms แล้วปล่อย · คืนผลเมื่อปล่อยเสร็จ */
    stall(mode, ms) {
      if (stall) throw new Error("กำลังค้างอยู่แล้ว");
      if (mode !== "both" && mode !== "up") throw new Error(`โหมดค้าง ${mode}: ใช้ both หรือ up`);
      const t0 = performance.now();
      const before = new Map();
      for (const k of conns) before.set(k, { up: { ...k.upCount.counts }, types: { ...k.upCount.types }, down: { ...k.downCount.counts } });
      stall = { mode, t0 };
      return new Promise((resolve) => {
        setTimeout(() => {
          stall = null;
          let heldUp = zero(), heldTypes = {}, downDuring = zero(), delivered = 0, lost = 0, droppedAt = null, newConnections = 0;
          for (const k of conns) {
            const b = before.get(k) ?? { up: zero(), types: {}, down: zero() };
            if (!before.has(k)) newConnections++;
            const u = minus(k.upCount.counts, b.up);
            heldUp = plus(heldUp, u);
            heldTypes = typesPlus(heldTypes, typesMinus(k.upCount.types, b.types));
            downDuring = plus(downDuring, minus(k.downCount.counts, b.down));
            if (k.upClosedAt !== null && k.upClosedAt >= t0) droppedAt = Math.min(droppedAt ?? Infinity, Math.round(k.upClosedAt - t0));
            if (k.upClosedAt === null) {
              for (const d of k.heldUp) k.up.write(d);
              delivered += u.data;
            } else lost += u.data;
            k.heldUp = [];
            if (!k.cClosed) for (const d of k.heldDown) k.c.write(d);
            k.heldDown = [];
            if (k.endClient) k.c.destroy();
            if (k.endUp) k.up.destroy();
            k.endClient = k.endUp = false;
            if (k.cClosed && k.upClosedAt !== null) retire(k);
          }
          resolve({ mode, ms, heldUp, heldTypes, downDuring, delivered, lost, serverDroppedAtMs: droppedAt, newConnections });
        }, ms);
      });
    },
    /** เฟรม data ขาขึ้นทั้งหมดตั้งแต่เปิด (ใช้หาจำนวนสูงสุดต่อวินาทีตอนเล่นปกติ) */
    upData() {
      let n = retiredUp;
      for (const k of conns) n += k.upCount.counts.data;
      return n;
    },
    async close() {
      for (const k of conns) {
        k.c.destroy();
        k.up.destroy();
      }
      await Promise.all(servers.map((s) => new Promise((r) => s.close(() => r()))));
    },
  };
}
