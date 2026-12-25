// (G9.88 ต่อ 3 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) โหลดแมพข้างเคียง (หลังประตูของแมพนี้) ล่วงหน้าแบบเงียบ
// ระหว่างผู้เล่นยืนหรือเดิน เฉพาะตอนไม่มีอะไรที่ผู้เล่นต้องใช้กำลังโหลด · เดินเข้าประตูแล้วจอโหลดของแมพถัดไปไม่ต้องรอเน็ต
//
// - ลำดับ: ไฟล์จอแรกของทุกแมพข้างเคียง (ในจอและแถบรอบจอที่จุดมาถึง ประตูใกล้ตัวเราก่อน) → ไฟล์ที่เหลือทั้งแมพของแมพที่ประตูใกล้ที่สุด
//   (แมพที่น่าจะไปต่อ · แมพอื่นไม่โหลดทั้งแมพ ไม่เปลืองเน็ตของผู้เล่น)
// - ดาวน์โหลดเป็นไบต์เข้าแคชของเบราว์เซอร์ ไม่ถอดรหัส (หน่วยความจำไม่โต) · ที่อยู่มีรุ่น (art-version.ts): ไปถึงแล้วไม่ต้องถามเซิร์ฟเวอร์
// - เริ่มเมื่อแมพนี้ว่างต่อเนื่อง NEIGHBOUR_QUIET_MS · ทีละ NEIGHBOUR_SLOTS ไฟล์ ความสำคัญต่ำ
// - มีของที่ผู้เล่นต้องใช้กำลังโหลด (World.neighbourBusy): ไม่เริ่มไฟล์ใหม่ · ยืนอยู่ = ไฟล์ที่กำลังโหลดโหลดต่อจนจบ
//   เดินอยู่ = ไฟล์ที่ยังมาไม่ถึง NEIGHBOUR_CUT_PART ยกเลิก (เน็ตไปที่ของบนทางที่เดิน) แล้วโหลดใหม่ทีหลัง
// - ย้ายไปแมพอื่น: ไฟล์ของแมพที่ไปถึงโหลดต่อ (จอโหลดต้องใช้) ไฟล์ของแมพอื่นยกเลิก
// - ไฟล์ที่โหลดพลาดไม่ลองซ้ำในรอบเล่นนี้ (ไปถึงแมพนั้นแล้วตัวโหลดภาพลองเอง)
// - (G9.95 · หัวหน้าสั่ง) เกมต้องใช้เน็ต (held: ยังไม่มีปิงจริง ปิงสูง หรือกำลังสู้ ดู logic/line-calm.ts): ไม่เริ่มไฟล์ใหม่
//   กำลังสู้ (cut) = ไฟล์ที่ยังมาไม่ถึง NEIGHBOUR_CUT_PART ยกเลิกแม้ยืนอยู่ (เน็ตไปที่ข้อความของเกม) แล้วโหลดใหม่ทีหลัง
//   ปิงสูงอย่างเดียว = ไฟล์ที่กำลังโหลดโหลดต่อจนจบ: ปิงสูงส่วนใหญ่มาจากไบต์ของการโหลดล่วงหน้าเอง (คิวของเน็ต)
//   วัด 25 ธ.ค. 10 Mbit/s คิว 250 ms: ยกเลิกเมื่อปิงสูง = ไบต์ทิ้ง stream-2.png 1.6 MB ยกเลิก 5 ครั้ง โหลดได้ 8 ไฟล์ใน 10 วินาที

/** ดาวน์โหลดพร้อมกันไม่เกินเท่านี้ไฟล์ */
export const NEIGHBOUR_SLOTS = 2;
/** แมพนี้ต้องว่างต่อเนื่องเท่านี้ก่อนเริ่มไฟล์ถัดไป (ms) */
export const NEIGHBOUR_QUIET_MS = 1000;
/** เดินอยู่แล้วแมพนี้มีของต้องโหลด: ไฟล์ที่มาไม่ถึงสัดส่วนนี้ยกเลิก (เท่ากับ CUT_MAX_PART ของ map-art.ts) */
export const NEIGHBOUR_CUT_PART = 0.5;

/** แมพข้างเคียงหนึ่งแมพ: แมพปลายทางและจุดมาถึงในแมพนั้น (กติกาเดียวกับ server/src/world/links.ts arrivalPoint) */
export interface NeighbourGate {
  to: string;
  at: { x: number; y: number };
}

/** ไฟล์ของแมพข้างเคียง (ที่อยู่เต็มแบบที่โหลดจริง): arrival = จอแรกที่จุดมาถึง ใกล้ก่อน · rest = ที่เหลือทั้งแมพ ใกล้ก่อน */
export interface NeighbourFiles {
  arrival: readonly string[];
  rest: readonly string[];
}

export interface NeighbourDeps {
  /** มีของที่ผู้เล่นต้องใช้กำลังโหลด (จอโหลด ภาพของแมพนี้ แผ่นภาพมอน ภาพของหน้าต่าง) */
  busy(): boolean;
  /** ตัวเรากำลังเดิน */
  walking(): boolean;
  /** (G9.95) เกมต้องใช้เน็ตตอนนี้ (ปิงยังไม่นิ่งหรือสูง กำลังสู้) · ไม่มี = ไม่พัก */
  held?(): boolean;
  /** (G9.95) กำลังสู้: ไฟล์ที่ยังมาไม่ถึงครึ่งยกเลิกแม้ยืนอยู่ · ไม่มี = ไม่ยกเลิก (ปิงสูงอย่างเดียว = ไม่เริ่มไฟล์ใหม่เท่านั้น) */
  cut?(): boolean;
  /** แมพข้างเคียงของแมพนี้ ประตูใกล้ตัวเราก่อน (เรียกเฉพาะตอนจะเริ่มไฟล์) */
  gates(): readonly NeighbourGate[];
  /** รายชื่อไฟล์ของแมพข้างเคียงที่จุดมาถึง (อ่าน manifest ของแมพนั้น) */
  files(gate: NeighbourGate): Promise<NeighbourFiles>;
  /** ดาวน์โหลดทั้งไฟล์เข้าแคชของเบราว์เซอร์ (map-art.ts downloadBytes) */
  download(url: string, signal: AbortSignal, onBytes: (loaded: number, total: number) => void): Promise<void>;
  now?(): number;
}

export interface NeighbourStats {
  here: string | null;
  /** แมพข้างเคียงที่รู้รายชื่อไฟล์แล้ว */
  maps: string[];
  done: number;
  failed: number;
  /** ไฟล์ที่ยกเลิกกลางทางเพราะเดินอยู่และแมพนี้มีของต้องโหลด */
  cut: number;
  running: string[];
  quiet: boolean;
  /** (G9.95) พักเพราะเกมต้องใช้เน็ต (ปิงหรือกำลังสู้) */
  held: boolean;
}

interface Running {
  to: string;
  ac: AbortController;
  part: number;
}

export class NeighbourPreload {
  private here: string | undefined;
  private readonly plans = new Map<string, NeighbourFiles | "loading" | "failed">();
  private readonly done = new Set<string>();
  private readonly failed = new Set<string>();
  private readonly running = new Map<string, Running>();
  private quietSince: number | undefined;
  private cut = 0;
  private stopped = false;
  private heldNow = false;

  constructor(private readonly deps: NeighbourDeps) {}

  /** เรียกทุกเฟรม · here = แมพที่ตัวเราอยู่ (ยังไม่อยู่แมพไหน = undefined) */
  tick(here: string | undefined): void {
    if (this.stopped) return;
    if (here !== this.here) {
      for (const [url, r] of this.running) if (r.to !== here) this.cancel(url);
      this.here = here;
      this.quietSince = undefined;
    }
    const now = this.deps.now?.() ?? performance.now();
    this.heldNow = this.deps.held?.() ?? false;
    if (!here || this.deps.busy() || this.heldNow) {
      this.quietSince = undefined;
      if ((this.heldNow && this.deps.cut?.()) || this.deps.walking()) {
        for (const [url, r] of this.running) {
          if (r.part >= NEIGHBOUR_CUT_PART) continue;
          this.cancel(url);
          this.cut++;
        }
      }
      return;
    }
    this.quietSince ??= now;
    if (now - this.quietSince < NEIGHBOUR_QUIET_MS || this.running.size >= NEIGHBOUR_SLOTS) return;
    const gates = this.deps.gates().filter((g) => g.to !== here);
    const order: { url: string; to: string }[] = [];
    for (const g of gates) for (const url of this.plan(g)?.arrival ?? []) order.push({ url, to: g.to });
    const first = gates[0];
    if (first) for (const url of this.plan(first)?.rest ?? []) order.push({ url, to: first.to });
    for (const o of order) {
      if (this.running.size >= NEIGHBOUR_SLOTS) break;
      if (this.done.has(o.url) || this.failed.has(o.url) || this.running.has(o.url)) continue;
      this.start(o.url, o.to);
    }
  }

  /** หยุดทุกอย่าง (ฉากปิด) */
  stop(): void {
    this.stopped = true;
    for (const url of [...this.running.keys()]) this.cancel(url);
  }

  stats(): NeighbourStats {
    return {
      here: this.here ?? null,
      maps: [...this.plans.entries()].filter(([, p]) => typeof p === "object").map(([k]) => k),
      done: this.done.size,
      failed: this.failed.size,
      cut: this.cut,
      running: [...this.running.keys()],
      quiet: this.quietSince !== undefined,
      held: this.heldNow,
    };
  }

  /** รายชื่อไฟล์ของแมพข้างเคียง (ขอครั้งแรก = เริ่มอ่าน manifest · ยังไม่มา = undefined) */
  private plan(g: NeighbourGate): NeighbourFiles | undefined {
    const key = `${g.to}@${Math.round(g.at.x)},${Math.round(g.at.y)}`;
    const have = this.plans.get(key);
    if (have === undefined) {
      this.plans.set(key, "loading");
      this.deps.files(g).then(
        (files) => this.plans.set(key, files),
        () => this.plans.set(key, "failed"),
      );
      return undefined;
    }
    return typeof have === "object" ? have : undefined;
  }

  private start(url: string, to: string): void {
    const r: Running = { to, ac: new AbortController(), part: 0 };
    this.running.set(url, r);
    void this.deps
      .download(url, r.ac.signal, (loaded, total) => {
        if (total > 0) r.part = loaded / total;
      })
      .then(
        () => {
          if (this.running.get(url) === r) this.done.add(url);
        },
        () => {
          if (this.running.get(url) === r && !r.ac.signal.aborted) this.failed.add(url);
        },
      )
      .finally(() => {
        if (this.running.get(url) === r) this.running.delete(url);
      });
  }

  private cancel(url: string): void {
    const r = this.running.get(url);
    if (!r) return;
    this.running.delete(url);
    r.ac.abort();
  }
}
