// (G1.34 แชมป์ 28 ธ.ค. 2026) จำกัดการเดารหัสผ่านต่อบัญชี (ด่านต่อ IP ใน auth/setup.ts ทำงานก่อนเหมือนเดิม)
// - ชื่อบัญชี + ที่อยู่เดียวกัน: ผิดได้ 5 ครั้ง แล้วต้องรอ 5 10 20 40 80 120 วินาที
// - ชื่อบัญชีรวมทุกที่อยู่ที่ไม่เคยเข้าบัญชีนี้: ผิดครบ 20 ครั้งใน 15 นาที แล้วต้องรอ 5 ถึง 60 วินาที
//   เครื่องเดียวเดาจนครบ 20 ไม่ได้ คนแปลกหน้าคนเดียวจึงกันเจ้าของบัญชีไม่ได้ · ที่อยู่ที่เคยเข้าบัญชีนี้ไม่โดนข้อนี้เลย
// - นับชื่อที่ไม่มีจริงเหมือนกันทุกอย่าง (คำตอบไม่บอกว่ามีบัญชีไหม) · อยู่ในหน่วยความจำ เปิดเซิร์ฟเวอร์ใหม่ = นับใหม่
export const LOGIN_GUARD = { free: 5, nameFree: 20, windowMs: 15 * 60_000, stepMs: 5_000, maxOwnMs: 120_000, maxNameMs: 60_000 };
/** จำได้มากสุดเท่านี้ (กันหน่วยความจำโต) · ที่อยู่ที่เคยเข้าต่อบัญชี */
const MAX_TRACKED = 5_000;
const MAX_KNOWN = 20;

interface Tries {
  count: number;
  /** ต้องรอถึงเวลานี้ */
  until: number;
  /** หมดช่วงแล้วนับใหม่ */
  resetAt: number;
}

/** ที่อยู่ของบ้านเดียวกัน: IPv6 เปลี่ยนท้ายได้เอง จึงใช้ 4 กลุ่มแรก */
export const placeOf = (who: string) => (who.includes(":") && !who.startsWith("::") ? who.split(":").slice(0, 4).join(":") : who);

export class LoginGuard {
  readonly #own = new Map<string, Tries>();
  readonly #name = new Map<string, Tries>();
  readonly #known = new Map<string, string[]>();

  constructor(private readonly now: () => number) {}

  /** เริ่มตรวจรหัสผ่านหนึ่งครั้ง (นับไว้ก่อน ยิงพร้อมกันจึงไม่ได้ครั้งเพิ่ม) · คืน wait = ต้องรอกี่วินาที หรือตัวปิดรายการ */
  begin(username: string, who = "?"): { wait: number } | { wait: 0; right: () => void; undo: () => void } {
    const name = username.slice(0, 64);
    const place = placeOf(who);
    const t = this.now();
    const own = this.#tries(this.#own, `${name} ${place}`, t);
    const all = this.#known.get(name)?.includes(place) ? undefined : this.#tries(this.#name, name, t);
    const until = Math.max(own.until, all?.until ?? 0);
    if (until > t) return { wait: Math.ceil((until - t) / 1000) };
    own.resetAt = t + LOGIN_GUARD.windowMs;
    count(own, LOGIN_GUARD.free, LOGIN_GUARD.maxOwnMs, t);
    if (all) count(all, LOGIN_GUARD.nameFree, LOGIN_GUARD.maxNameMs, t);
    const undo = () => {
      for (const r of [own, all]) if (r) Object.assign(r, { count: r.count - 1, until: 0 });
    };
    return {
      wait: 0,
      undo,
      right: () => {
        undo();
        this.#own.delete(`${name} ${place}`);
        this.recognise(name, who);
      },
    };
  }

  /** ที่อยู่นี้เข้าบัญชีนี้ได้แล้ว (รหัสผ่านถูก หรือเซสชันที่ยังใช้ได้) */
  recognise(username: string, who = "?"): void {
    const place = placeOf(who);
    const places = (this.#known.get(username) ?? []).filter((p) => p !== place);
    places.push(place);
    this.#known.delete(username);
    trim(this.#known);
    this.#known.set(username, places.slice(-MAX_KNOWN));
  }

  #tries(map: Map<string, Tries>, key: string, t: number): Tries {
    let r = map.get(key);
    if (!r || r.resetAt <= t) {
      map.delete(key);
      trim(map);
      map.set(key, (r = { count: 0, until: 0, resetAt: t + LOGIN_GUARD.windowMs }));
    }
    return r;
  }
}

function count(r: Tries, free: number, maxMs: number, t: number): void {
  r.count++;
  if (r.count >= free) r.until = t + Math.min(maxMs, LOGIN_GUARD.stepMs * 2 ** Math.min(10, r.count - free));
}

/** เต็มแล้วลืมอันเก่าสุด */
function trim(map: Map<string, unknown>): void {
  if (map.size >= MAX_TRACKED) map.delete(map.keys().next().value!);
}
