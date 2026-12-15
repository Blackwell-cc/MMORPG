// (แชมป์ G10.17) ตัวคุมบทสอนฝั่งหน้าจอ: รับขั้นจากเซิร์ฟเวอร์ แสดงตัวติดตาม การ์ดคำแนะนำ ธงจบ A
// และส่งคำขอยืนยันกับเจ้าหน้าที่กิลด์ (สมัครสมาชิก / ส่งเควส) · ไม่ให้ของ ไม่เปลี่ยนขั้นเอง
// ส่งซ้ำหลังต่อใหม่ด้วย requestId เดิม เซิร์ฟเวอร์ตอบผลเดิม ไม่ให้ของซ้ำ
import { CONFIRM_LABEL, isTutorialEvent, questMark, trackerView, TutorialFlow, type QuestMarkKind, type TutorialUpdate } from "../logic/tutorial.ts";
import type { GameLink } from "../net/link.ts";
import type { TutorialConfirmFailReason, TutorialEvent, TutorialResult, TutorialTarget } from "../net/tutorial-protocol.ts";
import { TutorialScreen } from "../ui/tutorial-screen.ts";

/** ระบบเดินอัตโนมัติของทีมควบคุม (ยังไม่ลง: ไม่มี = ไม่แสดงปุ่มนำทาง) */
export interface AutoWalk {
  startAutoWalk(target: TutorialTarget): boolean;
  stopAutoWalk(): void;
  readonly autoWalking: boolean;
  /** (ทีมควบคุมเสนอ ตกลงแล้ว) เดินจบ: ถึงแล้ว ยกเลิก หรือติด · หน้าจอยังอ่าน autoWalking ทุกเฟรมเป็นหลัก */
  onAutoWalkEnd?: (why: "arrived" | "cancelled" | "blocked") => void;
}

export interface TutorialControlDeps {
  link: GameLink;
  newRequestId: () => string;
  bagOpen: () => boolean;
  openBag: () => void;
  notice: (text: string) => void;
  autoWalk?: AutoWalk;
}

type LogKind = "event" | "prompt" | "flag" | "send" | "resend" | "result" | "walk";

const REASON_TEXT: Readonly<Record<TutorialConfirmFailReason, string>> = {
  "wrong-step": "ยังไม่ถึงขั้นนี้ ลองดูภารกิจที่มุมขวาอีกครั้ง",
  "too-far": "อยู่ไกลเจ้าหน้าที่กิลด์เกินไป เดินเข้าไปใกล้อีกนิดนะ",
  "bag-full": "กระเป๋าเต็ม รับดาบไม่ได้ ลองจัดกระเป๋าก่อนนะ",
  transferring: "กำลังย้ายพื้นที่ ลองอีกครั้งหลังเข้าแมพเสร็จ",
  unavailable: "ตอนนี้ยืนยันกับกิลด์ไม่ได้ ลองใหม่ภายหลัง",
  "save-error": "บันทึกไม่สำเร็จ กดยืนยันอีกครั้งได้เลย",
};

export class TutorialControl {
  readonly flow = new TutorialFlow();
  readonly screen: TutorialScreen;
  readonly log: Array<{ at: number; kind: LogKind; step?: string; requestId?: string; ok?: boolean; reason?: string }> = [];
  private pending?: { requestId: string; step: "join-guild" | "report-guild" };
  private epoch = 0;
  private resentEpoch = -1;
  private bagWasOpen = false;
  private readonly onResize = () => this.screen.resize(window.innerWidth, window.innerHeight);

  constructor(rail: HTMLElement, overlayHost: HTMLElement, private readonly deps: TutorialControlDeps) {
    this.screen = new TutorialScreen(rail, overlayHost, {
      onNavigate: () => this.navigate(),
      onStopWalk: () => this.deps.autoWalk?.stopAutoWalk(),
      onOpenBag: () => this.deps.openBag(),
    });
    window.addEventListener("resize", this.onResize);
  }

  /** มีบทสอนที่ยังไม่จบ */
  get active(): boolean {
    return !!this.flow.event && !this.flow.done;
  }

  /** (หัวหน้า 16 ธ.ค.) ซ่อนกล่องภารกิจเดิมระหว่างบทสอน และจนกว่าธงจบ A จะหายไป */
  get hidesQuestCard(): boolean {
    return this.active || this.flow.flagPending || this.screen.flagShowing;
  }

  onTutorial(e: TutorialEvent): void {
    if (!isTutorialEvent(e)) return;
    this.log.push({ at: performance.now(), kind: "event", step: e.step });
    // ขั้นเลยขั้นที่รอยืนยันไปแล้ว = เซิร์ฟเวอร์รับแล้ว (คำตอบอาจหายตอนหลุด) ไม่ต้องส่งซ้ำ
    if (this.pending && e.step !== this.pending.step) this.pending = undefined;
    this.apply(this.flow.update(e));
    this.render();
  }

  onResult(r: TutorialResult): void {
    if (!this.pending || r.requestId !== this.pending.requestId) return;
    this.log.push({ at: performance.now(), kind: "result", requestId: r.requestId, ok: r.ok, reason: r.reason });
    this.pending = undefined;
    if (!r.ok) this.deps.notice((r.reason && REASON_TEXT[r.reason]) || REASON_TEXT.unavailable);
  }

  /** ต่อใหม่หรือย้ายห้อง: ส่งคำขอที่ค้างซ้ำครั้งเดียวต่อการต่อ ด้วย requestId เดิม */
  onReconnected(): void {
    this.epoch += 1;
    if (!this.pending || this.resentEpoch === this.epoch) return;
    this.resentEpoch = this.epoch;
    if (this.deps.link.sendTutorialConfirm?.({ ...this.pending })) {
      this.log.push({ at: performance.now(), kind: "resend", step: this.pending.step, requestId: this.pending.requestId });
    }
  }

  /** เรียกทุกเฟรม: ปิด/เปิดกระเป๋า และสถานะเดินอัตโนมัติ */
  frame(): void {
    const open = this.deps.bagOpen();
    if (open !== this.bagWasOpen) {
      this.bagWasOpen = open;
      this.apply(this.flow.setBagOpen(open));
    }
    this.screen.setWalking(!!this.deps.autoWalk?.autoWalking);
  }

  /** ปุ่มยืนยันในบทสนทนากับเจ้าหน้าที่กิลด์ (ขั้นสมัครสมาชิก / ส่งเควส เท่านั้น) */
  talkAction(npcId: string): { label: string; onPress: () => void } | undefined {
    if (npcId !== "guild-clerk" || !this.deps.link.sendTutorialConfirm) return undefined;
    const step = this.flow.confirmStep();
    const label = step && CONFIRM_LABEL[step];
    if (!step || !label) return undefined;
    return { label, onPress: () => this.confirm(step) };
  }

  confirm(step: "join-guild" | "report-guild"): boolean {
    if (this.flow.confirmStep() !== step) return false;
    // กดซ้ำระหว่างรอผล = ส่ง requestId เดิม (เซิร์ฟเวอร์ตอบผลเดิม)
    if (this.pending?.step !== step) this.pending = { requestId: this.deps.newRequestId(), step };
    const sent = this.deps.link.sendTutorialConfirm?.({ ...this.pending }) ?? false;
    this.log.push({ at: performance.now(), kind: "send", step, requestId: this.pending.requestId, ok: sent });
    return sent;
  }

  /** V109c เครื่องหมาย ! / ? เหนือหัว NPC ที่ขั้นนี้ต้องไปหา */
  get questMark(): { npcId: string; kind: QuestMarkKind } | undefined {
    return questMark(this.flow.event);
  }

  /** คลิกเครื่องหมายตอนยังไกล: เดินไปหา (ถ้ามีระบบเดินอัตโนมัติ) · false = เดินไม่ได้ */
  walkToMark(): boolean {
    if (!this.deps.autoWalk || !this.questMark) return false;
    this.navigate();
    return this.deps.autoWalk.autoWalking;
  }

  private navigate(): void {
    const target = this.flow.event?.target;
    if (target?.kind === "bag") return this.deps.openBag();
    const walk = this.deps.autoWalk;
    if (!target || !walk) return;
    const ok = walk.startAutoWalk(target);
    this.log.push({ at: performance.now(), kind: "walk", step: this.flow.event?.step, ok });
    this.screen.setWalking(ok && walk.autoWalking);
  }

  private apply(u: TutorialUpdate): void {
    if (u.completed && !u.flag) this.screen.showDone(u.completed);
    if (u.prompt) {
      this.screen.showCard(u.prompt);
      this.log.push({ at: performance.now(), kind: "prompt", step: u.prompt });
    }
    if (u.flag) {
      this.screen.showFlag();
      this.log.push({ at: performance.now(), kind: "flag" });
    }
    if (this.flow.done) this.screen.closeCard();
  }

  private render(): void {
    this.screen.setTracker(trackerView(this.flow.event), !!this.deps.autoWalk);
  }

  read(): ReturnType<TutorialScreen["read"]> & { event?: TutorialEvent; mark?: string; pending?: { requestId: string; step: string }; log: TutorialControl["log"] } {
    return { ...this.screen.read(), event: this.flow.event, mark: this.questMark && `${this.questMark.kind}:${this.questMark.npcId}`, pending: this.pending && { ...this.pending }, log: this.log };
  }

  destroy(): void {
    window.removeEventListener("resize", this.onResize);
    this.screen.destroy();
  }
}
