// (G12.47 แชมป์ 2 ม.ค. 2027) เจ้าของสั่ง: สลับไปหน้าต่างหรือแท็บอื่นแล้วเกมต้องเล่นต่อ
// เบราว์เซอร์หยุด requestAnimationFrame เมื่อหน้าถูกซ่อน และหน่วง setTimeout เหลือวินาทีละครั้ง (นานไปเหลือนาทีละครั้ง)
// ตัวจับเวลาใน Worker ไม่ถูกหน่วง จึงใช้ปลุกเกมแทนเฟรมจอ · มือถือที่ออกจากเบราว์เซอร์: ระบบเครื่องพักทั้งหน้า ไม่มีอะไรปลุกได้

/** ก้าวของเกมตอนซ่อน 20 ครั้งต่อวินาที เท่าจังหวะที่ห้องส่งสถานะมา */
export const HIDDEN_TICK_MS = 50;
/** ไม่มีใครดู: วาดโลกแค่พอให้ภาพที่เดินไปเจอเริ่มโหลด */
export const HIDDEN_DRAW_MS = 500;
/** สะดุดนานแค่ไหนก็นับเป็นก้าวเดียวไม่เกินเท่านี้ ไม่ไล่ตามเวลาที่หายไป */
export const HIDDEN_STEP_MAX_MS = 100;

export interface Ticks {
  start(everyMs: number, tick: () => void): void;
  stop(): void;
}

/** undefined = เบราว์เซอร์นี้สร้าง Worker ไม่ได้ เกมพักตอนซ่อนเหมือนเดิม */
export function workerTicks(): Ticks | undefined {
  const code = "let t;onmessage=(e)=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),e.data)}";
  try {
    const worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
    return {
      start: (everyMs, tick) => {
        worker.onmessage = tick;
        worker.postMessage(everyMs);
      },
      stop: () => {
        worker.onmessage = null;
        worker.postMessage(0);
      },
    };
  } catch {
    return undefined;
  }
}

/** ส่วนของ Phaser.Game ที่ใช้ */
export interface StepGame {
  events: { emit(event: string, ...args: unknown[]): unknown };
  scene: { update(time: number, delta: number): void; isProcessing: boolean };
}

/** หนึ่งก้าวของเกมโดยไม่ใช้เฟรมจอ เหมือน Game.headlessStep แต่วาดเฉพาะเมื่อ draw */
export function hiddenStep(game: StepGame, time: number, delta: number, draw: boolean): void {
  game.events.emit("prestep", time, delta);
  game.events.emit("step", time, delta);
  game.scene.update(time, delta);
  game.events.emit("poststep", time, delta);
  game.scene.isProcessing = false;
  if (draw) game.events.emit("postrender", null, time, delta);
}

let loading = false;
/** จอโหลดบังอยู่: ภาพของแมพใหม่เตรียมทีละเฟรมที่วาด จึงวาดทุกก้าวจนจอเปิด */
export const loadingHidden = (on: boolean): void => void (loading = on);

type HiddenDoc = Pick<Document, "addEventListener" | "removeEventListener" | "hidden">;

export class HiddenLoop {
  private lastAt = 0;
  private drawnAt = 0;

  constructor(
    private readonly step: (time: number, delta: number, draw: boolean) => void,
    private readonly ticks: Ticks,
    private readonly doc: HiddenDoc = document,
    private readonly now: () => number = () => performance.now(),
  ) {
    doc.addEventListener("visibilitychange", this.turn);
    this.turn();
  }

  destroy(): void {
    this.doc.removeEventListener("visibilitychange", this.turn);
    this.ticks.stop();
  }

  private readonly turn = (): void => {
    if (!this.doc.hidden) return this.ticks.stop();
    this.lastAt = this.now();
    this.ticks.start(HIDDEN_TICK_MS, this.tick);
  };

  private readonly tick = (): void => {
    if (!this.doc.hidden) return; // ก้าวที่ค้างคิวอยู่ตอนกลับมา: เฟรมจอทำงานแล้ว
    const time = this.now();
    const delta = Math.min(HIDDEN_STEP_MAX_MS, time - this.lastAt);
    const draw = loading || time - this.drawnAt >= HIDDEN_DRAW_MS;
    this.lastAt = time;
    if (draw) this.drawnAt = time;
    this.step(time, delta, draw);
  };
}

let works = false;
/** เกมเดินต่อเองตอนหน้าถูกซ่อน (false = เกมพัก ต้องสั่งหยุดเดินก่อน) */
export const playsHidden = (): boolean => works;

/** เริ่มครั้งเดียวตอนเปิดเกม · run = ตัวกันพังของเกม */
export function startHiddenLoop(game: StepGame, run: (step: () => void) => void): void {
  const ticks = workerTicks();
  if (!ticks) return;
  works = true;
  new HiddenLoop((time, delta, draw) => run(() => hiddenStep(game, time, delta, draw)), ticks);
  // ถือ Web Lock ไว้: Chrome และ Edge ไม่แช่แข็งหรือพักแท็บที่ยังถืออยู่
  void navigator.locks?.request("upclass-playing", { mode: "shared" }, () => new Promise(() => {})).catch(() => {});
}
